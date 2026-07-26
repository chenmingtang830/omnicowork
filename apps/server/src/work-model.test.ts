import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { Engine } from "./engine.js";
import { buildApp } from "./routes.js";
import { Store } from "./store.js";

function fixture(engine?: Partial<Engine>) {
  const dir = mkdtempSync(join(tmpdir(), "omnicowork-test-"));
  const dbPath = join(dir, "workspace.db");
  const store = new Store(dbPath, "demo");
  const fake: Engine = {
    name: "demo",
    async dispatch() {
      throw new Error("provider unavailable after durable intent");
    },
    async send() {},
    async askReviewer() {},
    async stop() {},
    async continueFrom() {
      return 0;
    },
    ...engine,
  };
  return {
    dir,
    dbPath,
    store,
    engine: fake,
    app: buildApp(store, fake),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

async function json(response: Response) {
  const body = await response.json();
  assert.ok(response.ok, JSON.stringify(body));
  return body as Record<string, any>;
}

test("browser API access is limited to configured local origins", async () => {
  const f = fixture();
  try {
    const app = buildApp(f.store, f.engine, {
      allowedOrigins: ["http://127.0.0.1:3000"],
    });
    const allowed = await app.request("/api/snapshot", {
      headers: { origin: "http://127.0.0.1:3000" },
    });
    assert.equal(
      allowed.headers.get("access-control-allow-origin"),
      "http://127.0.0.1:3000"
    );

    const denied = await app.request("/api/snapshot", {
      headers: { origin: "https://untrusted.example" },
    });
    assert.equal(denied.headers.get("access-control-allow-origin"), null);
  } finally {
    f.cleanup();
  }
});

test("offline Work Item is durable and does not create a Session", async () => {
  const f = fixture();
  try {
    const beforeSessions = f.store.sessions.length;
    const workspace = await json(
      await f.app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Offline product work" }),
      })
    );
    const workItem = await json(
      await f.app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          title: "Define launch decision",
          brief: "Prepare a recommendation without starting an agent.",
        }),
      })
    );
    assert.equal(f.store.sessions.length, beforeSessions);
    assert.equal(workItem.status, "inbox");
    assert.equal(f.store.workItems.some((item) => item.id === workItem.id), true);

    const restarted = new Store(f.dbPath, "demo");
    assert.equal(restarted.workItems.some((item) => item.id === workItem.id), true);
  } finally {
    f.cleanup();
  }
});

test("real mode starts clean and auto-provisions hidden execution state", async () => {
  const dir = mkdtempSync(join(tmpdir(), "omnicowork-real-test-"));
  const dbPath = join(dir, "workspace.db");
  const store = new Store(dbPath, "omnigent");
  let dispatchOptions: Parameters<Engine["dispatch"]>[0] | undefined;
  const engine: Engine = {
    name: "omnigent",
    async createRuntimeProject(name) {
      return { id: `runtime:${name}`, name };
    },
    async dispatch(options) {
      dispatchOptions = options;
      return { sessionId: 7, providerSessionId: "remote_7" };
    },
    async send() {},
    async askReviewer() {},
    async stop() {},
    async continueFrom() {
      return 0;
    },
  };
  const app = buildApp(store, engine, {
    defaultRuntimeWorkspace: "/tmp/omnicowork-default",
  });
  try {
    assert.equal(store.projects.length, 0);
    assert.equal(store.workspaces.length, 0);
    const workspace = await json(
      await app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "My work" }),
      })
    );
    const item = await json(
      await app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, title: "Run without setup" }),
      })
    );
    const attempt = await json(
      await app.request(`/api/work-items/${item.id}/attempts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harness: "auto", launch: true }),
      })
    );
    assert.equal(attempt.status, "running");
    assert.equal(dispatchOptions?.workspace, "/tmp/omnicowork-default");
    assert.equal(dispatchOptions?.projectId, "runtime:My work");
    assert.equal(store.workspaces[0]?.bindingStatus, "bound");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("provider failure preserves Attempt, gate, Decision, and Outcome history", async () => {
  const f = fixture();
  try {
    const workspace = await json(
      await f.app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Recovery test" }),
      })
    );
    const item = await json(
      await f.app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, title: "Recover this work" }),
      })
    );
    const attempt = await json(
      await f.app.request(`/api/work-items/${item.id}/attempts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harness: "codex", launch: true }),
      })
    );
    assert.equal(attempt.status, "failed");
    assert.match(attempt.errorSummary, /provider unavailable/);

    const gate = await json(
      await f.app.request(`/api/work-items/${item.id}/gates`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          question: "Use a different harness?",
        }),
      })
    );
    const resolved = await json(
      await f.app.request(`/api/gates/${gate.id}/resolve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resolution: "Retry with Claude Code", resolvedBy: "richard" }),
      })
    );
    assert.equal(resolved.gate.status, "resolved");
    assert.equal(resolved.decision.resolution, "Retry with Claude Code");

    const outcome = await json(
      await f.app.request("/api/outcomes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workItemId: item.id,
          attemptId: attempt.id,
          kind: "document",
          title: "Recovery notes",
          uri: "notes/recovery.md",
        }),
      })
    );
    assert.equal(outcome.kind, "document");
    assert.notEqual(f.store.workItems.find((value) => value.id === item.id)?.status, "done");

    const restarted = new Store(f.dbPath, "demo");
    assert.equal(restarted.attempts.some((value) => value.id === attempt.id), true);
    assert.equal(restarted.decisions.some((value) => value.gateId === gate.id), true);
    assert.equal(restarted.outcomes.some((value) => value.id === outcome.id), true);
  } finally {
    f.cleanup();
  }
});

test("Omnigent launch requires an explicit absolute Workspace execution location", async () => {
  let dispatched = false;
  const f = fixture({
    name: "omnigent",
    async dispatch() {
      dispatched = true;
      return { sessionId: 1 };
    },
  });
  try {
    const workspace = await json(
      await f.app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Missing execution location" }),
      })
    );
    f.store.upsertWorkspace({
      ...f.store.workspaces.find((value) => value.id === workspace.id)!,
      bindingStatus: "bound",
      omnigentProjectId: "project_1",
    });
    const item = await json(
      await f.app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, title: "Do not launch ambiguously" }),
      })
    );
    const attempt = await json(
      await f.app.request(`/api/work-items/${item.id}/attempts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harness: "codex-native", launch: true }),
      })
    );

    assert.equal(dispatched, false);
    assert.equal(attempt.status, "failed");
    assert.match(attempt.errorSummary, /absolute execution location/);
    assert.equal(f.store.workItems.find((value) => value.id === item.id)?.status, "ready");
  } finally {
    f.cleanup();
  }
});

test("Omnigent Attempt uses Workspace host/path and keeps execution separate from acceptance", async () => {
  let dispatchOptions: Parameters<Engine["dispatch"]>[0] | undefined;
  const f = fixture({
    name: "omnigent",
    async dispatch(options) {
      dispatchOptions = options;
      return { sessionId: 77, providerSessionId: "remote_77" };
    },
    async inspect() {
      return { status: "succeeded" };
    },
  });
  try {
    const workspace = await json(
      await f.app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Explicit execution",
          runtimeWorkspace: "/tmp/omnicowork-project",
          omnigentHostId: "host_1",
        }),
      })
    );
    f.store.upsertWorkspace({
      ...f.store.workspaces.find((value) => value.id === workspace.id)!,
      bindingStatus: "bound",
      omnigentProjectId: "project_1",
    });
    const item = await json(
      await f.app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, title: "Verify the live path" }),
      })
    );
    const attempt = await json(
      await f.app.request(`/api/work-items/${item.id}/attempts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harness: "codex-native", launch: true }),
      })
    );
    assert.equal(dispatchOptions?.workspace, "/tmp/omnicowork-project");
    assert.equal(dispatchOptions?.hostId, "host_1");
    assert.equal(dispatchOptions?.projectId, "project_1");

    const refreshed = await json(await f.app.request(`/api/attempts/${attempt.id}`));
    assert.equal(refreshed.attempt.status, "succeeded");
    assert.equal(f.store.workItems.find((value) => value.id === item.id)?.status, "ready");

    const gate = await json(
      await f.app.request(`/api/work-items/${item.id}/gates`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          question: "Accept this result?",
        }),
      })
    );
    assert.equal(
      f.store.attempts.find((value) => value.id === attempt.id)?.status,
      "succeeded"
    );
    await json(
      await f.app.request(`/api/gates/${gate.id}/resolve`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resolution: "Accepted", resolvedBy: "richard" }),
      })
    );
    await json(
      await f.app.request(`/api/work-items/${item.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: "done" }),
      })
    );
    await json(await f.app.request(`/api/attempts/${attempt.id}`));
    assert.equal(f.store.workItems.find((value) => value.id === item.id)?.status, "done");
  } finally {
    f.cleanup();
  }
});

test("legacy migration is idempotent and fan-out children do not become Work Items", () => {
  const f = fixture();
  try {
    const rootTasks = f.store.tasks.filter((task) => !task.parentTaskId);
    assert.equal(f.store.workItems.length, rootTasks.length);
    assert.equal(
      f.store.workItems.some((item) =>
        f.store.tasks.some((task) => task.id === item.id && task.parentTaskId)
      ),
      false
    );
    const restarted = new Store(f.dbPath, "demo");
    assert.equal(restarted.workItems.length, rootTasks.length);
    assert.equal(new Set(restarted.workItems.map((item) => item.id)).size, rootTasks.length);
  } finally {
    f.cleanup();
  }
});

test("Attempt freezes the selected Workspace Pack and agent team", async () => {
  const f = fixture({
    async dispatch() {
      return { sessionId: 999 };
    },
  });
  try {
    const workspace = await json(
      await f.app.request("/api/workspaces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Configured work" }),
      })
    );
    const team = await json(
      await f.app.request("/api/teams", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          workspaceId: workspace.id,
          name: "Build and review",
          members: [
            { role: "builder", harnessRef: "codex", required: true },
            { role: "reviewer", harnessRef: "claude-code", required: true },
          ],
        }),
      })
    );
    const pack = await json(
      await f.app.request("/api/packs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Product engineering",
          teamRef: team.id,
          capabilityRefs: [
            { provider: "omnigent", kind: "mcp", externalId: "github", enabled: true },
            { provider: "omnigent", kind: "skill", externalId: "proofpress", enabled: true },
          ],
        }),
      })
    );
    await json(
      await f.app.request(`/api/workspaces/${workspace.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ defaultTeamId: team.id, defaultPackId: pack.id }),
      })
    );
    const item = await json(
      await f.app.request("/api/work-items", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId: workspace.id, title: "Ship the configured slice" }),
      })
    );
    const attempt = await json(
      await f.app.request(`/api/work-items/${item.id}/attempts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ harness: "orchestrator", launch: false }),
      })
    );
    assert.equal(attempt.teamSnapshot.id, team.id);
    assert.equal(attempt.packSnapshot.id, pack.id);
    assert.equal(attempt.packSnapshot.capabilityRefs.length, 2);

    await json(
      await f.app.request(`/api/packs/${pack.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ capabilityRefs: [] }),
      })
    );
    assert.equal(attempt.packSnapshot.capabilityRefs.length, 2);

    const exported = await json(await f.app.request(`/api/packs/${pack.id}/export`));
    assert.equal(exported.schemaVersion, 1);
    assert.equal(exported.pack.version, 2);
    const imported = await json(
      await f.app.request("/api/packs/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(exported),
      })
    );
    assert.notEqual(imported.id, pack.id);
    assert.equal(imported.source, "local-json");
  } finally {
    f.cleanup();
  }
});

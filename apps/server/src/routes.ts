import { Hono } from "hono";
import { cors } from "hono/cors";
import { randomUUID } from "node:crypto";
import {
  AgentPatch,
  AttemptBody,
  AttemptSteerBody,
  DispatchBody,
  GateBody,
  GateResolutionBody,
  OutcomeBody,
  OutcomePatch,
  PackBody,
  PackPatch,
  ProjectBody,
  ProjectPatch,
  RulePatch,
  SaveBody,
  SendBody,
  TaskPatch,
  TeamBody,
  TeamPatch,
  WorkItemBody,
  WorkItemPatch,
  WorkspaceBindBody,
  WorkspaceBody,
  WorkspacePatch,
  type Artifact,
  type ArtifactKind,
  type ExecutionAttempt,
  type WorkItem,
} from "@omnicowork/core";
import type { Engine, EngineRunStatus } from "./engine.js";
import { Store } from "./store.js";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "artifact";

function kindOf(path: string): ArtifactKind {
  if (path.endsWith(".md")) return "doc";
  if (path.endsWith(".csv")) return "dataset";
  return "file";
}

export function buildApp(
  store: Store,
  engine: Engine,
  options: {
    defaultRuntimeWorkspace?: string;
    allowedOrigins?: string[];
  } = {}
) {
  const app = new Hono();
  app.use(
    "/api/*",
    cors({
      origin: (origin) =>
        !origin || options.allowedOrigins?.includes(origin) ? origin : "",
    })
  );

  app.get("/health", (c) => c.json({ ok: true, engine: engine.name }));
  app.get("/api/snapshot", (c) => c.json(store.snapshot()));
  app.get("/api/providers/omnigent/health", async (c) => {
    if (engine.name !== "omnigent" || !engine.providerDiagnostics) {
      return c.json({ reachable: false, reason: "server is running the demo engine" });
    }
    try {
      return c.json(await engine.providerDiagnostics());
    } catch (error) {
      return c.json(
        {
          reachable: false,
          error: error instanceof Error ? error.message : String(error),
        },
        503
      );
    }
  });

  /* ---------------- durable work model ---------------- */

  app.get("/api/workspaces", (c) => c.json(store.workspaces));

  app.post("/api/workspaces", async (c) => {
    const body = WorkspaceBody.parse(await c.req.json());
    let id = slug(body.name);
    while (store.workspaces.some((workspace) => workspace.id === id)) id = `${id}-2`;
    const now = Date.now();
    const workspace = {
      id,
      name: body.name,
      description: body.description,
      runtimeWorkspace: body.runtimeWorkspace ?? options.defaultRuntimeWorkspace,
      omnigentHostId: body.omnigentHostId,
      omnigentProjectId: body.omnigentProjectId,
      bindingStatus: body.omnigentProjectId ? ("bound" as const) : ("unbound" as const),
      createdAt: now,
      updatedAt: now,
    };
    store.upsertWorkspace(workspace);
    return c.json(workspace, 201);
  });

  app.patch("/api/workspaces/:id", async (c) => {
    const patch = WorkspacePatch.parse(await c.req.json());
    const workspace = store.workspaces.find((value) => value.id === c.req.param("id"));
    if (!workspace) return c.json({ error: "workspace not found" }, 404);
    const nullable = <T>(next: T | null | undefined, current: T | undefined) =>
      next === null ? undefined : next ?? current;
    const updated = {
      ...workspace,
      ...patch,
      runtimeWorkspace: nullable(patch.runtimeWorkspace, workspace.runtimeWorkspace),
      omnigentHostId: nullable(patch.omnigentHostId, workspace.omnigentHostId),
      omnigentProjectId: nullable(patch.omnigentProjectId, workspace.omnigentProjectId),
      defaultTeamId: nullable(patch.defaultTeamId, workspace.defaultTeamId),
      defaultPackId: nullable(patch.defaultPackId, workspace.defaultPackId),
      updatedAt: Date.now(),
    };
    store.upsertWorkspace(updated);
    return c.json(updated);
  });

  app.post("/api/workspaces/:id/bind", async (c) => {
    const body = WorkspaceBindBody.parse(await c.req.json());
    const workspace = store.workspaces.find((value) => value.id === c.req.param("id"));
    if (!workspace) return c.json({ error: "workspace not found" }, 404);
    let projectId = body.omnigentProjectId;
    if (!projectId && engine.createRuntimeProject) {
      store.upsertWorkspace({
        ...workspace,
        bindingStatus: "binding",
        updatedAt: Date.now(),
      });
      try {
        const created = await engine.createRuntimeProject(workspace.name, {
          omnicowork_workspace_id: workspace.id,
        });
        projectId = created.id;
      } catch (error) {
        const failed = { ...workspace, bindingStatus: "error" as const, updatedAt: Date.now() };
        store.upsertWorkspace(failed);
        return c.json(
          {
            error: error instanceof Error ? error.message : String(error),
            workspace: failed,
          },
          502
        );
      }
    }
    projectId ??= engine.name === "demo" ? `demo:${workspace.id}` : undefined;
    if (!projectId) {
      const failed = { ...workspace, bindingStatus: "error" as const, updatedAt: Date.now() };
      store.upsertWorkspace(failed);
      return c.json(
        { error: "omnigentProjectId is required until Project creation is calibrated", workspace: failed },
        422
      );
    }
    const bound = {
      ...workspace,
      omnigentProjectId: projectId,
      bindingStatus: "bound" as const,
      updatedAt: Date.now(),
    };
    store.upsertWorkspace(bound);
    return c.json(bound);
  });

  app.delete("/api/workspaces/:id", (c) => {
    const id = c.req.param("id");
    if (store.workItems.some((item) => item.workspaceId === id)) {
      return c.json({ error: "workspace has durable Work Items; archive it instead" }, 409);
    }
    store.workspaces = store.workspaces.filter((workspace) => workspace.id !== id);
    store.emit({ type: "workspace_deleted", workspaceId: id });
    return c.json({ ok: true });
  });

  app.get("/api/work-items", (c) => {
    const workspaceId = c.req.query("workspaceId");
    return c.json(
      workspaceId
        ? store.workItems.filter((item) => item.workspaceId === workspaceId)
        : store.workItems
    );
  });

  app.get("/api/work-items/:id", (c) => {
    const item = store.workItems.find((value) => value.id === c.req.param("id"));
    if (!item) return c.json({ error: "work item not found" }, 404);
    return c.json({
      workItem: item,
      attempts: store.attempts.filter((attempt) => attempt.workItemId === item.id),
      runNodes: store.runNodes.filter((node) =>
        store.attempts.some((attempt) => attempt.id === node.attemptId && attempt.workItemId === item.id)
      ),
      gates: store.gates.filter((gate) => gate.workItemId === item.id),
      decisions: store.decisions.filter((decision) => decision.workItemId === item.id),
      outcomes: store.outcomes.filter((outcome) => outcome.workItemId === item.id),
    });
  });

  app.post("/api/work-items", async (c) => {
    const body = WorkItemBody.parse(await c.req.json());
    if (!store.workspaces.some((workspace) => workspace.id === body.workspaceId)) {
      return c.json({ error: "workspace not found" }, 404);
    }
    const now = Date.now();
    const workItem = {
      id: `wi_${randomUUID()}`,
      ...body,
      createdAt: now,
      updatedAt: now,
    } satisfies WorkItem;
    store.upsertWorkItem(workItem);
    return c.json(workItem, 201);
  });

  app.patch("/api/work-items/:id", async (c) => {
    const patch = WorkItemPatch.parse(await c.req.json());
    const item = store.workItems.find((value) => value.id === c.req.param("id"));
    if (!item) return c.json({ error: "work item not found" }, 404);
    if (
      patch.workspaceId &&
      !store.workspaces.some((workspace) => workspace.id === patch.workspaceId)
    ) {
      return c.json({ error: "workspace not found" }, 404);
    }
    const nullable = <T>(next: T | null | undefined, current: T | undefined) =>
      next === null ? undefined : next ?? current;
    const updated = {
      ...item,
      ...patch,
      dueAt: nullable(patch.dueAt, item.dueAt),
      definitionOfDone: nullable(patch.definitionOfDone, item.definitionOfDone),
      selectedTeamId: nullable(patch.selectedTeamId, item.selectedTeamId),
      selectedPackId: nullable(patch.selectedPackId, item.selectedPackId),
      updatedAt: Date.now(),
      completedAt:
        patch.status === "done"
          ? item.completedAt ?? Date.now()
          : patch.status
            ? undefined
            : item.completedAt,
    };
    store.upsertWorkItem(updated);
    return c.json(updated);
  });

  app.delete("/api/work-items/:id", (c) => {
    const id = c.req.param("id");
    if (
      store.attempts.some((attempt) => attempt.workItemId === id) ||
      store.gates.some((gate) => gate.workItemId === id) ||
      store.outcomes.some((outcome) => outcome.workItemId === id)
    ) {
      return c.json({ error: "work item has execution history; cancel it instead" }, 409);
    }
    store.workItems = store.workItems.filter((item) => item.id !== id);
    store.emit({ type: "work_item_deleted", workItemId: id });
    return c.json({ ok: true });
  });

  const createAttempt = async (
    workItem: WorkItem,
    input: unknown
  ): Promise<ExecutionAttempt> => {
    const body = AttemptBody.parse(input);
    let workspace = store.workspaces.find((value) => value.id === workItem.workspaceId);
    if (!workspace) throw new Error("workspace not found");
    const ordinal =
      Math.max(
        0,
        ...store.attempts
          .filter((attempt) => attempt.workItemId === workItem.id)
          .map((attempt) => attempt.ordinal)
      ) + 1;
    const acceptedDecisions = store.decisions
      .filter((decision) => decision.workItemId === workItem.id)
      .map((decision) => decision.resolution);
    const selectedPackId = workItem.selectedPackId ?? workspace.defaultPackId;
    const selectedPack = selectedPackId
      ? store.packs.find((pack) => pack.id === selectedPackId)
      : undefined;
    const selectedTeamId =
      workItem.selectedTeamId ?? selectedPack?.teamRef ?? workspace.defaultTeamId;
    const selectedTeam = selectedTeamId
      ? store.teams.find((team) => team.id === selectedTeamId)
      : undefined;
    const teamSnapshot =
      Object.keys(body.teamSnapshot).length > 0
        ? body.teamSnapshot
        : selectedTeam
          ? JSON.parse(JSON.stringify(selectedTeam))
          : {};
    const packSnapshot =
      Object.keys(body.packSnapshot).length > 0
        ? body.packSnapshot
        : selectedPack
          ? JSON.parse(JSON.stringify(selectedPack))
          : {};
    const attempt: ExecutionAttempt = {
      id: `attempt_${randomUUID()}`,
      workItemId: workItem.id,
      ordinal,
      provider: engine.name,
      harness: body.harness,
      teamSnapshot,
      packSnapshot,
      handoffSnapshot: {
        objective: workItem.brief || workItem.title,
        definitionOfDone: workItem.definitionOfDone,
        constraints: body.constraints,
        acceptedDecisions,
        priorAttemptSummary: body.priorAttemptSummary,
        selectedSources: body.selectedSources,
        existingOutcomeIds: store.outcomes
          .filter((outcome) => outcome.workItemId === workItem.id)
          .map((outcome) => outcome.id),
      },
      status: "queued",
      createdAt: Date.now(),
    };
    store.upsertAttempt(attempt);
    if (!body.launch) return attempt;

    const running = { ...attempt, status: "running" as const, startedAt: Date.now() };
    store.upsertAttempt(running);
    store.upsertWorkItem({ ...workItem, status: "in_progress", updatedAt: Date.now() });
    try {
      if (engine.name === "omnigent" && workspace.bindingStatus !== "bound") {
        if (!engine.createRuntimeProject) {
          throw new Error("Execution provider cannot create a runtime project");
        }
        store.upsertWorkspace({
          ...workspace,
          bindingStatus: "binding",
          updatedAt: Date.now(),
        });
        const created = await engine.createRuntimeProject(workspace.name, {
          omnicowork_workspace_id: workspace.id,
        });
        workspace = {
          ...workspace,
          omnigentProjectId: created.id,
          bindingStatus: "bound",
          updatedAt: Date.now(),
        };
        store.upsertWorkspace(workspace);
      }
      if (engine.name === "omnigent" && !workspace.runtimeWorkspace) {
        throw new Error(
          "Set an absolute execution location on the Workspace before launching an Omnigent Attempt"
        );
      }
      const dispatched = await engine.dispatch({
        prompt: running.handoffSnapshot.objective,
        projectId: workspace.omnigentProjectId ?? workspace.id,
        agent: body.harness,
        hostId: workspace.omnigentHostId,
        workspace: workspace.runtimeWorkspace,
      });
      const launched = {
        ...running,
        rootSessionId: dispatched.sessionId,
        ...(dispatched.error
          ? {
              status: "failed" as const,
              errorSummary: dispatched.error,
              endedAt: Date.now(),
            }
          : {}),
      };
      store.upsertAttempt(launched);
      store.upsertRunNode({
        id: `run:${dispatched.sessionId}`,
        attemptId: launched.id,
        sessionId: dispatched.sessionId,
        providerSessionId: dispatched.providerSessionId,
        harness: launched.harness,
        status: launched.status,
        title: workItem.title,
        lastEventAt: Date.now(),
      });
      return launched;
    } catch (error) {
      const failed = {
        ...running,
        status: "failed" as const,
        errorSummary: error instanceof Error ? error.message : String(error),
        endedAt: Date.now(),
      };
      store.upsertAttempt(failed);
      store.upsertWorkItem({ ...workItem, status: "ready", updatedAt: Date.now() });
      return failed;
    }
  };

  app.post("/api/work-items/:id/attempts", async (c) => {
    const item = store.workItems.find((value) => value.id === c.req.param("id"));
    if (!item) return c.json({ error: "work item not found" }, 404);
    const attempt = await createAttempt(item, await c.req.json());
    return c.json(attempt, 201);
  });

  const refreshAttempt = async (attempt: ExecutionAttempt): Promise<ExecutionAttempt> => {
    if (!engine.inspect || !attempt.rootSessionId) return attempt;
    let inspected: EngineRunStatus;
    try {
      inspected = await engine.inspect(attempt.rootSessionId);
    } catch {
      // The durable local state remains readable while the provider is offline.
      return attempt;
    }
    const terminal = ["succeeded", "failed", "stopped"].includes(inspected.status);
    const updated = {
      ...attempt,
      status: inspected.status,
      errorSummary: inspected.errorSummary ?? attempt.errorSummary,
      waitingReason:
        inspected.status === "waiting" ? attempt.waitingReason ?? "Provider is waiting" : undefined,
      endedAt: terminal ? attempt.endedAt ?? Date.now() : undefined,
    };
    if (
      updated.status !== attempt.status ||
      updated.errorSummary !== attempt.errorSummary ||
      updated.endedAt !== attempt.endedAt
    ) {
      store.upsertAttempt(updated);
      for (const node of store.runNodes.filter((value) => value.attemptId === attempt.id)) {
        store.upsertRunNode({
          ...node,
          status: updated.status,
          lastEventAt: Date.now(),
        });
      }
      const item = store.workItems.find((value) => value.id === attempt.workItemId);
      if (item) {
        const hasOpenGate = store.gates.some(
          (gate) => gate.workItemId === item.id && gate.status === "open"
        );
        store.upsertWorkItem({
          ...item,
          status:
            item.status === "done" || item.status === "cancelled"
              ? item.status
              : hasOpenGate || updated.status === "waiting"
                ? "blocked"
                : terminal
                  ? "ready"
                  : "in_progress",
          updatedAt: Date.now(),
        });
      }
    }
    return updated;
  };

  app.get("/api/attempts/:id", async (c) => {
    const current = store.attempts.find((value) => value.id === c.req.param("id"));
    if (!current) return c.json({ error: "attempt not found" }, 404);
    const attempt = await refreshAttempt(current);
    if (!attempt) return c.json({ error: "attempt not found" }, 404);
    return c.json({
      attempt,
      runNodes: store.runNodes.filter((node) => node.attemptId === attempt.id),
    });
  });

  app.post("/api/attempts/:id/retry", async (c) => {
    const previous = store.attempts.find((value) => value.id === c.req.param("id"));
    if (!previous) return c.json({ error: "attempt not found" }, 404);
    const item = store.workItems.find((value) => value.id === previous.workItemId);
    if (!item) return c.json({ error: "work item not found" }, 404);
    const attempt = await createAttempt(item, {
      ...(await c.req.json()),
      priorAttemptSummary:
        previous.errorSummary ?? `Attempt ${previous.ordinal} ended with ${previous.status}.`,
    });
    return c.json(attempt, 201);
  });

  app.post("/api/attempts/:id/steer", async (c) => {
    const attempt = store.attempts.find((value) => value.id === c.req.param("id"));
    if (!attempt) return c.json({ error: "attempt not found" }, 404);
    if (!attempt.rootSessionId) return c.json({ error: "attempt has no active run" }, 409);
    const body = AttemptSteerBody.parse(await c.req.json());
    await engine.send(attempt.rootSessionId, body.text, "richard", "you");
    const updated = { ...attempt, status: "running" as const, waitingReason: undefined };
    store.upsertAttempt(updated);
    return c.json(updated);
  });

  app.post("/api/attempts/:id/stop", async (c) => {
    const attempt = store.attempts.find((value) => value.id === c.req.param("id"));
    if (!attempt) return c.json({ error: "attempt not found" }, 404);
    if (!attempt.rootSessionId) return c.json({ error: "attempt has no active run" }, 409);
    await engine.stop(attempt.rootSessionId);
    const stopped = { ...attempt, status: "stopped" as const, endedAt: Date.now() };
    store.upsertAttempt(stopped);
    return c.json(stopped);
  });

  app.get("/api/work-items/:id/gates", (c) =>
    c.json(store.gates.filter((gate) => gate.workItemId === c.req.param("id")))
  );

  app.post("/api/work-items/:id/gates", async (c) => {
    const item = store.workItems.find((value) => value.id === c.req.param("id"));
    if (!item) return c.json({ error: "work item not found" }, 404);
    const body = GateBody.parse(await c.req.json());
    if (
      body.attemptId &&
      !store.attempts.some(
        (attempt) => attempt.id === body.attemptId && attempt.workItemId === item.id
      )
    ) {
      return c.json({ error: "attempt not found for this work item" }, 404);
    }
    const gate = {
      id: `gate_${randomUUID()}`,
      workItemId: item.id,
      attemptId: body.attemptId,
      question: body.question,
      options: body.options,
      status: "open" as const,
      createdAt: Date.now(),
    };
    store.upsertGate(gate);
    store.upsertWorkItem({ ...item, status: "blocked", updatedAt: Date.now() });
    if (body.attemptId) {
      const attempt = store.attempts.find((value) => value.id === body.attemptId);
      if (attempt?.status === "running") {
        store.upsertAttempt({
          ...attempt,
          status: "waiting",
          waitingReason: body.question,
        });
      }
    }
    return c.json(gate, 201);
  });

  app.post("/api/gates/:id/resolve", async (c) => {
    const gate = store.gates.find((value) => value.id === c.req.param("id"));
    if (!gate) return c.json({ error: "gate not found" }, 404);
    if (gate.status !== "open") return c.json({ error: "gate is already closed" }, 409);
    const body = GateResolutionBody.parse(await c.req.json());
    if (engine.resolveGate && gate.providerGateId && gate.providerSessionId) {
      try {
        await engine.resolveGate(gate, body.resolution);
      } catch (error) {
        return c.json(
          { error: error instanceof Error ? error.message : String(error) },
          502
        );
      }
    }
    const resolved = { ...gate, status: "resolved" as const, resolvedAt: Date.now() };
    const decision = {
      id: `decision_${randomUUID()}`,
      workItemId: gate.workItemId,
      gateId: gate.id,
      resolution: body.resolution,
      resolvedBy: body.resolvedBy,
      createdAt: Date.now(),
    };
    store.upsertGate(resolved);
    store.upsertDecision(decision);
    let resumedAttemptStatus: ExecutionAttempt["status"] | undefined;
    if (gate.attemptId) {
      const attempt = store.attempts.find((value) => value.id === gate.attemptId);
      if (attempt?.status === "waiting" && attempt.waitingReason === gate.question) {
        const runStatus = store.runNodes.find(
          (node) => node.attemptId === attempt.id
        )?.status;
        resumedAttemptStatus =
          runStatus && runStatus !== "waiting" && runStatus !== "queued"
            ? runStatus
            : "running";
        store.upsertAttempt({
          ...attempt,
          status: resumedAttemptStatus,
          waitingReason: undefined,
        });
      }
    }
    const item = store.workItems.find((value) => value.id === gate.workItemId);
    if (item && !store.gates.some((value) => value.workItemId === item.id && value.id !== gate.id && value.status === "open")) {
      store.upsertWorkItem({
        ...item,
        status: resumedAttemptStatus === "running" ? "in_progress" : "ready",
        updatedAt: Date.now(),
      });
    }
    return c.json({ gate: resolved, decision });
  });

  app.post("/api/outcomes", async (c) => {
    const body = OutcomeBody.parse(await c.req.json());
    if (!store.workItems.some((item) => item.id === body.workItemId)) {
      return c.json({ error: "work item not found" }, 404);
    }
    const outcome = {
      id: `outcome_${randomUUID()}`,
      ...body,
      createdAt: Date.now(),
    };
    store.upsertOutcome(outcome);
    return c.json(outcome, 201);
  });

  app.patch("/api/outcomes/:id", async (c) => {
    const patch = OutcomePatch.parse(await c.req.json());
    const outcome = store.outcomes.find((value) => value.id === c.req.param("id"));
    if (!outcome) return c.json({ error: "outcome not found" }, 404);
    const nullable = <T>(next: T | null | undefined, current: T | undefined) =>
      next === null ? undefined : next ?? current;
    const updated = {
      ...outcome,
      ...patch,
      attemptId: nullable(patch.attemptId, outcome.attemptId),
      uri: nullable(patch.uri, outcome.uri),
      summary: nullable(patch.summary, outcome.summary),
    };
    store.upsertOutcome(updated);
    return c.json(updated);
  });

  app.delete("/api/outcomes/:id", (c) => {
    const id = c.req.param("id");
    if (!store.outcomes.some((outcome) => outcome.id === id)) {
      return c.json({ error: "outcome not found" }, 404);
    }
    store.outcomes = store.outcomes.filter((outcome) => outcome.id !== id);
    store.emit({ type: "outcome_deleted", outcomeId: id });
    return c.json({ ok: true });
  });

  app.get("/api/teams", (c) => c.json(store.teams));

  app.post("/api/teams", async (c) => {
    const body = TeamBody.parse(await c.req.json());
    if (
      body.workspaceId &&
      !store.workspaces.some((workspace) => workspace.id === body.workspaceId)
    ) {
      return c.json({ error: "workspace not found" }, 404);
    }
    const now = Date.now();
    const team = { id: `team_${randomUUID()}`, ...body, createdAt: now, updatedAt: now };
    store.upsertTeam(team);
    return c.json(team, 201);
  });

  app.patch("/api/teams/:id", async (c) => {
    const patch = TeamPatch.parse(await c.req.json());
    const team = store.teams.find((value) => value.id === c.req.param("id"));
    if (!team) return c.json({ error: "team not found" }, 404);
    const updated = {
      ...team,
      ...patch,
      workspaceId:
        patch.workspaceId === null ? undefined : patch.workspaceId ?? team.workspaceId,
      updatedAt: Date.now(),
    };
    store.upsertTeam(updated);
    return c.json(updated);
  });

  app.delete("/api/teams/:id", (c) => {
    const id = c.req.param("id");
    if (
      store.workspaces.some((workspace) => workspace.defaultTeamId === id) ||
      store.packs.some((pack) => pack.teamRef === id)
    ) {
      return c.json({ error: "team is referenced by a Workspace or Pack" }, 409);
    }
    store.teams = store.teams.filter((team) => team.id !== id);
    store.emit({ type: "team_deleted", teamId: id });
    return c.json({ ok: true });
  });

  app.get("/api/packs", (c) => c.json(store.packs));

  app.get("/api/packs/:id/export", (c) => {
    const pack = store.packs.find((value) => value.id === c.req.param("id"));
    if (!pack) return c.json({ error: "pack not found" }, 404);
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...portable } = pack;
    return c.json({ schemaVersion: 1, pack: portable });
  });

  app.post("/api/packs/import", async (c) => {
    const document = (await c.req.json()) as { schemaVersion?: unknown; pack?: unknown };
    if (document.schemaVersion !== 1 || !document.pack) {
      return c.json({ error: "unsupported Workspace Pack document" }, 422);
    }
    const body = PackBody.parse(document.pack);
    const now = Date.now();
    const pack = {
      id: `pack_${randomUUID()}`,
      ...body,
      source: body.source ?? "local-json",
      createdAt: now,
      updatedAt: now,
    };
    store.upsertPack(pack);
    return c.json(pack, 201);
  });

  app.post("/api/packs", async (c) => {
    const body = PackBody.parse(await c.req.json());
    const now = Date.now();
    const pack = { id: `pack_${randomUUID()}`, ...body, createdAt: now, updatedAt: now };
    store.upsertPack(pack);
    return c.json(pack, 201);
  });

  app.patch("/api/packs/:id", async (c) => {
    const patch = PackPatch.parse(await c.req.json());
    const pack = store.packs.find((value) => value.id === c.req.param("id"));
    if (!pack) return c.json({ error: "pack not found" }, 404);
    const nullable = <T>(next: T | null | undefined, current: T | undefined) =>
      next === null ? undefined : next ?? current;
    const updated = {
      ...pack,
      ...patch,
      version: pack.version + 1,
      teamRef: nullable(patch.teamRef, pack.teamRef),
      deploymentRef: nullable(patch.deploymentRef, pack.deploymentRef),
      source: nullable(patch.source, pack.source),
      updatedAt: Date.now(),
    };
    store.upsertPack(updated);
    return c.json(updated);
  });

  app.delete("/api/packs/:id", (c) => {
    const id = c.req.param("id");
    if (store.workspaces.some((workspace) => workspace.defaultPackId === id)) {
      return c.json({ error: "pack is the default for a Workspace" }, 409);
    }
    store.packs = store.packs.filter((pack) => pack.id !== id);
    store.emit({ type: "pack_deleted", packId: id });
    return c.json({ ok: true });
  });

  /* ---------------- sessions ---------------- */

  app.post("/api/sessions", async (c) => {
    const body = DispatchBody.parse(await c.req.json());
    const agent =
      body.agent === "omnigent (auto)" ? "auto" : body.agent === "orchestrator (fan-out)" ? "orchestrator" : body.agent;
    const dispatched = await engine.dispatch({ prompt: body.prompt, projectId: body.projectId, agent });
    return c.json(dispatched);
  });

  app.post("/api/sessions/:id/messages", async (c) => {
    const body = SendBody.parse(await c.req.json());
    await engine.send(Number(c.req.param("id")), body.text, body.who, body.role);
    return c.json({ ok: true });
  });

  app.post("/api/sessions/:id/reviewer", async (c) => {
    await engine.askReviewer(Number(c.req.param("id")));
    return c.json({ ok: true });
  });

  app.post("/api/sessions/:id/stop", async (c) => {
    await engine.stop(Number(c.req.param("id")));
    return c.json({ ok: true });
  });

  /** Complete & save to Artifacts — engine-independent, store-side. */
  app.post("/api/sessions/:id/save", async (c) => {
    const body = SaveBody.parse(await c.req.json());
    const session = store.session(Number(c.req.param("id")));
    if (!session) return c.json({ error: "session not found" }, 404);
    if (session.status === "archived") return c.json({ error: "already archived" }, 409);

    const artifactIds: string[] = [];
    for (const path of body.files) {
      const file = session.files.find((f) => f.path === path);
      if (!file) continue;
      const linked = session.artifactLinks?.[path];
      let artifact = linked ? store.artifacts.find((a) => a.id === linked) : undefined;
      if (!artifact) {
        const stem = path.replace(/\.[^.]+$/, "");
        let id = slug(body.files.length === 1 ? session.title : stem);
        while (store.artifacts.some((a) => a.id === id)) id = `${id}-${session.id}`;
        artifact = {
          id,
          title: body.files.length === 1 ? session.title : stem.replace(/[-_]/g, " "),
          projectId: session.projectId,
          kind: kindOf(path),
          versions: [],
        } satisfies Artifact;
      }
      const n = (artifact.versions.at(-1)?.n ?? 0) + 1;
      artifact = {
        ...artifact,
        versions: [
          ...artifact.versions,
          { n, content: file.content, note: body.note, sessionId: session.id, savedBy: body.by, savedAt: Date.now() },
        ],
      };
      store.upsertArtifact(artifact);
      artifactIds.push(artifact.id);
      session.artifactLinks = { ...(session.artifactLinks ?? {}), [path]: artifact.id };
    }

    session.status = "archived";
    session.savedNote = body.note;
    session.transcript = [
      ...session.transcript,
      {
        role: "system",
        who: "system",
        text: `${body.by} saved ${artifactIds.length} file${artifactIds.length > 1 ? "s" : ""} to Artifacts — session archived`,
        at: Date.now(),
      },
    ];
    store.upsertSession({ ...session });
    store.syncTaskState(session.id);
    return c.json({ artifactIds });
  });

  app.post("/api/artifacts/:id/continue", async (c) => {
    const sessionId = await engine.continueFrom(c.req.param("id"));
    return c.json({ sessionId });
  });

  /* ---------------- projects ---------------- */

  app.post("/api/projects", async (c) => {
    const body = ProjectBody.parse(await c.req.json());
    let id = slug(body.name);
    while (store.projects.some((p) => p.id === id)) id = `${id}-2`;
    const project = { id, name: body.name, description: body.description };
    store.projects = [...store.projects, project];
    store.emit({ type: "project", project });
    return c.json(project);
  });

  app.patch("/api/projects/:id", async (c) => {
    const patch = ProjectPatch.parse(await c.req.json());
    const p = store.projects.find((x) => x.id === c.req.param("id"));
    if (!p) return c.json({ error: "not found" }, 404);
    Object.assign(p, patch);
    store.emit({ type: "project", project: { ...p } });
    return c.json(p);
  });

  app.delete("/api/projects/:id", (c) => {
    const id = c.req.param("id");
    if (store.tasks.some((t) => t.projectId === id))
      return c.json({ error: "project not empty — move or settle its work first" }, 409);
    store.projects = store.projects.filter((p) => p.id !== id);
    store.emit({ type: "project_deleted", projectId: id });
    return c.json({ ok: true });
  });

  /* ---------------- tasks / agents / rules ---------------- */

  app.patch("/api/tasks/:id", async (c) => {
    const patch = TaskPatch.parse(await c.req.json());
    const t = store.tasks.find((x) => x.id === c.req.param("id"));
    if (!t) return c.json({ error: "not found" }, 404);
    if (patch.due === null) delete t.due;
    Object.assign(t, { ...patch, due: patch.due === null ? undefined : patch.due ?? t.due });
    store.upsertTask({ ...t });
    return c.json(t);
  });

  app.patch("/api/agents/:harness", async (c) => {
    const patch = AgentPatch.parse(await c.req.json());
    const a = store.agents.find((x) => x.harness === c.req.param("harness"));
    if (!a) return c.json({ error: "not found" }, 404);
    if (patch.role) a.role = patch.role;
    if (patch.model) a.model = patch.model;
    if (patch.apiKey) {
      a.connected = true;
      a.authKind = "api-key";
      a.apiKeyMasked = `sk-…${patch.apiKey.slice(-4)}`;
      // The key itself is forwarded to omnigent config, never stored here.
    }
    store.emit({ type: "agents", agents: [...store.agents] });
    return c.json(store.agents);
  });

  app.post("/api/rules", (c) => {
    store.rules = [
      ...store.rules,
      { id: store.allocRuleId(), ord: store.rules.length + 1, match: "keyword", harness: "claude-code" },
    ];
    store.emit({ type: "rules", rules: [...store.rules] });
    return c.json(store.rules);
  });

  app.patch("/api/rules/:id", async (c) => {
    const patch = RulePatch.parse(await c.req.json());
    const r = store.rules.find((x) => x.id === Number(c.req.param("id")));
    if (!r) return c.json({ error: "not found" }, 404);
    Object.assign(r, patch);
    store.emit({ type: "rules", rules: [...store.rules] });
    return c.json(store.rules);
  });

  app.delete("/api/rules/:id", (c) => {
    store.rules = store.rules.filter((x) => x.id !== Number(c.req.param("id")));
    store.emit({ type: "rules", rules: [...store.rules] });
    return c.json(store.rules);
  });

  return app;
}

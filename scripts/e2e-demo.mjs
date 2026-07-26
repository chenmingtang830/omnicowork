#!/usr/bin/env node
/**
 * E2E over the demo engine: boots the server, drives the full loop
 * (dispatch → files → reviewer → save → continue → fan-out) through the
 * public API, asserts every step. CI runs this on every PR.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = 4519;
const BASE = `http://localhost:${PORT}/api`;
const dir = mkdtempSync(join(tmpdir(), "oc-e2e-"));
const server = spawn("node", ["apps/server/dist/index.js", "--demo", `--port=${PORT}`, `--db=${join(dir, "e2e.db")}`], {
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const req = async (method, path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${await res.text()}`);
  return res.json();
};

let failed = false;
const check = (name, cond) => {
  console.log(`${cond ? "✓" : "✗"} ${name}`);
  if (!cond) failed = true;
};

try {
  await sleep(2500);

  const snap0 = await req("GET", "/snapshot");
  check("boot: snapshot has seeds", snap0.projects.length >= 2 && snap0.sessions.length >= 2);
  check(
    "boot: legacy data migrated to durable Workspaces",
    snap0.workspaces.length >= 2 && snap0.workItems.length >= 1
  );

  // Durable work-management loop: capture first, execution remains separate.
  const workspace = await req("POST", "/workspaces", {
    name: "e2e-workspace",
    description: "durable work model",
  });
  const sessionCountBeforeCapture = snap0.sessions.length;
  const workItem = await req("POST", "/work-items", {
    workspaceId: workspace.id,
    title: "Ship the M1 vertical slice",
    brief: "Preserve work through failure and a human decision.",
    kind: "coding",
    definitionOfDone: "Tests and a document outcome exist.",
  });
  const afterCapture = await req("GET", "/snapshot");
  check(
    "capture creates Work Item without Session",
    afterCapture.workItems.some((item) => item.id === workItem.id) &&
      afterCapture.sessions.length === sessionCountBeforeCapture
  );
  const attempt = await req("POST", `/work-items/${workItem.id}/attempts`, {
    harness: "codex",
    launch: false,
  });
  check("queued Attempt is durable before dispatch", attempt.status === "queued" && attempt.ordinal === 1);
  const gate = await req("POST", `/work-items/${workItem.id}/gates`, {
    attemptId: attempt.id,
    question: "Accept the compatibility migration?",
  });
  const resolved = await req("POST", `/gates/${gate.id}/resolve`, {
    resolution: "Yes, keep the legacy API for one release.",
    resolvedBy: "richard",
  });
  check(
    "Human Gate resolves into append-only Decision",
    resolved.gate.status === "resolved" && resolved.decision.gateId === gate.id
  );
  const outcome = await req("POST", "/outcomes", {
    workItemId: workItem.id,
    attemptId: attempt.id,
    kind: "document",
    title: "M1 migration note",
    uri: "docs/M1-IMPLEMENTATION-PLAN.md",
  });
  await req("PATCH", `/work-items/${workItem.id}`, { status: "done" });
  const durable = await req("GET", `/work-items/${workItem.id}`);
  check(
    "typed Outcome and accepted work remain linked",
    outcome.kind === "document" &&
      durable.outcomes.some((value) => value.id === outcome.id) &&
      durable.workItem.status === "done"
  );

  // Single-session loop
  const { sessionId } = await req("POST", "/sessions", {
    prompt: "Write a one-page competitive brief on agent features in Linear & Notion.",
    projectId: "acme-research",
    agent: "omnigent (auto)",
  });
  check("dispatch returns id", typeof sessionId === "number");
  await sleep(4000);
  let s = (await req("GET", "/snapshot")).sessions.find((x) => x.id === sessionId);
  check("worker produced 2 files", s.files.length === 2);
  check("routing recorded", s.transcript.some((m) => m.text.includes("routed by omnigent (auto)")));

  await req("POST", `/sessions/${sessionId}/reviewer`, {});
  await sleep(4500);
  s = (await req("GET", "/snapshot")).sessions.find((x) => x.id === sessionId);
  check("reviewer critiqued", s.transcript.some((m) => m.role === "reviewer"));
  check("worker revised brief", s.files.find((f) => f.path === "brief.md").content.includes("no adoption figures"));

  const { artifactIds } = await req("POST", `/sessions/${sessionId}/save`, {
    files: ["brief.md", "sources.csv"],
    note: "e2e save",
    by: "richard",
  });
  check("save produced 2 artifacts", artifactIds.length === 2);
  s = (await req("GET", "/snapshot")).sessions.find((x) => x.id === sessionId);
  check("session archived after save", s.status === "archived");

  const cont = await req("POST", `/artifacts/${artifactIds[0]}/continue`, {});
  const s2 = (await req("GET", "/snapshot")).sessions.find((x) => x.id === cont.sessionId);
  check("continue imports latest version", s2.files.length === 1 && s2.transcript[0].text.includes("imported"));

  // Fan-out
  const fan = await req("POST", "/sessions", {
    prompt: "Deep-dive both vendors and synthesize.",
    projectId: "acme-research",
    agent: "orchestrator (fan-out)",
  });
  await sleep(9000);
  const snap = await req("GET", "/snapshot");
  const children = snap.sessions.filter((x) => x.parentSessionId === fan.sessionId);
  const parent = snap.sessions.find((x) => x.id === fan.sessionId);
  check("fan-out spawned 2 children", children.length === 2);
  check("children produced files", children.every((c) => c.files.length === 1));
  check("parent synthesized brief", parent.files.some((f) => f.path === "brief.md"));
  check(
    "child tasks grouped under parent",
    snap.tasks.filter((t) => t.parentTaskId === `t-${fan.sessionId}`).length === 2
  );

  // Project CRUD
  const proj = await req("POST", "/projects", { name: "e2e-temp", description: "" });
  await req("PATCH", `/projects/${proj.id}`, { name: "e2e-renamed" });
  await req("DELETE", `/projects/${proj.id}`);
  check("project create/rename/delete", true);
} catch (e) {
  console.error("E2E error:", e.message);
  console.error(log.slice(-500));
  failed = true;
} finally {
  server.kill();
  rmSync(dir, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);

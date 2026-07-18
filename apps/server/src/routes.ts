import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  AgentPatch,
  DispatchBody,
  ProjectBody,
  ProjectPatch,
  RulePatch,
  SaveBody,
  SendBody,
  TaskPatch,
  type Artifact,
  type ArtifactKind,
} from "@omnicowork/core";
import type { Engine } from "./engine.js";
import { Store } from "./store.js";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "artifact";

function kindOf(path: string): ArtifactKind {
  if (path.endsWith(".md")) return "doc";
  if (path.endsWith(".csv")) return "dataset";
  return "file";
}

export function buildApp(store: Store, engine: Engine) {
  const app = new Hono();
  app.use("/api/*", cors());

  app.get("/health", (c) => c.json({ ok: true, engine: engine.name }));
  app.get("/api/snapshot", (c) => c.json(store.snapshot()));

  /* ---------------- sessions ---------------- */

  app.post("/api/sessions", async (c) => {
    const body = DispatchBody.parse(await c.req.json());
    const agent =
      body.agent === "omnigent (auto)" ? "auto" : body.agent === "orchestrator (fan-out)" ? "orchestrator" : body.agent;
    const sessionId = await engine.dispatch({ prompt: body.prompt, projectId: body.projectId, agent });
    return c.json({ sessionId });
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

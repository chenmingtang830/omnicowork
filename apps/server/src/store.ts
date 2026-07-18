/**
 * Workspace store: in-memory state + SQLite persistence + event bus.
 * Sessions are engine-owned but mirrored here (and persisted as JSON) so
 * restarts keep history. Every mutation broadcasts a ServerEvent.
 */
import Database from "better-sqlite3";
import { EventEmitter } from "node:events";
import type {
  AgentConfig,
  Artifact,
  Project,
  RoutingRule,
  ServerEvent,
  Session,
  Snapshot,
  Task,
} from "@omnicowork/core";
import {
  seedAgents,
  seedArtifacts,
  seedProjects,
  seedRules,
  seedSessions,
  seedTasks,
} from "./seeds.js";

export class Store {
  private db: Database.Database;
  readonly bus = new EventEmitter();
  engineName: "demo" | "omnigent";

  projects: Project[] = [];
  tasks: Task[] = [];
  artifacts: Artifact[] = [];
  sessions: Session[] = [];
  agents: AgentConfig[] = [];
  rules: RoutingRule[] = [];
  nextSessionId = 142;
  private nextRuleId = 4;

  constructor(dbPath: string, engineName: "demo" | "omnigent") {
    this.engineName = engineName;
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
    );
    this.load();
  }

  private load() {
    const row = this.db.prepare(`SELECT value FROM kv WHERE key='workspace'`).get() as
      | { value: string }
      | undefined;
    if (row) {
      const s = JSON.parse(row.value);
      Object.assign(this, {
        projects: s.projects,
        tasks: s.tasks,
        artifacts: s.artifacts,
        sessions: s.sessions,
        agents: s.agents,
        rules: s.rules,
        nextSessionId: s.nextSessionId,
        nextRuleId: s.nextRuleId ?? 100,
      });
    } else {
      this.projects = structuredClone(seedProjects);
      this.tasks = structuredClone(seedTasks);
      this.artifacts = structuredClone(seedArtifacts);
      this.sessions = structuredClone(seedSessions);
      this.agents = structuredClone(seedAgents);
      this.rules = structuredClone(seedRules);
      this.persist();
    }
  }

  persist() {
    const value = JSON.stringify({
      projects: this.projects,
      tasks: this.tasks,
      artifacts: this.artifacts,
      sessions: this.sessions,
      agents: this.agents,
      rules: this.rules,
      nextSessionId: this.nextSessionId,
      nextRuleId: this.nextRuleId,
    });
    this.db
      .prepare(`INSERT INTO kv(key,value) VALUES('workspace',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`)
      .run(value);
  }

  emit(ev: ServerEvent) {
    this.persist();
    this.bus.emit("event", ev);
  }

  snapshot(): Snapshot {
    return {
      engine: this.engineName,
      projects: this.projects,
      tasks: this.tasks,
      artifacts: this.artifacts,
      sessions: this.sessions,
      agents: this.agents,
      rules: this.rules,
    };
  }

  /* ----- helpers used by engines & routes ----- */

  session(id: number): Session | undefined {
    return this.sessions.find((s) => s.id === id);
  }
  taskBySession(id: number): Task | undefined {
    return this.tasks.find((t) => t.sessionId === id);
  }

  allocSessionId(): number {
    return this.nextSessionId++;
  }
  allocRuleId(): number {
    return this.nextRuleId++;
  }

  upsertSession(session: Session) {
    const i = this.sessions.findIndex((s) => s.id === session.id);
    if (i >= 0) this.sessions[i] = session;
    else this.sessions.unshift(session);
    this.emit({ type: "session", session });
  }

  upsertTask(task: Task) {
    const i = this.tasks.findIndex((t) => t.id === task.id);
    if (i >= 0) this.tasks[i] = task;
    else this.tasks.unshift(task);
    this.emit({ type: "task", task });
  }

  upsertArtifact(a: Artifact) {
    const i = this.artifacts.findIndex((x) => x.id === a.id);
    if (i >= 0) this.artifacts[i] = a;
    else this.artifacts.unshift(a);
    this.emit({ type: "artifact", artifact: a });
  }

  addMsg(sessionId: number, msg: Session["transcript"][number], status?: Session["status"]) {
    const s = this.session(sessionId);
    if (!s) return;
    s.transcript = [...s.transcript, msg];
    if (status) s.status = status;
    this.upsertSession({ ...s });
    if (status) this.syncTaskState(sessionId);
  }

  setFiles(sessionId: number, files: Session["files"], status?: Session["status"]) {
    const s = this.session(sessionId);
    if (!s) return;
    s.files = files;
    if (status) s.status = status;
    this.upsertSession({ ...s });
    if (status) this.syncTaskState(sessionId);
  }

  syncTaskState(sessionId: number) {
    const s = this.session(sessionId);
    const t = this.taskBySession(sessionId);
    if (!s || !t) return;
    const state = s.status === "archived" ? "settled" : s.status === "working" ? "in_progress" : "waiting";
    if (t.state !== state) this.upsertTask({ ...t, state });
  }
}

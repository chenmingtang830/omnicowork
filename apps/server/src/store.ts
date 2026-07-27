/**
 * Workspace store: in-memory state + SQLite persistence + event bus.
 * Sessions are engine-owned but mirrored here (and persisted as JSON) so
 * restarts keep history. Every mutation broadcasts a ServerEvent.
 */
import Database from "better-sqlite3";
import { EventEmitter } from "node:events";
import type {
  AgentConfig,
  AgentTeam,
  Artifact,
  Decision,
  ExecutionAttempt,
  HumanGate,
  Outcome,
  Project,
  RoutingRule,
  RunNode,
  ServerEvent,
  Session,
  Snapshot,
  Task,
  WorkItem,
  Workspace,
  WorkspacePack,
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
  workspaces: Workspace[] = [];
  workItems: WorkItem[] = [];
  attempts: ExecutionAttempt[] = [];
  runNodes: RunNode[] = [];
  gates: HumanGate[] = [];
  decisions: Decision[] = [];
  outcomes: Outcome[] = [];
  teams: AgentTeam[] = [];
  packs: WorkspacePack[] = [];
  agents: AgentConfig[] = [];
  rules: RoutingRule[] = [];
  nextSessionId = 142;
  private nextRuleId = 4;

  constructor(dbPath: string, engineName: "demo" | "omnigent") {
    this.engineName = engineName;
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
       CREATE TABLE IF NOT EXISTS schema_migrations (
         version INTEGER PRIMARY KEY,
         applied_at INTEGER NOT NULL
       );
       CREATE TABLE IF NOT EXISTS workspaces (
         id TEXT PRIMARY KEY,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS work_items (
         id TEXT PRIMARY KEY,
         workspace_id TEXT NOT NULL,
         data TEXT NOT NULL
       );
       CREATE INDEX IF NOT EXISTS work_items_workspace_idx ON work_items(workspace_id);
       CREATE TABLE IF NOT EXISTS execution_attempts (
         id TEXT PRIMARY KEY,
         work_item_id TEXT NOT NULL,
         ordinal INTEGER NOT NULL,
         data TEXT NOT NULL,
         UNIQUE(work_item_id, ordinal)
       );
       CREATE TABLE IF NOT EXISTS run_nodes (
         id TEXT PRIMARY KEY,
         attempt_id TEXT NOT NULL,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS human_gates (
         id TEXT PRIMARY KEY,
         work_item_id TEXT NOT NULL,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS decisions (
         id TEXT PRIMARY KEY,
         work_item_id TEXT NOT NULL,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS outcomes (
         id TEXT PRIMARY KEY,
         work_item_id TEXT NOT NULL,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS agent_teams (
         id TEXT PRIMARY KEY,
         data TEXT NOT NULL
       );
       CREATE TABLE IF NOT EXISTS workspace_packs (
         id TEXT PRIMARY KEY,
         data TEXT NOT NULL
       );`
    );
    this.load();
    this.loadWorkState();
  }

  close() {
    this.db.close();
  }

  private load() {
    const row = this.db.prepare(`SELECT value FROM kv WHERE key='workspace'`).get() as
      | { value: string }
      | undefined;
    if (row) {
      const s = JSON.parse(row.value);
      Object.assign(this, {
        projects: s.projects ?? [],
        tasks: s.tasks ?? [],
        artifacts: s.artifacts ?? [],
        sessions: s.sessions ?? [],
        agents: s.agents ?? [],
        rules: s.rules ?? [],
        nextSessionId: s.nextSessionId,
        nextRuleId: s.nextRuleId ?? 100,
      });
    } else if (this.engineName === "demo") {
      this.projects = structuredClone(seedProjects);
      this.tasks = structuredClone(seedTasks);
      this.artifacts = structuredClone(seedArtifacts);
      this.sessions = structuredClone(seedSessions);
      this.agents = structuredClone(seedAgents);
      this.rules = structuredClone(seedRules);
      this.persist();
    } else {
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
    this.persistWorkState();
  }

  private loadRows<T>(table: string): T[] {
    return (this.db.prepare(`SELECT data FROM ${table} ORDER BY rowid`).all() as { data: string }[]).map(
      (row) => JSON.parse(row.data) as T
    );
  }

  private loadWorkState() {
    this.workspaces = this.loadRows<Workspace>("workspaces");
    this.workItems = this.loadRows<WorkItem>("work_items");
    this.attempts = this.loadRows<ExecutionAttempt>("execution_attempts");
    this.runNodes = this.loadRows<RunNode>("run_nodes");
    this.gates = this.loadRows<HumanGate>("human_gates");
    this.decisions = this.loadRows<Decision>("decisions");
    this.outcomes = this.loadRows<Outcome>("outcomes");
    this.teams = this.loadRows<AgentTeam>("agent_teams");
    this.packs = this.loadRows<WorkspacePack>("workspace_packs");
    if (this.workspaces.length === 0 && this.projects.length > 0) this.migrateLegacyWorkState();
    this.removeDemoFixturesFromRealStore();
  }

  private removeDemoFixturesFromRealStore() {
    if (this.engineName !== "omnigent") return;
    const migration = this.db.prepare(`SELECT 1 FROM schema_migrations WHERE version = 3`).get();
    if (migration) return;
    const fixtureProjectIds = new Set(seedProjects.map((value) => value.id));
    const fixtureTaskIds = new Set(seedTasks.map((value) => value.id));
    const fixtureSessionIds = new Set(seedSessions.map((value) => value.id));
    const fixtureArtifactIds = new Set(seedArtifacts.map((value) => value.id));
    const onlyFixtures =
      this.projects.length > 0 &&
      this.projects.every((value) => fixtureProjectIds.has(value.id)) &&
      this.tasks.every((value) => fixtureTaskIds.has(value.id)) &&
      this.sessions.every((value) => fixtureSessionIds.has(value.id)) &&
      this.artifacts.every((value) => fixtureArtifactIds.has(value.id)) &&
      this.workspaces.every((value) => fixtureProjectIds.has(value.id)) &&
      this.workItems.every((value) => fixtureTaskIds.has(value.id));
    const appliedAt = Date.now();
    if (onlyFixtures) {
      this.projects = [];
      this.tasks = [];
      this.artifacts = [];
      this.sessions = [];
      this.workspaces = [];
      this.workItems = [];
      this.attempts = [];
      this.runNodes = [];
      this.gates = [];
      this.decisions = [];
      this.outcomes = [];
      this.agents = [];
      this.rules = [];
      this.persist();
    }
    this.db
      .prepare(`INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(3,?)`)
      .run(appliedAt);
  }

  private migrateLegacyWorkState() {
    const migration = this.db.prepare(`SELECT 1 FROM schema_migrations WHERE version = 2`).get();
    if (migration) return;
    const migratedAt = Date.now();
    const legacy = this.db.prepare(`SELECT value FROM kv WHERE key='workspace'`).get() as
      | { value: string }
      | undefined;
    if (legacy) {
      this.db
        .prepare(`INSERT OR IGNORE INTO kv(key,value) VALUES('workspace:v1-backup',?)`)
        .run(legacy.value);
    }

    this.workspaces = this.projects.map((project) => ({
      id: project.id,
      name: project.name,
      description: project.description,
      bindingStatus: "unbound",
      archived: project.archived,
      createdAt: migratedAt,
      updatedAt: migratedAt,
    }));

    const rootTasks = this.tasks.filter((task) => !task.parentTaskId);
    this.workItems = rootTasks.map((task) => {
      const session = this.session(task.sessionId);
      const done = task.state === "settled" && session?.status === "archived";
      return {
        id: task.id,
        workspaceId: task.projectId,
        title: task.title,
        brief: session?.transcript.find((msg) => msg.role === "you")?.text ?? "",
        kind: "general",
        status: done ? "done" : task.state === "in_progress" ? "in_progress" : "ready",
        priority: task.priority,
        labels: [...task.labels],
        legacySessionId: task.sessionId,
        createdAt: migratedAt,
        updatedAt: migratedAt,
        ...(done ? { completedAt: migratedAt } : {}),
      };
    });

    this.attempts = rootTasks.flatMap((task) => {
      const session = this.session(task.sessionId);
      if (!session) return [];
      return [
        {
          id: `attempt:${task.id}:1`,
          workItemId: task.id,
          ordinal: 1,
          provider: this.engineName,
          harness: session.harness,
          rootSessionId: session.id,
          teamSnapshot: {},
          packSnapshot: {},
          handoffSnapshot: {
            objective: session.transcript.find((msg) => msg.role === "you")?.text ?? task.title,
            constraints: [],
            acceptedDecisions: [],
            selectedSources: [],
            existingOutcomeIds: [],
          },
          status:
            session.status === "archived"
              ? "succeeded"
              : session.status === "working"
                ? "running"
                : "waiting",
          createdAt: migratedAt,
          startedAt: migratedAt,
          ...(session.status === "archived" ? { endedAt: migratedAt } : {}),
        } satisfies ExecutionAttempt,
      ];
    });

    const rootBySession = new Map(rootTasks.map((task) => [task.sessionId, task]));
    const rootForSession = (session: Session): Task | undefined => {
      let current: Session | undefined = session;
      while (current?.parentSessionId) current = this.session(current.parentSessionId);
      return current ? rootBySession.get(current.id) : undefined;
    };
    this.runNodes = this.sessions.flatMap((session) => {
      const root = rootForSession(session);
      if (!root) return [];
      return [
        {
          id: `run:${session.id}`,
          attemptId: `attempt:${root.id}:1`,
          sessionId: session.id,
          parentRunNodeId: session.parentSessionId ? `run:${session.parentSessionId}` : undefined,
          harness: session.harness,
          status:
            session.status === "archived"
              ? "succeeded"
              : session.status === "working"
                ? "running"
                : "waiting",
          title: session.title,
          lastEventAt: session.transcript.at(-1)?.at ?? migratedAt,
        } satisfies RunNode,
      ];
    });

    const workItemByProject = new Map<string, WorkItem[]>();
    for (const item of this.workItems) {
      workItemByProject.set(item.workspaceId, [...(workItemByProject.get(item.workspaceId) ?? []), item]);
    }
    this.outcomes = this.artifacts.flatMap((artifact) => {
      const sessionId = artifact.versions.at(-1)?.sessionId;
      const item =
        this.workItems.find((candidate) => candidate.legacySessionId === sessionId) ??
        workItemByProject.get(artifact.projectId)?.[0];
      if (!item) return [];
      const kind =
        artifact.kind === "doc"
          ? "document"
          : artifact.kind === "deck"
            ? "presentation"
            : artifact.kind;
      return [
        {
          id: `outcome:${artifact.id}`,
          workItemId: item.id,
          attemptId: this.attempts.find((attempt) => attempt.workItemId === item.id)?.id,
          kind,
          title: artifact.title,
          uri: `/artifacts/${artifact.id}`,
          metadata: {
            legacyArtifactId: artifact.id,
            latestVersion: artifact.versions.at(-1)?.n ?? 0,
          },
          createdAt: migratedAt,
        } satisfies Outcome,
      ];
    });

    this.persistWorkState();
    this.db
      .prepare(`INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(2,?)`)
      .run(migratedAt);
  }

  private persistWorkState() {
    const replace = (table: string, columns: string[], rows: unknown[][]) => {
      this.db.prepare(`DELETE FROM ${table}`).run();
      if (!rows.length) return;
      const values = columns.map(() => "?").join(",");
      const statement = this.db.prepare(
        `INSERT INTO ${table}(${columns.join(",")}) VALUES(${values})`
      );
      for (const row of rows) statement.run(...row);
    };
    this.db.transaction(() => {
      replace(
        "workspaces",
        ["id", "data"],
        this.workspaces.map((value) => [value.id, JSON.stringify(value)])
      );
      replace(
        "work_items",
        ["id", "workspace_id", "data"],
        this.workItems.map((value) => [value.id, value.workspaceId, JSON.stringify(value)])
      );
      replace(
        "execution_attempts",
        ["id", "work_item_id", "ordinal", "data"],
        this.attempts.map((value) => [
          value.id,
          value.workItemId,
          value.ordinal,
          JSON.stringify(value),
        ])
      );
      replace(
        "run_nodes",
        ["id", "attempt_id", "data"],
        this.runNodes.map((value) => [value.id, value.attemptId, JSON.stringify(value)])
      );
      replace(
        "human_gates",
        ["id", "work_item_id", "data"],
        this.gates.map((value) => [value.id, value.workItemId, JSON.stringify(value)])
      );
      replace(
        "decisions",
        ["id", "work_item_id", "data"],
        this.decisions.map((value) => [value.id, value.workItemId, JSON.stringify(value)])
      );
      replace(
        "outcomes",
        ["id", "work_item_id", "data"],
        this.outcomes.map((value) => [value.id, value.workItemId, JSON.stringify(value)])
      );
      replace(
        "agent_teams",
        ["id", "data"],
        this.teams.map((value) => [value.id, JSON.stringify(value)])
      );
      replace(
        "workspace_packs",
        ["id", "data"],
        this.packs.map((value) => [value.id, JSON.stringify(value)])
      );
    })();
  }

  emit(ev: ServerEvent) {
    this.persist();
    this.bus.emit("event", ev);
  }

  snapshot(): Snapshot {
    return {
      engine: this.engineName,
      workspaces: this.workspaces,
      workItems: this.workItems,
      attempts: this.attempts,
      runNodes: this.runNodes,
      gates: this.gates,
      decisions: this.decisions,
      outcomes: this.outcomes,
      teams: this.teams,
      packs: this.packs,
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
    const rootAttempt = this.attempts.find((attempt) => attempt.rootSessionId === session.id);
    const parentNode = session.parentSessionId
      ? this.runNodes.find((node) => node.sessionId === session.parentSessionId)
      : undefined;
    const attemptId = rootAttempt?.id ?? parentNode?.attemptId;
    if (attemptId) {
      const existing = this.runNodes.find((node) => node.sessionId === session.id);
      this.upsertRunNode({
        id: existing?.id ?? `run:${session.id}`,
        attemptId,
        sessionId: session.id,
        providerSessionId: session.providerSessionId ?? existing?.providerSessionId,
        parentRunNodeId: parentNode?.id,
        harness: session.harness,
        model: existing?.model,
        role: existing?.role,
        status:
          session.status === "archived"
            ? "succeeded"
            : session.status === "working"
              ? "running"
              : "waiting",
        title: session.title,
        lastEventAt: session.transcript.at(-1)?.at ?? Date.now(),
      });
    }
    this.emit({ type: "session", session });
  }

  upsertTask(task: Task) {
    const i = this.tasks.findIndex((t) => t.id === task.id);
    if (i >= 0) this.tasks[i] = task;
    else this.tasks.unshift(task);
    this.emit({ type: "task", task });
  }

  upsertWorkspace(workspace: Workspace) {
    const i = this.workspaces.findIndex((value) => value.id === workspace.id);
    if (i >= 0) this.workspaces[i] = workspace;
    else this.workspaces.push(workspace);
    this.emit({ type: "workspace", workspace });
  }

  upsertWorkItem(workItem: WorkItem) {
    const i = this.workItems.findIndex((value) => value.id === workItem.id);
    if (i >= 0) this.workItems[i] = workItem;
    else this.workItems.unshift(workItem);
    this.emit({ type: "work_item", workItem });
  }

  upsertAttempt(attempt: ExecutionAttempt) {
    const i = this.attempts.findIndex((value) => value.id === attempt.id);
    if (i >= 0) this.attempts[i] = attempt;
    else this.attempts.unshift(attempt);
    this.emit({ type: "attempt", attempt });
  }

  upsertRunNode(runNode: RunNode) {
    const i = this.runNodes.findIndex((value) => value.id === runNode.id);
    if (i >= 0) this.runNodes[i] = runNode;
    else this.runNodes.unshift(runNode);
    this.emit({ type: "run_node", runNode });
  }

  upsertGate(gate: HumanGate) {
    const i = this.gates.findIndex((value) => value.id === gate.id);
    if (i >= 0) this.gates[i] = gate;
    else this.gates.unshift(gate);
    this.emit({ type: "gate", gate });
  }

  upsertDecision(decision: Decision) {
    const i = this.decisions.findIndex((value) => value.id === decision.id);
    if (i >= 0) this.decisions[i] = decision;
    else this.decisions.unshift(decision);
    this.emit({ type: "decision", decision });
  }

  upsertOutcome(outcome: Outcome) {
    const i = this.outcomes.findIndex((value) => value.id === outcome.id);
    if (i >= 0) this.outcomes[i] = outcome;
    else this.outcomes.unshift(outcome);
    this.emit({ type: "outcome", outcome });
  }

  upsertTeam(team: AgentTeam) {
    const i = this.teams.findIndex((value) => value.id === team.id);
    if (i >= 0) this.teams[i] = team;
    else this.teams.unshift(team);
    this.emit({ type: "team", team });
  }

  upsertPack(pack: WorkspacePack) {
    const i = this.packs.findIndex((value) => value.id === pack.id);
    if (i >= 0) this.packs[i] = pack;
    else this.packs.unshift(pack);
    this.emit({ type: "pack", pack });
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

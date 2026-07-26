/**
 * @omnicowork/core — shared domain types, zod schemas, and the tiny
 * client SDK used by web and CLI. Normative source: docs/SPEC.md §3.
 */
import { z } from "zod";

/* ------------------------------ domain ------------------------------ */

export const HARNESSES = ["claude-code", "codex", "pi"] as const;
export type Harness = (typeof HARNESSES)[number];
export const AUTO_AGENT = "omnigent (auto)";
export const ORCHESTRATOR_AGENT = "orchestrator (fan-out)";

export type MsgRole = "you" | "teammate" | "worker" | "reviewer" | "system";
export interface TranscriptMsg {
  role: MsgRole;
  who: string;
  text: string;
  at: number;
}

export type SessionStatus = "working" | "waiting" | "archived";
export interface SessionFile {
  path: string; // relative inside artifacts/
  content: string;
}
export interface Session {
  id: number;
  providerSessionId?: string;
  title: string;
  projectId: string;
  harness: Harness;
  status: SessionStatus;
  transcript: TranscriptMsg[];
  files: SessionFile[];
  parentSessionId?: number;
  artifactLinks?: Record<string, string>; // file path -> artifact id (set on save / continue)
  savedNote?: string;
  participants: string[];
}

export type ArtifactKind = "doc" | "dataset" | "deck" | "file";
export interface ArtifactVersion {
  n: number;
  content: string;
  note: string;
  sessionId: number;
  savedBy: string;
  savedAt: number;
}
export interface Artifact {
  id: string;
  title: string;
  projectId: string;
  kind: ArtifactKind;
  versions: ArtifactVersion[];
}

export type TaskState = "in_progress" | "waiting" | "settled";
export const PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const LABELS = ["research", "analysis", "internal", "external"];
export const DUE_PRESETS = ["today", "tomorrow", "next week"];

export interface Task {
  id: string;
  sessionId: number;
  parentTaskId?: string;
  projectId: string;
  title: string;
  harness: Harness;
  state: TaskState;
  assignee: string;
  priority: Priority;
  labels: string[];
  due?: string;
  startedAgo: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  archived?: boolean;
}

export const WORK_ITEM_KINDS = ["coding", "research", "writing", "operations", "general"] as const;
export type WorkItemKind = (typeof WORK_ITEM_KINDS)[number];
export const WORK_ITEM_STATUSES = [
  "inbox",
  "ready",
  "in_progress",
  "blocked",
  "done",
  "cancelled",
] as const;
export type WorkItemStatus = (typeof WORK_ITEM_STATUSES)[number];
export const BINDING_STATUSES = ["unbound", "binding", "bound", "error"] as const;
export type BindingStatus = (typeof BINDING_STATUSES)[number];
export const ATTEMPT_STATUSES = ["queued", "running", "waiting", "succeeded", "failed", "stopped"] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];
export const OUTCOME_KINDS = [
  "file",
  "directory",
  "git_branch",
  "commit",
  "pull_request",
  "test",
  "document",
  "spreadsheet",
  "presentation",
  "dataset",
  "url",
  "text",
] as const;
export type OutcomeKind = (typeof OUTCOME_KINDS)[number];

export interface Workspace {
  id: string;
  name: string;
  description: string;
  runtimeWorkspace?: string;
  omnigentHostId?: string;
  omnigentProjectId?: string;
  bindingStatus: BindingStatus;
  defaultTeamId?: string;
  defaultPackId?: string;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkItem {
  id: string;
  workspaceId: string;
  title: string;
  brief: string;
  kind: WorkItemKind;
  status: WorkItemStatus;
  priority: Priority;
  labels: string[];
  dueAt?: number;
  definitionOfDone?: string;
  selectedTeamId?: string;
  selectedPackId?: string;
  legacySessionId?: number;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface HandoffSnapshot {
  objective: string;
  definitionOfDone?: string;
  constraints: string[];
  acceptedDecisions: string[];
  priorAttemptSummary?: string;
  selectedSources: string[];
  existingOutcomeIds: string[];
}

export interface ExecutionAttempt {
  id: string;
  workItemId: string;
  ordinal: number;
  provider: "demo" | "omnigent";
  harness: string;
  rootSessionId?: number;
  teamSnapshot: Record<string, unknown>;
  packSnapshot: Record<string, unknown>;
  handoffSnapshot: HandoffSnapshot;
  status: AttemptStatus;
  waitingReason?: string;
  errorSummary?: string;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
}

export interface RunNode {
  id: string;
  attemptId: string;
  sessionId: number;
  providerSessionId?: string;
  parentRunNodeId?: string;
  harness: string;
  model?: string;
  role?: string;
  status: AttemptStatus;
  title?: string;
  lastEventAt: number;
}

export interface HumanGate {
  id: string;
  workItemId: string;
  attemptId?: string;
  providerGateId?: string;
  providerSessionId?: string;
  providerPayload?: Record<string, unknown>;
  question: string;
  options: string[];
  status: "open" | "resolved" | "dismissed";
  createdAt: number;
  resolvedAt?: number;
}

export interface Decision {
  id: string;
  workItemId: string;
  gateId?: string;
  resolution: string;
  resolvedBy: string;
  createdAt: number;
}

export interface Outcome {
  id: string;
  workItemId: string;
  attemptId?: string;
  kind: OutcomeKind;
  title: string;
  uri?: string;
  summary?: string;
  metadata: Record<string, unknown>;
  createdAt: number;
}

export interface TeamMember {
  role: string;
  harnessRef: string;
  modelRef?: string;
  instructions?: string;
  required: boolean;
}

export interface AgentTeam {
  id: string;
  workspaceId?: string;
  name: string;
  members: TeamMember[];
  createdAt: number;
  updatedAt: number;
}

export interface CapabilityRef {
  provider: "omnigent";
  kind: "mcp" | "skill" | "plugin";
  externalId: string;
  enabled: boolean;
  configOverrides?: Record<string, unknown>;
}

export interface WorkspacePack {
  id: string;
  name: string;
  version: number;
  teamRef?: string;
  capabilityRefs: CapabilityRef[];
  policyRefs: string[];
  deploymentRef?: string;
  source?: string;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspacePackDocument {
  schemaVersion: 1;
  pack: Omit<WorkspacePack, "id" | "createdAt" | "updatedAt">;
}

export type AgentRole = "worker" | "reviewer";
export interface AgentConfig {
  harness: Harness;
  role: AgentRole;
  connected: boolean;
  authKind: "subscription" | "api-key" | "none";
  apiKeyMasked?: string;
  model: string;
  models: string[];
}

export interface RoutingRule {
  id: number;
  ord: number;
  match: string;
  harness: Harness;
}

/** Full workspace snapshot pushed on connect and after mutations. */
export interface Snapshot {
  engine: "demo" | "omnigent";
  workspaces: Workspace[];
  workItems: WorkItem[];
  attempts: ExecutionAttempt[];
  runNodes: RunNode[];
  gates: HumanGate[];
  decisions: Decision[];
  outcomes: Outcome[];
  teams: AgentTeam[];
  packs: WorkspacePack[];
  projects: Project[];
  tasks: Task[];
  artifacts: Artifact[];
  sessions: Session[];
  agents: AgentConfig[];
  rules: RoutingRule[];
}

/* ------------------------------ events ------------------------------ */

export type ServerEvent =
  | { type: "snapshot"; snapshot: Snapshot }
  | { type: "workspace"; workspace: Workspace }
  | { type: "workspace_deleted"; workspaceId: string }
  | { type: "work_item"; workItem: WorkItem }
  | { type: "work_item_deleted"; workItemId: string }
  | { type: "attempt"; attempt: ExecutionAttempt }
  | { type: "run_node"; runNode: RunNode }
  | { type: "gate"; gate: HumanGate }
  | { type: "decision"; decision: Decision }
  | { type: "outcome"; outcome: Outcome }
  | { type: "outcome_deleted"; outcomeId: string }
  | { type: "team"; team: AgentTeam }
  | { type: "team_deleted"; teamId: string }
  | { type: "pack"; pack: WorkspacePack }
  | { type: "pack_deleted"; packId: string }
  | { type: "session"; session: Session }
  | { type: "task"; task: Task }
  | { type: "project"; project: Project }
  | { type: "project_deleted"; projectId: string }
  | { type: "artifact"; artifact: Artifact }
  | { type: "rules"; rules: RoutingRule[] }
  | { type: "agents"; agents: AgentConfig[] };

/* ------------------------------ API zod ------------------------------ */

export const DispatchBody = z.object({
  prompt: z.string().min(1),
  projectId: z.string().min(1),
  agent: z.string().min(1), // harness | "auto" | "orchestrator"
});
export type DispatchBody = z.infer<typeof DispatchBody>;

export const SendBody = z.object({
  text: z.string().min(1),
  who: z.string().default("richard"),
  role: z.enum(["you", "teammate"]).default("you"),
});
export const SaveBody = z.object({
  files: z.array(z.string()).min(1),
  note: z.string().default("Saved from session."),
  by: z.string().default("richard"),
});
export const ProjectBody = z.object({
  name: z.string().min(1),
  description: z.string().default(""),
});
export const ProjectPatch = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  archived: z.boolean().optional(),
});
export const WorkspaceBody = z.object({
  name: z.string().trim().min(1),
  description: z.string().default(""),
  runtimeWorkspace: z.string().trim().min(1).optional(),
  omnigentHostId: z.string().trim().min(1).optional(),
  omnigentProjectId: z.string().trim().min(1).optional(),
});
export const WorkspacePatch = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  runtimeWorkspace: z.string().trim().min(1).nullable().optional(),
  omnigentHostId: z.string().trim().min(1).nullable().optional(),
  omnigentProjectId: z.string().trim().min(1).nullable().optional(),
  bindingStatus: z.enum(BINDING_STATUSES).optional(),
  defaultTeamId: z.string().nullable().optional(),
  defaultPackId: z.string().nullable().optional(),
  archived: z.boolean().optional(),
});
export const WorkspaceBindBody = z.object({
  omnigentProjectId: z.string().trim().min(1).optional(),
});
export const WorkItemBody = z.object({
  workspaceId: z.string().min(1),
  title: z.string().trim().min(1),
  brief: z.string().default(""),
  kind: z.enum(WORK_ITEM_KINDS).default("general"),
  status: z.enum(WORK_ITEM_STATUSES).default("inbox"),
  priority: z.enum(PRIORITIES).default("none"),
  labels: z.array(z.string()).default([]),
  dueAt: z.number().int().positive().optional(),
  definitionOfDone: z.string().optional(),
  selectedTeamId: z.string().optional(),
  selectedPackId: z.string().optional(),
});
export const WorkItemPatch = WorkItemBody.omit({ workspaceId: true }).partial().extend({
  workspaceId: z.string().min(1).optional(),
  dueAt: z.number().int().positive().nullable().optional(),
  definitionOfDone: z.string().nullable().optional(),
  selectedTeamId: z.string().nullable().optional(),
  selectedPackId: z.string().nullable().optional(),
});
export const AttemptBody = z.object({
  harness: z.string().min(1).default("claude-code"),
  launch: z.boolean().default(true),
  constraints: z.array(z.string()).default([]),
  selectedSources: z.array(z.string()).default([]),
  priorAttemptSummary: z.string().optional(),
  teamSnapshot: z.record(z.unknown()).default({}),
  packSnapshot: z.record(z.unknown()).default({}),
});
export const AttemptSteerBody = z.object({
  text: z.string().trim().min(1),
});
export const GateBody = z.object({
  attemptId: z.string().optional(),
  question: z.string().trim().min(1),
  options: z.array(z.string()).default([]),
});
export const GateResolutionBody = z.object({
  resolution: z.string().trim().min(1),
  resolvedBy: z.string().trim().min(1).default("richard"),
});
export const OutcomeBody = z.object({
  workItemId: z.string().min(1),
  attemptId: z.string().optional(),
  kind: z.enum(OUTCOME_KINDS),
  title: z.string().trim().min(1),
  uri: z.string().optional(),
  summary: z.string().optional(),
  metadata: z.record(z.unknown()).default({}),
});
export const OutcomePatch = OutcomeBody.omit({ workItemId: true }).partial().extend({
  attemptId: z.string().nullable().optional(),
  uri: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
});
const TeamMemberBody = z.object({
  role: z.string().trim().min(1),
  harnessRef: z.string().trim().min(1),
  modelRef: z.string().optional(),
  instructions: z.string().optional(),
  required: z.boolean().default(true),
});
export const TeamBody = z.object({
  workspaceId: z.string().optional(),
  name: z.string().trim().min(1),
  members: z.array(TeamMemberBody).default([]),
});
export const TeamPatch = TeamBody.partial().extend({
  workspaceId: z.string().nullable().optional(),
});
const CapabilityRefBody = z.object({
  provider: z.literal("omnigent"),
  kind: z.enum(["mcp", "skill", "plugin"]),
  externalId: z.string().trim().min(1),
  enabled: z.boolean().default(true),
  configOverrides: z.record(z.unknown()).optional(),
});
export const PackBody = z.object({
  name: z.string().trim().min(1),
  version: z.number().int().positive().default(1),
  teamRef: z.string().optional(),
  capabilityRefs: z.array(CapabilityRefBody).default([]),
  policyRefs: z.array(z.string()).default([]),
  deploymentRef: z.string().optional(),
  source: z.string().optional(),
});
export const PackPatch = PackBody.partial().extend({
  teamRef: z.string().nullable().optional(),
  deploymentRef: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
});
export const TaskPatch = z.object({
  assignee: z.string().optional(),
  priority: z.enum(PRIORITIES).optional(),
  labels: z.array(z.string()).optional(),
  due: z.string().nullable().optional(),
  projectId: z.string().optional(),
});
export const RulePatch = z.object({
  match: z.string().optional(),
  harness: z.enum(HARNESSES).optional(),
  ord: z.number().optional(),
});
export const AgentPatch = z.object({
  role: z.enum(["worker", "reviewer"]).optional(),
  model: z.string().optional(),
  apiKey: z.string().optional(),
});

/* ------------------------------ client SDK ------------------------------ */

export interface ClientOpts {
  baseUrl: string; // e.g. http://localhost:4400
  fetchImpl?: typeof fetch;
}

export class OmniCoworkClient {
  private base: string;
  private f: typeof fetch;
  constructor(opts: ClientOpts) {
    this.base = opts.baseUrl.replace(/\/$/, "");
    // Bind: assigning bare `fetch` and calling it as a method throws
    // "Illegal invocation" in browsers.
    this.f = opts.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  }
  private async req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.f(`${this.base}/api${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${await res.text()}`);
    return (await res.json()) as T;
  }
  snapshot() {
    return this.req<Snapshot>("GET", "/snapshot");
  }
  dispatch(body: DispatchBody) {
    return this.req<{ sessionId: number }>("POST", "/sessions", body);
  }
  send(sessionId: number, text: string, role: "you" | "teammate" = "you", who = "richard") {
    return this.req<{ ok: true }>("POST", `/sessions/${sessionId}/messages`, { text, role, who });
  }
  askReviewer(sessionId: number) {
    return this.req<{ ok: true }>("POST", `/sessions/${sessionId}/reviewer`, {});
  }
  stop(sessionId: number) {
    return this.req<{ ok: true }>("POST", `/sessions/${sessionId}/stop`, {});
  }
  save(sessionId: number, files: string[], note?: string) {
    return this.req<{ artifactIds: string[] }>("POST", `/sessions/${sessionId}/save`, {
      files,
      note: note ?? "Saved from session.",
      by: "richard",
    });
  }
  continueArtifact(artifactId: string) {
    return this.req<{ sessionId: number }>("POST", `/artifacts/${encodeURIComponent(artifactId)}/continue`, {});
  }
  createProject(name: string, description = "") {
    return this.req<Project>("POST", "/projects", { name, description });
  }
  createWorkspace(body: z.input<typeof WorkspaceBody>) {
    return this.req<Workspace>("POST", "/workspaces", body);
  }
  patchWorkspace(id: string, patch: z.infer<typeof WorkspacePatch>) {
    return this.req<Workspace>("PATCH", `/workspaces/${encodeURIComponent(id)}`, patch);
  }
  bindWorkspace(id: string, omnigentProjectId?: string) {
    return this.req<Workspace>("POST", `/workspaces/${encodeURIComponent(id)}/bind`, {
      omnigentProjectId,
    });
  }
  deleteWorkspace(id: string) {
    return this.req<{ ok: true }>("DELETE", `/workspaces/${encodeURIComponent(id)}`);
  }
  createWorkItem(body: z.input<typeof WorkItemBody>) {
    return this.req<WorkItem>("POST", "/work-items", body);
  }
  patchWorkItem(id: string, patch: z.infer<typeof WorkItemPatch>) {
    return this.req<WorkItem>("PATCH", `/work-items/${encodeURIComponent(id)}`, patch);
  }
  deleteWorkItem(id: string) {
    return this.req<{ ok: true }>("DELETE", `/work-items/${encodeURIComponent(id)}`);
  }
  createAttempt(workItemId: string, body: z.input<typeof AttemptBody>) {
    return this.req<ExecutionAttempt>("POST", `/work-items/${encodeURIComponent(workItemId)}/attempts`, body);
  }
  getAttempt(attemptId: string) {
    return this.req<{ attempt: ExecutionAttempt; runNodes: RunNode[] }>(
      "GET",
      `/attempts/${encodeURIComponent(attemptId)}`
    );
  }
  retryAttempt(attemptId: string, body: z.input<typeof AttemptBody>) {
    return this.req<ExecutionAttempt>("POST", `/attempts/${encodeURIComponent(attemptId)}/retry`, body);
  }
  steerAttempt(attemptId: string, text: string) {
    return this.req<ExecutionAttempt>("POST", `/attempts/${encodeURIComponent(attemptId)}/steer`, {
      text,
    });
  }
  stopAttempt(attemptId: string) {
    return this.req<ExecutionAttempt>("POST", `/attempts/${encodeURIComponent(attemptId)}/stop`, {});
  }
  createGate(workItemId: string, body: z.input<typeof GateBody>) {
    return this.req<HumanGate>("POST", `/work-items/${encodeURIComponent(workItemId)}/gates`, body);
  }
  resolveGate(gateId: string, body: z.infer<typeof GateResolutionBody>) {
    return this.req<{ gate: HumanGate; decision: Decision }>(
      "POST",
      `/gates/${encodeURIComponent(gateId)}/resolve`,
      body
    );
  }
  createOutcome(body: z.input<typeof OutcomeBody>) {
    return this.req<Outcome>("POST", "/outcomes", body);
  }
  patchOutcome(id: string, patch: z.infer<typeof OutcomePatch>) {
    return this.req<Outcome>("PATCH", `/outcomes/${encodeURIComponent(id)}`, patch);
  }
  deleteOutcome(id: string) {
    return this.req<{ ok: true }>("DELETE", `/outcomes/${encodeURIComponent(id)}`);
  }
  createTeam(body: z.input<typeof TeamBody>) {
    return this.req<AgentTeam>("POST", "/teams", body);
  }
  patchTeam(id: string, patch: z.infer<typeof TeamPatch>) {
    return this.req<AgentTeam>("PATCH", `/teams/${encodeURIComponent(id)}`, patch);
  }
  deleteTeam(id: string) {
    return this.req<{ ok: true }>("DELETE", `/teams/${encodeURIComponent(id)}`);
  }
  createPack(body: z.input<typeof PackBody>) {
    return this.req<WorkspacePack>("POST", "/packs", body);
  }
  importPack(document: WorkspacePackDocument) {
    return this.req<WorkspacePack>("POST", "/packs/import", document);
  }
  exportPack(id: string) {
    return this.req<WorkspacePackDocument>("GET", `/packs/${encodeURIComponent(id)}/export`);
  }
  patchPack(id: string, patch: z.infer<typeof PackPatch>) {
    return this.req<WorkspacePack>("PATCH", `/packs/${encodeURIComponent(id)}`, patch);
  }
  deletePack(id: string) {
    return this.req<{ ok: true }>("DELETE", `/packs/${encodeURIComponent(id)}`);
  }
  patchProject(id: string, patch: z.infer<typeof ProjectPatch>) {
    return this.req<Project>("PATCH", `/projects/${encodeURIComponent(id)}`, patch);
  }
  deleteProject(id: string) {
    return this.req<{ ok: true }>("DELETE", `/projects/${encodeURIComponent(id)}`);
  }
  patchTask(id: string, patch: z.infer<typeof TaskPatch>) {
    return this.req<Task>("PATCH", `/tasks/${encodeURIComponent(id)}`, patch);
  }
  patchAgent(harness: Harness, patch: z.infer<typeof AgentPatch>) {
    return this.req<AgentConfig[]>("PATCH", `/agents/${harness}`, patch);
  }
  addRule() {
    return this.req<RoutingRule[]>("POST", "/rules", {});
  }
  patchRule(id: number, patch: z.infer<typeof RulePatch>) {
    return this.req<RoutingRule[]>("PATCH", `/rules/${id}`, patch);
  }
  deleteRule(id: number) {
    return this.req<RoutingRule[]>("DELETE", `/rules/${id}`);
  }
  wsUrl(): string {
    return this.base.replace(/^http/, "ws") + "/api/ws";
  }
}

/* --------------------------- demo content --------------------------- */

export const BRIEF_PROMPT =
  "Write a one-page competitive brief on agent features in Linear & Notion.";

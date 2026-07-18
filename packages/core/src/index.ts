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

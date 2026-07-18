/**
 * OmniCowork prototype domain model — chat-first, per docs/POSITIONING.md.
 *
 * Two objects, one action: Session (live; the conversation IS the
 * workspace, artifact evolves in a side panel) and Artifact (settled;
 * dumb version snapshots created only by "Complete & save to Artifacts").
 * No review objects, no approval gates, no diffs — red lines.
 */

export type Harness = "claude-code" | "codex" | "pi";
export const HARNESSES: Harness[] = ["claude-code", "codex", "pi"];
export const AUTO_AGENT = "omnigent (auto)";

export interface Block {
  kind: "h" | "p";
  text: string;
}

export type MsgRole = "you" | "teammate" | "worker" | "reviewer" | "system";
export interface TranscriptMsg {
  role: MsgRole;
  /** display name: "richard", "sarah", harness name, "reviewer · pi" */
  who: string;
  text: string;
}

export type SessionStatus = "working" | "waiting" | "archived";
export interface Session {
  id: number;
  title: string;
  projectId: string;
  harness: Harness;
  status: SessionStatus;
  transcript: TranscriptMsg[];
  /** live working artifact shown in the side panel; null until the worker produces one */
  panel: Block[] | null;
  /** set when this session was opened from an existing artifact */
  artifactId?: string;
  /** set when archived via save */
  savedVersion?: number;
}

export type ArtifactKind = "doc" | "dataset" | "deck";
export interface ArtifactVersion {
  n: number;
  blocks: Block[];
  note: string;
  sessionId: number;
  by: string;
}
export interface Artifact {
  id: string;
  title: string;
  projectId: string;
  kind: ArtifactKind;
  versions: ArtifactVersion[];
}

export type TaskState = "in_progress" | "waiting" | "settled";
export type Priority = "none" | "low" | "medium" | "high" | "urgent";
export const PRIORITIES: Priority[] = ["none", "low", "medium", "high", "urgent"];
export const LABELS = ["research", "analysis", "internal", "external"];
export const DUE_PRESETS = ["today", "tomorrow", "next week"];

export interface Task {
  id: string;
  title: string;
  projectId: string;
  harness: Harness;
  state: TaskState;
  sessionId: number;
  startedAgo: string;
  assignee: string;
  priority: Priority;
  labels: string[];
  due?: string;
}

export interface Project {
  id: string;
  name: string;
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
  match: string;
  harness: Harness;
}

export const BRIEF_PROMPT =
  "Write a one-page competitive brief on agent features in Linear & Notion.";

/* ---------------------- canned brief content ---------------------- */

export const BRIEF_TITLE = "Competitive brief: agent features in Linear & Notion";

export const BRIEF_V1: Block[] = [
  { kind: "h", text: "Integration models" },
  {
    kind: "p",
    text: "Notion treats external agents as workspace members: @-mention them in a page, or hand a database task off directly. Linear keeps the human as primary assignee and adds the agent as a contributor, so accountability never transfers to automation.",
  },
  {
    kind: "p",
    text: "Community reporting suggests agent-assigned issues in Linear grew 62% quarter over quarter. Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.",
  },
];

export const BRIEF_V2: Block[] = [
  { kind: "h", text: "Integration models" },
  {
    kind: "p",
    text: "Notion treats external agents as workspace members: @-mention them in a page, or hand a database task off directly. Linear keeps the human as primary assignee and adds the agent as a contributor, so accountability never transfers to automation.",
  },
  {
    kind: "p",
    text: "Linear has published no adoption figures; the widely-quoted “62% QoQ” claim traces to an unsourced forum post, so it is omitted here. Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.",
  },
];

export const REVIEWER_CRITIQUE =
  "Two issues: (1) the 62% QoQ figure has no primary source — I traced it to an unsourced forum post; cut it or say the data doesn't exist. (2) The thesis lands well, but state explicitly that neither vendor exposes runtime cost. Otherwise solid.";

/* ------------------------------ seeds ------------------------------ */

export const SEED_PROJECTS: Project[] = [
  { id: "acme-research", name: "acme-research" },
  { id: "growth-plan", name: "growth-plan" },
];

export const SEED_SESSIONS: Session[] = [
  {
    id: 140,
    title: "Weekly metrics digest",
    projectId: "acme-research",
    harness: "codex",
    status: "waiting",
    panel: [
      { kind: "h", text: "Highlights" },
      {
        kind: "p",
        text: "Activation held at 41% while weekly retention ticked up a point. The digest aggregates the product dashboards; nothing was hand-computed this week.",
      },
    ],
    transcript: [
      { role: "you", who: "richard", text: "Compile the weekly metrics digest." },
      { role: "worker", who: "codex", text: "Digest is in the panel — all numbers quoted from the dashboards." },
    ],
  },
  {
    id: 141,
    title: "Q3 pricing sensitivity analysis",
    projectId: "acme-research",
    harness: "pi",
    status: "working",
    panel: null,
    transcript: [{ role: "you", who: "richard", text: "Run the Q3 pricing sensitivity analysis." }],
  },
];

export const SEED_ARTIFACTS: Artifact[] = [
  {
    id: "onboarding-refresh",
    title: "Onboarding doc refresh",
    projectId: "acme-research",
    kind: "doc",
    versions: [
      {
        n: 1,
        blocks: [
          { kind: "h", text: "Overview" },
          { kind: "p", text: "First pass at the onboarding guide." },
        ],
        note: "Initial version.",
        sessionId: 118,
        by: "richard",
      },
      {
        n: 2,
        blocks: [
          { kind: "h", text: "Overview" },
          { kind: "p", text: "Tightened setup steps; split prerequisites into their own section." },
        ],
        note: "Tightened setup steps after sarah's comments.",
        sessionId: 120,
        by: "richard",
      },
    ],
  },
  {
    id: "pricing-dataset",
    title: "Pricing sensitivity dataset",
    projectId: "acme-research",
    kind: "dataset",
    versions: [
      {
        n: 1,
        blocks: [
          { kind: "h", text: "Coverage" },
          { kind: "p", text: "Cohort-level price/response table backing the Q3 analysis. 4,200 rows." },
        ],
        note: "Initial extraction from billing exports.",
        sessionId: 131,
        by: "richard",
      },
    ],
  },
];

export const SEED_TASKS: Task[] = [
  {
    id: "t-metrics",
    title: "Weekly metrics digest",
    projectId: "acme-research",
    harness: "codex",
    state: "waiting",
    sessionId: 140,
    startedAgo: "1h",
    assignee: "richard",
    priority: "medium",
    labels: ["internal"],
    due: "today",
  },
  {
    id: "t-pricing",
    title: "Q3 pricing sensitivity analysis",
    projectId: "acme-research",
    harness: "pi",
    state: "in_progress",
    sessionId: 141,
    startedAgo: "12m",
    assignee: "unassigned",
    priority: "high",
    labels: ["analysis"],
  },
  {
    id: "t-onboarding",
    title: "Onboarding doc refresh",
    projectId: "acme-research",
    harness: "claude-code",
    state: "settled",
    sessionId: 120,
    startedAgo: "6d",
    assignee: "richard",
    priority: "none",
    labels: ["internal"],
  },
];

export const SEED_AGENTS: AgentConfig[] = [
  {
    harness: "claude-code",
    role: "worker",
    connected: true,
    authKind: "subscription",
    model: "opus-4.8",
    models: ["opus-4.8", "sonnet-5", "haiku-4.5"],
  },
  {
    harness: "codex",
    role: "worker",
    connected: true,
    authKind: "api-key",
    apiKeyMasked: "sk-…4Qx2",
    model: "gpt-5.3-codex",
    models: ["gpt-5.3-codex", "gpt-5.3-mini"],
  },
  {
    harness: "pi",
    role: "reviewer",
    connected: true,
    authKind: "api-key",
    apiKeyMasked: "sk-…9Ttf",
    model: "gateway-default",
    models: ["gateway-default", "any (gateway)"],
  },
];

export const SEED_RULES: RoutingRule[] = [
  { id: 1, match: "brief, research", harness: "claude-code" },
  { id: 2, match: "digest, metrics", harness: "codex" },
  { id: 3, match: "analysis, explore", harness: "pi" },
];

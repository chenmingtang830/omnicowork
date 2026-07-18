/**
 * OmniCowork prototype domain model.
 *
 * UI vocabulary (see docs/ROADMAP.md): Doc / Draft n / Review,
 * actions Approve · Request changes · Comment. This mock store stands in
 * for services/artifacts + the omnigent server; swap for an API client
 * without changing the screens.
 */

export type Harness = "claude-code" | "codex" | "pi";
export const HARNESSES: Harness[] = ["claude-code", "codex", "pi"];
export const AUTO_AGENT = "omnigent (auto)";

export type Mark = "flag" | "add" | "del";
export interface Segment {
  text: string;
  mark?: Mark;
}
export type Block =
  | { kind: "h"; text: string }
  | { kind: "p"; segments: Segment[] };

/** A human inline edit on a draft block — attributed, merged on Approve. */
export interface Amendment {
  by: string;
  blockIndex: number;
  text: string;
}

export interface Draft {
  n: number;
  blocks: Block[];
  /** "What changed" bullets; `doubt: true` is the agent's own flagged uncertainty. */
  whatChanged: { text: string; doubt?: boolean }[];
  /** Draft ≥2: the agent's note answering the reviewer's comment. */
  note?: string;
  amendments: Amendment[];
}

export type ArtifactKind = "doc" | "dataset" | "deck";

export interface Doc {
  id: string;
  title: string;
  projectId: string;
  kind: ArtifactKind;
  drafts: Draft[];
  currentDraft?: number;
}

export type ReviewStatus = "needs_review" | "revising" | "approved";
export interface Review {
  id: number;
  docId: string;
  draftN: number;
  status: ReviewStatus;
  sessionId: number;
  comment?: { anchor: string; text: string };
}

export type TaskState = "in_progress" | "needs_review" | "approved";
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
  docId?: string;
  reviewId?: number;
  sessionId: number;
  startedAgo: string;
  assignee: string;
  priority: Priority;
  labels: string[];
  due?: string;
}

export interface TranscriptMsg {
  role: "you" | "agent" | "system";
  text: string;
}
export interface Session {
  id: number;
  harness: Harness;
  status: "working" | "waiting" | "idle";
  transcript: TranscriptMsg[];
}

export interface Project {
  id: string;
  name: string;
}

/** Per-harness config surfaced from omnigent (mocked). */
export interface AgentConfig {
  harness: Harness;
  connected: boolean;
  authKind: "subscription" | "api-key" | "none";
  apiKeyMasked?: string;
  model: string;
  models: string[];
}

/** "omnigent (auto)" routing rule: prompt keyword → harness. */
export interface RoutingRule {
  id: number;
  match: string;
  harness: Harness;
}

export const BRIEF_PROMPT =
  "Write a one-page competitive brief on agent features in Linear & Notion.";

/* ------------------------- brief doc content ------------------------- */

const briefP1: Segment[] = [
  {
    text: "Notion treats external agents as workspace members: @-mention them in a page, or hand a database task off directly. Linear keeps the human as primary assignee and adds the agent as a contributor, so accountability never transfers to automation.",
  },
];

export const BRIEF_DRAFT_1: Draft = {
  n: 1,
  amendments: [],
  blocks: [
    { kind: "h", text: "Integration models" },
    { kind: "p", segments: briefP1 },
    {
      kind: "p",
      segments: [
        { text: "Community reporting suggests agent-assigned issues in Linear grew " },
        { text: "62% quarter over quarter", mark: "flag" },
        {
          text: ". Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.",
        },
      ],
    },
  ],
  whatChanged: [
    {
      text: "New 3-section brief: positioning, integration models, and the execution-layer gap. Thesis: both own the task layer; neither owns execution.",
    },
    { text: "2 claims, both quoted with sources. No numbers were computed." },
    {
      text: "The agent isn't sure about one figure — a Linear adoption stat it couldn't trace to a primary source. Highlighted in the draft below.",
      doubt: true,
    },
  ],
};

export const BRIEF_DRAFT_2: Draft = {
  n: 2,
  amendments: [],
  blocks: [
    { kind: "h", text: "Integration models" },
    { kind: "p", segments: briefP1 },
    {
      kind: "p",
      segments: [
        {
          text: "Community reporting suggests agent-assigned issues in Linear grew 62% quarter over quarter.",
          mark: "del",
        },
        { text: " " },
        {
          text: "Linear has published no adoption figures; the widely-quoted “62% QoQ” claim traces to an unsourced forum post, so it is omitted here.",
          mark: "add",
        },
        {
          text: " Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.",
        },
      ],
    },
  ],
  whatChanged: [
    {
      text: "1 claim removed — the unverified adoption stat, replaced with an explicit no-published-data statement.",
    },
    { text: "No other meaning-level changes. Sections untouched." },
  ],
  note: "Traced the 62% figure to a forum post with no underlying source; removed it and said so explicitly. Nothing else touched.",
};

/* ------------------------------ seeds ------------------------------ */

export const SEED_PROJECTS: Project[] = [
  { id: "acme-research", name: "acme-research" },
  { id: "growth-plan", name: "growth-plan" },
];

export const SEED_SESSIONS: Session[] = [
  {
    id: 140,
    harness: "codex",
    status: "waiting",
    transcript: [
      { role: "you", text: "Compile the weekly metrics digest." },
      { role: "agent", text: "Submitted Draft 1 for your review." },
    ],
  },
  { id: 141, harness: "pi", status: "working", transcript: [{ role: "you", text: "Run the Q3 pricing sensitivity analysis." }] },
];

export const SEED_DOCS: Doc[] = [
  {
    id: "weekly-metrics",
    title: "Weekly metrics digest",
    projectId: "acme-research",
    kind: "doc",
    drafts: [
      {
        n: 1,
        amendments: [],
        blocks: [
          { kind: "h", text: "Highlights" },
          {
            kind: "p",
            segments: [
              {
                text: "Activation held at 41% while weekly retention ticked up a point. The digest aggregates the product dashboards; nothing was hand-computed this week.",
              },
            ],
          },
        ],
        whatChanged: [
          { text: "Standard weekly digest: activation, retention, and support volume, quoted from the dashboards." },
        ],
      },
    ],
  },
  {
    id: "pricing-dataset",
    title: "Pricing sensitivity dataset",
    projectId: "acme-research",
    kind: "dataset",
    currentDraft: 1,
    drafts: [
      {
        n: 1,
        amendments: [],
        blocks: [
          { kind: "h", text: "Coverage" },
          { kind: "p", segments: [{ text: "Cohort-level price/response table backing the Q3 analysis. 4,200 rows." }] },
        ],
        whatChanged: [{ text: "Initial extraction from billing exports; schema documented in the header row." }],
      },
    ],
  },
  {
    id: "onboarding-refresh",
    title: "Onboarding doc refresh",
    projectId: "acme-research",
    kind: "doc",
    currentDraft: 3,
    drafts: [
      {
        n: 3,
        amendments: [],
        blocks: [
          { kind: "h", text: "Overview" },
          { kind: "p", segments: [{ text: "Third revision of the onboarding guide, approved last week." }] },
        ],
        whatChanged: [{ text: "Tightened setup steps after review." }],
      },
    ],
  },
  {
    id: "icp-synthesis",
    title: "ICP interview synthesis",
    projectId: "growth-plan",
    kind: "doc",
    drafts: [
      {
        n: 1,
        amendments: [],
        blocks: [
          { kind: "h", text: "Patterns" },
          { kind: "p", segments: [{ text: "Draft synthesis of the first six ICP interviews." }] },
        ],
        whatChanged: [{ text: "First pass over six interview transcripts." }],
      },
    ],
  },
];

export const SEED_REVIEWS: Review[] = [
  { id: 12, docId: "weekly-metrics", draftN: 1, status: "needs_review", sessionId: 140 },
];

export const SEED_TASKS: Task[] = [
  {
    id: "t-metrics",
    title: "Weekly metrics digest",
    projectId: "acme-research",
    harness: "codex",
    state: "needs_review",
    docId: "weekly-metrics",
    reviewId: 12,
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
    state: "approved",
    docId: "onboarding-refresh",
    sessionId: 120,
    startedAgo: "6d",
    assignee: "richard",
    priority: "none",
    labels: ["internal"],
  },
  {
    id: "t-icp",
    title: "ICP interview synthesis",
    projectId: "growth-plan",
    harness: "claude-code",
    state: "in_progress",
    docId: "icp-synthesis",
    sessionId: 138,
    startedAgo: "3h",
    assignee: "richard",
    priority: "low",
    labels: ["research"],
  },
];

export const SEED_AGENTS: AgentConfig[] = [
  {
    harness: "claude-code",
    connected: true,
    authKind: "subscription",
    model: "opus-4.8",
    models: ["opus-4.8", "sonnet-5", "haiku-4.5"],
  },
  {
    harness: "codex",
    connected: true,
    authKind: "api-key",
    apiKeyMasked: "sk-…4Qx2",
    model: "gpt-5.3-codex",
    models: ["gpt-5.3-codex", "gpt-5.3-mini"],
  },
  {
    harness: "pi",
    connected: false,
    authKind: "none",
    model: "gateway-default",
    models: ["gateway-default", "any (gateway)"],
  },
];

export const SEED_RULES: RoutingRule[] = [
  { id: 1, match: "brief, research", harness: "claude-code" },
  { id: 2, match: "digest, metrics", harness: "codex" },
  { id: 3, match: "analysis, explore", harness: "pi" },
];

import type {
  AgentConfig,
  Artifact,
  Project,
  RoutingRule,
  Session,
  Task,
} from "@omnicowork/core";

export const BRIEF_TITLE = "Competitive brief: agent features in Linear & Notion";

export const BRIEF_MD_V1 = `# Integration models

Notion treats external agents as workspace members: @-mention them in a page, or hand a database task off directly. Linear keeps the human as primary assignee and adds the agent as a contributor, so accountability never transfers to automation.

Community reporting suggests agent-assigned issues in Linear grew 62% quarter over quarter. Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.
`;

export const BRIEF_MD_V2 = `# Integration models

Notion treats external agents as workspace members: @-mention them in a page, or hand a database task off directly. Linear keeps the human as primary assignee and adds the agent as a contributor, so accountability never transfers to automation.

Linear has published no adoption figures; the widely-quoted “62% QoQ” claim traces to an unsourced forum post, so it is omitted here. Both vendors expose an API for custom agents, but neither surfaces where the agent runs, what it costs, or which tools it touched.
`;

export const SOURCES_CSV = `claim,source,verified
Notion agents are workspace members,notion.com/product/dev#externalAgents,yes
Linear keeps human as primary assignee,linear.app/agents,yes
"62% QoQ agent-issue growth",unsourced forum post,NO
`;

export const REVIEWER_CRITIQUE =
  "Two issues: (1) the 62% QoQ figure has no primary source — I traced it to an unsourced forum post; cut it or say the data doesn't exist. (2) State explicitly that neither vendor exposes runtime cost. Otherwise solid.";

export const seedProjects: Project[] = [
  { id: "acme-research", name: "acme-research", description: "Market and competitive research" },
  { id: "growth-plan", name: "growth-plan", description: "GTM experiments" },
];

export const seedSessions: Session[] = [
  {
    id: 140,
    title: "Weekly metrics digest",
    projectId: "acme-research",
    harness: "codex",
    status: "waiting",
    participants: ["richard"],
    files: [
      {
        path: "digest.md",
        content:
          "# Highlights\n\nActivation held at 41% while weekly retention ticked up a point. The digest aggregates the product dashboards; nothing was hand-computed this week.\n",
      },
    ],
    transcript: [
      { role: "you", who: "richard", text: "Compile the weekly metrics digest.", at: Date.now() - 3600e3 },
      { role: "worker", who: "codex", text: "Digest is in the panel — all numbers quoted from the dashboards.", at: Date.now() - 3500e3 },
    ],
  },
  {
    id: 141,
    title: "Q3 pricing sensitivity analysis",
    projectId: "acme-research",
    harness: "pi",
    status: "working",
    participants: ["richard"],
    files: [],
    transcript: [
      { role: "you", who: "richard", text: "Run the Q3 pricing sensitivity analysis.", at: Date.now() - 720e3 },
    ],
  },
];

export const seedTasks: Task[] = [
  {
    id: "t-metrics",
    sessionId: 140,
    projectId: "acme-research",
    title: "Weekly metrics digest",
    harness: "codex",
    state: "waiting",
    assignee: "richard",
    priority: "medium",
    labels: ["internal"],
    due: "today",
    startedAgo: "1h",
  },
  {
    id: "t-pricing",
    sessionId: 141,
    projectId: "acme-research",
    title: "Q3 pricing sensitivity analysis",
    harness: "pi",
    state: "in_progress",
    assignee: "unassigned",
    priority: "high",
    labels: ["analysis"],
    startedAgo: "12m",
  },
];

export const seedArtifacts: Artifact[] = [
  {
    id: "onboarding-refresh",
    title: "Onboarding doc refresh",
    projectId: "acme-research",
    kind: "doc",
    versions: [
      {
        n: 1,
        content: "# Overview\n\nFirst pass at the onboarding guide.\n",
        note: "Initial version.",
        sessionId: 118,
        savedBy: "richard",
        savedAt: Date.now() - 12 * 86400e3,
      },
      {
        n: 2,
        content: "# Overview\n\nTightened setup steps; prerequisites split into their own section.\n",
        note: "Tightened setup steps after sarah's comments.",
        sessionId: 120,
        savedBy: "richard",
        savedAt: Date.now() - 6 * 86400e3,
      },
    ],
  },
];

export const seedAgents: AgentConfig[] = [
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

export const seedRules: RoutingRule[] = [
  { id: 1, ord: 1, match: "brief, research", harness: "claude-code" },
  { id: 2, ord: 2, match: "digest, metrics", harness: "codex" },
  { id: 3, ord: 3, match: "analysis, explore", harness: "pi" },
];

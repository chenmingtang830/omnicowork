"use client";

/**
 * In-memory product state machine. Stands in for services/artifacts +
 * the omnigent server; timers simulate agent work so the full loop —
 * dispatch → draft → review → request changes → warm-session revision →
 * approve — is explorable with no backend.
 */

import React, { createContext, useContext, useMemo, useReducer } from "react";
import {
  AgentConfig,
  Amendment,
  BRIEF_DRAFT_1,
  BRIEF_DRAFT_2,
  Doc,
  Harness,
  Project,
  Review,
  RoutingRule,
  SEED_AGENTS,
  SEED_DOCS,
  SEED_PROJECTS,
  SEED_REVIEWS,
  SEED_RULES,
  SEED_SESSIONS,
  SEED_TASKS,
  Session,
  Task,
} from "./domain";

interface State {
  projects: Project[];
  tasks: Task[];
  docs: Doc[];
  reviews: Review[];
  sessions: Session[];
  agents: AgentConfig[];
  rules: RoutingRule[];
  nextIds: { session: number; review: number; rule: number };
}

const seed: State = {
  projects: SEED_PROJECTS,
  tasks: SEED_TASKS,
  docs: SEED_DOCS,
  reviews: SEED_REVIEWS,
  sessions: SEED_SESSIONS,
  agents: SEED_AGENTS,
  rules: SEED_RULES,
  nextIds: { session: 142, review: 14, rule: 4 },
};

type Action =
  | {
      type: "dispatch";
      title: string;
      projectId: string;
      harness: Harness;
      routedBy?: string;
      taskId: string;
      sessionId: number;
    }
  | { type: "draft_arrived"; taskId: string }
  | { type: "request_changes"; reviewId: number; comment: { anchor: string; text: string } }
  | { type: "revision_arrived"; reviewId: number }
  | { type: "approve"; reviewId: number }
  | { type: "update_task"; taskId: string; patch: Partial<Task> }
  | { type: "inline_edit"; reviewId: number; blockIndex: number; text: string }
  | { type: "save_agent"; harness: Harness; patch: Partial<AgentConfig> }
  | { type: "add_rule" }
  | { type: "update_rule"; id: number; patch: Partial<RoutingRule> }
  | { type: "remove_rule"; id: number };

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "dispatch": {
      const session: Session = {
        id: a.sessionId,
        harness: a.harness,
        status: "working",
        transcript: [
          { role: "you", text: a.title },
          {
            role: "system",
            text: a.routedBy
              ? `routed by omnigent (auto): ${a.routedBy} → ${a.harness} · session ${a.sessionId} started`
              : `session ${a.sessionId} started · ${a.harness}`,
          },
        ],
      };
      const task: Task = {
        id: a.taskId,
        title: a.title.replace(/^Write a one-page /i, "").replace(/\.$/, ""),
        projectId: a.projectId,
        harness: a.harness,
        state: "in_progress",
        sessionId: a.sessionId,
        startedAgo: "now",
        assignee: "richard",
        priority: "none",
        labels: [],
      };
      return { ...state, sessions: [session, ...state.sessions], tasks: [task, ...state.tasks] };
    }
    case "draft_arrived": {
      const task = state.tasks.find((t) => t.id === a.taskId);
      if (!task || task.docId) return state;
      const docId = "competitive-brief";
      const reviewId = state.nextIds.review;
      const doc: Doc = {
        id: docId,
        title: "Competitive brief: agent features in Linear & Notion",
        projectId: task.projectId,
        kind: "doc",
        drafts: [{ ...BRIEF_DRAFT_1, amendments: [] }],
      };
      const review: Review = { id: reviewId, docId, draftN: 1, status: "needs_review", sessionId: task.sessionId };
      return {
        ...state,
        docs: [doc, ...state.docs],
        reviews: [review, ...state.reviews],
        nextIds: { ...state.nextIds, review: reviewId + 1 },
        tasks: state.tasks.map((t) =>
          t.id === a.taskId ? { ...t, state: "needs_review" as const, docId, reviewId, title: doc.title } : t
        ),
        sessions: state.sessions.map((s) =>
          s.id === task.sessionId
            ? {
                ...s,
                status: "waiting" as const,
                transcript: [
                  ...s.transcript,
                  {
                    role: "agent" as const,
                    text: "Submitted Draft 1 and assigned it to you for review. I flagged one figure I couldn't verify.",
                  },
                ],
              }
            : s
        ),
      };
    }
    case "request_changes": {
      const review = state.reviews.find((r) => r.id === a.reviewId);
      if (!review) return state;
      return {
        ...state,
        reviews: state.reviews.map((r) =>
          r.id === a.reviewId ? { ...r, status: "revising" as const, comment: a.comment } : r
        ),
        sessions: state.sessions.map((s) =>
          s.id === review.sessionId
            ? {
                ...s,
                status: "working" as const,
                transcript: [
                  ...s.transcript,
                  { role: "you" as const, text: `On “${a.comment.anchor}”: ${a.comment.text}` },
                  { role: "system" as const, text: "changes requested — session resumed with full context" },
                ],
              }
            : s
        ),
      };
    }
    case "revision_arrived": {
      const review = state.reviews.find((r) => r.id === a.reviewId);
      if (!review || review.status !== "revising") return state;
      return {
        ...state,
        docs: state.docs.map((d) =>
          d.id === review.docId ? { ...d, drafts: [...d.drafts, { ...BRIEF_DRAFT_2, amendments: [] }] } : d
        ),
        reviews: state.reviews.map((r) =>
          r.id === a.reviewId ? { ...r, status: "needs_review" as const, draftN: 2 } : r
        ),
        sessions: state.sessions.map((s) =>
          s.id === review.sessionId
            ? {
                ...s,
                status: "waiting" as const,
                transcript: [
                  ...s.transcript,
                  {
                    role: "agent" as const,
                    text: "Removed the unverified figure and resubmitted as Draft 2. Only the flagged sentence changed.",
                  },
                ],
              }
            : s
        ),
      };
    }
    case "approve": {
      const review = state.reviews.find((r) => r.id === a.reviewId);
      if (!review) return state;
      return {
        ...state,
        reviews: state.reviews.map((r) => (r.id === a.reviewId ? { ...r, status: "approved" as const } : r)),
        docs: state.docs.map((d) => (d.id === review.docId ? { ...d, currentDraft: review.draftN } : d)),
        tasks: state.tasks.map((t) => (t.reviewId === a.reviewId ? { ...t, state: "approved" as const } : t)),
        sessions: state.sessions.map((s) =>
          s.id === review.sessionId
            ? {
                ...s,
                status: "idle" as const,
                transcript: [
                  ...s.transcript,
                  { role: "system" as const, text: `Draft ${review.draftN} approved — now the current version` },
                ],
              }
            : s
        ),
      };
    }
    case "update_task": {
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.taskId ? { ...t, ...a.patch } : t)) };
    }
    case "inline_edit": {
      const review = state.reviews.find((r) => r.id === a.reviewId);
      if (!review) return state;
      const amendment: Amendment = { by: "richard", blockIndex: a.blockIndex, text: a.text };
      return {
        ...state,
        docs: state.docs.map((d) =>
          d.id === review.docId
            ? {
                ...d,
                drafts: d.drafts.map((dr) =>
                  dr.n === review.draftN
                    ? {
                        ...dr,
                        amendments: [...dr.amendments.filter((x) => x.blockIndex !== a.blockIndex), amendment],
                      }
                    : dr
                ),
              }
            : d
        ),
        sessions: state.sessions.map((s) =>
          s.id === review.sessionId
            ? {
                ...s,
                transcript: [...s.transcript, { role: "system" as const, text: `richard edited ¶${a.blockIndex + 1} inline` }],
              }
            : s
        ),
      };
    }
    case "save_agent": {
      return {
        ...state,
        agents: state.agents.map((ag) => (ag.harness === a.harness ? { ...ag, ...a.patch } : ag)),
      };
    }
    case "add_rule": {
      const rule: RoutingRule = { id: state.nextIds.rule, match: "keyword", harness: "claude-code" };
      return { ...state, rules: [...state.rules, rule], nextIds: { ...state.nextIds, rule: rule.id + 1 } };
    }
    case "update_rule": {
      return { ...state, rules: state.rules.map((r) => (r.id === a.id ? { ...r, ...a.patch } : r)) };
    }
    case "remove_rule": {
      return { ...state, rules: state.rules.filter((r) => r.id !== a.id) };
    }
  }
}

export interface DispatchResult {
  harness: Harness;
  routedBy?: string;
}

interface Store extends State {
  dispatchTask: (title: string, projectId: string, harness: Harness | "auto") => DispatchResult;
  requestChanges: (reviewId: number, comment: { anchor: string; text: string }) => void;
  approve: (reviewId: number) => void;
  updateTask: (taskId: string, patch: Partial<Task>) => void;
  inlineEdit: (reviewId: number, blockIndex: number, text: string) => void;
  saveAgent: (harness: Harness, patch: Partial<AgentConfig>) => void;
  addRule: () => void;
  updateRule: (id: number, patch: Partial<RoutingRule>) => void;
  removeRule: (id: number) => void;
  reviewsWaiting: number;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, seed);

  const store = useMemo<Store>(() => {
    function resolveAuto(title: string): { harness: Harness; routedBy: string } {
      const lower = title.toLowerCase();
      for (const rule of state.rules) {
        const keywords = rule.match.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean);
        const hit = keywords.find((k) => lower.includes(k));
        if (hit) return { harness: rule.harness, routedBy: `matched “${hit}”` };
      }
      return { harness: "claude-code", routedBy: "no rule matched, default" };
    }

    return {
      ...state,
      reviewsWaiting: state.reviews.filter((r) => r.status === "needs_review").length,
      dispatchTask(title, projectId, harnessSel) {
        const routed = harnessSel === "auto" ? resolveAuto(title) : { harness: harnessSel, routedBy: undefined };
        const taskId = `t-${Date.now()}`;
        const sessionId = state.nextIds.session;
        dispatch({
          type: "dispatch",
          title,
          projectId,
          harness: routed.harness,
          routedBy: routed.routedBy,
          taskId,
          sessionId,
        });
        setTimeout(() => dispatch({ type: "draft_arrived", taskId }), 3500);
        return routed;
      },
      requestChanges(reviewId, comment) {
        dispatch({ type: "request_changes", reviewId, comment });
        setTimeout(() => dispatch({ type: "revision_arrived", reviewId }), 3000);
      },
      approve(reviewId) {
        dispatch({ type: "approve", reviewId });
      },
      updateTask(taskId, patch) {
        dispatch({ type: "update_task", taskId, patch });
      },
      inlineEdit(reviewId, blockIndex, text) {
        dispatch({ type: "inline_edit", reviewId, blockIndex, text });
      },
      saveAgent(harness, patch) {
        dispatch({ type: "save_agent", harness, patch });
      },
      addRule() {
        dispatch({ type: "add_rule" });
      },
      updateRule(id, patch) {
        dispatch({ type: "update_rule", id, patch });
      },
      removeRule(id) {
        dispatch({ type: "remove_rule", id });
      },
    };
  }, [state]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

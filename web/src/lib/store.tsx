"use client";

/**
 * In-memory product state machine. Stands in for services/artifacts +
 * the omnigent server; timers simulate agent work so the full loop —
 * dispatch → draft → review → request changes → warm-session revision →
 * approve — is explorable with no backend.
 */

import React, { createContext, useContext, useMemo, useReducer } from "react";
import {
  BRIEF_DRAFT_1,
  BRIEF_DRAFT_2,
  Doc,
  Harness,
  Project,
  Review,
  SEED_DOCS,
  SEED_PROJECTS,
  SEED_REVIEWS,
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
  nextIds: { session: number; review: number };
}

const seed: State = {
  projects: SEED_PROJECTS,
  tasks: SEED_TASKS,
  docs: SEED_DOCS,
  reviews: SEED_REVIEWS,
  sessions: SEED_SESSIONS,
  nextIds: { session: 142, review: 14 },
};

type Action =
  | { type: "dispatch"; title: string; projectId: string; harness: Harness; taskId: string; sessionId: number }
  | { type: "draft_arrived"; taskId: string }
  | { type: "request_changes"; reviewId: number; comment: { anchor: string; text: string } }
  | { type: "revision_arrived"; reviewId: number }
  | { type: "approve"; reviewId: number };

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "dispatch": {
      const session: Session = {
        id: a.sessionId,
        harness: a.harness,
        status: "working",
        transcript: [
          { role: "you", text: a.title },
          { role: "system", text: `session ${a.sessionId} started · ${a.harness}` },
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
        drafts: [BRIEF_DRAFT_1],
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
                transcript: [...s.transcript, { role: "agent" as const, text: "Submitted Draft 1 and assigned it to you for review. I flagged one figure I couldn't verify." }],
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
        reviews: state.reviews.map((r) => (r.id === a.reviewId ? { ...r, status: "revising" as const, comment: a.comment } : r)),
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
        docs: state.docs.map((d) => (d.id === review.docId ? { ...d, drafts: [...d.drafts, BRIEF_DRAFT_2] } : d)),
        reviews: state.reviews.map((r) => (r.id === a.reviewId ? { ...r, status: "needs_review" as const, draftN: 2 } : r)),
        sessions: state.sessions.map((s) =>
          s.id === review.sessionId
            ? {
                ...s,
                status: "waiting" as const,
                transcript: [...s.transcript, { role: "agent" as const, text: "Removed the unverified figure and resubmitted as Draft 2. Only the flagged sentence changed." }],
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
            ? { ...s, status: "idle" as const, transcript: [...s.transcript, { role: "system" as const, text: `Draft ${review.draftN} approved — now the current version` }] }
            : s
        ),
      };
    }
  }
}

interface Store extends State {
  dispatchTask: (title: string, projectId: string, harness: Harness) => string;
  requestChanges: (reviewId: number, comment: { anchor: string; text: string }) => void;
  approve: (reviewId: number) => void;
  reviewsWaiting: number;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, seed);

  const store = useMemo<Store>(() => {
    return {
      ...state,
      reviewsWaiting: state.reviews.filter((r) => r.status === "needs_review").length,
      dispatchTask(title, projectId, harness) {
        const taskId = `t-${Date.now()}`;
        const sessionId = state.nextIds.session;
        dispatch({ type: "dispatch", title, projectId, harness, taskId, sessionId });
        setTimeout(() => dispatch({ type: "draft_arrived", taskId }), 3500);
        return taskId;
      },
      requestChanges(reviewId, comment) {
        dispatch({ type: "request_changes", reviewId, comment });
        setTimeout(() => dispatch({ type: "revision_arrived", reviewId }), 3000);
      },
      approve(reviewId) {
        dispatch({ type: "approve", reviewId });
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

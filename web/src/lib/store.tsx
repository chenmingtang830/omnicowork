"use client";

/**
 * In-memory product state machine for the chat-first model
 * (docs/POSITIONING.md). Timers simulate the worker/reviewer agents and a
 * teammate so the full loop — dispatch → thread + live panel → multiplayer
 * comments → reviewer critique → revision → Complete & save to Artifacts →
 * Continue working — is explorable with no backend.
 */

import React, { createContext, useContext, useMemo, useReducer, useRef } from "react";
import {
  AgentConfig,
  Artifact,
  BRIEF_TITLE,
  BRIEF_V1,
  BRIEF_V2,
  Harness,
  Project,
  REVIEWER_CRITIQUE,
  RoutingRule,
  SEED_AGENTS,
  SEED_ARTIFACTS,
  SEED_PROJECTS,
  SEED_RULES,
  SEED_SESSIONS,
  SEED_TASKS,
  Session,
  Task,
  TranscriptMsg,
} from "./domain";

interface State {
  projects: Project[];
  tasks: Task[];
  artifacts: Artifact[];
  sessions: Session[];
  agents: AgentConfig[];
  rules: RoutingRule[];
  nextIds: { session: number; rule: number };
}

const seed: State = {
  projects: SEED_PROJECTS,
  tasks: SEED_TASKS,
  artifacts: SEED_ARTIFACTS,
  sessions: SEED_SESSIONS,
  agents: SEED_AGENTS,
  rules: SEED_RULES,
  nextIds: { session: 142, rule: 4 },
};

type Action =
  | { type: "session_create"; session: Session; task: Task }
  | { type: "session_msg"; sessionId: number; msg: TranscriptMsg; status?: Session["status"] }
  | { type: "session_panel"; sessionId: number; panel: Session["panel"]; status?: Session["status"] }
  | { type: "task_state"; sessionId: number; state: Task["state"] }
  | { type: "save_artifact"; sessionId: number; note: string }
  | { type: "update_task"; taskId: string; patch: Partial<Task> }
  | { type: "save_agent"; harness: Harness; patch: Partial<AgentConfig> }
  | { type: "add_rule" }
  | { type: "update_rule"; id: number; patch: Partial<RoutingRule> }
  | { type: "remove_rule"; id: number };

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "session_create":
      return {
        ...state,
        sessions: [a.session, ...state.sessions],
        tasks: [a.task, ...state.tasks],
        nextIds: { ...state.nextIds, session: a.session.id + 1 },
      };
    case "session_msg":
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === a.sessionId
            ? { ...s, transcript: [...s.transcript, a.msg], status: a.status ?? s.status }
            : s
        ),
      };
    case "session_panel":
      return {
        ...state,
        sessions: state.sessions.map((s) =>
          s.id === a.sessionId ? { ...s, panel: a.panel, status: a.status ?? s.status } : s
        ),
      };
    case "task_state":
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.sessionId === a.sessionId ? { ...t, state: a.state } : t)),
      };
    case "save_artifact": {
      const session = state.sessions.find((s) => s.id === a.sessionId);
      if (!session || !session.panel) return state;
      const existing = session.artifactId ? state.artifacts.find(
        (x) => x.id === session.artifactId
      ) : state.artifacts.find((x) => x.title === session.title);
      const artifactId = existing?.id ?? session.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
      const n = (existing?.versions.at(-1)?.n ?? 0) + 1;
      const version = { n, blocks: session.panel, note: a.note, sessionId: session.id, by: "richard" };
      const artifacts = existing
        ? state.artifacts.map((x) => (x.id === existing.id ? { ...x, versions: [...x.versions, version] } : x))
        : [
            { id: artifactId, title: session.title, projectId: session.projectId, kind: "doc" as const, versions: [version] },
            ...state.artifacts,
          ];
      return {
        ...state,
        artifacts,
        sessions: state.sessions.map((s) =>
          s.id === a.sessionId
            ? {
                ...s,
                status: "archived" as const,
                artifactId,
                savedVersion: n,
                transcript: [
                  ...s.transcript,
                  { role: "system" as const, who: "system", text: `richard saved this as ${session.title} · v${n} — session archived` },
                ],
              }
            : s
        ),
        tasks: state.tasks.map((t) => (t.sessionId === a.sessionId ? { ...t, state: "settled" as const } : t)),
      };
    }
    case "update_task":
      return { ...state, tasks: state.tasks.map((t) => (t.id === a.taskId ? { ...t, ...a.patch } : t)) };
    case "save_agent":
      return { ...state, agents: state.agents.map((g) => (g.harness === a.harness ? { ...g, ...a.patch } : g)) };
    case "add_rule": {
      const rule: RoutingRule = { id: state.nextIds.rule, match: "keyword", harness: "claude-code" };
      return { ...state, rules: [...state.rules, rule], nextIds: { ...state.nextIds, rule: rule.id + 1 } };
    }
    case "update_rule":
      return { ...state, rules: state.rules.map((r) => (r.id === a.id ? { ...r, ...a.patch } : r)) };
    case "remove_rule":
      return { ...state, rules: state.rules.filter((r) => r.id !== a.id) };
  }
}

interface Store extends State {
  dispatchTask: (title: string, projectId: string, agentSel: Harness | "auto") => number;
  sendMessage: (sessionId: number, text: string) => void;
  askReviewer: (sessionId: number) => void;
  stopAgent: (sessionId: number) => void;
  saveToArtifacts: (sessionId: number, note?: string) => void;
  continueWorking: (artifactId: string) => number;
  updateTask: (taskId: string, patch: Partial<Task>) => void;
  saveAgent: (harness: Harness, patch: Partial<AgentConfig>) => void;
  addRule: () => void;
  updateRule: (id: number, patch: Partial<RoutingRule>) => void;
  removeRule: (id: number) => void;
  waitingCount: number;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, seed);
  // Sequential-response flag per session so the canned worker replies vary.
  const repliedOnce = useRef<Set<number>>(new Set());

  const store = useMemo<Store>(() => {
    const msg = (sessionId: number, m: TranscriptMsg, status?: Session["status"]) =>
      dispatch({ type: "session_msg", sessionId, msg: m, status });

    function resolveAuto(title: string): { harness: Harness; note?: string } {
      const lower = title.toLowerCase();
      for (const rule of state.rules) {
        const hit = rule.match.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean).find((k) => lower.includes(k));
        if (hit) return { harness: rule.harness, note: `routed by omnigent (auto): matched “${hit}”` };
      }
      return { harness: "claude-code", note: "routed by omnigent (auto): no rule matched, default" };
    }

    return {
      ...state,
      waitingCount: state.tasks.filter((t) => t.state === "waiting").length,
      dispatchTask(title, projectId, agentSel) {
        const routed = agentSel === "auto" ? resolveAuto(title) : { harness: agentSel, note: undefined };
        const id = state.nextIds.session;
        const isBrief = /brief|linear|notion/i.test(title);
        const sessionTitle = isBrief ? BRIEF_TITLE : title.replace(/\.$/, "");
        const session: Session = {
          id,
          title: sessionTitle,
          projectId,
          harness: routed.harness,
          status: "working",
          panel: null,
          transcript: [
            { role: "you", who: "richard", text: title },
            { role: "system", who: "system", text: `${routed.note ? routed.note + " · " : ""}session ${id} started · ${routed.harness}` },
          ],
        };
        const task: Task = {
          id: `t-${Date.now()}`,
          title: sessionTitle,
          projectId,
          harness: routed.harness,
          state: "in_progress",
          sessionId: id,
          startedAgo: "now",
          assignee: "richard",
          priority: "none",
          labels: [],
        };
        dispatch({ type: "session_create", session, task });
        setTimeout(() => msg(id, { role: "worker", who: routed.harness, text: "On it — outlining first, then drafting into the panel." }), 900);
        setTimeout(() => {
          dispatch({ type: "session_panel", sessionId: id, panel: BRIEF_V1, status: "waiting" });
          dispatch({ type: "task_state", sessionId: id, state: "waiting" });
          msg(id, {
            role: "worker",
            who: routed.harness,
            text: "First draft is in the panel. Heads up: the 62% adoption figure comes from a secondary source I couldn't trace — verify or tell me to cut it.",
          });
        }, 3500);
        setTimeout(() => {
          msg(id, { role: "teammate", who: "sarah", text: "Dropping in from the share link — intro reads well. I'd cut any number we can't source, we got burned last quarter." });
        }, 6500);
        return id;
      },
      sendMessage(sessionId, text) {
        msg(sessionId, { role: "you", who: "richard", text }, "working");
        const session = state.sessions.find((s) => s.id === sessionId);
        const who = session?.harness ?? "claude-code";
        const first = !repliedOnce.current.has(sessionId);
        repliedOnce.current.add(sessionId);
        setTimeout(() => {
          if (first) {
            dispatch({ type: "session_panel", sessionId, panel: BRIEF_V2, status: "waiting" });
            msg(sessionId, {
              role: "worker",
              who,
              text: "Done — removed the unverified figure and stated explicitly that Linear has published no adoption data. Panel is updated; nothing else touched.",
            });
          } else {
            msg(sessionId, { role: "worker", who, text: "Updated the panel accordingly — take a look and keep the notes coming." }, "waiting");
          }
        }, 2200);
      },
      askReviewer(sessionId) {
        const reviewer = state.agents.find((a) => a.role === "reviewer");
        const rname = `reviewer · ${reviewer?.harness ?? "pi"}`;
        msg(sessionId, { role: "system", who: "system", text: `${rname} joined the session` }, "working");
        setTimeout(() => msg(sessionId, { role: "reviewer", who: rname, text: REVIEWER_CRITIQUE }), 1600);
        setTimeout(() => {
          const session = state.sessions.find((s) => s.id === sessionId);
          dispatch({ type: "session_panel", sessionId, panel: BRIEF_V2, status: "waiting" });
          msg(sessionId, {
            role: "worker",
            who: session?.harness ?? "claude-code",
            text: "Addressed both points: cut the 62% figure (said the data doesn't exist) and the runtime-cost gap was already stated in the closing line. Panel updated.",
          });
        }, 4200);
      },
      stopAgent(sessionId) {
        msg(sessionId, { role: "system", who: "system", text: "richard stopped the agent" }, "waiting");
      },
      saveToArtifacts(sessionId, note) {
        dispatch({ type: "save_artifact", sessionId, note: note ?? "Saved from session." });
      },
      continueWorking(artifactId) {
        const artifact = state.artifacts.find((x) => x.id === artifactId)!;
        const latest = artifact.versions.at(-1)!;
        const id = state.nextIds.session;
        const session: Session = {
          id,
          title: artifact.title,
          projectId: artifact.projectId,
          harness: "claude-code",
          status: "waiting",
          panel: latest.blocks,
          artifactId,
          transcript: [
            {
              role: "system",
              who: "system",
              text: `imported ${artifact.title} · v${latest.n} and history from session ${latest.sessionId}`,
            },
            { role: "worker", who: "claude-code", text: `Picking up from v${latest.n} — what should change?` },
          ],
        };
        const task: Task = {
          id: `t-${Date.now()}`,
          title: artifact.title,
          projectId: artifact.projectId,
          harness: "claude-code",
          state: "waiting",
          sessionId: id,
          startedAgo: "now",
          assignee: "richard",
          priority: "none",
          labels: [],
        };
        dispatch({ type: "session_create", session, task });
        return id;
      },
      updateTask(taskId, patch) {
        dispatch({ type: "update_task", taskId, patch });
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

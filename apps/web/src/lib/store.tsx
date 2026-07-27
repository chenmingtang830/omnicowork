"use client";

/**
 * Live store: snapshot + WS events from the OmniCowork server; actions
 * call the REST API via the shared client SDK. Pages keep the same
 * interface they had against the old client-side mock.
 */

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  OmniCoworkClient,
  type AgentTeam,
  type Harness,
  type HumanGate,
  type Outcome,
  type Project,
  type RoutingRule,
  type ServerEvent,
  type Snapshot,
  type Task,
  type WorkItem,
  type Workspace,
  type WorkspacePack,
} from "@omnicowork/core";

const API_BASE = process.env.NEXT_PUBLIC_OC_API ?? "http://localhost:4400";

interface Store extends Snapshot {
  connected: boolean;
  hydrated: boolean;
  runtimeStatus: "checking" | "ready" | "offline" | "demo";
  runtimeMessage?: string;
  waitingCount: number;
  client: OmniCoworkClient;
  dispatchTask: (prompt: string, projectId: string, agentSel: string) => Promise<number>;
  sendMessage: (sessionId: number, text: string) => Promise<void>;
  askReviewer: (sessionId: number) => Promise<void>;
  stopAgent: (sessionId: number) => Promise<void>;
  saveToArtifacts: (sessionId: number, files: string[], note?: string) => Promise<string[]>;
  continueWorking: (artifactId: string) => Promise<number>;
  updateTask: (taskId: string, patch: Omit<Partial<Task>, "due"> & { due?: string | null }) => Promise<void>;
  saveAgent: (harness: Harness, patch: { role?: "worker" | "reviewer"; model?: string; apiKey?: string }) => Promise<void>;
  addRule: () => Promise<void>;
  updateRule: (id: number, patch: Partial<RoutingRule>) => Promise<void>;
  removeRule: (id: number) => Promise<void>;
  createProject: (name: string, description?: string) => Promise<Project>;
  patchProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<boolean>;
  createWorkspace: (name: string, description?: string) => Promise<Workspace>;
  updateWorkspace: (
    id: string,
    patch: Partial<
      Omit<
        Workspace,
        | "defaultTeamId"
        | "defaultPackId"
        | "omnigentProjectId"
        | "runtimeWorkspace"
        | "omnigentHostId"
      >
    > & {
      defaultTeamId?: string | null;
      defaultPackId?: string | null;
      omnigentProjectId?: string | null;
      runtimeWorkspace?: string | null;
      omnigentHostId?: string | null;
    }
  ) => Promise<void>;
  bindWorkspace: (id: string, omnigentProjectId?: string) => Promise<void>;
  createWorkItem: (
    workspaceId: string,
    title: string,
    brief?: string
  ) => Promise<WorkItem>;
  updateWorkItem: (id: string, patch: Partial<WorkItem>) => Promise<void>;
  runWorkItem: (id: string, harness?: string) => Promise<string>;
  refreshAttempt: (id: string) => Promise<void>;
  steerAttempt: (id: string, text: string) => Promise<void>;
  stopAttempt: (id: string) => Promise<void>;
  createGate: (workItemId: string, question: string, attemptId?: string) => Promise<HumanGate>;
  resolveGate: (gateId: string, resolution: string) => Promise<void>;
  attachOutcome: (
    workItemId: string,
    input: Pick<Outcome, "kind" | "title"> & Partial<Pick<Outcome, "attemptId" | "uri" | "summary">>
  ) => Promise<Outcome>;
  createTeam: (workspaceId: string, name: string) => Promise<AgentTeam>;
  updateTeam: (
    id: string,
    patch: Partial<Pick<AgentTeam, "name" | "members">> & { workspaceId?: string | null }
  ) => Promise<void>;
  deleteTeam: (id: string) => Promise<void>;
  createPack: (name: string, teamRef?: string) => Promise<WorkspacePack>;
  importPack: (document: Parameters<OmniCoworkClient["importPack"]>[0]) => Promise<WorkspacePack>;
  exportPack: (id: string) => ReturnType<OmniCoworkClient["exportPack"]>;
  updatePack: (
    id: string,
    patch: Partial<Pick<WorkspacePack, "name" | "capabilityRefs" | "policyRefs">> & {
      teamRef?: string | null;
    }
  ) => Promise<void>;
  deletePack: (id: string) => Promise<void>;
}

const empty: Snapshot = {
  engine: "demo",
  workspaces: [],
  workItems: [],
  attempts: [],
  runNodes: [],
  gates: [],
  decisions: [],
  outcomes: [],
  teams: [],
  packs: [],
  projects: [],
  tasks: [],
  artifacts: [],
  sessions: [],
  agents: [],
  rules: [],
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [snap, setSnap] = useState<Snapshot>(empty);
  const [connected, setConnected] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [runtime, setRuntime] = useState<{
    status: Store["runtimeStatus"];
    message?: string;
  }>({ status: "checking" });
  const client = useMemo(() => new OmniCoworkClient({ baseUrl: API_BASE }), []);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    function apply(ev: ServerEvent) {
      if (ev.type === "snapshot") setHydrated(true);
      setSnap((prev) => {
        switch (ev.type) {
          case "snapshot":
            return ev.snapshot;
          case "workspace": {
            const exists = prev.workspaces.some((value) => value.id === ev.workspace.id);
            return {
              ...prev,
              workspaces: exists
                ? prev.workspaces.map((value) =>
                    value.id === ev.workspace.id ? ev.workspace : value
                  )
                : [...prev.workspaces, ev.workspace],
            };
          }
          case "workspace_deleted":
            return {
              ...prev,
              workspaces: prev.workspaces.filter((value) => value.id !== ev.workspaceId),
            };
          case "work_item": {
            const exists = prev.workItems.some((value) => value.id === ev.workItem.id);
            return {
              ...prev,
              workItems: exists
                ? prev.workItems.map((value) =>
                    value.id === ev.workItem.id ? ev.workItem : value
                  )
                : [ev.workItem, ...prev.workItems],
            };
          }
          case "work_item_deleted":
            return {
              ...prev,
              workItems: prev.workItems.filter((value) => value.id !== ev.workItemId),
            };
          case "attempt": {
            const exists = prev.attempts.some((value) => value.id === ev.attempt.id);
            return {
              ...prev,
              attempts: exists
                ? prev.attempts.map((value) =>
                    value.id === ev.attempt.id ? ev.attempt : value
                  )
                : [ev.attempt, ...prev.attempts],
            };
          }
          case "run_node": {
            const exists = prev.runNodes.some((value) => value.id === ev.runNode.id);
            return {
              ...prev,
              runNodes: exists
                ? prev.runNodes.map((value) =>
                    value.id === ev.runNode.id ? ev.runNode : value
                  )
                : [ev.runNode, ...prev.runNodes],
            };
          }
          case "gate": {
            const exists = prev.gates.some((value) => value.id === ev.gate.id);
            return {
              ...prev,
              gates: exists
                ? prev.gates.map((value) => (value.id === ev.gate.id ? ev.gate : value))
                : [ev.gate, ...prev.gates],
            };
          }
          case "decision":
            return prev.decisions.some((value) => value.id === ev.decision.id)
              ? prev
              : { ...prev, decisions: [ev.decision, ...prev.decisions] };
          case "outcome": {
            const exists = prev.outcomes.some((value) => value.id === ev.outcome.id);
            return {
              ...prev,
              outcomes: exists
                ? prev.outcomes.map((value) =>
                    value.id === ev.outcome.id ? ev.outcome : value
                  )
                : [ev.outcome, ...prev.outcomes],
            };
          }
          case "outcome_deleted":
            return {
              ...prev,
              outcomes: prev.outcomes.filter((value) => value.id !== ev.outcomeId),
            };
          case "team": {
            const exists = prev.teams.some((value) => value.id === ev.team.id);
            return {
              ...prev,
              teams: exists
                ? prev.teams.map((value) => (value.id === ev.team.id ? ev.team : value))
                : [ev.team, ...prev.teams],
            };
          }
          case "team_deleted":
            return { ...prev, teams: prev.teams.filter((value) => value.id !== ev.teamId) };
          case "pack": {
            const exists = prev.packs.some((value) => value.id === ev.pack.id);
            return {
              ...prev,
              packs: exists
                ? prev.packs.map((value) => (value.id === ev.pack.id ? ev.pack : value))
                : [ev.pack, ...prev.packs],
            };
          }
          case "pack_deleted":
            return { ...prev, packs: prev.packs.filter((value) => value.id !== ev.packId) };
          case "session": {
            const exists = prev.sessions.some((s) => s.id === ev.session.id);
            return {
              ...prev,
              sessions: exists
                ? prev.sessions.map((s) => (s.id === ev.session.id ? ev.session : s))
                : [ev.session, ...prev.sessions],
            };
          }
          case "task": {
            const exists = prev.tasks.some((t) => t.id === ev.task.id);
            return {
              ...prev,
              tasks: exists ? prev.tasks.map((t) => (t.id === ev.task.id ? ev.task : t)) : [ev.task, ...prev.tasks],
            };
          }
          case "artifact": {
            const exists = prev.artifacts.some((a) => a.id === ev.artifact.id);
            return {
              ...prev,
              artifacts: exists
                ? prev.artifacts.map((a) => (a.id === ev.artifact.id ? ev.artifact : a))
                : [ev.artifact, ...prev.artifacts],
            };
          }
          case "project": {
            const exists = prev.projects.some((p) => p.id === ev.project.id);
            return {
              ...prev,
              projects: exists
                ? prev.projects.map((p) => (p.id === ev.project.id ? ev.project : p))
                : [...prev.projects, ev.project],
            };
          }
          case "project_deleted":
            return { ...prev, projects: prev.projects.filter((p) => p.id !== ev.projectId) };
          case "rules":
            return { ...prev, rules: ev.rules };
          case "agents":
            return { ...prev, agents: ev.agents };
        }
      });
    }

    function connect() {
      if (closed) return;
      const ws = new WebSocket(client.wsUrl());
      wsRef.current = ws;
      ws.onopen = () => setConnected(true);
      ws.onmessage = (m) => apply(JSON.parse(m.data as string) as ServerEvent);
      ws.onclose = () => {
        setConnected(false);
        retry = setTimeout(connect, 1500);
      };
      ws.onerror = () => ws.close();
    }
    connect();
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      wsRef.current?.close();
    };
  }, [client]);

  useEffect(() => {
    let closed = false;
    const check = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/providers/omnigent/health`);
        const body = (await response.json()) as {
          reachable?: boolean;
          reason?: string;
          error?: string;
          onlineHostCount?: number;
        };
        if (closed) return;
        if (body.reason?.includes("demo engine")) {
          setRuntime({ status: "demo", message: body.reason });
        } else if (!response.ok || !body.reachable || body.onlineHostCount === 0) {
          setRuntime({
            status: "offline",
            message:
              body.onlineHostCount === 0
                ? "The local Omnigent host is offline."
                : body.error ?? body.reason ?? "The execution runtime is unavailable.",
          });
        } else {
          setRuntime({ status: "ready" });
        }
      } catch (cause) {
        if (!closed) {
          setRuntime({
            status: "offline",
            message: cause instanceof Error ? cause.message : String(cause),
          });
        }
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 10_000);
    return () => {
      closed = true;
      window.clearInterval(timer);
    };
  }, []);

  const store = useMemo<Store>(
    () => ({
      ...snap,
      connected,
      hydrated,
      runtimeStatus: runtime.status,
      runtimeMessage: runtime.message,
      client,
      waitingCount: new Set([
        ...snap.workItems
          .filter((item) => item.status === "blocked")
          .map((item) => item.id),
        ...snap.gates
          .filter((gate) => gate.status === "open")
          .map((gate) => gate.workItemId),
      ]).size,
      async dispatchTask(prompt, projectId, agentSel) {
        const { sessionId } = await client.dispatch({ prompt, projectId, agent: agentSel });
        return sessionId;
      },
      async sendMessage(sessionId, text) {
        await client.send(sessionId, text);
      },
      async askReviewer(sessionId) {
        await client.askReviewer(sessionId);
      },
      async stopAgent(sessionId) {
        await client.stop(sessionId);
      },
      async saveToArtifacts(sessionId, files, note) {
        const { artifactIds } = await client.save(sessionId, files, note);
        return artifactIds;
      },
      async continueWorking(artifactId) {
        const { sessionId } = await client.continueArtifact(artifactId);
        return sessionId;
      },
      async updateTask(taskId, patch) {
        await client.patchTask(taskId, patch as Parameters<typeof client.patchTask>[1]);
      },
      async saveAgent(harness, patch) {
        await client.patchAgent(harness, patch);
      },
      async addRule() {
        await client.addRule();
      },
      async updateRule(id, patch) {
        await client.patchRule(id, patch);
      },
      async removeRule(id) {
        await client.deleteRule(id);
      },
      async createProject(name, description) {
        return client.createProject(name, description ?? "");
      },
      async patchProject(id, patch) {
        await client.patchProject(id, patch);
      },
      async deleteProject(id) {
        try {
          await client.deleteProject(id);
          return true;
        } catch {
          return false;
        }
      },
      async createWorkspace(name, description) {
        return client.createWorkspace({ name, description: description ?? "" });
      },
      async updateWorkspace(id, patch) {
        await client.patchWorkspace(id, patch);
      },
      async bindWorkspace(id, omnigentProjectId) {
        await client.bindWorkspace(id, omnigentProjectId);
      },
      async createWorkItem(workspaceId, title, brief) {
        return client.createWorkItem({ workspaceId, title, brief: brief ?? "" });
      },
      async updateWorkItem(id, patch) {
        await client.patchWorkItem(id, patch);
      },
      async runWorkItem(id, harness = "claude-code") {
        const attempt = await client.createAttempt(id, { harness, launch: true });
        if (attempt.status === "failed") {
          throw new Error(attempt.errorSummary ?? "The execution provider could not start this work.");
        }
        return attempt.id;
      },
      async refreshAttempt(id) {
        await client.getAttempt(id);
      },
      async steerAttempt(id, text) {
        await client.steerAttempt(id, text);
      },
      async stopAttempt(id) {
        await client.stopAttempt(id);
      },
      async createGate(workItemId, question, attemptId) {
        return client.createGate(workItemId, { question, attemptId, options: [] });
      },
      async resolveGate(gateId, resolution) {
        await client.resolveGate(gateId, { resolution, resolvedBy: "richard" });
      },
      async attachOutcome(workItemId, input) {
        return client.createOutcome({
          workItemId,
          attemptId: input.attemptId,
          kind: input.kind,
          title: input.title,
          uri: input.uri,
          summary: input.summary,
          metadata: {},
        });
      },
      async createTeam(workspaceId, name) {
        return client.createTeam({ workspaceId: workspaceId || undefined, name, members: [] });
      },
      async updateTeam(id, patch) {
        await client.patchTeam(id, patch);
      },
      async deleteTeam(id) {
        await client.deleteTeam(id);
      },
      async createPack(name, teamRef) {
        return client.createPack({
          name,
          teamRef,
          capabilityRefs: [],
          policyRefs: [],
        });
      },
      async importPack(document) {
        return client.importPack(document);
      },
      exportPack(id) {
        return client.exportPack(id);
      },
      async updatePack(id, patch) {
        await client.patchPack(id, patch);
      },
      async deletePack(id) {
        await client.deletePack(id);
      },
    }),
    [snap, connected, hydrated, client, runtime]
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

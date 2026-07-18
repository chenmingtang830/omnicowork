"use client";

/**
 * Live store: snapshot + WS events from the OmniCowork server; actions
 * call the REST API via the shared client SDK. Pages keep the same
 * interface they had against the old client-side mock.
 */

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  OmniCoworkClient,
  type Harness,
  type Project,
  type RoutingRule,
  type ServerEvent,
  type Snapshot,
  type Task,
} from "@omnicowork/core";

const API_BASE = process.env.NEXT_PUBLIC_OC_API ?? "http://localhost:4400";

interface Store extends Snapshot {
  connected: boolean;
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
}

const empty: Snapshot = {
  engine: "demo",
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
  const client = useMemo(() => new OmniCoworkClient({ baseUrl: API_BASE }), []);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    function apply(ev: ServerEvent) {
      setSnap((prev) => {
        switch (ev.type) {
          case "snapshot":
            return ev.snapshot;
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

  const store = useMemo<Store>(
    () => ({
      ...snap,
      connected,
      client,
      waitingCount: snap.tasks.filter((t) => t.state === "waiting").length,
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
    }),
    [snap, connected, client]
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

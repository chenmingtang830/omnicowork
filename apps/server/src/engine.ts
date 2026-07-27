import type { Harness, HumanGate, Session } from "@omnicowork/core";

export interface DispatchResult {
  sessionId: number;
  providerSessionId?: string;
  error?: string;
}

export interface EngineRunStatus {
  status: "running" | "waiting" | "succeeded" | "failed" | "stopped";
  errorSummary?: string;
}

/**
 * Engine = whatever runs the agents. DemoEngine fakes it with timers;
 * OmnigentEngine adapts the omnigent server API. Both mutate the Store
 * (the single source the web/CLI see) and never talk to clients directly.
 */
export interface Engine {
  readonly name: "demo" | "omnigent";
  /** Create a session for the prompt; returns the session id (already in store). */
  dispatch(opts: {
    prompt: string;
    projectId: string;
    agent: string; // harness | "auto" | "orchestrator"
    hostId?: string;
    workspace?: string;
  }): Promise<DispatchResult>;
  /** Human message into the thread (queued semantics are the engine's job). */
  send(sessionId: number, text: string, who: string, role: "you" | "teammate"): Promise<void>;
  askReviewer(sessionId: number): Promise<void>;
  stop(sessionId: number): Promise<void>;
  /** Open a fresh session continuing from an artifact's latest version. */
  continueFrom(artifactId: string): Promise<number>;
  createRuntimeProject?(
    name: string,
    config?: Record<string, unknown>
  ): Promise<{ id: string; name: string }>;
  providerDiagnostics?(): Promise<Record<string, unknown>>;
  inspect?(sessionId: number): Promise<EngineRunStatus>;
  resolveGate?(gate: HumanGate, resolution: string): Promise<void>;
}

export function resolveRoute(
  rules: { match: string; harness: Harness; ord: number }[],
  prompt: string
): { harness: Harness; note: string } {
  const lower = prompt.toLowerCase();
  for (const rule of [...rules].sort((a, b) => a.ord - b.ord)) {
    const hit = rule.match
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
      .find((k) => lower.includes(k));
    if (hit) return { harness: rule.harness, note: `routed by omnigent (auto): matched “${hit}”` };
  }
  return { harness: "claude-code", note: "routed by omnigent (auto): no rule matched, default" };
}

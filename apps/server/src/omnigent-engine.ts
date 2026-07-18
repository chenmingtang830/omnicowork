/**
 * OmnigentEngine — adapter over the omnigent server API (ENGINE=omnigent).
 *
 * STATUS: experimental scaffolding for M0 integration. Endpoint paths come
 * from omnigent's openapi.json (sessions, items, stream, child_sessions,
 * environments filesystem); exact request payloads must be calibrated
 * against a live server (`omnigent serve`) — every call funnels through
 * og() so that calibration happens in one place. Until calibrated, boot
 * with --demo (default) for the full product experience.
 */
import type { Session } from "@omnicowork/core";
import type { Engine } from "./engine.js";
import { resolveRoute } from "./engine.js";
import { Store } from "./store.js";

const now = () => Date.now();

export class OmnigentEngine implements Engine {
  readonly name = "omnigent" as const;
  private base: string;
  private token?: string;

  constructor(
    private store: Store,
    opts: { baseUrl?: string; token?: string } = {}
  ) {
    this.base = (opts.baseUrl ?? process.env.OMNIGENT_URL ?? "http://localhost:8000").replace(/\/$/, "");
    this.token = opts.token ?? process.env.OMNIGENT_TOKEN;
  }

  private async og<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.base}${path}`, {
      method,
      headers: {
        ...(body ? { "content-type": "application/json" } : {}),
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      throw new Error(`omnigent ${method} ${path} → ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    return (await res.json()) as T;
  }

  async health(): Promise<boolean> {
    try {
      await this.og("GET", "/health");
      return true;
    } catch {
      return false;
    }
  }

  async dispatch(opts: { prompt: string; projectId: string; agent: string }): Promise<number> {
    const routed =
      opts.agent === "auto" || opts.agent === "orchestrator"
        ? resolveRoute(this.store.rules, opts.prompt)
        : { harness: opts.agent as Session["harness"], note: "" };

    // CALIBRATE: POST /v1/sessions payload (agent/harness selection, title,
    // project label) against the live server; then POST the first message.
    const created = await this.og<{ id?: string | number; session_id?: string | number }>(
      "POST",
      "/v1/sessions",
      {
        title: opts.prompt.slice(0, 80),
        labels: [`omnicowork:project:${opts.projectId}`],
        agent: { harness: routed.harness },
      }
    );
    const remoteId = String(created.id ?? created.session_id ?? "");
    const id = this.store.allocSessionId();
    const session: Session = {
      id,
      title: opts.prompt.replace(/\.$/, "").slice(0, 80),
      projectId: opts.projectId,
      harness: routed.harness,
      status: "working",
      participants: ["richard"],
      files: [],
      transcript: [
        { role: "you", who: "richard", text: opts.prompt, at: now() },
        {
          role: "system",
          who: "system",
          text: `${routed.note ? routed.note + " · " : ""}omnigent session ${remoteId} · ${routed.harness}`,
          at: now(),
        },
      ],
    };
    this.store.upsertSession(session);
    this.store.upsertTask({
      id: `t-${id}`,
      sessionId: id,
      projectId: opts.projectId,
      title: session.title,
      harness: routed.harness,
      state: "in_progress",
      assignee: "richard",
      priority: "none",
      labels: [],
      startedAgo: "now",
    });
    // CALIBRATE: subscribe GET /v1/sessions/{id}/stream (SSE/WS) → map
    // items to TranscriptMsg; poll environments filesystem artifacts/ →
    // store.setFiles. Wire-up lands with the live M0 integration pass.
    void this.og("POST", `/v1/sessions/${remoteId}/comments/send`, { text: opts.prompt }).catch(() => {});
    return id;
  }

  async send(sessionId: number, text: string, who: string, role: "you" | "teammate"): Promise<void> {
    this.store.addMsg(sessionId, { role, who, text, at: now() }, "working");
    // CALIBRATE: route to the remote session mapped from sessionId.
  }

  async askReviewer(sessionId: number): Promise<void> {
    this.store.addMsg(
      sessionId,
      { role: "system", who: "system", text: "reviewer dispatch not yet calibrated against live omnigent", at: now() }
    );
  }

  async stop(sessionId: number): Promise<void> {
    this.store.addMsg(
      sessionId,
      { role: "system", who: "system", text: "richard stopped the agent", at: now() },
      "waiting"
    );
  }

  async continueFrom(artifactId: string): Promise<number> {
    const artifact = this.store.artifacts.find((a) => a.id === artifactId);
    if (!artifact) throw new Error(`artifact ${artifactId} not found`);
    const latest = artifact.versions[artifact.versions.length - 1];
    return this.dispatch({
      prompt: `Continue working on "${artifact.title}" from v${latest.n}. Current content:\n\n${latest.content}`,
      projectId: artifact.projectId,
      agent: "auto",
    });
  }
}

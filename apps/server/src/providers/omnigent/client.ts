import type {
  OmnigentAgent,
  OmnigentChildSession,
  OmnigentHost,
  OmnigentItem,
  OmnigentList,
  OmnigentProject,
  OmnigentSession,
} from "./types.js";

export const OMNIGENT_TESTED_COMMIT = "61fd72350ea4c4aba776fbc01c40774079d352e8";

export class OmnigentHttpError extends Error {
  constructor(
    readonly method: string,
    readonly path: string,
    readonly status: number,
    readonly responseBody: string
  ) {
    super(`omnigent ${method} ${path} → ${status}: ${responseBody.slice(0, 300)}`);
  }
}

export class OmnigentClient {
  private base: string;
  private token?: string;
  private fetchImpl: typeof fetch;

  constructor(opts: { baseUrl: string; token?: string; fetchImpl?: typeof fetch }) {
    this.base = opts.baseUrl.replace(/\/$/, "");
    this.token = opts.token;
    this.fetchImpl = opts.fetchImpl ?? fetch;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await this.fetchImpl(`${this.base}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      throw new OmnigentHttpError(method, path, response.status, await response.text());
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  health() {
    return this.request<{ ok?: boolean }>("GET", "/health");
  }

  version() {
    return this.request<Record<string, unknown>>("GET", "/api/version");
  }

  info() {
    return this.request<Record<string, unknown>>("GET", "/v1/info");
  }

  listProjects() {
    return this.request<OmnigentList<OmnigentProject>>("GET", "/v1/projects");
  }

  createProject(name: string, config: Record<string, unknown> = {}) {
    return this.request<OmnigentProject>("POST", "/v1/projects", { name, config });
  }

  patchProject(id: string, patch: { name?: string; config?: Record<string, unknown> }) {
    return this.request<OmnigentProject>("PATCH", `/v1/projects/${encodeURIComponent(id)}`, patch);
  }

  deleteProject(id: string) {
    return this.request<void>("DELETE", `/v1/projects/${encodeURIComponent(id)}`);
  }

  listAgents() {
    return this.request<OmnigentList<OmnigentAgent>>("GET", "/v1/agents");
  }

  listHosts() {
    return this.request<{ hosts: OmnigentHost[] }>("GET", "/v1/hosts");
  }

  createSession(body: {
    agent_id: string;
    initial_items: unknown[];
    title?: string;
    labels?: Record<string, string>;
    host_id?: string;
    workspace?: string;
    harness_override?: string;
  }) {
    return this.request<OmnigentSession>("POST", "/v1/sessions", body);
  }

  fileSession(sessionId: string, projectId: string) {
    return this.request<OmnigentSession>(
      "PATCH",
      `/v1/sessions/${encodeURIComponent(sessionId)}`,
      { project_id: projectId }
    );
  }

  sendMessage(sessionId: string, text: string) {
    return this.request<void>("POST", `/v1/sessions/${encodeURIComponent(sessionId)}/events`, {
      type: "message",
      data: {
        role: "user",
        content: [{ type: "input_text", text }],
      },
    });
  }

  stopSession(sessionId: string) {
    return this.request<void>("POST", `/v1/sessions/${encodeURIComponent(sessionId)}/events`, {
      type: "stop_session",
      data: {},
    });
  }

  getSession(sessionId: string) {
    return this.request<OmnigentSession>("GET", `/v1/sessions/${encodeURIComponent(sessionId)}`);
  }

  listItems(sessionId: string, query = "") {
    return this.request<OmnigentList<OmnigentItem>>(
      "GET",
      `/v1/sessions/${encodeURIComponent(sessionId)}/items${query}`
    );
  }

  resolveElicitation(
    sessionId: string,
    elicitationId: string,
    body: {
      action: "accept" | "decline" | "cancel";
      content?: Record<string, string | number | boolean | string[] | null>;
    }
  ) {
    return this.request<{ queued?: boolean }>(
      "POST",
      `/v1/sessions/${encodeURIComponent(sessionId)}/elicitations/${encodeURIComponent(elicitationId)}/resolve`,
      body
    );
  }

  listChildren(sessionId: string) {
    return this.request<OmnigentList<OmnigentChildSession> | OmnigentChildSession[]>(
      "GET",
      `/v1/sessions/${encodeURIComponent(sessionId)}/child_sessions`
    );
  }
}

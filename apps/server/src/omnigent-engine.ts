/**
 * OmnigentEngine — thin compatibility wrapper around the typed provider
 * client. The durable Work Item/Attempt is created by routes before this
 * adapter performs network I/O.
 */
import type { HumanGate, MsgRole, Session, TranscriptMsg } from "@omnicowork/core";
import type { DispatchResult, Engine, EngineRunStatus } from "./engine.js";
import { resolveRoute } from "./engine.js";
import { Store } from "./store.js";
import {
  OmnigentClient,
  OMNIGENT_TESTED_COMMIT,
} from "./providers/omnigent/client.js";

const now = () => Date.now();

export class OmnigentEngine implements Engine {
  readonly name = "omnigent" as const;
  readonly testedCommit = OMNIGENT_TESTED_COMMIT;
  readonly client: OmnigentClient;

  constructor(
    private store: Store,
    opts: { baseUrl?: string; token?: string; fetchImpl?: typeof fetch } = {}
  ) {
    this.client = new OmnigentClient({
      baseUrl: opts.baseUrl ?? process.env.OMNIGENT_URL ?? "http://localhost:6767",
      token: opts.token ?? process.env.OMNIGENT_TOKEN,
      fetchImpl: opts.fetchImpl,
    });
  }

  async health(): Promise<boolean> {
    try {
      await this.client.health();
      return true;
    } catch {
      return false;
    }
  }

  async createRuntimeProject(
    name: string,
    config: Record<string, unknown> = {}
  ): Promise<{ id: string; name: string }> {
    const project = await this.client.createProject(name, config);
    return { id: project.id, name: project.name };
  }

  async providerDiagnostics(): Promise<Record<string, unknown>> {
    const [version, info, projects, hosts, agents] = await Promise.all([
      this.client.version(),
      this.client.info(),
      this.client.listProjects(),
      this.client.listHosts(),
      this.client.listAgents(),
    ]);
    return {
      reachable: true,
      testedCommit: this.testedCommit,
      version,
      info,
      projectCount: projects.data.length,
      hostCount: hosts.hosts.length,
      onlineHostCount: hosts.hosts.filter((host) => host.status === "online").length,
      agentCount: agents.data.length,
    };
  }

  async dispatch(opts: {
    prompt: string;
    projectId: string;
    agent: string;
    hostId?: string;
    workspace?: string;
  }): Promise<DispatchResult> {
    const routed =
      opts.agent === "auto"
        ? resolveRoute(this.store.rules, opts.prompt)
        : { harness: opts.agent as Session["harness"], note: "" };
    const agents = await this.client.listAgents();
    const aliases: Record<string, string[]> = {
      codex: ["codex", "codex-native"],
      "claude-code": ["claude-native", "claude-code", "claude-sdk"],
    };
    const desired = aliases[routed.harness] ?? [routed.harness];
    const byHarness = (harness: string) =>
      agents.data.find(
        (agent) =>
          agent.name === `${harness}-ui` ||
          ((agent.harness === harness || agent.config?.harness === harness) &&
            agent.name?.endsWith("-ui"))
      ) ??
      agents.data.find(
        (agent) => agent.harness === harness || agent.config?.harness === harness
      );
    const selected =
      (opts.agent === "orchestrator"
        ? agents.data.find((agent) => agent.name === "polly")
        : agents.data.find(
            (agent) => agent.id === opts.agent || agent.name === opts.agent
          ) ?? desired.map(byHarness).find(Boolean));
    if (!selected) {
      throw new Error(`Omnigent has no configured agent for "${opts.agent}"`);
    }
    const selectedHarness = selected.harness ?? selected.config?.harness ?? routed.harness;
    const hosts = await this.client.listHosts();
    const host =
      (opts.hostId
        ? hosts.hosts.find((value) => value.host_id === opts.hostId)
        : undefined) ??
      hosts.hosts.find(
        (value) =>
          value.status === "online" &&
          (value.configured_harnesses?.[selectedHarness] === true ||
            value.configured_harnesses?.[routed.harness] === true)
      ) ??
      hosts.hosts.find((value) => value.status === "online");
    if (!host) throw new Error("Omnigent has no online host for this execution");
    if (!opts.workspace?.startsWith("/")) {
      throw new Error("Workspace runtime path must be an absolute path");
    }

    // Create empty first. The remote ID is persisted locally before Project
    // filing or message dispatch so partial failure remains recoverable.
    const created = await this.client.createSession({
      agent_id: selected.id,
      initial_items: [],
      title: opts.prompt.slice(0, 80),
      labels: { omnicowork_workspace: opts.projectId },
      host_id: host.host_id,
      workspace: opts.workspace,
    });
    if (!created.id) throw new Error("Omnigent create session response did not include an id");

    const id = this.store.allocSessionId();
    const session: Session = {
      id,
      providerSessionId: created.id,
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
          text: `${routed.note ? routed.note + " · " : ""}omnigent session ${created.id} created · ${selectedHarness} · host ${host.name ?? host.host_id}`,
          at: now(),
        },
      ],
    };
    this.store.upsertSession(session);

    try {
      await this.client.fileSession(created.id, opts.projectId);
      await this.client.sendMessage(created.id, opts.prompt);
      return { sessionId: id, providerSessionId: created.id };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.store.addMsg(
        id,
        {
          role: "system",
          who: "system",
          text: `dispatch failed after remote session creation: ${message}`,
          at: now(),
        },
        "waiting"
      );
      return { sessionId: id, providerSessionId: created.id, error: message };
    }
  }

  async send(
    sessionId: number,
    text: string,
    who: string,
    role: "you" | "teammate"
  ): Promise<void> {
    const session = this.store.session(sessionId);
    if (!session?.providerSessionId) {
      throw new Error(`session ${sessionId} has no persisted Omnigent session id`);
    }
    this.store.addMsg(sessionId, { role, who, text, at: now() }, "working");
    try {
      await this.client.sendMessage(session.providerSessionId, text);
    } catch (error) {
      this.store.addMsg(
        sessionId,
        {
          role: "system",
          who: "system",
          text: `follow-up failed: ${error instanceof Error ? error.message : String(error)}`,
          at: now(),
        },
        "waiting"
      );
      throw error;
    }
  }

  async askReviewer(sessionId: number): Promise<void> {
    this.store.addMsg(sessionId, {
      role: "system",
      who: "system",
      text: "Reviewer dispatch is represented as a new Attempt or harness-native delegation in M1.",
      at: now(),
    });
  }

  async stop(sessionId: number): Promise<void> {
    const session = this.store.session(sessionId);
    if (!session?.providerSessionId) {
      throw new Error(`session ${sessionId} has no persisted Omnigent session id`);
    }
    await this.client.stopSession(session.providerSessionId);
    this.store.addMsg(
      sessionId,
      { role: "system", who: "system", text: "richard stopped the agent", at: now() },
      "waiting"
    );
  }

  async inspect(sessionId: number): Promise<EngineRunStatus> {
    const session = this.store.session(sessionId);
    if (!session?.providerSessionId) {
      throw new Error(`session ${sessionId} has no persisted Omnigent session id`);
    }
    const [remote, itemsPage, childrenPage] = await Promise.all([
      this.client.getSession(session.providerSessionId),
      this.client.listItems(session.providerSessionId, "?limit=1000&order=asc"),
      this.client.listChildren(session.providerSessionId).catch(() => []),
    ]);
    const items = itemsPage.data;
    const errorItem = [...(remote.items ?? []), ...items]
      .reverse()
      .find((item) => item.type === "error");
    const errorSummary =
      errorItem?.data?.message ??
      (typeof remote.last_task_error === "string" ? remote.last_task_error : undefined);
    let status: EngineRunStatus["status"];
    if (remote.status === "failed") status = "failed";
    else if (["stopped", "cancelled", "archived"].includes(remote.status ?? "")) status = "stopped";
    else if (remote.status === "waiting" || (remote.pending_elicitations?.length ?? 0) > 0) {
      status = "waiting";
    } else if (remote.status === "idle" && !remote.active_response_id) {
      status = errorSummary ? "failed" : "succeeded";
    } else status = "running";

    const transcript = items.flatMap<TranscriptMsg>((item, index) => {
      if (item.type !== "message" || !Array.isArray(item.content)) return [];
      const text = item.content
        .map((block) => (typeof block.text === "string" ? block.text : ""))
        .filter(Boolean)
        .join("\n");
      if (!text) return [];
      const role: MsgRole =
        item.role === "user" ? "you" : item.role === "assistant" ? "worker" : "system";
      return [{
        role,
        who: role === "you" ? "richard" : role === "worker" ? session.harness : "system",
        text,
        at: session.transcript[0]?.at ?? now() + index,
      }];
    });
    const currentVisible = session.transcript
      .filter((message) => message.role !== "system")
      .map(({ role, text }) => ({ role, text }));
    const nextVisible = transcript.map(({ role, text }) => ({ role, text }));
    const nextSessionStatus =
      status === "succeeded" ? "archived" : status === "running" ? "working" : "waiting";
    if (
      JSON.stringify(currentVisible) !== JSON.stringify(nextVisible) ||
      session.status !== nextSessionStatus
    ) {
      this.store.upsertSession({
        ...session,
        status: nextSessionStatus,
        transcript: [
          ...transcript,
          ...session.transcript.filter((message) => message.role === "system"),
        ],
      });
    }

    const children = Array.isArray(childrenPage) ? childrenPage : childrenPage.data;
    for (const child of children) {
      const existing = this.store.sessions.find(
        (value) => value.providerSessionId === child.id
      );
      const childStatus =
        child.current_task_status === "idle" && !child.busy
          ? "archived"
          : child.current_task_status === "running" || child.busy
            ? "working"
            : "waiting";
      if (
        existing &&
        existing.status === childStatus &&
        existing.title === (child.title ?? "Sub-agent work") &&
        existing.parentSessionId === session.id
      ) {
        continue;
      }
      this.store.upsertSession({
        id: existing?.id ?? this.store.allocSessionId(),
        providerSessionId: child.id,
        parentSessionId: session.id,
        title: child.title ?? "Sub-agent work",
        projectId: session.projectId,
        harness: session.harness,
        status: childStatus,
        participants: existing?.participants ?? ["richard"],
        transcript: existing?.transcript ?? [],
        files: existing?.files ?? [],
      });
    }

    const attempt = this.store.attempts.find((value) => value.rootSessionId === session.id);
    const workItem = attempt
      ? this.store.workItems.find((value) => value.id === attempt.workItemId)
      : undefined;
    if (attempt && workItem) {
      const pendingIds = new Set<string>();
      for (const elicitation of remote.pending_elicitations ?? []) {
        if (!elicitation.elicitation_id) continue;
        pendingIds.add(elicitation.elicitation_id);
        const gateId = `gate:omnigent:${elicitation.elicitation_id}`;
        if (this.store.gates.some((value) => value.id === gateId)) continue;
        const question =
          elicitation.params?.message ??
          elicitation.params?.content_preview ??
          "Approval required";
        this.store.upsertGate({
          id: gateId,
          workItemId: workItem.id,
          attemptId: attempt.id,
          providerGateId: elicitation.elicitation_id,
          providerSessionId:
            elicitation.params?.target_session_id ?? session.providerSessionId,
          providerPayload: elicitation as Record<string, unknown>,
          question,
          options: ["Approve", "Decline"],
          status: "open",
          createdAt: now(),
        });
        this.store.upsertWorkItem({
          ...workItem,
          status: "blocked",
          updatedAt: now(),
        });
      }
      for (const gate of this.store.gates.filter(
        (value) =>
          value.attemptId === attempt.id &&
          value.status === "open" &&
          value.providerGateId &&
          !pendingIds.has(value.providerGateId)
      )) {
        this.store.upsertGate({ ...gate, status: "dismissed", resolvedAt: now() });
      }

      const latestAssistant = [...transcript]
        .reverse()
        .find((message) => message.role === "worker");
      const outcomeId = `outcome:${attempt.id}:result`;
      if (
        status === "succeeded" &&
        latestAssistant &&
        !this.store.outcomes.some((value) => value.id === outcomeId)
      ) {
        this.store.upsertOutcome({
          id: outcomeId,
          workItemId: workItem.id,
          attemptId: attempt.id,
          kind: "text",
          title: `${workItem.title} result`,
          uri: `/sessions/${session.id}`,
          summary: latestAssistant.text,
          metadata: { providerSessionId: session.providerSessionId },
          createdAt: now(),
        });
      }
    }

    return { status, errorSummary };
  }

  async resolveGate(gate: HumanGate, resolution: string): Promise<void> {
    if (!gate.providerGateId || !gate.providerSessionId) return;
    const normalized = resolution.trim().toLowerCase();
    const action =
      normalized === "decline" ||
      normalized === "reject" ||
      normalized === "no" ||
      normalized.startsWith("do not")
        ? "decline"
        : "accept";
    await this.client.resolveElicitation(
      gate.providerSessionId,
      gate.providerGateId,
      { action }
    );
  }

  async continueFrom(artifactId: string): Promise<number> {
    const artifact = this.store.artifacts.find((value) => value.id === artifactId);
    if (!artifact) throw new Error(`artifact ${artifactId} not found`);
    const workspace = this.store.workspaces.find(
      (value) =>
        value.id === artifact.projectId || value.omnigentProjectId === artifact.projectId
    );
    if (!workspace?.runtimeWorkspace) {
      throw new Error(
        "Continuing this artifact requires a Workspace with an absolute execution location"
      );
    }
    const latest = artifact.versions[artifact.versions.length - 1];
    const result = await this.dispatch({
      prompt: `Continue working on "${artifact.title}" from v${latest.n}. Current content:\n\n${latest.content}`,
      projectId: workspace.omnigentProjectId ?? workspace.id,
      agent: "auto",
      hostId: workspace.omnigentHostId,
      workspace: workspace.runtimeWorkspace,
    });
    return result.sessionId;
  }
}

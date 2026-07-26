import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { OmnigentEngine } from "../../omnigent-engine.js";
import { Store } from "../../store.js";
import { OmnigentClient, OmnigentHttpError } from "./client.js";

function response(body: unknown, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("Project and session commands use the current Omnigent contract", async () => {
  const calls: { url: string; method: string; body?: any }[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method: init?.method ?? "GET", body });
    if (url.endsWith("/v1/projects")) {
      return response({ id: "proj_1", object: "project", name: body.name, config: body.config });
    }
    if (url.endsWith("/v1/hosts")) {
      return response({ hosts: [{ host_id: "host_1", status: "online" }] });
    }
    if (url.endsWith("/v1/sessions")) {
      return response({ id: "conv_1", status: "idle" });
    }
    if (init?.method === "PATCH") return response({ id: "conv_1", project_id: body.project_id });
    return response({}, 202);
  };
  const client = new OmnigentClient({ baseUrl: "http://omnigent.test", fetchImpl });

  await client.createProject("Launch", { harness: "codex" });
  const hosts = await client.listHosts();
  await client.createSession({
    agent_id: "agent_1",
    initial_items: [],
    title: "Prepare launch",
    labels: { omnicowork_workspace: "launch" },
    host_id: hosts.hosts[0].host_id,
    workspace: "/workspaces/launch",
  });
  await client.fileSession("conv_1", "proj_1");
  await client.sendMessage("conv_1", "Prepare launch");
  await client.stopSession("conv_1");

  assert.deepEqual(calls[0].body, { name: "Launch", config: { harness: "codex" } });
  assert.deepEqual(calls[1], {
    url: "http://omnigent.test/v1/hosts",
    method: "GET",
    body: undefined,
  });
  assert.deepEqual(calls[2].body, {
    agent_id: "agent_1",
    initial_items: [],
    title: "Prepare launch",
    labels: { omnicowork_workspace: "launch" },
    host_id: "host_1",
    workspace: "/workspaces/launch",
  });
  assert.deepEqual(calls[3].body, { project_id: "proj_1" });
  assert.deepEqual(calls[4].body, {
    type: "message",
    data: {
      role: "user",
      content: [{ type: "input_text", text: "Prepare launch" }],
    },
  });
  assert.deepEqual(calls[5].body, { type: "stop_session", data: {} });
});

test("provider status and response body remain available to callers", async () => {
  const client = new OmnigentClient({
    baseUrl: "http://omnigent.test",
    fetchImpl: async () => response({ detail: "not authorized" }, 403),
  });
  await assert.rejects(
    () => client.listProjects(),
    (error: unknown) =>
      error instanceof OmnigentHttpError &&
      error.status === 403 &&
      error.responseBody.includes("not authorized")
  );
});

test("automatic routing prefers the ordinary UI worker over a specialized persona", async () => {
  const dir = mkdtempSync(join(tmpdir(), "omnicowork-routing-test-"));
  const store = new Store(join(dir, "workspace.db"), "omnigent");
  let createdAgentId = "";
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (url.endsWith("/v1/agents")) {
      return response({
        object: "list",
        data: [
          { id: "debby", name: "debby", harness: "claude-sdk" },
          { id: "plain", name: "claude-native-ui", harness: "claude-native" },
        ],
      });
    }
    if (url.endsWith("/v1/hosts")) {
      return response({
        hosts: [
          {
            host_id: "host_1",
            status: "online",
            configured_harnesses: { "claude-native": true },
          },
        ],
      });
    }
    if (url.endsWith("/v1/sessions") && init?.method === "POST") {
      createdAgentId = body.agent_id;
      return response({ id: "conv_1", status: "idle" });
    }
    if (init?.method === "PATCH") return response({ id: "conv_1" });
    return response({}, 202);
  };
  try {
    const engine = new OmnigentEngine(store, {
      baseUrl: "http://omnigent.test",
      fetchImpl,
    });
    const result = await engine.dispatch({
      prompt: "Summarize this repository",
      projectId: "project_1",
      agent: "auto",
      workspace: "/workspaces/repo",
    });
    assert.equal(result.providerSessionId, "conv_1");
    assert.equal(createdAgentId, "plain");
    assert.equal(store.sessions[0]?.harness, "claude-code");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

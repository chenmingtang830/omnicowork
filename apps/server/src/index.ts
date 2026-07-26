#!/usr/bin/env node
/**
 * OmniCowork server — REST + WS over the workspace store.
 *   --demo        canned DemoEngine (default when no omnigent reachable)
 *   --engine=omnigent   real engine (experimental; needs OMNIGENT_URL)
 *   --port, --db  overrides (env: PORT, OC_DB, OMNIGENT_URL, OMNIGENT_TOKEN)
 */
import { serve } from "@hono/node-server";
import { WebSocketServer, WebSocket } from "ws";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ServerEvent } from "@omnicowork/core";
import type { Engine } from "./engine.js";
import { Store } from "./store.js";
import { DemoEngine } from "./demo-engine.js";
import { OmnigentEngine } from "./omnigent-engine.js";
import { buildApp } from "./routes.js";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

const port = Number(opt("port") ?? process.env.PORT ?? 4400);
const hostname = process.env.OC_HOST ?? "127.0.0.1";
const engineChoice = opt("engine") ?? (flag("demo") ? "demo" : process.env.OC_ENGINE ?? "demo");
const allowedOrigins = (
  process.env.OC_ALLOWED_ORIGINS ??
  "http://localhost:3000,http://127.0.0.1:3000"
)
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const dataDir = join(homedir(), ".omnicowork");
mkdirSync(dataDir, { recursive: true });
const dbPath = opt("db") ?? process.env.OC_DB ?? join(dataDir, engineChoice === "demo" ? "demo.db" : "workspace.db");

const store = new Store(dbPath, engineChoice === "omnigent" ? "omnigent" : "demo");
const engine: Engine =
  engineChoice === "omnigent" ? new OmnigentEngine(store) : new DemoEngine(store);
const defaultRuntimeWorkspace = process.env.OC_DEFAULT_WORKSPACE ?? process.cwd();

if (engineChoice === "omnigent" && store.workspaces.length === 0) {
  const now = Date.now();
  store.upsertWorkspace({
    id: "my-work",
    name: "My work",
    description: "",
    runtimeWorkspace: defaultRuntimeWorkspace,
    bindingStatus: "unbound",
    createdAt: now,
    updatedAt: now,
  });
}

const app = buildApp(store, engine, { defaultRuntimeWorkspace, allowedOrigins });
const server = serve({ fetch: app.fetch, port, hostname }, (info) => {
  console.log(
    `omnicowork server · engine=${engine.name} · http://${hostname}:${info.port} · db=${dbPath}`
  );
});

/* ---------------- WS: snapshot on connect, events on mutation ------------- */

const wss = new WebSocketServer({ noServer: true });
(server as unknown as import("node:http").Server).on("upgrade", (req, socket, head) => {
  const origin = req.headers.origin;
  if (
    req.url === "/api/ws" &&
    (!origin || allowedOrigins.includes(origin))
  ) {
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
  } else {
    socket.destroy();
  }
});

wss.on("connection", (ws: WebSocket) => {
  ws.send(JSON.stringify({ type: "snapshot", snapshot: store.snapshot() } satisfies ServerEvent));
});

store.bus.on("event", (ev: ServerEvent) => {
  const payload = JSON.stringify(ev);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(payload);
  }
});

let monitor: ReturnType<typeof setInterval> | undefined;
if (engine.inspect) {
  const refreshActiveAttempts = async () => {
    const active = store.attempts.filter(
      (attempt) => attempt.status === "running" || attempt.status === "waiting"
    );
    await Promise.allSettled(
      active.map((attempt) => app.request(`/api/attempts/${encodeURIComponent(attempt.id)}`))
    );
  };
  void refreshActiveAttempts();
  monitor = setInterval(() => void refreshActiveAttempts(), 3000);
  monitor.unref();
}

let shuttingDown = false;
const shutdown = () => {
  if (shuttingDown) return;
  shuttingDown = true;
  if (monitor) clearInterval(monitor);
  for (const client of wss.clients) client.terminate();
  wss.close();
  server.close(() => {
    store.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

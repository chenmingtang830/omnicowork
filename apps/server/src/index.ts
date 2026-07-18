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
import { Store } from "./store.js";
import { DemoEngine } from "./demo-engine.js";
import { OmnigentEngine } from "./omnigent-engine.js";
import { buildApp } from "./routes.js";

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];

const port = Number(opt("port") ?? process.env.PORT ?? 4400);
const engineChoice = opt("engine") ?? (flag("demo") ? "demo" : process.env.OC_ENGINE ?? "demo");

const dataDir = join(homedir(), ".omnicowork");
mkdirSync(dataDir, { recursive: true });
const dbPath = opt("db") ?? process.env.OC_DB ?? join(dataDir, engineChoice === "demo" ? "demo.db" : "workspace.db");

const store = new Store(dbPath, engineChoice === "omnigent" ? "omnigent" : "demo");
const engine = engineChoice === "omnigent" ? new OmnigentEngine(store) : new DemoEngine(store);

const app = buildApp(store, engine);
const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`omnicowork server · engine=${engine.name} · http://localhost:${info.port} · db=${dbPath}`);
});

/* ---------------- WS: snapshot on connect, events on mutation ------------- */

const wss = new WebSocketServer({ noServer: true });
(server as unknown as import("node:http").Server).on("upgrade", (req, socket, head) => {
  if (req.url === "/api/ws") {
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

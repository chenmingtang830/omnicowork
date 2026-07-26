#!/usr/bin/env node

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const omnigentUrl = (process.env.OMNIGENT_URL ?? "http://127.0.0.1:6767").replace(/\/$/, "");
const apiUrl = process.env.OMNICOWORK_URL ?? "http://127.0.0.1:4400";
const webUrl = process.env.OMNICOWORK_WEB_URL ?? "http://127.0.0.1:3000";
const apiPort = new URL(apiUrl).port || "4400";
const webPort = new URL(webUrl).port || "3000";
const webOrigin = new URL(webUrl).origin;
const allowedOrigins =
  process.env.OC_ALLOWED_ORIGINS ??
  [
    webOrigin,
    `http://localhost:${webPort}`,
    `http://127.0.0.1:${webPort}`,
  ].filter((value, index, values) => values.indexOf(value) === index).join(",");
const children = [];
let startedOmnigentServer = false;
let stopping = false;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function json(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

async function waitFor(check, label, timeout = 30_000) {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await check();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await wait(500);
  }
  throw new Error(`${label} did not become ready${lastError ? `: ${lastError.message}` : ""}`);
}

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: "inherit",
    env: process.env,
    ...options,
  });
  children.push(child);
  child.on("exit", (code, signal) => {
    if (!stopping && code !== 0) {
      console.error(`${command} exited unexpectedly (${signal ?? code})`);
      void shutdown(1);
    }
  });
  return child;
}

function sqliteLoads() {
  return spawnSync(
    process.execPath,
    ["-e", "new (require('better-sqlite3'))(':memory:').close()"],
    {
      cwd: root,
      stdio: "ignore",
      env: process.env,
    }
  ).status === 0;
}

function ensureSqliteBinding() {
  if (sqliteLoads()) return;

  const npmCli = process.env.npm_execpath;
  console.log(
    `Rebuilding the local SQLite binding for Node ${process.versions.node}…`
  );
  const result =
    npmCli && existsSync(npmCli)
      ? spawnSync(process.execPath, [npmCli, "rebuild", "better-sqlite3"], {
          cwd: root,
          stdio: "inherit",
          env: process.env,
        })
      : spawnSync("npm", ["rebuild", "better-sqlite3"], {
          cwd: root,
          stdio: "inherit",
          env: process.env,
        });

  if (result.status !== 0 || !sqliteLoads()) {
    throw new Error(
      "The SQLite binding does not match this Node runtime. Run `npm rebuild better-sqlite3` with the same Node version, then retry."
    );
  }
}

async function ensureOmnigent() {
  try {
    await json(`${omnigentUrl}/health`);
  } catch {
    const target = new URL(omnigentUrl);
    if (!["127.0.0.1", "localhost", "::1"].includes(target.hostname)) {
      throw new Error(
        `The configured Omnigent server at ${omnigentUrl} is unreachable. OmniCowork only auto-starts loopback runtimes.`
      );
    }
    console.log("Starting the local Omnigent server…");
    const result = spawnSync(
      "omnigent",
      [
        "server",
        "--background",
        "--no-open",
        "--port",
        target.port || "6767",
      ],
      {
        cwd: root,
        stdio: "inherit",
        env: process.env,
      }
    );
    if (result.status !== 0) throw new Error("Could not start the Omnigent server");
    startedOmnigentServer = true;
    await waitFor(() => json(`${omnigentUrl}/health`), "Omnigent server");
  }

  let hosts = await json(`${omnigentUrl}/v1/hosts`);
  if (!hosts.hosts?.some((host) => host.status === "online")) {
    try {
      hosts = await waitFor(
        async () => {
          const next = await json(`${omnigentUrl}/v1/hosts`);
          return next.hosts?.some((host) => host.status === "online")
            ? next
            : false;
        },
        "existing Omnigent host",
        10_000
      );
    } catch {
      // No existing host reconnected; start one below.
    }
  }
  if (!hosts.hosts?.some((host) => host.status === "online")) {
    console.log("Starting the local Omnigent execution host…");
    start("omnigent", [
      "host",
      "--server",
      omnigentUrl,
      "--non-interactive",
    ]);
    await waitFor(
      async () => {
        const next = await json(`${omnigentUrl}/v1/hosts`);
        return next.hosts?.some((host) => host.status === "online");
      },
      "Omnigent host",
      45_000
    );
  }
}

async function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children.reverse()) {
    if (!child.killed) child.kill("SIGTERM");
  }
  if (startedOmnigentServer) {
    spawnSync("omnigent", ["server", "stop"], {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    });
  }
  process.exit(code);
}

async function main() {
  const serverEntry = join(root, "apps/server/dist/index.js");
  const nextEntry = [
    join(root, "apps/web/node_modules/next/dist/bin/next"),
    join(root, "node_modules/next/dist/bin/next"),
  ].find(existsSync);
  const nextBuild = join(root, "apps/web/.next/BUILD_ID");
  if (!nextEntry || ![serverEntry, nextBuild].every(existsSync)) {
    throw new Error("Production files are missing. Run `npm run build` once, then retry.");
  }

  ensureSqliteBinding();
  await ensureOmnigent();

  try {
    await json(`${apiUrl}/health`);
    console.log(`Using the running OmniCowork API at ${apiUrl}`);
  } catch {
    start(process.execPath, [serverEntry, "--engine=omnigent", `--port=${apiPort}`], {
      env: {
        ...process.env,
        OMNIGENT_URL: omnigentUrl,
        OC_ALLOWED_ORIGINS: allowedOrigins,
      },
    });
    await waitFor(() => json(`${apiUrl}/health`), "OmniCowork API");
  }

  try {
    const response = await fetch(webUrl);
    if (!response.ok) throw new Error(String(response.status));
    console.log(`Using the running OmniCowork web app at ${webUrl}`);
  } catch {
    start(process.execPath, [nextEntry, "start", "-p", webPort], {
      cwd: join(root, "apps/web"),
    });
    await waitFor(async () => (await fetch(webUrl)).ok, "OmniCowork web app");
  }

  console.log(`\nOmniCowork is ready: ${webUrl}`);
  console.log("Press Ctrl-C to stop services started by this launcher.");
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

main().catch((error) => {
  console.error(`OmniCowork could not start: ${error.message}`);
  void shutdown(1);
});

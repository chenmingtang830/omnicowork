#!/usr/bin/env node
/**
 * omnicowork / ocw — thin CLI over the OmniCowork server API.
 * Scriptable by humans and agents alike (SPEC §4.9).
 */
import { OmniCoworkClient } from "@omnicowork/core";

const base = process.env.OMNICOWORK_URL ?? "http://localhost:4400";
const client = new OmniCoworkClient({ baseUrl: base });

const [cmd, ...rest] = process.argv.slice(2);
const opt = (name: string, short?: string): string | undefined => {
  const i = rest.findIndex((a) => a === `--${name}` || (short && a === `-${short}`));
  return i >= 0 ? rest[i + 1] : undefined;
};
const positional = rest.filter((a, i) => !a.startsWith("-") && (i === 0 || !rest[i - 1].startsWith("-")));

function table(rows: string[][]) {
  const widths = rows[0].map((_, c) => Math.max(...rows.map((r) => (r[c] ?? "").length)));
  for (const r of rows) console.log(r.map((v, c) => (v ?? "").padEnd(widths[c] + 2)).join(""));
}

async function main() {
  switch (cmd) {
    case "serve": {
      // Delegate to the server package (same process).
      process.argv = [process.argv[0], "omnicowork-server", ...rest];
      await import("@omnicowork/server");
      return;
    }
    case "new": {
      const prompt = positional[0];
      if (!prompt) throw new Error(`usage: ocw new "<prompt>" [-p project] [-a agent]`);
      const { sessionId } = await client.dispatch({
        prompt,
        projectId: opt("project", "p") ?? "acme-research",
        agent: opt("agent", "a") ?? "omnigent (auto)",
      });
      console.log(`session ${sessionId} started → ${base}/sessions/${sessionId}`);
      return;
    }
    case "ls": {
      const what = positional[0] ?? "sessions";
      const snap = await client.snapshot();
      if (what === "sessions")
        table([
          ["ID", "STATUS", "HARNESS", "TITLE"],
          ...snap.sessions.map((s) => [String(s.id), s.status, s.harness, s.title.slice(0, 60)]),
        ]);
      else if (what === "artifacts")
        table([
          ["ID", "KIND", "VER", "TITLE"],
          ...snap.artifacts.map((a) => [a.id, a.kind, `v${a.versions.at(-1)?.n ?? 0}`, a.title.slice(0, 60)]),
        ]);
      else if (what === "projects")
        table([["ID", "NAME", "DESCRIPTION"], ...snap.projects.map((p) => [p.id, p.name, p.description.slice(0, 50)])]);
      else throw new Error(`unknown list: ${what} (sessions|artifacts|projects)`);
      return;
    }
    case "open": {
      const id = positional[0];
      console.log(`${base.replace(/:\d+$/, ":3000")}/sessions/${id}`);
      return;
    }
    case "send": {
      const [id, ...words] = positional;
      await client.send(Number(id), words.join(" "));
      console.log("sent");
      return;
    }
    case "save": {
      const id = Number(positional[0]);
      const snap = await client.snapshot();
      const s = snap.sessions.find((x) => x.id === id);
      if (!s) throw new Error(`session ${id} not found`);
      const files = opt("files")?.split(",") ?? s.files.map((f) => f.path);
      const { artifactIds } = await client.save(id, files, opt("note"));
      console.log(`saved: ${artifactIds.join(", ")}`);
      return;
    }
    case "project": {
      const sub = positional[0];
      if (sub === "create") {
        const p = await client.createProject(positional[1], opt("description", "d") ?? "");
        console.log(`created project ${p.id}`);
      } else if (sub === "rename") {
        await client.patchProject(positional[1], { name: positional[2] });
        console.log("renamed");
      } else if (sub === "archive") {
        await client.patchProject(positional[1], { archived: true });
        console.log("archived");
      } else throw new Error("usage: ocw project create|rename|archive …");
      return;
    }
    default:
      console.log(`omnicowork (ocw) — self-hosted multiplayer cowork

usage:
  ocw serve [--demo] [--port=4400]     start the server (demo or omnigent engine)
  ocw new "<prompt>" [-p proj] [-a agent|"omnigent (auto)"|"orchestrator (fan-out)"]
  ocw ls [sessions|artifacts|projects]
  ocw send <sessionId> <text…>
  ocw save <sessionId> [--files a,b] [--note "…"]
  ocw open <sessionId>
  ocw project create <name> [-d desc] | rename <id> <name> | archive <id>

env: OMNICOWORK_URL (default http://localhost:4400)`);
  }
}

main().catch((e) => {
  console.error(String(e.message ?? e));
  process.exit(1);
});

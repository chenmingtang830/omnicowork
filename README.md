# OmniCowork

**Open-source multiplayer cowork — self-hosted, any agent, built-in
version control.**

OmniCowork is the open take on the agent-chat workflow: describe the
work, any [omnigent](https://github.com/omnigent-ai/omnigent) harness
(Claude Code, Codex, Pi, …) does it in a live session, teammates drop
into the same thread, a reviewer agent critiques on demand, and one
sentence can **fan out** to a parallel team of sessions — then finished
work settles into a versioned artifact library instead of dying in
scrollback.

```
one sentence ─▶ Session (chat IS the workspace)      ─▶ Artifacts
                ├─ worker drafts files live (panel)      ├─ v1, v2, …
                ├─ teammates & reviewer agent chime in   ├─ notes + session links
                ├─ fan-out: parent spawns parallel       └─ Continue working
                │  child sessions on mixed harnesses
                └─ board: In progress / Waiting / Settled
```

## Why this and not…

| | OmniCowork | Claude Cowork / ChatGPT-work | AO & coding orchestrators |
|---|---|---|---|
| Agents | **any harness, mixed + fan-out** | one vendor, one session | many, but coding-only |
| Hosting | **self-hosted / your cloud** | their cloud | mixed |
| Multiplayer | **shared session threads** | single-player | PR-centric |
| Output | **versioned artifact library** | files in chat scrollback | git branches/PRs |
| Source | **Apache-2.0** | closed | mixed |
| Telemetry | **zero** | — | — |

## Quickstart (demo mode — no keys, no agents)

```bash
git clone <this repo> omnicowork && cd omnicowork
npm install && npm run build
node apps/server/dist/index.js --demo &     # API :4400
npx --prefix apps/web next start apps/web   # web :3000
```

Open http://localhost:3000, hit **Send** on the prefilled brief, watch
the loop; then try agent → **orchestrator (fan-out)**. Real agents run
through omnigent (`--engine=omnigent`, experimental while M0 calibration
lands — see [docs/install.md](docs/install.md)). Cloud: [deploy/](deploy/README.md).

There's also a CLI: `ocw new "…" -p project`, `ocw ls artifacts`,
`ocw save <session>` — same API your agents can script.

## Architecture

TypeScript monorepo: `packages/core` (types + zod + client SDK) ·
`apps/server` (Hono + SQLite + WS; engines: demo, omnigent) ·
`apps/web` (Next.js) · `apps/cli`. The omnigent server supplies
harnesses, auth, sandboxes, and session sharing; OmniCowork adds the
workspace: sessions-as-threads, files panel, artifacts, board, routing.
**Zero telemetry.**

Docs: [install](docs/install.md) · [concepts](docs/concepts.md) ·
[troubleshooting](docs/troubleshooting.md) · [FAQ](docs/faq.md) ·
[SPEC](docs/SPEC.md) · [POSITIONING](docs/POSITIONING.md) (red lines) ·
[ROADMAP](docs/ROADMAP.md) · [contributing](CONTRIBUTING.md)

## License

Apache-2.0.

# OmniCowork

**Open-source multiplayer cowork — self-hosted, any agent, built-in
version control.**

OmniCowork is the open take on the agent-chat workflow: describe the
work, any [omnigent](https://github.com/omnigent-ai/omnigent) harness
(Claude Code, Codex, Pi, …) does it in a live session, teammates drop in
to steer, a reviewer agent critiques on demand — and finished work
settles into a versioned artifact library instead of dying in
scrollback.

## Why

- **Multiplayer.** Sessions are shareable: teammates watch live, post
  into the thread, and (soon) co-drive. Claude Cowork is single-player;
  this isn't.
- **Any agent.** Workers, reviewers, and one-sentence **fan-out** to a
  team of parallel sessions on mixed harnesses (polly pattern) — no
  vendor lock-in, ever.
- **Self-hosted.** `npx omnicowork` locally, or Docker/Railway/Render/Fly
  in the cloud with agents in omnigent's managed sandboxes. Zero
  telemetry — your instance talks only to your own model providers.
- **Built-in version control (of finished things).** One click —
  *Complete & save to Artifacts* — snapshots the session's deliverables
  as versioned artifacts, each linked to the conversation that made it.
  *Continue working* reopens any artifact in a fresh session with its
  history imported.

## The model in one diagram

```
one sentence ─▶ Session (chat IS the workspace)      ─▶ Artifacts
                ├─ worker agent drafts files live        ├─ v1, v2, …
                ├─ teammates & reviewer agent chime in   ├─ notes + session links
                └─ board: In progress / Waiting / Settled└─ Continue working
```

Docs: [SPEC](docs/SPEC.md) · [POSITIONING](docs/POSITIONING.md) (object
model & red lines) · [ROADMAP](docs/ROADMAP.md) ·
[skills curation](skills/CURATION.md)

## Status

Pre-alpha. The chat-first UX is fully explorable as a mock-backed
prototype in [web/](web/README.md) (`npm run dev`, or the future
`--demo` mode); the real omnigent-backed engine is milestone M0 in the
[roadmap](docs/ROADMAP.md). Architecture (M0+): TypeScript monorepo —
Hono server + Next.js web + shared core + CLI ([server/](server/README.md)).

## License

Apache-2.0.

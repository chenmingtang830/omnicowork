# OmniCowork

**Open-source multiplayer cowork — self-hosted, any agent, built-in version control.**

OmniCowork is a knowledge-work orchestration layer built on
[omnigent](https://github.com/omnigent-ai/omnigent). Agents do the work —
research, documents, analyses, decks — and OmniCowork gives your team the
harness around them: versioned artifacts, semantic diffs, a review loop that
routes feedback back into the live agent session, and approval policies that
gate what ships.

Think of it as **version control for knowledge work**: agents commit, humans
review, policies protect.

## Why

- **Multiplayer.** Claude Cowork is single-player and local. OmniCowork
  sessions are shared: teammates watch, comment, take over, and approve.
- **Any agent.** Built on omnigent's meta-harness — Claude Code, Codex,
  Cursor, OpenCode, Pi, or your own YAML-defined agents, mixed freely.
  No model or vendor lock-in.
- **Self-hosted.** Your artifacts, your sessions, your audit trail, on your
  infrastructure.
- **Built-in version control.** Every agent work product is a versioned
  artifact. Each round of agent work becomes a *change request* with a
  semantic diff — what changed in meaning, not just in bytes. Review
  comments flow back into the originating session; the agent revises with
  full context. Policy gates decide what needs human sign-off.

## Architecture

```
┌─────────────────────────────────────────────────┐
│  web/        OmniCowork app (board, review UI,  │
│              semantic diff viewer)              │
├─────────────────────────────────────────────────┤
│  services/   Artifact store · diff pipeline ·   │
│  artifacts/  change requests · approval states  │
├─────────────────────────────────────────────────┤
│  agent/      Cowork agent config (+ optional    │
│  skills/     sub-agents) · knowledge-work skills│
├─────────────────────────────────────────────────┤
│  omnigent    Engine (pip dependency): sessions, │
│              harness adapters, cloud sandboxes, │
│              policies, real-time collaboration  │
└─────────────────────────────────────────────────┘
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the artifact model and
review-loop design, and [skills/CURATION.md](skills/CURATION.md) for the
skills sourcing policy.

## Status

Pre-alpha. The v0 milestone is the minimal loop:

1. Dispatch a task to a cowork agent (any harness).
2. Agent produces a Markdown artifact → auto-submitted as a change request.
3. Reviewer sees a semantic diff + change summary, comments inline.
4. Feedback re-enters the original session; agent revises.
5. Approve → version merges; policy gates enforce who must sign off.

Markdown-first by design (like git was text-first). Office formats arrive
via skills as import/export boundaries.

## License

Apache-2.0.

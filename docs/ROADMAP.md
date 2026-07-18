# OmniCowork Roadmap

> Object model and red lines live in [POSITIONING.md](POSITIONING.md);
> the full product definition is [SPEC.md](SPEC.md). This file is the
> sequence. Rewritten 2026-07 for the chat-first model (the earlier
> review-centric roadmap is superseded; its IA decisions — sidebar,
> projects overview, breadcrumbs, task attributes, agents config — carry
> forward unchanged).

**North star:** the open-source, multi-agent, self-hosted version of the
status-quo agent-chat workflow. Session = the conversation is the
workspace; Artifact = settled, versioned output. Three differentiators
only: multi-agent, open source, self-hosted.

---

## M0 — Real engine (prototype → product)

**Goal:** everything the prototype fakes becomes real against a local
omnigent server. Single user, localhost. The mock store survives as
`--demo` mode (it's the zero-install demo asset for launch).

- **TypeScript monorepo** (SPEC §5): Hono server + Next.js web +
  shared core package + CLI skeleton; SQLite + blob store; omnigent
  reached over its server API only.
- **Sessions**: create/attach omnigent sessions; stream transcript over
  WS; input queue semantics (messages never interrupt the current
  action) + hard Stop; system lines for routing/join/save events.
- **Files panel**: workers write deliverables into the session's
  `artifacts/` dir (bundled `cowork-artifact` skill); file watch → one
  live tab per file (Markdown rich, csv/image basic preview).
- **Save to Artifacts**: file checklist + note → each file settles as
  its own Artifact/next version. Session archives (read-only forever).
  `Continue working` → new session seeded with the latest version + a
  generated history summary.
- **Board / list**: columns In progress / Waiting on you / Settled from
  real session state; task attributes + full **project CRUD** stored
  locally.
- **Agents page**: surface omnigent's real config (auth status, models);
  worker/reviewer roles; keyword routing rules + **omnigent (auto)**
  resolution at dispatch.
- **Reviewer**: "Ask reviewer" messages the designated reviewer agent
  with the working files + thread context; critique posts into the thread.
- **Skills wave 1**: preinstall the curated bundle (CURATION.md vetting).
- Exit: **two weeks of dogfood** — Richard runs real knowledge work
  through it; ≥10 genuine artifacts saved; the loop never forces a
  terminal escape hatch.

## M1 — Open-source launch 🚀

**Goal:** a stranger installs it, reaches the money shot (reviewer
critique → worker fixes → save to Artifacts) in under 10 minutes, and
stars the repo. Launch is a product, not an announcement.

Product completeness:
- **Fan-out v1 (polly pattern)**: one sentence → the orchestrator agent
  spawns parallel child sessions on mixed harnesses; children appear as
  grouped board cards; the parent thread shows dispatch/completion and
  synthesis. Powered by omnigent `spawn` — engine-side nearly free; this
  is the second money shot in the launch GIF and the sharpest
  differentiation vs single-session Cowork.
- **Install**: one command (`npx omnicowork`), plus `docker compose up`
  (omnicowork + omnigent co-deployed) and one-click Railway/Render/Fly
  templates — cloud agents run in omnigent's managed sandboxes. First-run
  wizard: detect omnigent → connect one harness → guided first session.
- **`omnicowork` CLI** (`ocw`): new/ls/open/save/project — scriptable by
  humans and agents alike.
- **`--demo` mode**: ships the mock store — full product tour with zero
  keys/agents installed. Also deployed as the hosted demo site.
- **Session sharing v1**: surface omnigent's session sharing — a share
  link lets a teammate watch and post into the thread (identity =
  display name). Full team accounts wait for M2; the tagline's
  "multiplayer" must be demonstrably true at launch.
- Empty states, error states (harness offline, auth expired, omnigent
  down), loading/reconnect behavior. Dark mode. Keyboard: Enter to send,
  Cmd+K palette.

Repo & release hygiene:
- README: tagline, 90-second GIF of the money shot, quickstart,
  comparison table (vs Claude Cowork / ChatGPT-work / coding
  orchestrators), architecture sketch.
- Docs: install, connect-your-agents, concepts (session/artifact/save —
  one page each), troubleshooting, FAQ. Apache-2.0 (already), CONTRIBUTING,
  code of conduct, issue/PR templates, ≥10 seeded good-first-issues.
- CI: typecheck + lint + build + one e2e (demo-mode loop) on PR;
  versioned releases + CHANGELOG; `main` always installable.
- **Telemetry: none.** State it loudly — it's part of the self-hosted
  pitch.

Launch execution:
- Assets: 90s GIF/video, hosted demo, X thread, Show HN post; name/domain
  /handle secured.
- Channels: Show HN, X, r/LocalLLaMA + r/selfhosted, omnigent community.
- Positioning line everywhere: *"Open-source multiplayer cowork —
  self-hosted, any agent."*

Exit criteria:
- [ ] 3 external testers complete install → first saved artifact,
      unassisted, < 10 min each.
- [ ] Demo mode runs the full loop with zero configuration.
- [ ] The GIF shows dispatch → teammate comment → reviewer critique →
      revision → save, in under 90 seconds.
- [ ] Docs answer the first 10 real questions testers actually asked.

## M2 — Multiplayer & teams

**Goal:** from share links to a team product; the "GitHub moment"
prep — a small team runs its knowledge work here.

- Accounts/identity (self-hosted auth), project membership, presence.
- Session **co-drive** and **fork** (teammate continues from the current
  state in their own session), completing the omnigent sharing surface.
- Attribution everywhere (who said, who saved, who edited attributes).
- Notifications: Slack/email "waiting on you" digests; @mentions.
- Board v2: filters, saved views, swimlanes; artifact library search.
- Save permissions & simple protections (who can save/settle).
- Session handoff (transfer the driver seat between humans).

## M3 — Depth & ecosystem

- Artifact kinds beyond Markdown: dataset (table preview), deck; Office
  import/export via license-vetted skills (per skills/CURATION.md).
- Routing v2: cost/quality-aware auto-routing; omnigent (auto) upgraded
  to a true orchestrator (polly-pattern) for multi-step tasks.
- Optional **OmniDocs integration**: swap dumb snapshots for the ledger —
  process versions, semantic diff, anchored comments light up. (The only
  sanctioned way review semantics ever enter this product.)
- "Review Island" menu-bar companion (waiting-on-you surface) as a
  distribution wedge.
- Community program: harness adapters, skills, themes.

---

## Standing risks

1. **Engine coupling** — omnigent API churn breaks us. Mitigation: pin
   versions, thin adapter layer, upstream PRs for missing extension
   points (fork exists for this).
2. **Anthropic ships multiplayer/self-hosted Cowork** — expected
   eventually. Our ground stays any-agent + open + self-hosted; never
   trade those.
3. **Artifacts-dir convention fragility** — if workers don't reliably
   write deliverables into `artifacts/`, the panel dies. Mitigation: the
   bundled skill + harness system prompts + an empty-state nudge action.
4. **Red-line creep** — any review-object/approval/diff feature request
   routes to OmniDocs integration (M3), never into core.

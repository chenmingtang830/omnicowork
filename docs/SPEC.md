# OmniCowork Product Spec

Status: **approved 2026-07 (Richard)** — decisions resolved in §9.
Companion docs: [POSITIONING.md](POSITIONING.md) (object model & red
lines, canonical), [ROADMAP.md](ROADMAP.md) (sequence).

## 1. Summary

**OmniCowork — open-source multiplayer cowork: self-hosted, any agent,
built-in version control (of finished things).**

The status-quo agent-chat workflow (Claude Cowork / ChatGPT-work), rebuilt
open: any omnigent harness as the worker, self-hosted or one-click cloud
deployed, with sessions teammates can join, one-sentence **fan-out** to a
team of parallel sessions, and a library where finished work settles as
versioned artifacts. It deliberately does NOT invent a new work paradigm;
the fundamental bet (process versioning, semantic diff) is OmniDocs, a
separate product that can slot in underneath later.

Non-goals (red lines, see POSITIONING.md): review objects, approval
gates, semantic diff, per-turn version UI, dead-branch semantics, code
versioning.

## 2. Users & jobs

1. **Solo agent-native knowledge worker** (seed user; Richard-shaped):
   already pays for 2+ agent subscriptions, works in chat, loses
   finished work in scrollback. Job: *run several work conversations at
   once, keep the outputs somewhere findable and versioned.*
2. **Small team lead**: wants to hand work to agents and let teammates
   chime in without forwarding screenshots. Job: *let others see and
   steer my agent's work live.*
3. **Self-hoster/OSS adopter**: wants Cowork-class UX without vendor
   lock-in or data leaving their machine. Job: *own the stack.*

## 3. Object model (normative)

### Session
The live unit of work. `id, title, projectId, harness, status(working |
waiting | archived), transcript[], files[], parentSessionId?,
participants[]`.

State machine:
```
create ──▶ working ⇄ waiting ──▶ archived (terminal, read-only forever)
                 ▲ any inbound message while waiting
                 ▼ agent yields / Stop
archived via "Complete & save to Artifacts" (or explicit archive)
```

Transcript message roles: `you | teammate | worker | reviewer | system`.
Every message carries a display identity. System lines record: routing
decision, fan-out spawns, participant joins, stop, save.

**Interruption semantics (normative):** inbound human messages while the
worker is mid-action are queued and addressed when the current action
completes; they never abort it. The explicit **Stop** control is the only
hard interrupt. UI must state this.

**Reviewer (role, not process):** any configured agent with
`role: reviewer`. "Ask reviewer" sends it the working files + thread
context; its critique posts into the thread as a `reviewer` message; the
worker responds like to any other participant. No state changes, no gates.

**Fan-out (polly pattern, via omnigent `spawn`):** a session whose agent
is an orchestrator may spawn child sessions (`parentSessionId` set), one
scoped task each, mixed harnesses. Children are full sessions — own
thread, own files, own board card (grouped under the parent) — and the
parent thread shows dispatch/completion lines and the final synthesis.
One sentence in, a team of sessions out.

### Working files & Artifact
The session workspace has an **`artifacts/` directory**; every file the
worker writes there is a working file, live-streamed to the panel (one
tab per file). Markdown renders rich; csv/images get basic previews;
anything else shows metadata + download.

**Complete & save to Artifacts** opens a file checklist (all tabs
pre-checked) + one note. Each selected file settles as its **own
Artifact**: `id, title(filename-derived, editable), projectId, kind(doc |
dataset | deck | file), versions[]`; version = `n, content, note,
sessionId, savedBy, savedAt`. Saving a file whose artifact already exists
(matched by artifact linkage on continue, or explicit pick) appends the
next version. Versions are immutable; linear history; the session
transcript is the change record.

### Task (board card)
Projection of a session: `state(in_progress | waiting | settled)` mirrors
session status; attributes `assignee, priority, labels[], due?`;
`parentTaskId?` groups fan-out children under their orchestrator card.
Attributes never gate anything.

### Project
`id, name, description, archived?`. Full CRUD: create/rename/edit
description/archive/delete (delete requires empty or explicit cascade
confirm); tasks can move between projects.

### Agent config / routing
Per harness: auth status (from omnigent), default model, `role(worker |
reviewer)`. Routing rules: ordered `keyword-list → harness`. Composer
option **omnigent (auto)**: resolves rules for single-session dispatch,
and for divisible prompts can dispatch to the bundled orchestrator agent
(fan-out) — the decision is always recorded as a system line.

## 4. Surfaces (functional spec)

### 4.1 Shell
Persistent sidebar: **＋New · Home · Projects (badge: waiting count) ·
Artifacts · Agents · Skills**, then **Pinned** projects with recent
sessions, user footer (`name · self-hosted`). Breadcrumbs everywhere.
Dark + light. Cmd+K palette (M1).

### 4.2 Home
Serif greeting; composer: prompt, mode toggle (Chat | Cowork), **project
picker then agent picker** (omnigent (auto) · orchestrator (fan-out) ·
each connected worker), Send → straight into the session (chat-first).
Below: **Active** list.

### 4.3 Session view (core screen)
Two panes.

**Thread:** breadcrumbs; title + harness badge + status pill +
participants chip; role-styled messages (you=primary right,
teammate=green, worker=neutral, reviewer=violet, system=centered);
"…is working" indicator; composer (Enter sends), **Send · Ask reviewer ·
Stop**(while working), queue-note caption. Fan-out parent threads show
spawn/completion lines linking to children. Archived: read-only banner
linking to saved artifacts + Continue working guidance.

**Files panel (right, collapsible):** header `FILES · live | saved →` +
**Complete & save to Artifacts**. Tabs = files in `artifacts/`; per-type
preview as in §3. Empty state nudges the agent ("no files yet — the
worker writes deliverables into artifacts/"). Save flow: checklist +
note → per-file artifact/version creation → system line → session
archives → tabs link to their artifacts.

### 4.4 Projects → Board / List
`/projects`: project cards (counts) + **New project**; card ⋯ menu:
rename, edit description, archive, delete. Project page: Board|List
toggle; columns **In progress / Waiting on you / Settled**; fan-out
children grouped/indented under the parent card; card ⋯ menu adds "Move
to project…". List view mirrors with sortable columns.

### 4.5 Artifacts
Library: rows (kind badge, title, project, `vN current`), search (M2).
Detail: current version rendered; **Continue working** (fresh session
seeded with the latest version + generated history summary; system line
records the import); History timeline (vN · note · savedBy · session
link).

### 4.6 Agents
Per-harness card: badge, role picker (worker/reviewer), connection
status, API-key connect (delegates to omnigent; never stored by
omnicowork), default model dropdown. **omnigent (auto)** section: routing
rule editor + orchestrator (fan-out) toggle & explainer.

### 4.7 Skills
The preinstalled curated bundle, listed read-only with source/license
attribution: `cowork-artifact` (write deliverables into `artifacts/`;
suggest saving when work feels complete — never auto-save), the
license-vetted wave-1 set from skills/CURATION.md (doc formats, research
& writing helpers). Skills install into sessions via omnigent.

### 4.8 Sharing (M1)
"Share" yields a link (omnigent session sharing). Visitor picks a display
name; reads thread + live panel; posts `teammate` messages. Co-drive and
fork surface in M2 (fork = visitor continues from current state in their
own new session). The share link is the permission until M2 accounts.

### 4.9 CLI (M1)
`omnicowork` (alias `ocw`): `new "<prompt>" -p <project> [-a <agent>]`,
`ls [sessions|artifacts|projects]`, `open <id>`, `save <session>`,
`project create|rename|archive`, `serve`, `--demo`. Thin client over the
server API — scriptable by humans and by agents.

## 5. Architecture

**Full TypeScript monorepo** (one language end-to-end; types shared;
optimal for the agent-maintained operating model):

```
apps/web      Next.js UI
apps/server   Node (Hono) — REST + WS, serves built web in production
packages/core shared types + zod schemas + client SDK (web/CLI both use)
apps/cli      thin client over the server API
```

- Storage: SQLite (better-sqlite3) + content-addressed blobs on disk.
- omnigent integration over its **server API** (HTTP/WS) — sessions,
  transcripts, spawn (fan-out), sharing, agent config, file events. No
  Python imports; missing extension points → upstream PRs from the fork.
- Watch `artifacts/` in session workspaces via omnigent file events (or
  local fs-watch when co-located) → panel streams.
- **Run modes:**
  - Local: `npx omnicowork` → server + UI on localhost, token auth.
  - `--demo`: mock store, no omnigent/keys needed; also the hosted demo.
  - **Cloud (like omnigent):** Dockerfile + `docker compose up`
    (omnicowork + omnigent co-deployed) + one-click Railway/Render/Fly
    templates; agent execution lands in omnigent's managed cloud
    sandboxes (Modal/E2B/K8s/…), which omnigent already provides.
- **Telemetry: zero.** Nothing phones home; the instance talks only to
  the user's own model providers via omnigent. Stated loudly in README.

### Data model (SQLite)
```
projects(id, name, description, archived, created_at)
artifacts(id, title, project_id, kind, created_at)
versions(artifact_id, n, content_blob, note, session_id, saved_by, saved_at)
tasks(id, session_id, parent_task_id, project_id, title, harness, state,
      assignee, priority, labels_json, due, created_at)
routing_rules(id, ord, keywords, harness)
settings(key, value)      -- reviewer agent, orchestrator agent, theme…
```

## 6. Non-functional

- **Privacy**: all data local to the instance; zero telemetry.
- **Performance**: thread render < 100ms @ 500 messages; panel update
  < 300ms after file write; cold start < 5s.
- **Resilience**: omnigent down → banner + cached read-only state;
  harness auth expiry surfaces in-thread with a fix link to /agents.
- **A11y**: full keyboard path; visible focus; roles announced.
- macOS/Linux; Windows via WSL at launch.

## 7. Launch cutlines (M1 explicitly does NOT include)

Accounts/roles/permissions · co-drive & fork · notifications · board
filters/saved views/search · Office import-export beyond wave-1 skills ·
cost dashboards · mobile · OmniDocs integration. (Staged M2/M3.)

## 8. Success signals (zero telemetry ⇒ proxies)

Stars/forks trajectory; release downloads; ≥3 unassisted external testers
completing the loop pre-launch; issue quality; Discord pulse; N teams
self-reporting weekly use by M2 planning.

## 9. Resolved decisions (2026-07, Richard)

1. Name: **OmniCowork** — final; secure domain/handles before launch.
2. Backend: **full TypeScript** (rationale: thin server talks to omnigent
   over API, not imports; one-language monorepo maximizes agent-dev
   velocity). Python/FastAPI plan retired.
3. Artifacts: **multi-file** — `artifacts/` dir → panel tabs → per-file
   Artifact on save. Single-file "ARTIFACT.md law" retired.
4. Fan-out (polly pattern) is **in M1** — it is the second money shot and
   the sharpest differentiation vs single-session Cowork.
5. Project CRUD + `omnicowork` CLI: in (M0/M1).
6. Skills: preinstall curated wave-1 bundle (CURATION.md process).
7. Demo mode + hosted demo: in for launch.
8. Telemetry: **zero**, stated as a feature.
9. Sharing in M1: watch + chat via share link; co-drive/fork M2.
10. Cloud deploy: Docker/compose + Railway/Render/Fly templates,
    omnigent-style, with agents in omnigent cloud sandboxes.

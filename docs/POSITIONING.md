# OmniCowork Positioning & Object Model

Decided 2026-07 (late), superseding the review-centric model in early
ROADMAP.md sections. This file is the boundary contract; when in doubt,
this wins.

## What OmniCowork is

The open-source, multi-agent, self-hosted take on the **status quo**
chat-workflow (Claude Cowork / ChatGPT-work quadrant). It improves the
existing experience — it does not invent a new work paradigm. The
fundamental, higher-ceiling bet (version ledger, semantic diff, process
versioning) is **OmniDocs**, a separate product. If OmniCowork succeeds,
OmniDocs plugs in underneath later.

Differentiators, exactly three: **multi-agent** (any omnigent harness),
**open source**, **self-hosted**. Nothing else.

## The object model: two objects, one action

### Session (live) — the conversation IS the workspace
- Chat-first: the thread is the main surface; the working artifact lives
  in a side panel and evolves as the worker agent works.
- The session plays the social role of a PR thread: shareable, teammates
  drop in, there's a deliverable at the end. But with a twist — **in a PR,
  humans review humans; here, everyone (you, teammates, the reviewer
  agent) talks to the one worker agent, which does all the work.** No two
  author streams exist, therefore **no merge and no approval gate**.
- **Multiplayer** = omnigent session sharing, rendered as a thread.
  Anyone can interrupt/ask/steer at any time. Default semantics:
  **messages don't break the agent's stride** — they queue and get
  addressed after the current action; an explicit Stop is the hard
  interrupt.
- **Reviewer is a role, not a process step.** A designated reviewer agent
  (configured in Agents) is just another participant: summon it, it posts
  critique into the thread, the worker responds. "Review" is an activity
  inside the conversation, never an object or a state.
- Board = index view over sessions. Columns are session states:
  **In progress / Waiting on you / Settled**. ("Needs review" is not a
  column — a reviewer waiting on a response is just "waiting on you".)

### Artifact (settled) — where finished work lands
- During a session there are **no versions at all** (status quo: the
  transcript is the history; rollback = ask the agent).
- Versions exist only at the settle boundary:
  `Complete & save to Artifacts` → `artifact.vN` = dumb snapshot + a
  one-line note + a link to the session that produced it. The transcript
  is the change record; we never build a separate one.
- Saving is a **human click** — the one ritual moment in the product. The
  agent may suggest saving; it never saves on its own.
- Reopen: `Continue working` on an artifact starts a **new** session with
  the artifact + a history import (summary of prior sessions) preloaded.
  The old session stays archived and permanently readable. Version ↔
  session stays 1:1.

## Decisions log
- Save trigger: human click ("Complete & save to Artifacts").
- Comments: NOT anchored to artifact spans in v0 — a comment is a thread
  message; reference passages in natural language. (Anchoring is the
  first step down the review-object slope; it arrives only via OmniDocs.)
- Archived sessions: read-only forever; continuation happens in a fresh
  session via history import, not by reviving the old one.
- Save permissions: none in v0 — anyone in the session can save;
  attribution is recorded.

## Red lines (crossing one = it's time to integrate OmniDocs, not build)
- No review objects, no approval gates, no draft/CR state machines.
- No semantic diff; version diffing is plain text diff at most.
- No process versioning (per-turn snapshots with UI), no dead-branch
  semantics. Linear history of settled versions only.
- OmniCowork versions **finished things**; OmniDocs versions **the work
  itself**. Upgrading = swapping dumb snapshots for the ledger.

## Operating model
OmniCowork is the omnigent dogfood surface: built and maintained
primarily by agents (polly-style orchestration), community-run where
possible. Deep product thought stays budgeted to OmniDocs.

# Roadmap

> **Note (2026-07, late):** the product was repositioned chat-first — see
> [POSITIONING.md](POSITIONING.md), which supersedes the review-centric
> object model below (Review objects, approval gates, and the semantic-diff
> ambitions moved to the separate OmniDocs product). Milestone staging and
> the vocabulary/IA decisions below still broadly apply.

Guiding rule: **M0 proves the loop; everything after scales it.** The one
irreplaceable bet is that "agent commits → human reviews a semantic diff →
feedback re-enters the live session" *feels* dramatically better than
pasting drafts into Slack. If M0 doesn't feel that way, we stop and rethink
before building anything else.

---

## M0 — The Loop (demo milestone)

**Goal**: one person, one machine, one agent, one Markdown artifact —
the full review loop, end to end, demoable in **1 minute**.

### Product vocabulary (decided 2026-07-18)

The UI speaks Asana, not GitHub. Internal/API names stay technical; the UI
never shows them:

| Internal (API/code) | UI says |
|---|---|
| Artifact | **Doc** for text artifacts; the sidebar library of all outputs (docs, datasets, decks…) is called **Artifacts** |
| ArtifactVersion / proposed version | **Draft 1, Draft 2…** (approved → current version) |
| ChangeRequest | **Review** — the agent *assigns* its draft to a reviewer (defaults to the task owner; can be anyone, including yourself) |
| CR states open / changes_requested / approved | **Needs your review / Changes requested / Approved** |
| Reviewer actions | **Approve · Request changes · Comment** — nothing else |

Layout decisions: the app is a Cowork-style **shell** — a persistent
sidebar (New · Home · Projects · **Artifacts** (library of ALL outputs;
docs are one kind) · Reviews · Agents · Skills, then pinned projects with
their recent sessions, user footer) around a **Home** entry: greeting
headline, a prompt box with a Chat/Cowork mode toggle and pickers ordered
**project first, then agent** (the project determines context and likely
routing; the agent is a refinement), and an Active list below.
Navigation is layered with a back path at every step (breadcrumbs):
**Projects → projects overview → one project → Board / List → item**.
The review page is three layers max — status line, a "What changed" card
(≤3 bullets, agent's own flagged doubts included), then the draft itself —
with the three actions fixed at the bottom. A reviewer must be able to
pick a button after reading three lines.

### Open design problem — artifact preview & the two edit channels

The hardest interaction in the product: the reviewer needs, on one
surface, (a) a faithful **preview** of the artifact, (b) **inline manual
edits** (typos, phrasing — round-tripping these through the agent is
ceremony), and (c) **Request changes** (substantive work goes back to the
warm session). Direction decided 2026-07-18:

- The version chain is the single source of truth. A human inline edit is
  not a second system — it is a human-authored amendment on the chain,
  attributed and visible in history ("Draft 2 = agent revision + 3 inline
  edits by richard"), merged on Approve. GitHub analogy: maintainer
  pushing directly to the PR branch vs. requesting changes.
- Rule of thumb surfaced in UI: light touch → edit inline; meaning-level →
  send back to the agent (it has the context and absorbs the ceremony).
- Preview, diff, and edit are three modes of ONE renderer — never two
  views that can disagree. This is why v0 is Markdown-only; rich-format
  preview (docx-grade) waits for M3.
- Staging: M1 ships read-only preview + Request changes (today's shape);
  M2 adds inline editing with authorship; M3 rich formats.

Frontend stack (for the real `web/` app, M0/M1): Next.js/React +
**shadcn/ui + Vercel AI Elements** for components. The Vercel AI SDK's
provider/model layer is explicitly NOT used — model routing belongs to
omnigent; the frontend consumes the omnigent server's WS/SSE through a thin
transport adapter.

### Step 0 — 1-minute HTML demo (clickable prototype, built FIRST)

Before any implementation: a single self-contained HTML page that walks
through the demo script below as an interactive mock — board, CR review
page with semantic diff, comment → request changes → warm-session
revision → approve. It is the UX spec the real M0 is built to match, and
the cheapest way to falsify the core bet (does reviewing a summary+diff
*feel* better than rereading a doc?) before writing a line of backend.
Lives in `demo/`.

### Demo script (this is the spec — 1 minute)

1. Board (with sidebar): a task ("competitive brief on X") running on a
   chosen harness (*any agent* visible via the harness badge); the card
   moves to "Needs your review" — the agent assigned you its draft.
2. Review page: status line, then **What changed** (≤3 bullets including
   the agent's own flagged doubt), then Draft 1 with the doubtful span
   highlighted.
3. Reviewer clicks the highlighted span → comments "source for this
   number?" → **Request changes**.
4. The SAME session wakes up (visible in the UI), revises, resubmits
   Draft 2; the diff shows only the addressed span changed.
5. **Approve** → Draft 2 becomes the current version; the doc's history
   shows both drafts with their summaries.

Steps 3–4 are the money shot: feedback landing in a *warm* session, not a
restarted task.

### Scope

- `services/artifacts`: SQLite + blob store; the 7 v0 endpoints; diff
  pipeline layers 1–2 deterministic (Markdown AST structural diff +
  word-level span diff), layer 3 = single LLM summarization pass.
- omnigent integration: session dispatch, event subscription (status →
  board), message injection for request-changes. Whatever server API is
  missing gets a minimal PR to upstream from the fork.
- `web`: three screens only — board (3 columns, read-only), CR review
  page, artifact history. No auth, no settings, no polish beyond the demo
  path.
- `agent` + the two artifact-semantic skills, working on ≥2 harnesses.

### Explicit non-goals for M0

Multiplayer/auth, policy gates beyond a single Approve button, Office
formats, skills curation bundle, cloud sandboxes, deployment story,
non-Markdown artifacts.

### Exit criteria

- [ ] The 1-minute demo runs clean twice in a row from a fresh checkout,
      matching the HTML prototype's flow.
- [ ] Loop works on two different harnesses with zero agent-config changes.
- [ ] Change summary passes the founder test: on 5 real revision rounds,
      no unflagged meaning-level change slipped past the summary+spans.
- [ ] "Request changes → revision addresses comments" round-trip < 5 min
      wall clock on a one-page doc.

---

## M1 — Multiplayer alpha (open-source launch)

**Goal**: two people, one server — and public. Launch narrative:
*"GitHub-style review for knowledge work, self-hosted, any agent."*

- Accounts + share: a teammate opens the CR, comments, approves (leans on
  omnigent's session-sharing; add lightweight users on the artifact side).
- Policy gates v1: `require_approval(kind, approvers, count)`; wire into
  omnigent guardrails; audit log of who approved what.
- Board v2: filters, per-artifact swimlanes, CR state on cards.
- IA depth: projects overview page (Projects → list of projects → board),
  Artifacts library in the sidebar, breadcrumb/back at every level.
- Task attributes v1: assignee, labels, due date on tasks (Asana/Linear
  basics — assignee needs multiplayer, hence M1 not M0).
- Agents page v1: per-harness auth status + API key entry + default model
  pick (surfacing omnigent's config, not reinventing it).
- Skills bundle v1: first curated batch through the CURATION.md checklist
  (target ~10 skills), published as the installable default set.
- Install story: one-command self-host (docker compose or `uvx`), quickstart
  doc, demo video mirroring the M0 script.
- Repo hygiene for launch: CI, CONTRIBUTING, skill-contribution template.

Exit: a 2-person team outside the project uses it for one real document
week; launch post published.

## M2 — Trustworthy diffs + real formats (beta)

**Goal**: the semantic diff becomes defensible IP, and artifacts meet
reality.

- Diff eval harness: golden set of before/after pairs with human-labeled
  expected findings; summary quality gated in CI; model-swap safe.
- Structured-data artifacts (CSV/tables) with cell-level diff.
- Office boundary skills: docx/pptx/xlsx import → Markdown/structured
  artifact, and export back (own Apache-2.0 skills; no Anthropic code).
- Notifications (Slack/email: "CR waiting on you") — meet reviewers where
  they are instead of asking them to poll a board.
- Multi-artifact change requests (one task → brief + dataset).
- Inline manual editing on the review surface, with authorship on the
  version chain (see the open design problem above) — the co-editing
  milestone.
- Custom task attributes / fields (Linear-style), saved views.
- Agent routing v1: per-project rules for "which work goes to which
  agent" (task kind → harness/model), plus an **"omnigent (auto)"**
  meta-agent option in the picker — an orchestrator (polly-pattern) that
  routes across all configured agents by itself. The routing config UI is
  the visible face of omnigent's policy/orchestration layer.

Exit: diff eval ≥ agreed bar on the golden set; one team runs a real
workflow (e.g. weekly research brief) end-to-end for a month.

## M3 — Teams & governance

**Goal**: the enterprise line that funds the open core.

- SSO, roles, org-level policy packs (e.g. "external docs need legal"),
  full audit trail export.
- Cloud sandbox sessions (omnigent's Modal/E2B/K8s backends) — agents run
  server-side, reviewers stay in the web app.
- Workflow-level skills program: eval harness opens to community
  contributions; first-party workflow skills only where evals prove them.
- Rich-format artifact preview (docx/pptx-grade rendering) on the review
  surface, completing the one-renderer preview/diff/edit model.
- Upstreaming: extension points we've patched into omnigent land as
  accepted PRs, shrinking our fork delta toward zero.

---

## Standing risks (checked at every milestone)

1. **Summary trust**: if reviewers re-read everything anyway, the product
   collapses into a prettier Google Docs. Mitigation: eval harness (M2)
   and the M0 founder test before that.
2. **Anthropic ships multiplayer Cowork**: expected eventually. Our ground
   is any-agent + self-hosted + governance; never trade those for
   convenience integrations that assume one vendor.
3. **Ceremony creep**: every added field/gate re-introduces the overhead
   that killed docs-as-code for humans. Rule: agents absorb ceremony;
   humans only ever read, comment, click approve.

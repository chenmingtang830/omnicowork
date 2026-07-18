# OmniCowork web app

The product surface: Cowork-style shell (sidebar, Home prompt entry),
Project → Board/List, the Review page, and Doc version history.

**Current state: frontend prototype.** All product logic lives in
[src/lib/store.tsx](src/lib/store.tsx) — an in-memory state machine with
timers simulating agent work (dispatch → draft → review → request changes →
warm-session revision → approve). No backend; refresh resets state. Swapping
the store for an API client against `services/artifacts` + the omnigent
server is the M0 integration step.

Stack: Next.js 14 + Tailwind + shadcn/ui. Vercel AI Elements is planned for
the session-transcript surface but requires the Tailwind v4 toolchain
(Node 20+); the current `SessionRail` in the review page is a hand-rolled
stand-in with the same shape.

```bash
npm install
npm run dev   # http://localhost:3000
```

Walkthrough: Home → Send (prefilled brief; agent defaults to
**omnigent (auto)** — routing rules on the Agents page pick the harness) →
project board (card arrives in "Needs your review" ~3.5s later; edit task
attributes via the ⋯ menu) → open the review → hover a paragraph to **edit
it inline** (recorded as your amendment) or click the highlighted figure →
Request changes → watch the session rail wake → Approve → artifact history
(shows drafts AND your inline edits, attributed).

Also explorable: /projects (overview with counts), /artifacts (library of
all outputs), /agents (per-harness auth + model, and the omnigent (auto)
routing-rule editor). Breadcrumbs everywhere; state resets on refresh.

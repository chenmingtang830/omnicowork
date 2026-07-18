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

Walkthrough: Home → Send (prefilled brief) → project board (watch the card
arrive in "Needs your review" ~3.5s later) → open it → click the highlighted
figure → Request changes → watch the session rail wake → Approve → doc
history.

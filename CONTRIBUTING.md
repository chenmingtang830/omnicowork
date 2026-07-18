# Contributing

Thanks for helping build the open cowork. Ground rules are short:

- **Read [docs/POSITIONING.md](docs/POSITIONING.md) first.** The red
  lines are real: no review objects, no approval gates, no semantic
  diff. PRs that cross them get redirected to the OmniDocs integration
  track, not merged.
- **Setup**: `npm install && npm run build && node scripts/e2e-demo.mjs`
  — if the e2e is green you're ready. Dev loop: `npm run dev:server --
  --demo` + `npm run dev:web`.
- **Layout**: `packages/core` (types/schemas/SDK) · `apps/server`
  (Hono + SQLite + engines) · `apps/web` (Next.js) · `apps/cli`.
- **PRs**: keep them scoped; CI (typecheck + build + e2e) must pass;
  describe what you verified, not just what you changed.
- **Good first issues**: see [docs/good-first-issues.md](docs/good-first-issues.md)
  until the tracker is seeded.
- Be excellent to each other — [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

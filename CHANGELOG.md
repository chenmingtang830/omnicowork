# Changelog

## Unreleased (pre-launch)

- TypeScript monorepo: `packages/core` (types/zod/SDK), `apps/server`
  (Hono + SQLite + WS), `apps/web` (Next.js), `apps/cli` (`ocw`).
- Chat-first product: sessions with live multi-file panel, teammate +
  reviewer-agent participation, queue-don't-interrupt semantics.
- Fan-out (polly pattern): orchestrator spawns parallel child sessions
  on mixed harnesses; children grouped on the board.
- Artifacts: per-file versioned saves with notes + session links;
  Continue working imports history into a fresh session.
- Projects CRUD, task attributes, keyword routing + omnigent (auto).
- Demo engine (`--demo`) powering the zero-install tour, hosted demo,
  and the 14-assertion e2e suite in CI.
- Cloud: Dockerfile, docker-compose (co-deployed omnigent), Railway/
  Render/Fly templates. Zero telemetry.
- Experimental omnigent engine adapter (M0 calibration in progress).

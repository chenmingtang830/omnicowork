# Install

## Fastest: demo mode (zero keys, zero agents)

```bash
git clone https://github.com/omnicowork/omnicowork && cd omnicowork
npm install && npm run build
node apps/server/dist/index.js --demo &      # API on :4400
npx --prefix apps/web next start apps/web    # web on :3000
```

Open http://localhost:3000 — the full product tour runs on canned agents.
(Once published to npm this collapses to `npx omnicowork --demo`.)

## Real agents (M1 integration, experimental)

1. Install omnigent and connect a harness:
   `curl -fsSL https://raw.githubusercontent.com/omnigent-ai/omnigent/main/scripts/install_oss.sh | sh`
   then `omnigent setup`.
2. Start omnigent's server, then:
   `node apps/server/dist/index.js --engine=omnigent` with
   `OMNIGENT_URL` pointing at it.

Status: the omnigent adapter is scaffolded but still being calibrated
against the live API — track the implementation sequence in
[M1-IMPLEMENTATION-PLAN.md](M1-IMPLEMENTATION-PLAN.md). Demo mode is the
supported path today.

## Cloud

See [deploy/](../deploy/README.md) — Docker Compose (co-deploys
omnigent), Railway, Render, Fly.

## Dev

```bash
npm run dev:server   # tsx, hot reload, :4400 (add -- --demo)
npm run dev:web      # next dev, :3000
node scripts/e2e-demo.mjs   # full-loop e2e
```

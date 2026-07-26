# Troubleshooting

**Web shows "Connecting to the OmniCowork server…"** — the API server
isn't running or isn't reachable. Start it (`node
apps/server/dist/index.js --demo`) and check `NEXT_PUBLIC_OC_API`
(default `http://localhost:4400`).

**Buttons do nothing / actions fail silently** — open the browser
console; REST errors surface there. Confirm `curl
localhost:4400/health` returns `{"ok":true}`.

**Demo state looks stale or weird** — demo persists to
`~/.omnicowork/demo.db`; delete it and restart for a fresh seed.

**`--engine=omnigent` errors** — the adapter is experimental (M1). Check
`OMNIGENT_URL`, confirm omnigent's `/health`, and expect calibration
gaps; fall back to `--demo`.

**Port collisions** — `--port=…` for the API; `-p` on `next start` for
web.

**Windows** — use WSL for now (native support is planned post-launch).

# omnicowork server (planned — M0)

Node/TypeScript (Hono) per [SPEC §5](../docs/SPEC.md): REST + WS, SQLite +
blob store, adapter over the omnigent server API (sessions, transcripts,
spawn, sharing, file events). Serves the built web app in production;
`npx omnicowork` runs everything as one process. The earlier
Python/FastAPI plan is retired (decision log, SPEC §9).

Target monorepo layout when M0 starts:

```
apps/web  apps/server  apps/cli  packages/core
```

(The current `web/` prototype moves to `apps/web` at that point.)

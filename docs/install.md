[//]: # (ob:7ec22a68)
# Install

[//]: # (ob:d14da44c)
## Fastest: real local work

[//]: # (ob:3bd656f4)
```bash
git clone https://github.com/chenmingtang830/omnicowork && cd omnicowork
npm install
npm run build
npm run start:local
```

[//]: # (ob:41144f70)
Requires Node 22+ and a configured `omnigent` CLI. The launcher reuses or
starts the Omnigent server, ensures a local execution host is online, starts
the loopback-only API and web app, and stops only its own child processes.
Open http://localhost:3000.

[//]: # (ob:6a528da6)
## Real agents (M1 integration, tested against Omnigent main)

[//]: # (ob:012e14e6)
The adapter is currently pinned and live-tested against Omnigent commit
`61fd72350ea4c4aba776fbc01c40774079d352e8` (`0.7.0.dev0`). The latest stable
release may lag the Project API required by OmniCowork.

[//]: # (ob:2670a048)
1. Put Node 22 or 24 and `uv` on `PATH`, then install the tested Omnigent
   source revision:

   [//]: # (ob:2d0e6e1b)
   ```bash
   uv tool install --force --python 3.12 \
     'git+https://github.com/omnigent-ai/omnigent.git@61fd72350ea4c4aba776fbc01c40774079d352e8'
   omnigent setup
   ```

   [//]: # (ob:6e9f8c72)
2. Clone and start OmniCowork:

   [//]: # (ob:1d697a78)
   ```bash
   git clone https://github.com/chenmingtang830/omnicowork && cd omnicowork
   npm install
   npm run build
   npm run start:local
   ```

   [//]: # (ob:1380e9db)
   Leave the launcher open. It supervises local processes and checks runtime
   health before reporting the application ready.

   [//]: # (ob:a87fdda7)
3. Open http://localhost:3000. The initial **My work** Workspace points at the
   folder from which the API starts. Describe work and submit; the first real
   Attempt creates and binds the underlying Omnigent Project automatically.
   Use a Workspace's **Advanced settings** only to change its local folder,
   reuse an existing Omnigent Project, select a specific host, or attach a Team
   or Workspace Pack.

[//]: # (ob:40c83ca9)
The tested loop creates a real Session in the bound Project, reconciles its
terminal state and child-session tree, maps provider elicitations into Human
Gates, captures the final response as a typed Outcome, preserves failed
Attempts, and keeps work state across restart. Provider event streaming
currently uses polling-backed reconciliation.

[//]: # (ob:4c74ff30)
## Demo mode

[//]: # (ob:2b7ebbdf)
To explore the UI without real agents, start two terminals:

[//]: # (ob:4a2f880b)
```bash
node apps/server/dist/index.js --demo
npm run start -w apps/web
```

[//]: # (ob:04cae534)
## Cloud

[//]: # (ob:d560087b)
See [deploy/](../deploy/README.md) — Docker Compose (co-deploys
omnigent), Railway, Render, Fly.

[//]: # (ob:40c3e711)
## Dev

[//]: # (ob:1b96641c)
```bash
npm run dev:server   # tsx, hot reload, :4400 (add -- --demo)
npm run dev:web      # next dev, :3000
node scripts/e2e-demo.mjs   # full-loop e2e
```

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwXzRiOTcwZDIzOTQxNTM4ZGQzMTljNDE2NyIsInBvbGljeSI6ImxvY2FsIiwicHJvb2ZwcmVzcyI6MX0)

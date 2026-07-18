# Cloud deploy (omnigent-style)

All templates co-deploy OmniCowork with an omnigent server; agent
execution lands in omnigent's managed sandboxes (Modal/E2B/K8s/…) that
you configure on the omnigent side. Zero telemetry either way.

- **Docker/Compose**: `docker compose up` at the repo root.
- **Railway**: `railway up` with [railway.json](railway.json).
- **Render**: blueprint in [render.yaml](render.yaml).
- **Fly**: `fly launch --copy-config` with [fly.toml](fly.toml).

Set `OC_ENGINE=demo` for the keyless product tour (also how the hosted
demo site runs), `OC_ENGINE=omnigent` + `OMNIGENT_URL` for real agents.

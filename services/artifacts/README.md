# Artifact service

FastAPI service owning artifacts, versions, change requests, comments, and
the semantic-diff pipeline. See [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md)
for the data model.

## API surface (v0)

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/change-requests` | Open a CR (creates artifact if `artifact_id` omitted) |
| GET | `/v1/change-requests/{cr_id}` | CR + comments + diff layers |
| POST | `/v1/change-requests/{cr_id}/versions` | Resubmit a revised proposed version |
| POST | `/v1/change-requests/{cr_id}/comments` | Reviewer comment anchored to a span |
| POST | `/v1/change-requests/{cr_id}/request-changes` | → notifies the originating omnigent session |
| POST | `/v1/change-requests/{cr_id}/approve` | Policy-gated; merges proposed → head |
| GET | `/v1/artifacts` / `/v1/artifacts/{id}` | Artifact list / history |

Storage v0: SQLite + content-addressed blobs. The `request-changes`
transition calls the omnigent server API to inject feedback into the CR's
`session_id` — that call is the review loop's hinge, and the first thing to
prototype against a live omnigent server.

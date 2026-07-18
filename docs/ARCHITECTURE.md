# OmniCowork Architecture

## The one loop that matters (v0)

```
task → agent session (omnigent) → artifact version → change request
  ↑                                                       │
  └── revise-from-feedback ← review comments ← semantic diff + summary
                                                          │
                                              approve (policy-gated) → merged
```

Everything else — the board, dashboards, team features — is a view derived
from this loop.

## Core objects

### Artifact
A versioned knowledge-work product (v0: Markdown; structured data next;
Office formats via import/export skills later).

- `artifact_id`, `title`, `kind` (`doc` | `analysis` | `dataset` | …)
- `head_version` — the currently approved version
- Version chain: each `ArtifactVersion` is immutable content + metadata
  (`author_session_id`, `created_at`, `parent_version`)

> **UI vocabulary**: these are internal names. The UI says **Doc** for
> Artifact, **Draft n** for versions, and **Review** for ChangeRequest,
> with exactly three reviewer actions: Approve / Request changes / Comment.
> See the vocabulary table in [ROADMAP.md](ROADMAP.md).

### ChangeRequest (the PR of knowledge work)
Created automatically when an agent session submits work
(via the `submit-for-review` skill).

- `cr_id`, `artifact_id`, `proposed_version`, `base_version`
- `session_id` — the **live omnigent session** that produced it. This link
  is the product's key move: review feedback re-enters this session, so
  "request changes" continues a warm conversation instead of restarting a
  cold task.
- `status`: `open` → (`changes_requested` ⇄ `revised`) → `approved` | `abandoned`
- `summary` — LLM-generated change summary (see Semantic diff)
- `comments[]` — anchored to spans of the proposed version

### Semantic diff
Line diff is necessary but not sufficient for prose. The diff pipeline
produces three layers, cheapest first:

1. **Structural diff** — section/heading-level add/remove/move (deterministic,
   from the Markdown AST).
2. **Span diff** — word-level diff within changed sections (deterministic).
3. **Change summary** — LLM pass over layers 1–2: what changed in claims,
   numbers, conclusions, and tone. Cited against sections so reviewers can
   verify rather than trust.

Quality bar: a reviewer who reads only the summary + flagged spans must never
be blindsided by an unflagged change of meaning. This is the core IP; it gets
eval coverage from day one (golden set of before/after doc pairs with
human-labeled expected findings).

### Policy gates
Approval rules evaluated on CR state transitions, implemented as omnigent
guardrail policies where possible:

- `require_approval(artifact_kind, approvers, count)` — e.g. external-facing
  docs need one human approval; finance artifacts need two.
- Spend caps and tool limits come free from omnigent's existing policy layer.

## Services

### `services/artifacts/`
FastAPI service owning artifacts, versions, CRs, comments, and the diff
pipeline. Storage v0: SQLite + content-addressed blobs on disk (self-hosted
first; Postgres/S3 later). Talks to the omnigent server API to:

- resolve `session_id` → session state (for board columns)
- inject review feedback into a session (revise loop)
- subscribe to session events (auto-submit on completion, status changes)

### `web/`
The product surface (React): board (columns derived from session + CR
state), CR review page (structural diff, span diff, summary, inline
comments), artifact history. This is OmniCowork's own app — it is **not**
the omnigent web UI. Where the omnigent server lacks an API we need, we PR
the extension point upstream from the fork (~/omnigent).

## Agent layer

`agent/config.yaml` defines the cowork orchestrator (polly-style,
`executor.type: omnigent`): it plans knowledge-work tasks, does prose work
itself or delegates to sub-agents on other harnesses, and **must** finish
any artifact-producing task through the `submit-for-review` skill — never by
dumping files and declaring done. Sub-agent configs live in `agent/agents/`
and mirror polly's pattern (one YAML per harness, worktree/workspace
isolation, guardrail policies attached).

## Skills strategy

See [../skills/CURATION.md](../skills/CURATION.md). Summary: curate
MIT/Apache community skills (with license provenance checks — several
popular repos contain verbatim copies of Anthropic's *proprietary* document
skills, which forbid redistribution and derivatives); self-build only the
artifact-semantic skills that connect skills to the review loop
(`submit-for-review`, `revise-from-feedback`). Workflow-level skills
(research, competitive analysis, financial modeling) are deferred until we
have an eval story that gives confidence they're actually good.

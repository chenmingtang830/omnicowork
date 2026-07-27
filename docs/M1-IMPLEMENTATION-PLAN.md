[//]: # (ob:b83cefde)
# M1 implementation plan — durable local agentic work

[//]: # (ob:4fb12b97)
Status: **implementation baseline — 2026-07-26**

[//]: # (ob:9ca3070b)
## 1. Target outcome

[//]: # (ob:b22b0c91)
After normal frontend or backend changes, one local command starts a durable
OmniCowork instance. Richard can use it every day to manage both coding and
non-coding work:

[//]: # (ob:feeac215)
```text
Workspace → Work Item → Execution Attempt → live Omnigent run tree
          → failure or Human Gate → Decision / changed harness
          → resumed Attempt → typed coding + non-coding Outcomes
```

[//]: # (ob:f30d9f0d)
M1 is successful when one real Work Item survives a failed Attempt, a human
decision, and a harness change without losing its intent or accepted results.
It does not require hosted accounts, multiplayer product polish, or another
sub-agent fan-out implementation.

[//]: # (ob:c5661e4f)
## 2. Implementation status

[//]: # (ob:905805a4)
### Delivered in the first vertical slice

[//]: # (ob:9b15ff36)
- Normalized SQLite records and idempotent migration for Workspace, Work Item,
  Attempt, Run Node, Human Gate, Decision, Outcome, Agent Team, and Workspace
  Pack; the legacy JSON state remains available for compatibility.
- My Work capture, Workspace board and binding, Work Item detail/timeline,
  execution controls, gates, decisions, typed outcomes, and capability
  assembly in the Next.js UI.
- REST/WebSocket contracts and CLI commands for the new model. Capturing work
  does not create a Session, and provider failure preserves the durable
  Attempt.
- A typed Omnigent client calibrated to the merged Project/session/event API.
  Remote session IDs are persisted before filing and message delivery so
  partial failure remains recoverable.
- Host-aware dispatch with an explicit absolute Workspace execution location,
  exact harness selection, and polling reconciliation of running, waiting,
  failed, stopped, and succeeded provider states.
- Local Team and Workspace Pack composition, versioned Pack mutation, and JSON
  import/export. Each Attempt freezes its selected Team/Pack configuration.
- A live bound-Workspace dogfood loop against Omnigent `main` commit
  `61fd72350ea4c4aba776fbc01c40774079d352e8`: one recoverable failed Attempt,
  successful retry, Human Gate/Decision, typed text Outcome, explicit
  acceptance, and SQLite recovery after restart.
- Contract, migration, recovery, and demo E2E tests under the Node 24 baseline.
- Proofpress `v0.2.0` is installed for accepted Markdown/static-HTML decision
  history; core product-contract documents are portable.

[//]: # (ob:fdaa46c6)
### Remaining before M1 dogfood is complete

[//]: # (ob:2ffea799)
- Ingest live Omnigent session events and child-session topology rather than
  relying only on local dispatch projection.
- Discover capability availability, authentication, hosts, policies, and
  deployment profiles from Omnigent; Pack references currently compose and
  snapshot desired state but do not install capabilities.
- Turn Agent Team membership into explicit runtime orchestration where the
  selected harness does not already own fan-out.
- Extend live dogfood from the verified text Outcome to representative coding
  and non-coding Outcomes, a changed-harness retry, and real steer/stop paths.
- Retire or clearly quarantine the remaining legacy Project/Task/Artifact
  screens after migrated users no longer need them.

[//]: # (ob:542742cc)
## 3. Normative domain model

[//]: # (ob:55df7a5e)
### Workspace

[//]: # (ob:8cf2e9ee)
The user-visible long-lived container.

[//]: # (ob:07cc894f)
```ts
Workspace {
  id, name, description, archivedAt?, createdAt, updatedAt,
  runtimeWorkspace?, omnigentHostId?, omnigentProjectId?, bindingStatus,
  defaultTeamId?, defaultPackId?
}

bindingStatus = unbound | binding | bound | error
```

[//]: # (ob:863bbce7)
Omnigent Project CRUD
([omnigent#2765](https://github.com/omnigent-ai/omnigent/pull/2765)), session
membership, sidebar UI, and Project `config` are merged on Omnigent `main`.
`omnigentProjectId` is nullable only for offline provisional capture or failed
binding. Once bound, Omnigent is canonical for Project identity, name, session
membership, and runtime defaults; OmniCowork stores only work-management
extension data. Project memory/context is not yet available and is not
duplicated in M1.

[//]: # (ob:65bc4d33)
### Work Item

[//]: # (ob:c3206550)
The source of truth for intended work, independent of execution.

[//]: # (ob:3c4118ee)
```ts
WorkItem {
  id, workspaceId, title, brief, kind,
  status, priority, labels, dueAt?,
  definitionOfDone?, createdAt, updatedAt, completedAt?
}

kind   = coding | research | writing | operations | general
status = inbox | ready | in_progress | blocked | done | cancelled
```

[//]: # (ob:87cf4030)
`kind` selects useful defaults and outcome presentation; it does not create
separate coding and non-coding workflow engines.

[//]: # (ob:4ad8ebcb)
### Team and Workspace Pack

[//]: # (ob:a752a9ee)
```ts
AgentTeam { id, workspaceId?, name, members[] }
TeamMember { role, harnessRef, modelRef?, instructions?, required }

WorkspacePack {
  id, name, version,
  teamRef?, capabilityRefs[], policyRefs[], deploymentRef?,
  source?, createdAt, updatedAt
}

CapabilityRef {
  provider: omnigent,
  kind: mcp | skill | plugin,
  externalId, enabled, configOverrides?
}
```

[//]: # (ob:da7a7840)
Packs store composition and configuration references. Installation, secrets,
execution, and capability validation remain Omnigent responsibilities.

[//]: # (ob:017b01d8)
### Execution Attempt and Run Node

[//]: # (ob:9f53b055)
```ts
ExecutionAttempt {
  id, workItemId, ordinal, rootSessionId?, teamSnapshot, packSnapshot,
  provider, harness, handoffSnapshot,
  status, waitingReason?, startedAt?, endedAt?, errorSummary?
}

RunNode {
  id, attemptId, omnigentSessionId, parentRunNodeId?,
  harness, model?, role?, status, title?, lastEventAt
}

execution status = queued | running | waiting | succeeded | failed | stopped
```

[//]: # (ob:bd03119c)
Configuration is snapshotted at launch so later Pack changes do not rewrite
history. A Work Item can have many attempts; an attempt can have a tree of run
nodes. M1 uses Omnigent as the provider and proves engine replacement by
changing the Omnigent harness between Attempts.

[//]: # (ob:54c1bd2d)
The handoff snapshot contains only explicit portable work state: objective,
definition of done, constraints, accepted Decisions, prior-attempt summary,
selected sources, and existing Outcomes. It does not claim to transfer a
provider's private reasoning or session state.

[//]: # (ob:ce7f0add)
### Human Gate and Decision

[//]: # (ob:d63f128d)
```ts
HumanGate {
  id, workItemId, attemptId?, question, options?,
  status, resolution?, resolvedBy?, createdAt, resolvedAt?
}

gate status = open | resolved | dismissed
```

[//]: # (ob:ca7832ae)
An open gate may put the Work Item into `blocked` and the Attempt into
`waiting`; neither state implies failure. Resolution is append-only evidence
for subsequent Attempts and never rewrites the earlier run.

[//]: # (ob:f0d5f940)
### Outcome

[//]: # (ob:c10b9aad)
```ts
Outcome {
  id, workItemId, attemptId?, kind, title, uri?, summary?, metadata, createdAt
}

kind = file | directory | git_branch | commit | pull_request |
       document | spreadsheet | presentation | dataset | url | text
```

[//]: # (ob:25311c30)
Coding and non-coding work share Work Items and execution. Typed Outcomes are
where they differ:

[//]: # (ob:d854fde6)
- Coding: repo/worktree, branch, commit/PR, test result, changed files.
- Non-coding: document, spreadsheet, deck, research source set, file, URL, or
  concise text result.

[//]: # (ob:130ddcf2)
## 4. Product surfaces for M1

[//]: # (ob:9ae78596)
### My Work

[//]: # (ob:a27da427)
- Inbox, Ready, In progress, Waiting/Blocked, and recently Done.
- Quick capture creates a Work Item first; running it is a separate action.
- Global view across Workspaces.

[//]: # (ob:b9ad5a08)
### Workspace

[//]: # (ob:91a59c1e)
- Board and list over Work Items, not sessions.
- Create/edit/move/archive work; priority, labels, due date, kind, and
  definition of done.
- Tabs: **Work · Runs · Team · Capabilities · Settings**.

[//]: # (ob:a427159e)
### Work Item detail

[//]: # (ob:4f4bd0a3)
- Brief and completion criteria.
- Selected Team and Workspace Pack, with per-run override.
- Attempts timeline, Human Gates/Decisions, and current run tree.
- Run/steer/stop/retry controls.
- **Retry with another harness** creates a new Attempt from a visible handoff
  summary.
- Outcome list; a person can mark the item done even if execution state does
  not equal success, and vice versa.

[//]: # (ob:dba37da6)
### Execution view

[//]: # (ob:d2c58a4f)
- Parent and child sessions shown as an observed tree; the selected harness
  owns fan-out behavior.
- Status, harness/model/host, timestamps, transcript or log stream, failure
  reason, and direct link to the corresponding Omnigent session.
- A compact execution panel belongs inside Work Item detail; a full run page
  is available for deep inspection.

[//]: # (ob:e1e07c41)
### Team and capabilities

[//]: # (ob:1dc9a907)
- Create a team, add/remove members, assign roles, select harness/model, add
  role instructions.
- Discover installed/available MCP, skills, plugins, policies, hosts, and
  deployment profiles from Omnigent.
- Enable/disable references in a Workspace Pack and surface availability,
  auth, compatibility, or missing-install state.
- If Omnigent cannot mutate a capability through an API, OmniCowork links to
  the appropriate Omnigent setup surface and keeps only the desired reference;
  it never edits opaque runtime state behind Omnigent's back.

[//]: # (ob:0cce4ea0)
## 5. Implementation slices

[//]: # (ob:a2940033)
Each slice must leave the app runnable and add an end-to-end behavior. Avoid a
large frontend rewrite followed by a separate backend rewrite.

[//]: # (ob:a7a7238e)
### Slice 0 — reproducible local development

[//]: # (ob:6e5788bf)
Deliverables:

[//]: # (ob:db1c7707)
- Use Node 22+ consistently from `.nvmrc`, `engines`, local tooling, and CI.
  Verify or rebuild the `better-sqlite3` native binding during a clean install;
  fail startup with a useful remediation message on ABI mismatch. The ambient
  shell may still expose Node 18, which is unsupported by Proofpress and must
  not be treated as the project runtime.
- `npm run dev` starts server and web together, waits for readiness, and shuts
  both down cleanly.
- `.env.example` documents `OMNIGENT_URL`, token/auth behavior, data path, and
  ports. The UI shows backend and Omnigent health independently.
- Add `npm run check` for typecheck + build + tests; keep demo and real data in
  separate databases.
- Capture the current schema version and implement ordered SQLite migrations.
- Keep accepted product-contract changes in Proofpress; Git remains canonical
  for source code, and normal portable-document work does not require
  `proofpress sync`.

[//]: # (ob:705724cf)
Exit gate: clone/install/dev produces a usable local UI; restart preserves
data; a backend or frontend edit hot-reloads without manual process cleanup.

[//]: # (ob:774d92a3)
### Slice 1A — Omnigent compatibility and Project binding

[//]: # (ob:d4851bbe)
Adapter/core:

[//]: # (ob:ade4a93b)
- Feature-detect Project CRUD, session membership, Project `config`, optional
  settings UI, and future memory/context.
- Implement the actual Omnigent contract:
  `GET/POST/PATCH/DELETE /v1/projects`,
  `PATCH /v1/sessions/:id` with `project_id`, and
  `GET /v1/sessions?project=<name>` with first-class/legacy dual-read.
- Record the tested Omnigent commit and minimum supported capability set in
  diagnostics.
- Represent Workspace binding as `unbound | binding | bound | error`.
- Treat Omnigent as canonical for bound Project identity, name, membership,
  and runtime config; store only local work-management extensions.

[//]: # (ob:c424ffdc)
Frontend/CLI:

[//]: # (ob:bb7f5f9a)
- Create or select an Omnigent Project when online; allow provisional offline
  creation with an explicit unbound state and bind/retry action.
- Show Omnigent and Project capability health separately from the local
  backend.
- Do not duplicate Omnigent Project runtime settings in Workspace UI.

[//]: # (ob:077b3fef)
Compatibility:

[//]: # (ob:c4a6acd9)
- Existing local Projects become provisional Workspace extensions.
- When online, bind each extension to a selected or newly created Omnigent
  Project; never silently merge projects by name.
- Keep legacy session-label dual-read until upstream removes it.

[//]: # (ob:5cc9b192)
Exit gate: create, bind, rename, reopen, and recover a Workspace against a real
Omnigent Project; offline capture remains available without creating a second
runtime identity.

[//]: # (ob:d6defdf8)
### Slice 1B — independent Work Items, Decisions, and Outcomes

[//]: # (ob:a28a3129)
Backend/core:

[//]: # (ob:5918102d)
- Replace `Task.sessionId` with independent Work Items and add normalized
  `ExecutionAttempt`, `RunNode`, `HumanGate`, and `Outcome` records.
- Keep raw provider events or transcript cache as JSON only where appropriate.
- Add Workspace aggregation, Work Item CRUD, explicit work-state transitions,
  gate resolution, and Outcome APIs.

[//]: # (ob:b1314f51)
Frontend/CLI:

[//]: # (ob:7c602cd8)
- Change navigation to **My Work · Workspaces · Runs · Agents/Capabilities**.
- Quick capture, board/list, Work Item detail, and Human Gate resolution work
  with Omnigent offline.
- CLI: `workspace`, `work new|ls|show|edit|done`, `gate resolve`, and
  `outcome attach`.

[//]: # (ob:c0ce0300)
Migration:

[//]: # (ob:1c3a6100)
- Existing Tasks become Work Items; their linked Session becomes Attempt 1.
- Existing Artifacts remain readable and become Outcomes where possible.

[//]: # (ob:1718dda5)
Exit gate: manage a backlog for a week offline, including one blocked Work Item
and a resolved Decision, without creating any Session.

[//]: # (ob:ba0bf817)
### Slice 2 — calibrated real Omnigent adapter

[//]: # (ob:1d1ea2e3)
- Treat Omnigent source/OpenAPI on pinned `main` as the contract; record the
  tested commit in adapter diagnostics.
- Health/readiness and authentication errors.
- Build the structured handoff packet, create a Session in the bound Project,
  persist the remote ID, submit the initial prompt, subscribe or reconcile
  status/events, send follow-up, stop, and reconnect after both processes
  restart.
- Record a consequential provider question as a Human Gate rather than leaving
  the Work Item hidden inside a waiting chat.
- Idempotent reconciliation: duplicate events do not duplicate run nodes or
  transcript entries.
- Keep a polling fallback when the event stream disconnects.
- Add an adapter contract test against a locally running Omnigent instance;
  demo-engine tests remain deterministic and separate.

[//]: # (ob:19508d04)
Exit gate: a real Work Item launches one real Session in the bound Project;
live state survives restart; steer and stop affect the actual Session; a
waiting question is visible on the Work Item.

[//]: # (ob:ca8910c5)
### Slice 3 — observed run tree and harness replacement

[//]: # (ob:23cfc69a)
- Discover child sessions from Omnigent and upsert Run Nodes by stable remote
  ID.
- Treat the tree as provider-owned observation; do not orchestrate harness
  sub-agents from OmniCowork.
- Display parent/child tree, role, status, timing, and failure independently.
- Aggregate attempt status without hiding partial failure; define waiting and
  terminal rules explicitly.
- Retry the entire Work Item or one failed leaf where Omnigent supports it.
- Resolve one Human Gate and launch a new Attempt with a different Omnigent
  harness using the explicit handoff packet.
- Snapshot the selected team at launch.

[//]: # (ob:61af110b)
Exit gate: one Work Item retains a failed Attempt, an accepted human Decision,
and a resumed Attempt under another harness. If the harness fans out, the UI
shows and inspects the tree, but child count is not a success metric.

[//]: # (ob:c8216ddf)
### Slice 4 — Team, capabilities, and Workspace Packs

[//]: # (ob:b889adf7)
- Add an Omnigent capability-provider interface with discovery methods for
  harnesses/models, MCP, skills, plugins, policies, hosts, and deployment
  profiles.
- Mark every capability as `ready | auth_required | unavailable |
  install_required | incompatible | unknown`.
- Team and Workspace Pack CRUD; Workspace-level defaults and per-attempt
  overrides.
- Write host, working directory, harness, model, and worktree defaults through
  Omnigent Project `config`; Packs keep higher-level team/capability/policy
  composition rather than parallel copies of runtime settings.
- Validate Pack references immediately before dispatch and show actionable
  errors. Store no provider secrets in OmniCowork.
- JSON import/export with schema version, Omnigent compatibility metadata, and
  unresolved-reference warnings.

[//]: # (ob:467572cd)
Exit gate: add or remove an agent and at least one MCP/skill/plugin reference
from a Workspace, run with the new snapshot, then change the Pack without
altering the completed attempt's history.

[//]: # (ob:32f2e352)
### Slice 5 — coding and non-coding Outcomes

[//]: # (ob:43a08317)
- Common Outcome APIs and UI with kind-specific rendering.
- Coding capture: repo/worktree path, branch, commit/PR URL, changed files,
  command/test summary when exposed by the harness.
- Non-coding capture: files/directories, Markdown/text preview, URLs, and
  common document/spreadsheet/presentation/dataset metadata.
- Automatic suggestions from Omnigent events plus explicit human attach/edit;
  never infer completion solely because a session stopped.
- Filters and templates by Work Item kind, without forking the underlying
  state machine.

[//]: # (ob:e54475d4)
Exit gate: complete one real Work Item whose accepted result includes at least
one coding Outcome and one non-coding Outcome, without forking the lifecycle or
requiring a multi-agent child count.

[//]: # (ob:1658dd54)
### Slice 6 — dogfood hardening

[//]: # (ob:416a5178)
- Empty/loading/offline/auth-expired/host-down/rate-limit/failed-run states.
- Backup/export and an explicit data-directory display.
- Keyboard path for capture, run, steer, retry, and done.
- Performance guardrails for at least 500 Work Items and a 50-node run tree.
- Remove old reviewer-first demo copy and obsolete skill stubs; seed demo data
  that shows one coding and one non-coding Workspace.
- Update install/troubleshooting docs from actual clean-machine tests.

[//]: # (ob:4c32c1fb)
Exit gate: two weeks of daily use, ten real Work Items, at least three retries
or failures handled entirely in product, one human-gated harness replacement,
and no terminal required for normal coordination.

[//]: # (ob:d3f9908f)
## 6. API shape

[//]: # (ob:c0337a81)
The exact payloads may evolve, but the resource boundary should remain:

[//]: # (ob:9915aa03)
```text
GET/POST/PATCH/DELETE /api/workspaces
POST                  /api/workspaces/:id/bind
GET/POST/PATCH/DELETE /api/work-items
POST                  /api/work-items/:id/attempts
GET                    /api/attempts/:id
POST                   /api/attempts/:id/steer
POST                   /api/attempts/:id/stop
POST                   /api/attempts/:id/retry
GET/POST               /api/work-items/:id/gates
POST                   /api/gates/:id/resolve
GET/POST/PATCH/DELETE /api/teams
GET/POST/PATCH/DELETE /api/packs
GET                    /api/providers/omnigent/capabilities
GET                    /api/providers/omnigent/health
GET/POST/PATCH/DELETE /api/outcomes
WS                     /api/events
```

[//]: # (ob:1bd51179)
Commands return quickly after durable intent is recorded. Provider calls and
event reconciliation update execution state asynchronously.
`/api/workspaces` is an OmniCowork aggregation surface over Omnigent Project
plus local extension data, not a competing runtime Project API.

[//]: # (ob:9b313184)
## 7. Verification strategy

[//]: # (ob:c2f30d39)
### Per change

[//]: # (ob:e726feaa)
- Core schema validation and state-transition unit tests.
- Store migration/repository tests against a temporary SQLite database.
- Adapter contract tests with recorded responses; no provider secrets in
  fixtures.
- Component tests for board/work-item/execution-tree error states.

[//]: # (ob:df752fb2)
### Required end-to-end journeys

[//]: # (ob:0594e2ef)
1. Offline backlog: create an unbound Workspace and Work Item, restart, edit,
   bind to an Omnigent Project, and preserve identity.
2. Single real run: launch, stream, steer, stop, restart, and reconcile.
3. Durable recovery: fail Attempt 1, open and resolve a Human Gate, switch
   Omnigent harness, launch Attempt 2 from the handoff packet, and preserve
   both.
4. Native fan-out: when the selected harness creates children, inspect their
   projected tree and handle one partial failure.
5. Pack change: run, alter capabilities, run again, verify immutable snapshots
   and Omnigent Project `config` ownership.
6. Mixed delivery: one Work Item → branch/commit/test Outcomes plus
   document/URL Outcomes → human acceptance → done.

[//]: # (ob:67abcb14)
`npm run check` must be green before a slice is considered complete. The
Omnigent integration suite may be an explicit local job, but the deterministic
demo contract and UI smoke journey run on every OmniCowork change.

[//]: # (ob:8b0d48a0)
## 8. Cut lines for M1

[//]: # (ob:cab5d324)
Defer unless daily dogfood proves essential:

[//]: # (ob:8e1eb0d1)
- Multi-user accounts, permissions, presence, notifications, comments, and
  shared editing.
- Sprint planning, estimates, burndown, dependencies graph, custom database
  builder, or full document editor.
- Hosted deployment and public Pack catalog.
- Owning capability installation or a separate plugin/skill marketplace.
- Direct non-Omnigent provider adapters before the Attempt contract is proven.
- A separate scheduler; use or later reference Omnigent Automations.
- Duplicating upstream Project memory/context before it exists.

[//]: # (ob:ff4b1c9e)
## 9. Principal risks and controls

[//]: # (ob:6614790e)
| Risk | Control |
| --- | --- |
| Omnigent API churn | One adapter, pinned/tested commit in diagnostics, contract tests, reconciliation fallback. |
| Project APIs may be absent from an installed Omnigent version | Minimum capability detection; explicit tested commit; fail with upgrade guidance. |
| Capability APIs are incomplete | Provider status model and deep links; upstream only narrowly missing extension points. |
| Work Item collapses back into Session | Independent IDs, statuses, attempts, and explicit UI action to run/retry. |
| “Replaceable engine” implies impossible state transfer | Explicit handoff packet; new Attempt; never promise private session migration. |
| Fan-out becomes the product again | Treat child trees as provider-owned observation; acceptance requires failure/decision/recovery. |
| Coding dominates the model | Typed Outcomes, not a git-only Work Item state machine; mandatory non-coding E2E. |
| Scope becomes another Plane/Notion | Enforce M1 cut lines and optimize the execution loop, not PM/editor breadth. |

[//]: # (ob:0b38e8f3)
## 10. Recommended build order

[//]: # (ob:63dde9de)
Implement and review as eight independently runnable batches:

[//]: # (ob:5bf99967)
1. Development bootstrap + migrations.
2. Omnigent compatibility + Project binding.
3. Workspace extension + Work Item/Decision vertical slice.
4. Real single-session Omnigent adapter.
5. Observed run tree + human-gated harness replacement.
6. Team/Workspace Pack/capability composition.
7. Typed coding and non-coding Outcomes.
8. Dogfood hardening and clean-install verification.

[//]: # (ob:ac074ef4)
Do not start with generalized provider abstractions, another fan-out
orchestrator, or a plugin marketplace. The first hard proof is a bound Work
Item controlling one real Omnigent Session. The second is that the same Work
Item survives failure, a human Decision, and a changed harness. The third is a
mixed coding/non-coding delivery accepted from its durable Outcome record.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2E2OTQ2YmZjMDZjMjlkOTM0ODA2NTU3MSIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6ImVjZTM5Zjg1IiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV9hM2Y5ZjRlY2I5NWRlNjU2NWNjYTQ4ZDUiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2U0MWRkYWY0OGJlOTMxNTYwOTA5MjYwYiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtvduS3EaaJvgqMPZFz0gRGTgfklsrY4msKk5LIlukui-KMqYDcGRGKRKICkSQylbKrK_2Adb2cvc59n4epZ9k_oOfEAfkgWTbzg7KysSMCMDhcP_9P___99sTsdkuG1Ft3y_rJ-dP1uv3Ii3itGwqP63Coi6iOPfTJMmCJ7MnZVffvK-Xl7LfwrX9lQiT9LxMRAoXpVks_SSN_LLwRRFkdZ2ILGlEGiYyLmCAGAZuGgH_xH7l-0URyKKoYwnj1su-6j7Izc2T89_ww_b9VlzCE1Zii4-awR-lXMEX_yI3y2YpypX0NvLDsl92rXcF13ebG6-88V5vuq5Zb2Tfwz1rUf0iLiW-1ODrTfc3Ca-72-CAV9vtuj9fLC6X26tdeVZ114vqSrbXy_ZyK9rLPPIXg7s38u-7Jfz9ftfLzfuqa3vZwlpsNzv5--zJlRS4iLKSUdHkyRP-5r38QBfB4sr3ImqKJpZVWSS1TJM0qSoR5zVeu-42W3y196tlK2HmekdW72Uc1LVo4ryURRQkqV_4RZj6Jb-Omt37Sqz73QpeOMR5Vt2m7p-c__W3J-rxvz2BXe42Pf7FP8v6fQlL_tcnVVfLX5_8DG-gqQEeXHdVv_g-mL_8_vV3L75_8cPbZ29fvvph_vq7Zz-cXddPZg-iHLHdbpblbgsb9r4U_bLHtRebFucNv8EuSxpyt73qNjjDX5YtjtrfwC_X8EsrrnEreaazJz3cCGM9OW93qxXMu7qC3ZL8vuWqq36Ba8s8qmRTI4HBRm3lr_hW3wfe8nq9ktewJgKn461XovX-49__Lw9uEyvvY7f5xbsWrYDb1CREXdPs1khz8iN88w_e_ce5pGu8r73r3Wq7nCNJzp5sb9b4OkgeQGpPfp_ZacdNGYRlkX2Bab-Be3f9uffVV3uDwZZIpDoaMPTDdO5n89D_6is71bXYiME8i0pEfkZEaOcZnHlvxeZSbr1ut4XTJEdX8R-8Y9ePrE0ZhqVfFcHjn_ms2cqN13aba1i0ZoODtLXXbWAJql_wT0VJM6-D5eC1hTFhZWtvZDEaKUUVBsnjJ3ZxcYG3vWv_FXayB-YFm_F__J8efvJewhmgT2-luAZKspe8hlnTLy9-lZWdHx6T4fwivy4av378_JACe6_fVRUcvWYHFAd80nt13S6_7Yj4NhJIEn70RD2_6ipvK_pfYKHhbI8tXJWkaSDjZjCx8Mz7drfZ4LHRlHkHHR2_Y4SSCj_J_UTEg-f-KHc9cuDxh_2D51w39ogySJomSh_8iLn3FkZ9U22W6y0dbN7rjyCjvB9gmLO_9d5HWc68v3Rt54EgAtE580Acb2ggNaUVyMUhDdRCxGk1nM_3u36raP6utx5eOvLiYdNIkRXFYx409y7eAuFcILFVvKOrG6_aSFAFajyw1zMPz-J2CR_hiM633RxP6rabeSPvnsRhFodVNZhSdOb9gIxgu_wgvbq7FsvWu4aTs7qD2MbuG1mWJKmbTCRDeWSO8l2r71448pC8akJZyEc85O2V9FCrmaNehRrWqmsv5yt4R2CKMBS8pdycjRxlP6uqvNg7yvd6NPK-3uV8v71rPW9ZzzwU-zOvlj0dBhBVsPub6gon9Wz7zYwIY4Tt5WlUlpXMHjGlDjjbJVDfa9YXX9YXXr8VN72HGgee4DPvX4EDvmv_qq_8hzBLk5__C6iUI4uUJmUV11F0MCNi8vchAn3hCBFUUYial__whyAR9N1uA3vQNR6otcByGpCOS5KTQAnIjmbwsZZr_AL4LVwnQfjsxt46quIgyI9Q5Z0TckiDpKChDMMXX8KH7XK7AjopN0vZzDwcbIbX9dsx2siqJvajRyzSBf4C5CBXQBg9HhqUh7VsBGh4PbEnJVA91My1lvXUW27HRGEs6lyW1VChIomPIw5l_l2Ecvq2EbIBey0U-7zjERNQe_YMDwXd_tv-jn2jT_a1vC7lpv_rz97v71q89ns5smW1yESWx_6nThB_B10GrCGJyt2665ekBuMoMHCzvNxtWDHeyEaCDAK15sx72QIDWI0xwCAr_aDOB9N7QWcDx3oGds41SHR8yo-7FmRIfSfXv_PuMf2jSaLST5LPNB21q2YAff_gROLRwQMJ1uWyFauZB-bp9g3bzqd2taz9KAiK6jPN89vBBqLO2oJhfNVtUYEQW28ldm11BVzOQ_fChlVobT-OaPh-nTTFHu29uo-R8w_eq_vYNlXgl4UQ9UMfoPZFXXl8OwSvIR084o6aY-5G9iVMYFuq6MFv_G2H70b71XbtvOKPZCOQjmqlGPNKqbcazJGRDajzJAZrPn3odOYeT-gcLZRugfPYbiRJCwGEMCPzbrldvP4RVkWCkgosG_j4DGliRKMMwKKqQdkaTCc-Qx9Uvau2YCltGjKHUHx-H9yhUo7eOHbGhczypNjT6W9oie_U581lYzIhzGoByvNDHzAHdll2v87AVhL1zQw-gSzsLtFRNfP-VQC_bS8Xf8SHyJo1-o2sWNl_PrLqcELqRPj5F9Whi0AkRRU8Qoeee3_sxKam98G5e-jVdOh9hgaxp5xX_dm7FoiTTJuFrJcjr407ECTFCf0JVA_Qzlf3Vh7t9aNuqBgYs4ge_UhYC1THlFBFfxMxZFDkgesuBb38G1KhgC_vC_GRtahLEQFNpifEBT393lJVXT2yDnVYJbnYs2ru_7g5yBdyS9AyXC1Xtdl-4IbdR1A6gAt6yJF4RchFN_PIOTqyCjKQYG_FwXFVqBJrUS5XcMpIpt1PVdy7aWRNgroqROFnn_ZwTfv4-nAvcIG6XmzkNZwZrRfCd7BWl6CHdSv0ybHK7Y0yZr-qZCzFUGwloL4NXZ79alndtTjeyG2jPBP0BH_PxnvMDF4IVFTwMu8a3ScrKWBttmCjifXa2-zalkIhuOhwM_zrgU2GHhH4Z0SSohYdRvmQm7yhx_jkAQZBScJIuQHQB1rLD3LVrXH2dxHUg0YaWcZUJlmel80XmOZziX6NDa5efz6mc5RBlWV7hP55pgCMYdmSk7nfrTH0A1wQVVvvu7dvwL72Ls7aD9eb6mKx7bqV1qe-fXnm_YvcjFB_5idZGFdfYtFe_Ar26yUc2HOvWsHEF0syiFYLuN_jQdH767GDU43908unqFCNrHGWxXUR7gkannFAM7Z2HS6B63q4j5Zz_5FYRN8hDeI8CcpSfoHJ_pEDEIsKrNIxmhS1jEURlV9gCnPQ1tAu9569frlQjs0L5QC78Ladd2HGvmB3NLJusJ83YowmqziMm6auvsCM_6QiOItvv3s5tmhlmTVgvokvsmjfkvHoteLD8pJZOyzVV18pLdn77_-vHb3HT2DF0r_kIBmTZFlWRo1svsCkv19esoE8tmhVLFJR1cUXWTTgJj0aAYpPKCrrvVKSGWtXjNQiczUGB8b8_FVVlEERfoEpO-yPw7pA_Bg0XHWXZKoJ76OUv3gYbeez8Ur5hb2uGaNM4ZdNHhwTMSHNGFZnCaYqygdQl1Z2WFGL9T2F8X1GcsXKcaUvkCKU0ReY6Nx7i5qgvYNd0ItXsDfAijwMdy_bFga-QJ50gTozakE4jzETvUj8vPbjLzBjhxgE32tNI3YwwVFH4U6_KY3_qYdax2g0VORF4FfJkRlHNGOTQwCTNH4Tsh7uRwj3GGUssBdVTZUe5aKfMr2591wlAO1bSBjvc3YFTuxu3cvN1jgC-5HtTwPRBIFffubZOluPG3xk34W3Zptvvdr15HKUArT37cdubOvzMEjr-hizj2m2b8lGco2rmWMx32_77zOSdqDfoQmVeV6Iusm-wHzn3jO2ZszOm1Fu5qBofljWkkNS5CljbqtyyEboIU4z0I2r-gvM2GUHNaWTKDsWXkIY2jWUgHTz_bevF_0vy9VYQCEKG2C4yTFpljADO-pqVU7R_n40cc-RxlxFkfDz6KgI-9RpovP2-hpOpXZvgzhgr_FPL3nf8dZ5v5bVsllWsOwgzDcwOmoNY-6TJI6zpI6_wJRdM4ndXtJKAjXOEvkFxQn1D_yQEVoI0iSv6-TYjFOacd1dNl1Xo-cI9Bnco3tt_-mbx3Y8SEUSZPnnmQyod9fr7c1i1dGTFl3TYALPArMB5_LX9XIj68VV12_ndfexXaDAnq-W6LNvxhxBcRWFVdCUn2eSzrYCIyddr8fYdy2WqxuMAWP0oN3TBZCBwKEf8zBETVH4-ZDtp2dI5xgtWd-V-LR36Vh8yY-iTOTBo56EeQHyV1GBTBM3uE89KME3oOx2qw8YStltSSEDS5-TB8pu19Zic4M-zrEcwiJIhPCjR83JZMz9-cXbxetXb-A_z95--5fF8xffvXj7wluI9XJhYs79_mUjga-grJMgyIpHzepbThbsYS22u03r_X23BBvhxhOUeFjvyOnE-RRbjE7qVFwMAI2tVBkFUZAPj39G3iBkfMqjuMWzcXlzB82M3DZGPyEmEUbDVXlNOtt9sscGV448RmZh2kghHvEYFBYb6fWghF0L7wMo97Uwcf1-i2wD3rRVwf5dCwcaA35sYY5FHJosCZsy3Evko0zw2nG5en8D4m_lTX93_uDovSOr4ydFLMM9l8BjpxKcea-Y1WpD9lxl2u2ZyYafzfCEb8VmOxvTuzNRVmUQf5Y5XrTra_R0w_bL6pcL9oOX0rsELb2FPxrccaGc5JgzCGYDqoeYtDZynPLSr-N8L0iQYxIpsGtYkHuGbY_fMXaIRJnUURh_ynOfY04KkO8KrCQlfrQkQ-UYxoAfgLssxWrMu5PLQMIqBJ8ylbn3PdlQmDfoiaoCrr8FmbeWm-slm3AzlQJVSYp9GqbTj1FQ08RlUO2FOwvkkMu2Wq5Bwm6W_S-9ztfZbrrVXZGcu-8ei0SkQZwV_mebz633I1zv3QK_oou923ftrTefzz31X_xojB8UO9UVyhL4snX9B1QuMuQPZZTLvBkK1MA_A5aDaQ6cw1fu0MhGqbO5Kz1_9M6xFYtguGKv9uKR8zBhM5UmgF-jB6gnV5vjwoODYGJipdiiLT5C_0kJmleRZp9jisBJn9sgCmg_3RaF6hqrPrSnFcVMeGY560Jz1bG4f-VnsWzizzHH5x0nHyD7ZtOJElZJFVFT9MiNCUQnNyA8_w3GXq92l8v2wGX180xXFT35IDd40N-rFO0n6hddFCTfR0Ea-CLI0jL080qIGozwIi3Rx4XVAXiVKnzyVOET8_p1tyTvHvtSuNJHf8JCn5-xYgrY_o0zgltF5QxC9VmPLLDqu2b7vgH6lpv1ZqnquPoyOIf3kk0dg14G_xUiivyqbMokrMMg88MgjIMmCUWSxElYJlUaV74sK1HB8KHfiAb1KNRJqB6Ld-s8L36HhcbaKFODk74NknM_Pg-ir33_3EeBpVacdCVY2LzKgWbst799sSIuokqusboS_RVOs4iSJKmKLKIoAY3hlF0pgv20ainXOXec6ajJpJVMa1jppqHiKZqMU0ylDcDPUQOlnlhVddqEIgpkZV7fKYvSr3_vMie9qlEaATFWcE5is6q28kkN-ymVTMQE0FGp7JF3rVPIQ2FdENjAZZYV2sZeBXsFIh7zlyWWaYLWcYMxLhUHKTtgJtZh8q7dS_s7P72CYVZHlZ-EuV-n-lWdWir1qp-hNmqQS4opkvp_eAG55Y28RW0TncD0U7-VcrMAWw7eGj_je9TGD_SuhakdsSTV28WhTLIEDkeTCfN2thLLqe17bGUVeZj7CvM7QeV91_J52aL-1YoVq3CgjfVdqw7ZGSwYqItwKwoDVc7qoXMFs2O1BveupeMHj70BGlurzERkt_0VJveSsb9rryXQdG1XTgXxvNc_np3e8qYuQQeuQ7BipF4UpwrMHpp713Tp05g0QDqyllFuzr9T5mUGvqt-Sw0XgMaXwd4lubDD2ZIuNdyn1Gp5GOr3VJ0yFSx8-93Lmffmn79bbkFd_vHFm7fKAS3LN5gpScevVQbrd3SiVTmz9-2PPz2fYUQS8w8XlHvYX0mQmDqYAlSCJhMW01x3YIWBWJc8uqBSCTWj1RLX-83zf6Jn7EcIYTBM8lptMKkT2DI8pkdV7OIFjXdxdkSXUctZFmEYNXlZVxTe4rNgK9Kc3bmzzkxvUJVIP27iTOSGdzilZ2aDHl9QJryLN7x6F2e4SG-v4JThQLCVbuhYh4HJ74-cQtWk0xraBAq4kVilIOc1nmxTV8UbYfaK6t3PdDYGHDZ8OhVngaxGttqVtOvDlAzKtEEKOzyRyAeAr22X1zTU5abbrdHVqotWaKZvr-ReHJTJRK1W70wQHX6GiyCDQYJjD-A1MCZ8xkugx35XYuVWicupaBcJEt616Var7uN8t8Yvtt2aH8zVRTDXehAQJAJ1k2Ypc4LtLXgTSgzAxPLLVVdSPhNQuKqAP8NACzwCIy1ojJI-i3-g6ogRHhwb2Z-K9cCmrrob0kHgaDXLFb42DI3vqSdFuipM0pSKYDWYTt4k-oCFgjnBVf_tzasf0BO1Q5efOtnEgltgVL1jHLCPSiKz3MrVDc4KlEJMl6anab-heivt-FB2v4p30AYqGvdehC-0C0xytLxbaesJJJrW-2ixOC0ZrwFZhHuAj1913XrkPEe-LBKwoaqCrE06fU6VpWXjD6yW1MpcWYBmWxalLAMzvC2gdNjFHUndejwQL2mVZ3HSGPbj1ErqHNbH1kCqp4AWXxZR2fhREOqnOGWRjjrz-HLHLf4983brWv2JNx9UK34z0wVpqBe5n1Etgs_v2t_v0F6CRMgwqUqwb3yzZLagUr_MpxRK7vfe0FfMxdL8vVjDOAu85b_S0fogljTsjPmilkzlEp3uS-KJxIiY22kOSMV3y4HWU-Olyt8JpxkVXOHsypgKU-RxWWZ13RRGhXEKO_eIc6RgU4-X1EVYpSLmogNWiWwNp0Ocj63NxOqa0-8jiyACay8Cu7XUz3dKNg_J9jGlmJzXDjZ0t1lub2Ys4-CbeieRtvEioNBlS975V81zEMKnKN4EVvFUECG_a_FJoM7_QRsityQM8fTAnx83VHACf3UgrBTHvdWejnctzw5uXmLRCt2LCs4tfH6vy1bgU8n1KvBXjSrCLRpGFShZqHmPHqW8qkUk6wAMa7PATv2pXuBPqCs1wpgXDF5JyZITkWzcswYksBLx_Rh1YK-eOPGzojZWjFOr6lD7g6pONcuMEt9v0lhGmZEjTiHqkPYeWVKKX8AdWESgKiv6_kckT5JD8Nc3M7J6N2DlIGl8M7M8gojLvA_ZlHvsWnleiIKxkIHHsykr8Blmo1QO88kqGnQ9nRE63CeIXpH5t-6wPBOdEXNupACNhsR07l1Xa6BTUn_gX1Z_6GdYV7kBqxDPrCSfaT1TGs0reKMNjNjfQ0jUQRCLQNRZFDZ6-5wyXR2_-4SC25VgQdhLWBayTQ1Lmw3rTW7cmB8ooqhpWKte9muMDenUnjEpHtZClkkhq8S4dZzaXofgH1Oeq6VrnaRJncJDMmO9OBW7Q7p_ZNEt3EAHA6nyjaqCnZHBaT65vJm8QkrTIInCf2023ebN7vpabG40s4U3pFoFMw1TYDozRGgmMFPpcOomnBEp3XwO1SHEIwfH85uZmQ0Jkm9QTvTbF2g6mDNgc_UM3_77Tu6IMWMAgDn9R6F5PrlWZE2_N6A90B9odKzvZNxBlVe-FFFVJEYyO_XKapc-peQYOLdSSlBIAePWtqP3zHFwoQfuCot_rkV7o1e7f0r5ZYokzCVcTYayHxYDnXH1OLVHdZyHKTD0yMgmp9jZofZX9_Bd-llexXEtgiwzozmVzUOyfmTN8maJZKIoEhn-FpTArXD4pqsT_MFDKw5lNvDzilrFgeRfbt9z_S9KcSoARvYImuZ75PxYBnxrvIR1V-3IIgSqWaNm0F9JSdc7UhgfAJPo6YfdBrkt-yxH6SuN8yCrkiqKUiP9nLprQ1-Pr6ge-CvRlH3XfiQ3BijJN7AmDfDbEQetzIIiLkUTCWHsJqcS2zhZHl9j3aILkQxtsmF_MC94bhZ-5q47is7ql5lV75RO3ONPOM7M--nH75Ab4gaCdKmWoNnjRNVTR4zaoBCBLDNR-LWx35xCb2vUPrRe24xfFnmI0SaH6dsSbtcJNlacrZ3ndVyHeRKWeWriBE69ttmbx1dig5ZLm_LPmMSEgna727juIMugmuWmByNLs182toTxaHiCNCsa7M_speEwbrXpQLV2qj1Ob84xl4BTD_5gl0BWlbEAG1ck1upySr_N8n1CSfd2gVnAC2XD04l9etwEQuYhNaOjIIprDlGiod6Mt6Kk-JUuLtLlRKQXw7_fOgnM-PmN3OIe9199NbK4GViAaQDcKE2Mt9upOj9m0o6WkWufvB-ncRiFZRimNiZnKsvtGj--VFwZGTP2uYN5N8cATqd0WHYXKnnpoUeAYnz0JOUp0_EeuhQWc8ExH1QQVOBH53SwT1wJLVzBp5jrT-EVEr8gkH4h5wPl95KNyDkKjhnOiWhkr-EeI_GAwMEiEQ4A8RH8gOlMaFiIkT1LotxPoqoqy8IID6c6_qieerrgXQ0qogiORVkXMSm7PKitgTc79gll7X2_IJ2PcnpntCmwKNfoCqb8PA6mADdFnzpYZZSWj4rbbkOeZfii18o_C3XMHPhFe36qbsPKPqdsm5oinh8TBJEZuj_tvqxFK1ceHMgOzgqag0A9B8SOGw5G-YqIZi0uaT6uV4qkQC3lGkdYy2rP83KwhaAo5XjOKlKPaLWd0v5jtvXdZfpa2MgqgtPhJ6Fv-JtTuW9F96Or8J29pPtoczpKb7XGNC24KfBRNcOyXtglu8ND77jnmSseeugHdUJcMEgm7aJe9spvrs1K9MOL_SgxOd9ZjuutJIOSDBVMQ2eXEyh66nukTkpxay_n6pX4YNPDXzZu6UqLZ_x6t-VFdqzV7dWm211eoRL_7PXLmRvyRXoGdtWRT4Hr_TcdCA4cw6Ho7W5t5w3v8AsQHtadrW7oLlD8yYdh3v4pkStGH3AvUEDB1WsBCq_xlzJ7KuUV6s76Uf_YU4xrhJAroKs0TEpZOJ5v24nBak4Pa6mgrYqgqnMhKuBs0mo6psuC7srxCe0S8I3FBxDMYHd96JYUFV1hyoZNrVAWmgpdYeLVjavh6LQLddmIxVU1QRAXRVWJ3OpttieDc-g_tZWCjtVEdemHiWxSm4fgdFdQD7yrKYL2ZYK9koZpGZdRaqWO6ZNgBcSj2xssmxsOpXJmmwp_XpQSsxzm_d_h8Mjowms5pISOfxyg3m1oHK-CfW81o3lKgoNdG3BYuGhdRVPRuwqcDo4BE-I1RtsusVrHe_bHl3i-rzGL8GwQV-OV1wkJdD5hnSjZjI0vmjQeQn7fMDoLAoqX4mGj0CSG5hRb6NZShwVRC6ThOqTMixc__vj--XevXr_44f2fnr387sVz_cJz_cJmfhRl1nnSQBMXOr-H0w1oVh9lCSNfSljMzYx8I2ywbIhajN7RX-22pJdQoBrLbXg5VyqWfSbbD2fyV4En-MLYZ7138er7H17--cUPb9-D7XUBcryDs0AFPOZgzcg-BqGJ3FTxciSMntf3p5ekOPTmHAmH_3hA1CsYa5DsyZIcDvJ-jji-l9kU72uVIPk1J_s_JSbJG8HGDh4knNmy5TizOs_4HW6z0umV7bN1SEEXGrD_lwvKTa4q5WMC0avNddJAR8xPH2wPP4sFsFJ9tJyGHqb50OP7cFDy51qlCcBG40s-VYXsKn3M8DsUDyB7t_ON5IofPDwdEPK1aHeceoIKKxPIbj3C8HI_C5qoiNO0MsaF0_bjgOF9arcOHVaLo6iqy6oosspwKtvAQz32rr4barAi8auiFH5YJIaHOq04DNt7fAeNm6GOoTRdLHVFgpbDfgm4cWywcHIYZ7mc9drpqkY_vmpaBBJb3fctXywulKcWJkzCQPllMNFw-W-Ss5YUWfMF6kxtxEcndYSyPShXzOr0FUho2E7iMJQaQaoK-6McFYdP3I8_PedyT3x9p4PGoCIFni1_XaOmuNXeYFvjM3bW_Kb268ZPyrIy--k0KlH7eVd_ET1YnDdpA7SVh-bgOi1HrKr9KZ1C-oVr2YM1f-CZmTlnxiaCzYYrpiwZdh8SkbQdck9edHhN78KE1YCT0wdQGD_ervpb5NC3yBdu0bgdS_cq6rCUdVVHTVLbTAjTz0SnPo61IdHKSxqWZZ0VZSydjTKdSczafkJDkcFFmqyA0y83pIgjF9d5T1L5UZXTPRgO9kxl1fQ6_IQH2CqdG6nHA-vY-GSJ_Fka9pR1MrKsTQNaXBkXeZibnAyn58mhhHhwqxKqBxvh5X6QF2leh6IObMq37WFywMs_pfWI9k3ldZplOTyjia0ha7qR2EzMRzcR2QjMEOHkKq1vMiiJDg6g1agyTUBdvGzBJF1WTEp_Id1kYTQp3mtQfbAGS5VYUhDN9Q5qd8TMZM9x5pzJsFPpc_zsJRZzocAFmnOy6ijzZ0PzbisMcjAHXBzPtONEO-Pi7WAtwIrnulRU91QsGWW67LWywPZsjSJqy2FUfharzOegtCLzxRdSDF-Fs-z3qJhRDEp55B1xADdslupA_hNKEIFWP5kDDSg0SLKcDI37ROMrdxCn4tEL9EYNFHaL9J5ysEFcClSRYHRiDapMaOAc0jnvT9nDcI02IaU-ks6oTzNwTsqsxtNeDTL2xgRN0qQiTwu_sC4epzPN4ZF9cEMZNtn73ebD8gPJx0E6v9rIp5zKrmphO1jrpqEU0ityzu_cQ6ldZSNcIIpFnhUya0LDBZzmNQdc4HF9Z3TqcJYGSVTkURMb9dFpRWPO_-O7yKAp32-Vp8gmsGrXFebBqyD2gsfm6BYnlNiANcJG8flS3spjBsvl5UZeki9IyRCltmjt-mpJ1t0aMzSxsoNHesrRAGnC2sqC0qn-QNLoCNO6kHrYj-S-ptMDvMgNFCLfQHJS8XBQ4Rulh1kqYMMdk-rYh6uC2jRer93xW_JL6hj3WPjGr4LKz0SU-oaLOy16Ds_Bg7vrqH0XnBzcwTEYyBoS6dbOZPnOZ4eCO3LLAoGKWfmw4Me1cXS_a5VP15PoaaKnjZyRrPIDX5QgHBvjSXe6_Byckc_QnEcHbeMwK3KQj7510Tj9esyBeXybHaCqawn0WpN27qRzSOUPhlnf363r-HSVELLx4O8xpsJVR47rFGsOdI4eitr3Jl_r1tu11rVMQXxlH7vXLFtta1FqwK79pe0-Upb__FSAiQySp_bL-Qq9b8P0PIw-CVtjpINQ_Cb_orKxeTTXI33NPigJkkkndgPTQd-Ocsp0H1UAlYu1PK1PeG8opQoUeLNfKk3KW7olRPR8MriWaGtuF8AnOl0GOnRjzBxycM1RJ81CsZ5di-0-Vh9kPTcvA-xpg5J1zPKSSRCEfl0FwAlMTND2ZjoiEB_aUmmhylbNtN61JAMcv_-M9BJ6fzzkYN-YpB1KLG5VagL9Shum-PM7YLZbajGktEeViarZ-T_2pvpjpOwNVAJ45ShMrWfCafZ0wBoe36NJM98mEyVI7KqSxkB12jY5aRyP7rakUkC0LbqXCqL8fgf5IJyrMUgDmXHeBlUqLkiBU7k-rAsi6fbsfccNUHxnL3fEzoKGXOjcH2I8yFKokxAlhagKacoasVGmihdCezgXTgLKwk37WeikH308WMjvth1WPFQw9UuEyzyihyh9maSYcWFc7a45pQsEDCUQkELK4Zpl25Bqa-LjcPiYZVSCktdtqRfnttFU_rREcuVdRAIlTE1cPCtaOelA6x_Af37R1L3D_V3dwEedJ4gZaCD4Wjl6wJOsKfJEBDZpzmm4dcSN-dA-WebHGYnid61ypbkKpnAyMk2h60z7_RWFj-XFpVFWVmUM72LOqNOE6-CMPqiRlo4EpSKImjTyM1tI4PTWsr6NR_fHQu2OEiJo8_iYoMdzt9YygNantSSIRDy3uXI1q7_KRrshtxIdZvIkGMcTPGLGStOMa-CUYNdJK69BiUAPIsqIyx2MsYGpsWvP8PDE9w-clPDlHK3HvSwNFgVuRdOcMpDYr1916xsmmxLPCBpHlADdb8FyBkNIypovxHflEKvYKrUQKc1htPjRoTlbHYLT-ImSs7V-sdhuuh26Q6-6jlR0LL7nQ68MLPKUz9UBUr2HRo6Rn9ZR0pRxHZvUO6en2eExenBfMlacr5A9454tMSKAEQA2OUCQwQqsqGcPGg8w3LLVxcAzJYYcA0RrV7inXJb-DrQsTkq-qwClBj25yJJUZjbL0HZGs9Hju9udmbzFpomDqmxAqBrl23ZAc0pqHtvWbEfEh36BEedlXWYirmXQFNJ2CLBNz_br2x_VyezgsjlyRrgML_EO_rd32eJ8WS90QjEN7XknbtJX4S2nRj-8ktOpHnR9t37A5cRtRtcETdTxVcOU-DteXivYvS1Mc420B9_MEc3RWXWmy8C_vvFOjs16xF157FGT-CXmHdgqG6fNnckzfnzvOmV-oH-tZyWKHXZDh6GqZzlIhxP9DeiFm67tdv1qTHOOfSEj4IlBLG3Spu2NZznFw5rcmSJ1P_ELPwySxhjOTt87R-bf1c5O691p01RJEYWiNOvudLhz9O5HN65jE9DElxeodsOVKLvZeWndnzbSqFMOVIxb-VCPOE_ZL2V2WpfRYMzvuNWJ4rRZ_opagfJ3Y71Py20pepV1wMEpw4QWhhzmZCuQdas1ltMCEmswIz-PsW7SSA3bq2_Q8OGhDfdMZWYgBdhODefjcxjL9uCzQMqPbqTHYXYn81Vyn6g3XEBOcht0n3PlAJuZhEilbLFP34xmYgEwSnSm2rMJ3dfkfOA7IwfWBntCkNJDzjMl-2c6fVFFC7bUzACz3m3pyjkrfWQO7zmsUFkjsqPqOMznWV5jBhyyD21mI3UkZ6ZwgJqaYIcV1cJEN2Bhi3GhDEYyB03kDH9XGmZ6Nqgc0MUBC135eWp4a-CxhLedXVRvGBp_JM4ZVLn040DE0nj3nQaIWsB_QhdDTRWYJcOOfRWxsG27-h2lmAi0BQe6PIdC_9aVVpcZxDDetUpfVidemfr9dfeL1AeE5o0hLPLBOYEFpoIxB2gehHkpkqiszNo4jRctr753G0WT2Rqlssky2eS2yMh2VjT5bJ_UJ1Fn6CaYXy1EIm3eh9M60XDwxzdC9LiVm5PiqpqxIGfQzpU31HyM2ma1FGVAp8I1Mkjc2k2Llh8VlVKwAR2sQFxija4WoDUwQTSrp-QuTIhC5oHKPmYzmwonfGS34bAm9wRy0m3JwwkWzrJSbACGBF7HWfEfW-V20S7apVO9yY3lTGoVu-fYV0dJ83JLSSw0kipJQTqgCWKhKie8UdwBbDusbSMn0ad3FBiNV0S-XxfA-GtT2eo0prTU-6jWkjozSuSRANWsrksTI3C6TaqHfFq_SBUUnanw9-IgsO0EtGd70n-2r7_puOwZP5RbCOpSRjT8yFVFjaGwYv4H1QNCZ2k-VSzJikU2oeDYg3QjDzfm2GNcQncc4igUV06qp9oiaOWhpEib8SLdWnVUxdYoJKEiDXLN2dVPMQrI0WTKQmoFaB0f4Q-V182ER_406iLYq4c7RZkdvNwag-UUqYZrOpMocuu9dFKvXj7vdZyQ4jnKfpmpaj3FrYHzspcfs4KA67Jpo9-ZHRB1h9a2bunC73W7V-XHJUkCixzn9Gp2ygMX3lPMDgG-gKqi4-N4Eb5Qz3xDh83kvMCoV1i9CjxILn7oVNXjixZOakWtYyrDxMl1ssaI6L-xC90q_NhXhmf4-vsF8xsQ8nA0tlfw2GPNTU3adAWKdCSCKja6tNPv1Om299CupUb7lwno-qJObOmL08hUPeBT2pGejyWFJxHYCrlIcuNudFqUWk3z8Y1Gr1EZw5SUFWsarCL-SAkFpG3OtQN5Pz2Hdb_vT4bvWZXDwNliGDRbOALBKfxnhe3b0XgGXAM23PN9fyrzVnKk6cKLD46dN8LQRdIEocjKJBfGXHAarGqt4RPapLqijNU1dkpSE0XQObqGaoXa42mZTgvAlak5o2QY7f121D-TAcLBeLi65opLMhgGuQrac8rXbq-WG7q0w-z1055O3WmEE8jIcqImXu1hyPvn33GVVUPY32BN4UhTW1M83bJ-X948Of8ruSR-fYJdWzlF-eB7bWMefk8F2eYH1ZXyyc-_z75Yq1Pg0JtlSQT-HrSmJfZkVZGm98i9e251ix74boOvqtvuKkg3zAFWbphfsdEr7xY3sYVpa7hxbKVqAXVM31QHafl041TtjmGBKmzrXxAKcBxkfRe-r-mM-rkfd4idbjt6Om2Mj_REPTnkAUaD00bzkUMegVgwzR3dvvWmVeTJkQ7aNjtdCJ21HbQ1vP9gTv-wUTTqeyya073rgUMdLpZtVXIMFvlEO5T7T9VpsvE5xj_s_h1XQVmH9aPGP46PgtGSrmmMg0N3jFMFeUbNM-2uuYHDdgwUTGYN6CPDWf6FYsR_1nlLz2W17Lk38ijoxOnbxvBO0wiEZv7JE1ANP-hOuvHOlh_E8ykfpVuP0EklsjwKhfzUCT5ruRbrUihPylr5S6x4Jv3-QvUAu-CAOlzwbGwDH4iifg928CA88vuM97kgju_xrDGo32f0sBO5R7jWrzcPFXFjYL2f-LgHofJ-4rMOlnEMzPZzP2sMg_Zzr-EY3uznfq8xoNjP_V51WoNi1xxDSwv-SM86XqY1Y851T4Tre4zE7kYqrCT96C4Y-1xEQVh8gWnfF-s6KYI88MP6C0zhUyrnxs5mEAVxkwRfYMb3xbrOqtQPqzr_Iov2pbCuK7-S6HD9ApO-F9Z1UEUiDb7I8z-l2GwM3TgL8roWyReY8T3rx1QeGsYKq9WOvQbt2Bp_LgTpe_D3z4b9fB-5dRdqc1dSvbV1xRAbUf4E76FqzZ0ozI9_3MMxlB__rEMk9M-FKHyP9_ps-K_3eK9PwSG9jyV-fwzNe9jdD8C-vMfcPgGu8B6b-HAEu_tQ_CdhvR0-4BCj7fHYaPfxazwa1ewea_N4OLJTM_8ZRlqJ5fVJV-j-_SdcmGOXOd7H0cusR3HsMsdLOHaZ4wIcu8xx7o1d5jjuRudmnXJjlzm-tbHLHBfZQFM44aA6eY3jQzo9jnXjnLzG8aWMTdtxkIxeZv0eY5c5LovR0ayrYewyx0swukHWwB8nHmObj13mmNWj220t4tE3tcbsyZ1yLMeT1zim3clrHGPq5DWOtXOauqxxcfIaxwA4fY1VuU9fY5XcsWV09NPRvbOq5Si3sSrh2GWONjdKflYRG7vM0aFGubRVf0Z5l1VjRtfN6iejR8MqHqN81WoQo-tmdYLRy6xgHz1oVkSP8gorbA8u-9kRwL89-XiFGJhkYXuNaOdYxbVUZia3RNP6uI3Gm3pyJ6FPbLC8wUT6VHiCu_dSm15dGDJTdWq1dSqZJ2jQQdaPqF7pMKrcq26tJwDket2bQzclxBTQbnOGOJf3xh2toiwqQITVsR_4hY8IHHUlmtrijr7FHCmKn6vccHbxy-Xl1dambhzARFImB89fw2up7KaBm02FgxS62CBB58yBNbUgni646W9TiHgKEU8h4ilEPIWIpxDxFCKeQsRTiHgKEU8h4ilEPIWIpxDxFCKeQsRTiHgKEU8h4ilE_L9EiHjPsxsFIIZFkKVl6OeVEHWShUVaInNFdzWVHrHEOg_CmR34PEp_n2nHset5xWcwOi8-QfleUNypP98jqYCM01NYvUcIv1o0cV7KIgqS1C_8IkyJCfZds33fwBGVG6rZpjv6MjgXQZrKyq-bSvhFLhEaJ8-KHMxdmQHDrmUQFcBIo1JKMN79sqiyKMpD0WRl0kj_nq-Hvz8J_TCd-9k8TN8GyXmQw_-_9v1z0l3s-ydNHqR1Vj1xV-W3L1ZTRSTCDm3dPAGuzpsyK9OosX1KjY9bV3R69_c5X1LPbfIYjZZ6JlWc1CC2yiyz_RCtu1tzYKrYRay9gyAAw7_QFOxif_XVSH1nVadNCNaSrGwnqEpEfuaXw-rVIx7qEQzIKI2ADis4AaarbhmGpV8VTnuCZ9TAh5tyWYAPLLxVuB8mbINVgLyWqgOjxpIxLfQGzaV132w431yVRzh42I1wuVUdI2pxgwaA0hIJV8ZKToSnHQCajlTINnURiwgUNpHYgnwbNtjvpWULUbGNh3Wo4adDLy5-S820LWC00lYMDKxqCKJbO8PqOU5E_EUb0N7CNLRUWs7-GAhEeg0_u0_nEJFaiq-PqRR39Hiq4qwELpRVVWKaqDkxECd-0zulptxU0_RXdKtRdT9x3SRazXaGAUV8c-wewm88U836hlFA01Jy1fXcsLHXzaM66pIh16xbIyor1vu-dHDsVTs56hKM3VVNTw3q8YgtCYGiVTM6aircX1G7CFWl_q7td6WqVTYx0cEhPhujtLJM6joEtcQ2j0tA7Mt42I4uRE2CwYA0Sxjv95g0QLGyllFuOpkXfpL7iYj3OxaZoNLp4Yo4q4oslGkUVLYZlglRWWAEGOENt9w3beTYhfEDXHL2tx7hoWbeX7q2U5hRM92DhMBesD0aLCX13Pj2u5cz1T5q5v344s1bpWDL8g16vXVfU2rl8R0xkrUKkmL_ZKQdi0wCD5Gr1cz2La2wH86MezNyA35FWU5XlGq1xPV-8_yfuPHIXqk6DIbtm1fcHZpQcyicfPGCxuMWz6-xFhv7scD3H_yz8My_wFNhwAnZhNUEavrFovhdVvO_vP3-OxP7pt7X3PD3qVotJsq56aRhYbKwUYVWKkYq1csiDKMmL-uqsie5FiJOq32Y4EHEcIRS0swPYcpxFtkW-jYEaSiFHF20FgrkCivROcJOnSxVNBvUDWQZqJoj59h2uK8XyimBS-xh-fuGehkBTbleBu0koIbO2J1ed0smfDEDlYT5Cx31dF3JS1HdUAdi6jrEETONZKAoh5B0Vc09Ybtt5qCWkLuh5Ai9amLh4C_NWPqZTsJt93G-l5CAg-kYP2oW2xvunMUSkvqXsVzj5jmmYYhpBPz2Su75DhSuhMVQ1q-ADZoM99OgINx90iISOOAfVI1_FOij565g_GCcJDHGeoCOwFBnDmgxQwxxTwtgliSfYQMvGayZTiQX6Pdnd3V2pyNxrLm7BewU1LV8ayZFOlxHveea5SUrGnoBDRlpXc-K3YURuQq7hdrGIfLobkPSl8OtyL8kt1LW0pt6GekuMRt289IUUXhwPy7d3sXp7lJhn1iXYN9QegxDXXPDNuqy_kGsdtiSRjHKM5CoXgt8v3e6dAzwQ1YE9wVaPfIkekn9smrRTWN4dgTotlAuMiHCCqregao9jNsfd6FVddpLbsCC14A-gCSCj8fOLCNcKfJlkYDxWBWN6b-SxGEWh1U1kIrRGaOFETyjAkGjTjXjrRKPwHsnoKRnIpGPgfdGaZ1WeRYnjWGiedWEspBy2AGW2MWHZa_Cl-3lHDXB2rKaEVUBzJwmqcM8yy20nZOO4SilvauSmtg2NopAgceIOKxKMVp4_Wz7zUwz32egdXHrTPyTsAUUQ1HsiQLiKg1Jgy0raAL0idHP6jP2ZYHP79rf34H0Gtzj_cHbtdTk1rs1wJq3nv6G-jLepYXKFKxZIdKoMNvoJJWoBdnP-CLl4F37Xz69o9d_NerEu1bhF18tEfsITnopNiBHZipAxw--YJZzQSxJsX-3Aw6DRcFhuzhYcZJSre5wRRkcqDconzezl55aWuk-2Z7qrixrs_Bn3qtWdxZ2sBdQAoMq21K3HhxVz3dZsyDSpHP0ZYmLq9w5DVDx1E31Qw4mVdbJnhh71-7JMfNoeALwvYXy6zBT3no3oPNZwA3BfWjgB7AONAYUojcCoxnTuIscu3nWdWMboadJWcV1FJ2An7-jb2ddhFWKnUGtBh-F6Ivwh4df9X3sGjD2dqqrORkp6Khi4emqL50D5T7W0LoIoiosItC6TIfCqIqDIHeZj8MWyOQaZLwQo8CUF9htbFxfbpaymXGzft2Nf0dtBZfdhgiClCA89zuJvIOhrBpCD-vaV81zUNVOcRSLYwF3Ks6ATwJ79Q_aJr01XTXhT91X8xZzYrREu9VNkd61veYnS-Anv9K9jNaybN_Dwbgk3Rs4C6fKwF_YZxP-qdCbsKIDMspmcsznlHWQlo1Z4DyrmtiPnA2-wHe4UGBFve79P4Bs0X2OXFCHp-i9MLoYLxi8km5feNzxj3vWgAKmNLx-jDr8ogjixM-K2vSUjEWdy7IqT6C-D9tqjdJ-HSW-36SxjGyvZ5EloSiO0B6pffSU3_Yp7xvNYhRn-evPHtAFXvs9fQF3MACWsvp_RPIkOQ9_fTMbgMB_M7P94Ym4zPtQJ8k9caihaBjgSlzzeDZ5GT7DbJTGaT5ZPZOupzNCh_sE0Ssy_9YdlmeiFcNzI2VpNCSmc--6WgOdcu_KW6X90s_INjfA7PHMSsodrmdKoX2lgYD4bI1Sdh0EsQhEnUWhcXPVCA-exw5lEwgUs3G3sZqOObASvWXNWAMNgRrq9OSc6abNM-T4iqWpvG3btM1pRq1A8KyDjFtBL3WkbQxLI6yFLJNCVolxfvpBVvpBnQ8J_s78ypGusLkvo7zKA-GbXs1ODuqQ7vdRb49nGzJ4wQqR3rrtG53-8c2MqPKNwQtC-8J8cgnInA2TDj64TLNwhen2oxR9134zY5erUgBJEPFfqH29YSgczaMVUq-dvcmPnBnaNfOeqb5w6iZ8EQe5S53dbxjW7hsX125Ln1ei375Ag9McnWEXd2L3f9_JHfFzDbF4axDrbtnrKGv6XfkUbzVYzR2noqjr3I-kH2aBYWpOArBpYO9SPvo51XIzQJPqoQ1sgduJut2sDXLlRqJsA36v7TzvmdvzEyzPK_GB-uLdmEaeTz1G7SFKMpcIjnaDygCLgZ5uRAJDgwu7gDqOKzbWjDWqTVNsUMzOAtc-LcFSpBnrjrgWI105X0u5_YhtpRVlj51LsGwjX2Qx6Cm26aRNe3bUpMdmLjOSH_lgwKaZoctYaySEUtKhiw_bXW83Ysk9kLXbzclHIx1nbgAT-QzMUCQrFEJm9KahqsqlMfUWnutZpoJT9J5QT33sES3etXr1_7HHh30g4FI6juRD2jjQSkO0zwO04jJOyjBtRJBaYEybou1wugclW-toT5LnWZNGTViZU-DkXw9Z3CMzqZW8dvkT4bzRQf9GfQDz9I83Q7mqv7cKJCVKG85AudO35jJU-ZY99tq98-xHYRbGWVXXQRzYdt8mqVvHuD4hPZvpCn-GqSh-dfHUa-WSOt5yERSGD7CvtnIhYUhbLwt5gNZoI3DDXYm0xLhzSDu7ssceltibWZ1JVh6pV7LiN8wEQL2GZ2wIj3tEnEZ1nIcpaIyRUX4bv06aIvaHRPbqHiFEP8urOK5FkGW2m3rgY9PzQ6LSyHB3khSDiinbZbdZokBRsmvmYAkaAnKNjj8QahtRiIahusVuxu8ZDADNBG5eDfrXTgE7IjDArYmzmYbmIF8schte76j5-ACF3nYLU0R1jkOHo9SYxnmQVUkVRak5g2ECgqhyLY9vT9oIHMfYTxi1RuVeM2f0S7xrGZoVKAQBuRrgWSNxUpkFRVyKJhLCginlSdzUMh1ijmisBAen7whE34xRlDlMt4fVtwe7d24WfuauO-rm1S8zaz8qo7vHn3CcGcMAMpIo9RvvJe2FeuqIVzIoRCDLTBR-bSL5QeTXddUMQEC8mBwZFC7sd4Roej-sgaIs8hDzPTIDCVMImeVJsR-L4QTXcQZex3WYJ2GZpyZcL8KsFnE4wGF8iVbzDHsz12DYvyTYLbKZZ7o__uKPzMYMnjcHa55rwLV_Ruwe43ey4QbLDak38VOjqC23yo-tzVzuRU6D_ZmjANzqmmtBbQ7vWA_9Iz5d4Ct1Ivz8MT7drCpjkQgpEuvWKQKRFOzmMcv3R0KpI1RfjKJQ2MNNb6UOz270g0HZqR35AqHlFsoJSyf26XEfCzIPqRmdQm441G7YTS9KSiPRCdA65ZkMb_j3WydhET-_kVvc4_6rr0YWFzThKg2AG6WJcT0jHQVJIU_4zGw10QjBN8D4SxmKxIJrODVKdo3RH-UC1-BLVyjKNksOfr3R2tkJL4YqAkbQXMIYUUYyh6O0oEQfJqcQW4WpX-zVKugQyBAkcNcy9hghinEzfZOPR1d89RUDZDN6pGpvr9Tor75yDg3Cw2otQSHJ6niBUoxJXWL5xmFpJSdx054iZrXc9Lg-gruEk7AndEvye3Hr-OYAFgt1VgIABXoFGYeN2jlxg1_7AyaIorNEjJBJEuV-ElWIYmJ1xlJEwHTSU7a3KhEb0RlyoIe6StI8N1zXKTszRPLagGfvg7Ij2mKLtg-siMkQtm3KjWbvZNDADb1J5igl2FhLhVWiIx7qYoagJkhMgmVHcKRrDIuSxs-JEMD5MQyt0ZSUUoePYb1fxS5JAaGse7IYCPF3w54Pzs3Za8jOxMsFQZXbJn8tWrmCWWN8iTINgNIPDiZSCgGyICGvxSXNB7my8a-jxCIMC4XPNN7yPgGlLkeeUAmDwCMD6WdVHJxwNLq503eA8FQRnGQ_CX3Di4O6KkASDyGFGQhLkM9khjHOhUJyVn5F-A6W7rIlvwMFs3Hrh3tJ99HmdCs58CzSgj_XsW2TwbGwS3Z_HHLm4IfR6gFwLz3wBfn3FmDBqCCtBfNuXZhp9jBQpJd1Dr2V5F0jIwt7yM-GFWQUr1cwJAblgC1PfPjLxoVsb5E5ILgWLbLjuttebbrdJTI2TM2eueEfAkDx0NrxiKbBdtl0IORwDIeit7u1nTe8wy9AeMrgZyipnhy65u0pwr7cKsMGhSlcvRagnJtoFPM1OLyo5-tH_SMjqIwQcgV0lYZJKYvA8BsfOGEs96CkErD1h7maBHUxTsp-UNW5EBWwRGm1MjCmfDf69EKg5kpJ-YTftZLo5FHLZ_tFUL5SzZi6NnvdsCvv2YduSRlNK8zytNmYyg5UaRycluJoYzpTU112NoYkEgRxUVSVyK2OmYksjHJ5DLj4njW8p5cviurSDxPZpJkJZ6QyyfK8bFw4LoyqU1LDGA6KH1d1VMYRsBHr_rYFyIat_AQWArk-w_Brxkvrt6wC02m9OGs_XG-qi5l3oeIx8Ce_1rbrVtSsA3fq25eUrfQvjFJHSUmcnY77elGCHgbaSf93OFAyuvBazmnQkfF6t-H-KoRHopmPyTNhPy6cIYVOrcJPwP3gaDBxXmO6xyUGj71nf3yJZ_4a-4tQJpMnrsulSkKiRDnyavRbDDwwCDovQJCDInW1BOIESQGKJQMmMQE5iW74tki3Wp_ADCKV2WU9kBTnVWeVM7I0ch0Qw4XOBeYcQRrxoyxhQS8lqk7syGarakNkYjSV_mq3JRlOSV2YTMdrtlJ5X2ey_XAmfxV4dC-chLmLV9__8PLPL354-x4MRNjBbQeHgICvzYmakRGv8OUVE8cF6HkREc6OgJ31ARIO4_EYhXWI2qPAMGtvH7UP3wuplj56X6syhq8ZKespcUdOlGKLDE8QzowxMc1B1kBsyvBQBtrWSeTROKAcBeOQugEdoqoJrABkBM8B6g8idMMcjAf1IBNRu7pBSFnKeOr9ebk1OFwm64CoGL1XbKujG0SDPlMaufb0zo2vhUTLfgIvDnOxtmSIQK8XY_a8D8acn8UC-L0-_5mfZGFcNcfB40GjkguNwQ1kql6bFHdOolUH_6eXTzVQJvuBgIqBKHFDnqryRZUWb5gygXNeddv5RjI8tE5pBlNkx7mtFSU8IzHv1iNcucjrMm4wWT830Smn2cEBV75Pifmg-dAoi44TMOgy0ND9yurrtveBdqFyCu3Jmmsde8_CMAzytEkaK2BscwPDov8E3AVoe46Qk9Uw1cfm_LppK_s5OdodzcTYK6PYpPA0Ozo6w7QU1pDMcSHxzOjrzlLycTgn2jwBwPwhWCh-CJKDLqTf6QdtxCD-tKoFv1AXv4dvDBvCsQc3fKOu-sP_hoHu_13dS46YebUCNXihsl1rmPAceaiCu6fkRoJvYvA-lyyuFX4sgnpe7649KwAcZRCdnMyIHLQ_NbjyiTpaqxZwmDd9Z0IYp1S_RVkyCGoN85f4llNZTA4VkE7s5C8xLTxVsW5SPu9Ivx3zSPkN2K2Nn5RlZXSVKg7jpqmdOOJddfT6INRYXQ22VWLz753OG_smEIWRVgyqe9DzTNdhrAiYT6AOOMggU1ll5CDF4fDsKL-Fjb7pvVJd21DvhD1Trg_Hn_cGJKKzV87GOCSjZKNNUWXNCqmQNoDEOfNMNsI4fmqyvg5f0RgB-iSDHLJE99PLUU9imMk0ADXW1jk5jUcsgLllkudjcc9QyrTKZOXnlgpMaxGzcaYqnynOtKdT5fnu_tj3cOiQ8EztvnKGpifRkLBJdtuO9Hzl7yAMzY9O2v2RXPSnysLqwTollZfyFrX-1qPih8fKagSKqyg2NCcnpuUxHm7LysJhsnkOuzPmd0_Tyvcrv8gjYTbE6ZhyRE7T-_ASYCiAD_5GYtDOOLHJiHftZwtevgeAZ5ZCp1tqV7dWZKwDQMtsPjeksDNi3rtWU6TmRyMCXIhAlGDoNFkpbezVtG05FOCP6LZyh53axFFU1WVVFFll7VTTgkVN4a7OKdo3lNZ-EEaVzGqjkDjNVMwZeHwPlFrrioiRSPJwP-sGzTOVjYJ_mog1i1DQ_nlVLkzpgaHojfhoMya4DAKPjuPgq-CUSZRDlJHPma4URXOcHUbVdwnuciMvVYaU9c-x0mIYLcke5rL0yCVDOeNLXnLugA4ND7aX4GofKJ2cdjEPk04yS0I_CUQdl1bjtI1frHT6lH4t_cKNXXz11WHsaeYUfM0OPJ68PE4uhF05U5dAhGYOvjrvbD3BAngXH52SHvqAHPR21d-i4XeLKvwtetnxV7s5H6Sjp-kkULHdAtWMmSdFHZayruqoSYxH1WlMo4ssx_rJ6PNXyzAq87RIbKaI02LmUAY9uDMMhY912CJgv6Ue7JmqBul1Wh8KAuO_Ug8xMWg-OOuup5jHWEwqDAsgu8LnNFx-KduF5lAqPLh5jDQ5w2YJ3rVcfWpSS56bstRD1t_e6CUa4fV-kBdpXoeiDszelMIvmzzIjvH6-_SLuQN8OMll0SQpWGTWieZ0w7G1nEM9m63zxSvgwdh_AwMNhPKt6ha0a0ebPE91odSWK-UOsMB1FeW-lfAXUgYXxq3DHH4Hw2DBPbMNsgb48j8aH9rJciyd-wEbp2l2ye14B6YC51MelMPpWjicNsXSMOrKBjmVKNsyOXJGMYa5tElNi-Olc1w5Z9URWEpU16l8nlxXyuDnsJxyJrg2miBfJGf7qPmwjNIpVhTyGjA8QWHHLawOuZSBLrRb3jLLq2VdE7o0hY2EyanEgjS2eGs45d2W83JdxPZzRyFXcrLeV9TRx0XZiSoDw5GicMNmKV3nEkZOCJVYQ8Gz5ULZSx-IJFmLpNI-Wr_eiFlhCWyAM--oeaRpK-jsQYBNtxp4ylGaa_SrU3Ykud80G0NfwwYtYSTdQYndmC4bpk1eFbWoUpOm4HSHOuRaYr9YnhNLqaJGFXyO0TS8AvUaYAXCFNorckJTV-r6VqzjFE2DVOi4Mt5o9GfxrtWkYAhs2ZvgdNcO6WgsauDHaVQmUVgGNgvMdq06YHn36e3k5K3eUceep3mZBWUYGKHqtLAyvO_5oITVxpIH8TmaAdgycrM1eeNkEvVbFauz5bSO54KcK_QCvTm08-4jslJ-SVUZog5Pt8Htpr7hbojaNB1wJsUxNx2nxM4FQ3xuTrviUgqbc31tQhS6ZPWIk1rpqtLkHqtsSy32gG0gaayx9hP9MDyS6f2uSUepQXxysH3RDqOeWtlVD-NUCTrmwNrcDDZksUj3KqUbmFijNAYrptgnRTYlD0aimm7bS4RVOdrDpAsVQeHcNxzQtYo1ue16nRNt9PShyGHfh85gHqQZbCn-rTPER3hFHPhRUEZhwi3PONhlW6Ad8gp8RbtUG8lZ00eaarTWcc_t9Y0a4yg4g7YhwFLkZj9x5Qzjw9srQ5aYMdFjmdOMvv3p5buWAyIUV-Asgt6Q_4zq0JkwqeOGLvMTOvUEkzc3y2qElWSVH_iiBIWpsd6VPAzSum6OsZL7tG7TsfRxA1k2kV9lkZRhbvPNbM84w0iULHKi6NrrNTcCG4sAOfRNxKcr1dHZAoerpjCXQ31SZSrArO-fcOBkG6iyEZtViV0nVAsdxymHHlldSofq13tTVnUL5GB9HpQKq4Ii7jWgSisfGSXY7tpfWmByyoV7PE2LbN-n9sv5CuPCwyo6zOFSPIgydXS9E3vAKK7N2TjICil0qjN7Z3v1J7wuOh3VPkVlM-DoB35FHS94yiTCkbir5SWcCjVZPN4Lu4wLrhzjbFNbPOWqYkjUq5XEPkhrzMrjKo6B-5Je7l9UxT0vlZsIcs1hXnSc6uJ9YP8Y3lUh0e6j8slyWyVPK9DeG3J1t53VHlWplqfqrxyRQt6N5TVy1wVGhTeKWQ6DiLNTgSSbia2EwK7VZtTcvAwIik1Lb3yaL8okCEK_roIoNZZfnGZJFlb1cR2qrlk3p1wg5H5GegtKrsDEzZbSdxZ0mBZ8lOwav2tVLp4hzRnpIfT-1NEDJEhvqrTQVtGdifBX2jAlKYHDrjBxUckPUw2rBes_9qbtw2m-FzapgFeOwtS656KwAQMuCY_xvXu2kRxpcdBkohR5BnzZdjGLhJ9HwTAFC8w7rGl3nFD0POypgmuFKaxzFATLBpTmDeoYG91hQiWyK2fOXra4irofpIxzOvcgU3ymDhv2FFuQzq_SJdl84IQG04tFy7JhermdBQ250EyEuKrp0kN546pTLSWW2-SuihdCR6wXTo76wq0MWOi6AH08WN3abTvsalHB1C8vWdveVz6ViUVdYqwWQuKcnUuUY0w2DPvwl21D1pBJoYXDxyyjEthHTTilR1QoR1P50xLJlXcRCXRFiarljaNpcF6y1gQbxXdxcUltWN0oQ5ONkGuYGnrVRtp_BGHT-GlRFYFxUDg9Uo84_NUhOtZc7OMVpq_stQBTfh4M3CsG8K7Fe4dHgqu2W3nktBx_3dUSzKebihrMvGtZFnIUgFqJqSZhjsozVnmTRllZlXGSNeaIB2mS13USHzvip7u3jjQJS0UQNWnkZ7YXQhykIgmygd_2BfClmwWmJWA5gHKWUW7MHCgP5T1lwM7pUKChMl8t8Xiy4kkp17T3ymMD3HC31iKEuLATWMQzMLfVODXbMcorcEMOXuIF5L4zjl94xIyN2Rk3e1JKj06Lfw0KFgYIUMRc7mCMDUyN84eMCEh8_yCwAF_O0V-xl-_NksRtejOn0Don5YAc57wJMOc6okuu4e63u7IHm1vKmi_Ed2UPjNiq3CGHCo9QnxE_NI2fqL5c616LLagtmPJ21XVka2FLTZVDzrY8pY7M1fljZ8ZYekxepXns13VtNVyne_DhKdx-7MibShpMDet7g3loWNPT7h1KZJN61UHbkpL2bImuLtW2BLG_yKRaUWtetAJXCJqlE424fSRxu_mlcLK3XU-AsmZAu7H2ptZPcedVelHVcfH1XY02ajA0iixJZWaLnaKmKPx82Kpvr0HxiA2RNU0cVGUDgtt6-KMoE3kwrImVv6L_ai1uODUIs_PkB1Sd2IhiZ6VKnyL_D0o7IIQdUSi6q87HGgv5TRmH8FBh8iCdPs773S5PZLGI9XJhwiOwkXiJd_C_vcswrWWBYdo7h51jCcPdw_JlNKyumKahPe_ETfoqvOXU6IdXcrXHg67v1g-4nFiYXZN7vC0egn78CXSJGp707tFFRzumH70CPR13rK62KnrbP8k1ux98MyeKjM6qMy1M__WNd3JsVp7uqL_MSimwXXIRhTbEZFuS20wQ1DSR82wR5u_vGJIEZsWufN1cTXUjXfYqLALaFRqVbHOhH7pnzZEd20PHumokclCzIzDDEYzVttv15Dq72Dte1DZKtAPkRRt0Ngn35OjcN3XftU7_wWGfpply06DaJUnUaHtVm8nA_0Y4aewLGQHLCWJpa-vKKIiCfKDaeNkZp0vrsI9GTxzlqmXhJ37hh0HSmDLKKsT2tFExVJxek3_3zo6Wado0VQJEIEpT1iSzMG2kGOZeoSmtjWHbzEToLKm5jd-DYrzcKgnMVUV4r8mwXaDpA1eiAsQxBxu1QC7RbZC_q7xcneWrQh9HYh4KQlITnm6nIkEXOW75U0Lu8ldUrVTuMLouWspypPE4zQ5j7YYNLQx1zsleIw-DVvtGnJxlmUV-HmP_LCNVmywJmzLc71M72ql_pOaiSUQWZnEm7TF2sAAsXOMrld-jAsTnJmzYmnQ3J3ujdeLCMx1RmVEeL1mgnIGFKVeHKXgz1XqDM4NtTtC7Njzz3nB7R1KZ4GCdK0_xzFSQKT2X44fmwSaQiOFHGCk68547nR3RvXfOxQImUD_jPgZ8J7vJ3YAhPAIIpyJP2EHzj5l2n-vRQpu0tx9-dV-Wl6bbXsEU4zPvB65zULV25zbCt1-WZ2okyXzaYCaXcilzVgKNq_LSVH2fihChEknq4l5wAiaQnLmNWc7ZjCD_zJ57GNV_OoPUMgoLOJbXWAmFq6v9Ptx7e5D0f9D6D8M8lHwKDwc98fvlr2QLUL3Kzb4HH3t1s8Njofwd5M0wuRLIoOmZxsvw04_f2Z_xduUPIOuXjB_8kqyikcSToMqlHwciliZGlmYCjNHAYc_7JQtUqFSCdYWNlbUbUqgqJuwx2FFEmTs9s7muuug6cVdg7hstm5aquUYpB_YhC6S_daVVfQeRWOz7QjaYYoDK-9Rfd79IzS9o3phGQD5vRzoyHYwFHPIgzEuRRGVl1iYv_TrO96rDjiN_jNU4Rqlsskw2uRMULZM6CmO3sgldOLt2hQeCTSxt8es-Pn3P-QAjCn-Y5nVShFEZSBM1ceBLjED7npwW2LPUaYq-xqXuTbcc9GShNxQ0AiOne_bPcdaD8oepltrIHbW_7w2BVhDAQkshSPRzXeMZx63dtOhNoF5rFInEgAYQl1ij9w9oDViNlnyUHoxpIMgV0YDEulZTK4KPVMW7f-EO707hJXEmsJqXlWIEMCSwfi6s_tgqT6AOiSydpmbUAd7W2rDHmN3HVHctt2SHqmAs1faiIW-I3TZhYpFt-u66fWIMFS85VCx11a95Luob9W4lN08JCwFrjanflPWomydqp6IpZVVZGfiSJiP3RAdONTeEWqA-52MpDpigVhcVKFwWPKGJy6AaNgvw7saxGakyKeuoaqRf17lR8hywHPWQW-9HGNa7Bf2FxsRY1a03n8899V_8aNcHjPbqClV4-BIYsdqYmcpzWhxkMDmZS7M9jWu2r8LrFJYzfqijKPeGy5VUG8Eem9ZpEW9mqOu0bkFwcAWGQ5xc-0KZA4ZZDqb8lKU_6YK7NRylGn1hoKYSqgZNy3YoVK57SgYw7tVba7Ko8D8F0lR8EbO_sdr3qaUmyoVtBaiCmGeu6owda2LdYScu9XCn9Znqh907DbF1lsut99JJBH75vNepDBTFVUa07s6llgH4P4e_UB0D3s_2tXrsf_z7_60Sj0mac6rPf_z7_2O6MGHIi9MRPScPFxnxrffiePj_qZtSoHPoMWEMu83orl-mLkmr_WpCfzJ9B1iOq4JJ6idDOgg8lzNJbFZHf1cyiaMCKB-YaS-10AADC60nampgp2Pdoe9M943iHb_d6x2kTcLL5Zb7UjnoHq7X_ymmYQLfRsvG8Wu-CF-oZ76pQCU1r64TDl6DjJCLHzrVS-kFNruqqKN4ZYQsuUvXmM7yb1KlZmhzGduN8wxff79geQCKFXAV0EK922PwWKbAuQK7LxJBFRvTzy-jXOZNNITSGcWdOs3H8rSQIggk5uIaPmYhudQDbJEZq-rcHQeE_fLyajvM1rHV4SXGf0cLoJNUpEXt-7EsjUfTgeyyhtFzW54NqjtounAC1t7Xw5JQsFxORH6_3i8gZOvkSB0LXGoIx3bcB5LcUnUXKZNsN_yI1hE3wp_rg7SfBcsK_quDxLGv73Ics3KOSQqLYYKCE9h3w_lwfaa7aY0HWeFK0Ayf70dpWPCRe143YfjgOD5GpG1TVSJNk6gobcc6BxlN642cSsYFqSQAVPtkrJdwVJGyJxmmi0X48CnbDH3zOhOtY0VLKLVnoPBQLTRHQwimiSpyueGTtaERgYcYPcnllU64HiYz6-xpGpHraHAcipaQiShUeroazaQ3KsZm4IOcNG2O6uyBJvETtlfLDT1AvGuvyTDjzVs4-6hNNRtQJHGNteja06eDh-xuObAlfv4dd4_cfASBhmEuAlpTtcT1-_LmyflfyRn565OfZ0-022b4_e-zL4aeBkJ0syyJc74H9XqJMG9qod6jgEWVAi_bba-6Dc5cQ7cqVF0st1Le1F8RSY538ck59q-HaavKcEJnM6ClFvLIYvmFhw02SNA_FKLUgT2yg6seEdwwfmsodshqHvwki4j0GZ90gHzoAPS4QJYY5kEaVbo6CEdtG5L5zTrcg_FdLXTPZ30WvxSQN_VIPUkNh_cDU8L7v7XZNQYir2f9l_VF1KCPUc_ZKdo4-ajvdRetYxuHYrjWO3x2ihpOju3UW9sCNm7moHLUfnq5AFV8QWBY-wJutteA23iiVNMu64Ruu492OfYn6tDTyYn-QEq8LotQu68XHJab3CcmuqrIAtn53KBDMIGcnSKvu9bIPpYy2jlQguCXqp-sawrpDEpun-2kUNOVaia8SKpgFSyC5Uaa5hJnTJua4n978vHqRsVij-FDkvMLTO6Vzp53N1PJBbWfgwzLXl6Xq5uZ6cdx0DjA7jTn3_RbJf9wQ8kUp44sK6n9q6xMeFcgTdEfp2PBYkOi99jKmR4i-zuFihoCdipZpYE736ty4ScHaKl5lPullFmSp1kalDKLZFVn1FxnuJV8kIBp6LM057NkpWvr7rdmLQprk1PaXVRR_R2zkUnATALGETB7RFpFWVTEVVDHfuAXPoJ71JVoahfz1gLdJr8fh7H9T4HxzUXgx1FVhVmZl35ThmUYl1Uc5EESR2Xg101WJ9gSC3T9vCiSMmmEnxRNgSC-oqxOv9IBdG967vvnYXQEujfOqqgsRTZB907QvRN07wTdO0H3WkSLHDta-JlF2D0F3XtKzRjJYkmKPI_zKmqiehy_977if6QoUtZpAdIIFLZmDNz3B6vUqtwTDRlJBV62Ltj4BSny6dRM2IQJJHZDKrp4cjZIPrBOG5N0TY0gVP3WoHyIWtYAm-KWvkqnp4IVdj8ftmqh9GHXTcmlUMpzbRKLnU5VptO38mIetphYmBbSjNKk-YcOac0oU5bwEk1LFj7RnfGjD1GRqEWVMhP0_mok5Z9ecjLyizdvFxYUWVsOvClgNmoezWFoXaxC1siZagqo-SrVOw_ByGzN_GyIZKo5nGlvx6F4zf7N7qqAJb-mtW8YWtnpY6B6HitcROUw1u3MOF-P0spw6B-5MF_7fV8-V3jHXLtv7c9mudLOVd3-0pgYPbWk3UsJMXSiIiEGHJbxpU-VrTmuYAMphi-Bv1G_XLN8SJJUL-eWUZ151PDVtv2W8t-oKVJvs2DIGa0e5pj8KjuLt3xmD97M5Pzo6r_rjmBb2YTkck4iJmpsGhtl5X8G0Oq4whpPCWqY9MdBq-9vR4woT4WMiqhJE78uxwCtX5JBvacfaBJVxTqmO7mJWWw7EEvd5Y1bEcgNH6hshiOoFMKiPrm6rE8lOmkKsOXqjnfBbf-810DDVIbaUtH7NqV-elB-6OB30zmQJudD1z_r9s2qJTPBTxOP0cEON9mKC0QxDG-5vdO1j717JrSrfRYDF49nQEy4m-NeJplhcRq7HZvEKvlv0h2H9UTkSJnbY6-JCCOLpv21CTs4UoxqwYZ63mxfs1OKkT5PSqGj9Fur4FE5qo0iUZX8kjVMDBxtYPn_vgMVBZajlXt-OiUPNVPF9j4L3ZaHVqjCpK1epSwzE4GJYOYPwWFjJ3k0DbBwBUa-nqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbJ-jmCbp5gm6eoJsn6OYJunmCbp6gmyfo5gm6eYJunqCbPx90838SJOWXhYl0HuTgMtgHuY3HTg7FPujjkMYPwAKmcKz4KJxUoJk950PdlLP1VDL_XrnvzLSutIkqlFCsVYWFo1igmH0MMi8FU4fPIPYERhk-a874KKLn9jasTh5BdkXdTtrcCgzQqqOIa2t7Ng1ChMo9q3t3nZ3axpPTxwS_obZB0WmtjVDFpvWdwbYAGctV3esmT1bAaAvi_rDBrarclf0hpJaFbrLJIfD0Bc3O0oTdPo0ipvmXBsKin5SLkOSHHvnpHkAMIWWqoKPFe1lxNYXYKokmFd6NIAAp8kQ9BB5YRE3RxLIqi6SWaZImIP_ivE7cDflA1AjHWBkpHIkhsjVFJ0wzLhCwwSi9Gwh4YlcH7Or-KM5H0GSj34-Dxf6nAOSGMD-R1lkmsyCLIlk3SeDXVZUGQZTB_bKOwzJu6hBsgTr0Uxn5aZNKXzSJL0Vcn36lIwC5sX8eHQPIlZWMiiZPJoDcCSB3AsidAHIngNz_3wHk-nHoN2FQBb4_AeROALkTQO4hQO5fDq3Ww85DoqS2DXLgP7SeXoVNyqQhbHdXlVBgl1i5nfbiNFx8w_FIVbQ4010WsQW6So1XdqNBmVm7cRGVNPP_abjfZyxiRyFJddLRHkKhcg1QO4s0aOosjEgTrmIBWnuWNmXlB1XsZ1mMuGNREsr84lzJNbPh-5KMa1qNKFRJ3JZTLSyjYiqnuKThWZo86Cg7Ni0uoMNG2XfXcITUltRP4MdfFPwY7PNcBiKp6moCP_5fAvz4xa9k1qwYl5fJxaSHGUeQe4SPuO8sZvGJaMrMuvLn1rlnqj9Ii7a-PXLMTbDH_5PBHjdBVBeIFNHI-D8V9lidCzPkNxbnDvUUgh66GxpZQXVM6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryhI48oSNP6MgTOvKEjjyhI0_oyBM68oSOPKEjT-jIEzryfzI68s-__w_ERu3o)

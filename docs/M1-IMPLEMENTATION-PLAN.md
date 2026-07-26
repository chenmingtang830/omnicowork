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
## 2. Current baseline

[//]: # (ob:905805a4)
### Reusable

[//]: # (ob:9b15ff36)
- TypeScript workspace with Next.js web, Hono server, shared core package,
  CLI, SQLite, REST, and WebSocket events.
- Local project CRUD, a board/list shell, session screen, demo engine, and a
  shared client SDK.
- Omnigent adapter seam already exists as `Engine`.
- Proofpress `v0.2.0` is installed for accepted Markdown/static-HTML decision
  history; core product-contract documents are portable.

[//]: # (ob:fdaa46c6)
### Must change

[//]: # (ob:2ffea799)
- `Task` is currently created from, and tied one-to-one to, a `Session`.
  There is no independent backlog or retry history.
- `Project` is both a legacy UI work container and session label. The
  user-facing object becomes `Workspace`, backed by the now-merged Omnigent
  Project entity plus local work-management extension data.
- The real Omnigent engine creates a session but does not persist the remote
  ID, subscribe to events, send follow-ups, stop real work, or discover child
  sessions.
- Agents and routing are global demo records. MCP, skills, plugins, policies,
  hosts, and deployment profiles are not discoverable or configurable.
- There is no durable Human Gate/Decision record or structured handoff packet;
  failure and provider replacement therefore collapse back into chat history.
- State is a single JSON value in SQLite. It needs migrations and separately
  addressable durable records before dogfooding.
- The current E2E validates the old reviewer/artifact demo, not the M1 work
  loop.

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
  omnigentProjectId?, bindingStatus, defaultTeamId?, defaultPackId?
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

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2E2OTQ2YmZjMDZjMjlkOTM0ODA2NTU3MSIsInBvbGljeSI6InBvcnRhYmxlIiwicG9ydGFibGVfaGVhZCI6IjVmODE2ZDdjIiwicG9ydGFibGVfaGVhZF9ldmVudCI6InBwZV9jMzczOTRjMWQ0MDEwOTBjZGEzZGNhZmQiLCJwb3J0YWJsZV9saW5lYWdlX2lkIjoicHBsX2U0MWRkYWY0OGJlOTMxNTYwOTA5MjYwYiIsInByb29mcHJlc3MiOjF9)
[//]: # (proofpress:discovery:Verifiable revision history by Proofpress | https://github.com/chenmingtang830/proofpress)
[//]: # (proofpress:capsule:eNrtvdmS3MiVNvgqMPaF_r8qIgP7kjmaMoqkJE4Xi2ySJV0oy5gOwJEJMRIIARFkZVeWWV_NA4zN5cxzzP08Sj_JnMW3WBK5kVdDmayYEQE4HO7Hz_qdc357IoZ124hq_aGtnxw_Wa0-iLSI07Kp_LQKi7qI4txPkyQLnsyelH199aFuz-W4hmvHCxEm6XEiEhFXjR83eVikSVlVfplneSKbspAySmNZp2FVlXHsJ7IMy7iJqzD2y6D2Y-lHEsat27HqP8nh6snxb_hh_WEtzuEJS7HGR83gj1Iu4Yu_yaFtWlEupTfIT-3Y9p13Adf3w5VXXnlvhr5vVoMcR7hnJaqP4lziS219PfT_lPC6mwEHvFivV-PxYnHeri825VHVXy6qC9ldtt35WnTneeQvtu4e5L82Lfz9YTPK4UPVd6PsYC3Ww0b-PntyIQUuYtLkQVpn1RP-5oP8RBfB4soPVZRFRVwFdewHfuFXtYjqSjQ1zqwf1vhqH5ZtJ2HmekeWH2Qc1LVo4ryURRQkKdxYhKlf8uuo2X2oxGrcLOGFQ5xn1Q_1-OT4H789UY__7Qnscj-M-Bf_LOsPJSz5P55UfS1_ffILvIGmBnhw3Vfj4lUwf_nqzY8vXr346f3T9y9f_zR_8-PTn44ucb73oRyxXg9tuVnDhn0oxdiOuPZi6HDe8BvssqQhN-uLfsAZfmw7HHW8gl8u4ZdOXOJW8kxnT0a4EcZ6ctxtlkuYd3UBuyX5fctlX32Ea8s8qmRTI4HBRq3lr_hWrwKvvVwt5SWsicDpeKul6Lz__q__04PbxNL73A8fvUvRCbhNTULUNc1uhTQnP8M3_-bdfZxzusb73rvcLNftHEly9mR9tcLXQfIAUnvy-8xOO27KICyL7CtM-x3cuxmPve--2xkMtkQi1dGAoR-mcz-bh_5339mprsQgtuZZVCLyMyJCO8_gyHsvhnO59vrNGk6TnFzFf_MOXT-xNmUYln5VBA9_5tNmLQev64dLWLRmwEG62usHWILqI_6pKGnm9bAcvLYwJqxs7U0sRiOlqMIgefjEzs7O8LbT7u-wkyMwL9iM__3_8PCT9xLOAH16L8UlUJK95A3Mmn558aus7PzwmGzPL_LrovHrh88PKXD0xk1VwdFrNkBxwCe915dd-6wn4hskkCT86Il6ftFX3lqMH2Gh4WxPLVyVpGkg42ZrYuGR92wzDHhsNGXeQkeH75igpMJPch8E19Zz38rNiBx4-mH_5jnXTT2iDJKmidJ7P2LuvYdR31VDu1rTwea9_gwyyvsJhjn65-h9luXM-2vf9R4IIhCdMw_E8UADqSktQS5u00AtRJxW2_N5tRnXiuZve-vtSydePGwaKbKieMiD5t7ZeyCcMyS2ind0eeVVgwRVoMYDeznz8CyuW_gIR3S-7ud4Utf9zJt49yQOsxi0kK0pRUfeT8gI1u0n6dX9pWg77xJOzvIWYpu6b2JZkqRuMpFsyyNzlG9bfffCiYfkVRNK0Lvu_5D3F9JDrWaOehVqWMu-O58v4R2BKcJQ8JZyOJo4yn5WVXmxc5Tv9GjkfaPL-X477TyvrWceiv2ZV8uRDgOIKtj9obrAST1d_zAjwphge3kalWUlswdMqQfOdg7U94b1xZf1mTeuxdXoocaBJ_jI-ztwwNPuH_rKfwuzNPnlf4BKObFIqCDHdRTtzYiY_F2IQF84QQRVFKLm5d__IUgEY78ZYA_6xgO1FlhOA9KxJTkJlIDsaAYfa7nCL4DfwnUShM9m6q2jKg6C_ABV3johhzRIChrKMHzxJXxYt-sl0Ek5tLKZeTjYDK8b11O0kVVN7EcPWKQz_AXIQS6BMEY8NCgPa9kI0PBGYk9KoHqomWst68Rr11OiMBZ1LstqW6EiiY8jbsv82wjl5tsmyEZkSSh2eccDJqD27CkeCrr9t90d-0Gf7Et5Wcph_Mcv3u-nHV77Sk5sWS0ykeWx_9gJ4u-gy4A1JFG5W_VjS2owjgIDN-35ZmDFeJCNBBkEas2R97IDBrCcYoBBVvpBnW9N7wWdDRzrKdg5lyDR8SlvNx3IkPpWrn_r3VP6R5NEpZ8kX2g6alfNAPr-rROJRwcPJFiXbSeWMw_M0_U7tp1v2tWy9qMgKKovNM9nWxuIOmsHhvFFv0YFQqy9pdh01QVwOQ_dCwOr0Np-nNDw_Tppih3ae30XI-ffvNd3sW2qwC8LIer7PkDti7ry8HYIXkM6eMQdNcfcTOxLmMC2VNG93_hZj-9G-9X13bzij2QjkI5qpRjzSqm3GsyRiQ2o8yQGaz6973TmHk_oGC2UfoHzWA-SpIUAQpiRedeuF2_ewqpIUFKBZQMfnyFNTGiUAVhUNShbW9OJj9AHVW-qNVhKQ0PmEIrPV8EtKuXkjVNnXMgsT4odnf6KlvhWfd5cNiUTwqwWoDzf9wFzYJdl_-sMbCVRX83gE8jC_hwdVTPv7wL4bXe--BM-RNas0Q-yYmX_-cSqwwmpE-HnX1WHLgKRFFXwAB167v2pF0NN74Nz99Cr6dD7DA1iTzmvxqPTDoiTTJuFrNuJ18YdCJLiBv0JVA_Qzpd3Vh7t9ZNuqBgYs4ge_EhYC1THlFBFfxMxZFDkgeu2gl7-HalQwJd3hfjEWtSliIAm0xvEBT39zlJVXT2xDnVYJbnYsWru_rg5yBdyS9AyXLTL2mw_cMP-MygdwAU95Ei8IuSim3nkHJ1YBRlIsLfi4LAqVImVKNslnDKSaXdTFXdumliToK4KUfjZ4x6uaR9fH-4FLlDXi0FewpnReiF8B2t1DnpYv0SfHKvc3iRj9qtKxlJsi60E1Ldtl-e4bKvbFsebuG2SZ4Ke4O_YeA-ZwQuBigpe5l2i-2QpBazNGmw0sVp5w6brKBSCiw43w78e2GToEYF_JiQpatFhlG9zk3f0GJ88wCAoSRgpNwD6QGv5SS77Fc7-NoK610gTy5jKJMvzsvkK03wu0a8x4OqNx1M6RxlUWbZD6F9mCsAY2o6czONmhaEf4IKo2no_vn8H9rV3dtR9uhyqs8W675dan3r28sj7mxwmqD_zkyyMq6-xaC9-Bfv1HA7ssVctYeKLlgyi5QLu93hQ9P567OBUY__88gQVqok1zrK4LsIdQcMzDmjG1q7DJXBdD3fRcu4-EovoW6RBnCdBWcqvMNk_cQBiUYFVOkWTopaxKKLyK0xhDtoa2uXe0zcvF8qxeaYcYGfeuvfOzNhn7I5G1g328yCmaLKKw7hp6uorzPjPKoKzePbjy6lFK8usAfNNfJVFe0bGo9eJT-05s3ZYqu--U1qy9__-P3b0ET-BFUv_koNkSpJlWRk1svkKk37VnrOBPLVoVSxSUdXFV1k04CYjGgGKTygqG71SkhlrV4zUInM1Bgem_PxVVZRBEX6FKTvsj8O6QPwYNFz252SqCe-zlB89jLbz2Xit_MJe30xRpvDLJg8OiZiQZgyr04KpivIB1KWlHVbUYnVHYXyXkVyxcljpC6QIZfQVJjr33qMmaO9gF_TiNewNsCIPw91t18HAZ8iTzlBnRi0I5zFloheJn9d-_BVm7BCD4HutacQOJjjqKNzpN6Xxn3iodUxGQ0VeBH6VHJhxRDM2GAKYpPGbkPVwN0K4wyhTgb2oaqr0IBd9zPTm3nMFANq1kDDe5-wKnNjNapTD2jgCx4ntTwPRBIFffuHZOluPG3xg34W3YptvtdyM5HKUArT39ed-auvzMEjr-hCzj2m278lGco2rmWMx32377zKSdqDfogmVeV6Iusm-wnzn3lO2ZszOm1Gu5qBofmprySEp8pQxt1UYsgl6iNMMdOOq_gozdtlBTXASZcfCSwhDu4YSkG5ePXuzGD-2y6mAQhQ2wHCTQ9IsYQZ20NWqnKLj3WjijiNNuYoi4efRQRH22Gmi8_byEk6ldm-DOGCv8c8ved_x1vm4klXbtBUsOwjzAUZHrWHKfZLEcZbU8VeYsmsmsdtLWkmgxmmRX1CcUP_AD5mghSBN8rpODs04pRnX_XnT9zV6jkCfwT260_bffPPUjgepSIIs_zKTAfXucrW-Wix7etKibxoE8CwQDTiXv67aQdaLi35cz-v-c7dAgT1ftuizb6YcQXEVhVXQlF9mks62AiMnXW_E2Hct2uUVxoAxetDt6ALIQODQT3kYoqYo_Hyb7adHSOcYLVndBnzauXQqvuRHUSby4EFPQlyA_FVUINPEFe7TCErwFSi7_fIThlI2a1LIwNJn8EDZb7paDFfo45zCEBZBIoQfPWhOBjH3lxfvF29ev4P_PH3_7K-L5y9-fPH-hbcQq3ZhYs7j7mUTga-grJMgyIoHzeoZgwVHWIv1Zui8f21asBGuPEHAw3pDTifGU6wxOqmhuBgAmlqpMgqiIN8-_hl5g5DxKY_iGs_G-dUtNDNx2xT9hAgijLZX5Q3pbHdBj21dOfEYmYVpI4V4wGNQWAzSG0EJuxTeJ1Dua2Hi-uMa2Qa8aaeC_ZsODjQG_NjCnIo4NFkSNmW4A-QjJHjtuFy9fwLxd_JqvB0_OHnvxOr4SRHLcMcl8NCpBEfea2a12pA9Vki7HTPZ8LMZnvC1GNazKb07E2VVBvEXmeNZt7pETzdsv6w-nrEfvJTeOWjpHfzR4I4L5SRHzCCYDageImht4jjlpV_H-U6QIEcQKbBrWJA7hm0P3zF1iESZ1FEYP-a5zxGTAuS7BCtJiR8tyVA5hjHgB-AurVhOeXdyGUhYheAxU5l7r8iGQtygJ6oKuP4aZN5KDpctm3AzBYGqJMU-DdMZpyioaeIyqHbCnQVyyLar2hVI2KEdP44ar7Me-uVtkZzb756KRKRBnBX-F5vPtfcWrveugV_Rxd71aXftzedzT_0XPxrjB8VOdYGyBL7sXP8BpYts84cyymXebAvUwD8CloMwB8bwlRs0slHqDLfB8yfvnFqxCIYrdnIvHjgPEzZTMAH8Gj1AI7naHBceHAQTEyvFGm3xCfpPStC8ijT7ElMETvrcBlFA--nXKFRXmPWhPa0oZsIjy1kXmqtOxf0rP4tlE3-JOT7vGXyA7JtNJwKskiqipuiRGxOITg4gPP8Txl4tN-dtt-ey-mWms4qefJIDHvQPCqL9RP2ik4LkhyhIA18EWVqGfl4JUYMRXqQl-rgwOwCvUolPnkp8Yl6_6lvy7rEvhTN99CdM9PkFM6aA7V85I7hZVM4glJ_1wASrsW_WHxqgbzmshlblcY1lcAzvJZs6Br0M_itEFPlV2ZRJWIdB5odBGAdNEookiZOwTKo0rnxZVqKC4UO_EQ3qUaiTUD4W79ZxXvwOC425USYHJ30fJMd-fBxE3_v-sY8CS6046UqwsHmVA83Yb3_7aklcRJWcY3UhxgucZhElSVIVWURRAhrDSbtSBPu4bCnXOXeY6ajJpJVMa1jppqHkKZqMk0ylDcAvkQOlnlhVddqEIgpkZV7fSYvSr3_nNCe9qlEaATFWcE5is6o280kN-5hMJmIC6KhU9shp5yTyUFgXBDZwmbZC29irYK9AxCN-WWKaJmgdVxjjUnGQsgdmYh0mp90O7O_45hUMszqq_CTM_TrVr-rkUqlX_QK5UVtYUoRI6v_hBeSWN_IWtU10AtNP41rKYQG2HLw1fsb3qI0f6LSDqR2wJNXbxaFMsgQOR5MJ83Y2E8vJ7XtoZhV5mMcK8Z2g8p52fF7WqH91YskqHGhjY9-pQ3YECwbqItyKwkCls3roXEF0rNbgTjs6fvDYK6CxlUImIrsdLxDcS8b-pruUQNO1XTkVxPPevD26ecubugQduA7BipF6UZwsMHto7pzTpU9j0gDpyFpGuTn_TpqXGfi2_C01XAAaXwZ7l-TCDmdTutRwj8nV8jDU76k8ZUpYePbjy5n37j9-bNegLr998e69ckDL8h0iJen4dcpg_ZFOtEpn9p69_fn5DCOSiD9cEPZwvJAgMXUwBagETSZMprnswQoDsS55dEGpEmpGyxbX-93zf6dn7EYIYTAEeS0HBHUCW4bHjKiKnb2g8c6ODugyajnLIgyjJi_risJbfBZsRpqzO7fmmekNqhLpx02cidzwDif1zGzQwxPKhHf2jlfv7AgX6f0FnDIcCLbSDR3rMDD5_ZFTqJx0WkMLoIAbiVUKcl7jyTZ5VbwRZq8o3_1IozHgsOHTKTkLZDWy1b6kXd-GZBDSBils_0QiHwC-tm4vaajzod-s0NWqk1Zopu8v5E4clMlErdboTBAdfoaLIINBgmMP4CUwJnzGS6DHcVNi5laJy6loFwkS3rXpl8v-83yzwi_W_YofzNlFMNd6KyBIBOqCZgk5wfYWvAkBAxBYfr7sS8IzAYWrDPgjDLTAIzDSgsYo6bP4B6qOGOHBsZH9qVgPbOqyvyIdBI5W0y7xtWFofE89KdJVYZImVQSzwTR4k-gDFgrmBFf9b-9e_4SeqA26_NTJJhbcAaMaHeOAfVQSmeVaLq9wVqAUIlyanqb9huqttOND2f0q3kEbqGjcexG-0C4wydHyfqmtJ5BoWu-jxWJYMl4Dsgj3AB-_7PvVxHmOfFkkYENVBVmbdPqcLEvLxu-ZLamVubIAzbYsSlkGZnibQOmwi1tA3Xo8EC9plWdx0hj24-RKagzrQ3Mg1VNAiy-LqGz8KAj1U5y0SEedeXi64xr_nnmbVa3-xJv3shV_mOmENNSL3M-oFsHn0-73W7SXIBEyTKoS7BvfLJlNqNQv85hEyd3aG_qKuWjN34sVjLPAW_4nHa1PoqVhZ8wXtWQqW3S6t8QTiRExt9MckJLv2i2tp8ZLlb8TTjMquMLZlSkVpsjjsszquimMCuMkdu4Q50TCph4vqYuwSkXMSQesEtkcToc4H5qbidk1N7-PLIIIrL0I7NZSP99J2dwn24ekYjKuHWzofmjXVzOWcfBNvZFI23gRUGjbkXf-dfMchPBNFG8Cq3gqiJBPO3wSqPN_1IbINQlDPD3w5-eBEk7grx6EleK419rTcdrx7ODmFpNW6F5UcK7h8wedtgKfSs5Xgb9qVBGu0TCqQMlCzXvyKOVY50XWARjWZoGd_FO9wI_IKzXCmBcMXknJkhsi2bhnDUhgJeLHKerwiyKIEz8ramPFOLmqDrXfK-tUs8wo8f0mjWWUGTniJKJu094DU0rxC7gDkwhUZsU4vkXyJDkEf_0wI6t3ACsHSeOHmeURRFzmfcim3GHXyvNCFIyJDDyehazAZ5iNUjnMJ6to0PV0Ruhw30D0isyfucPyTDQi5thIARoNienYu6xWQKek_sC_rP7Qz7CucgCrEM-sJJ9pPVMazWt4owFGHO8gJOogiEUg6iwKG719Tpqujt89IuF2KVgQjhKWhWxTw9Jm2_kmV27MDxRR1DSsVS_HFcaGNLRnSoqHtZBlUsgqMW4dJ7fXIfiHpOdq6VonaVKn8JDMWC9Oxu423T8w6RZuoIOBVPlOZcHOyOA0n1zeTF4hpWmQROG_hqEf3m0uL8VwpZktvCHlKphpmATTmSFCM4GZgsOpm3BGpHTzOVSHEI8cHM8fZmY2JEh-QDkxrl-g6WDOgMXqGb79r43cEGPGAABz-s9C83xyrciafm9Ae6A_0OhY3cq4gyqvfCmiqkiMZHbyldUuPSblGDi3UkpQSAHj1raj99RxcKEH7gKTfy5Fd6VXezwhfJkiCXMJZ5Oh7IfFQGdcPU3tUR3nYQoMPTKyyUl2dqj99R18l36WV3FciyDLzGhOZvM2WT8wZ3lokUwURSLDX4MSuBYO33R1gj96aMWhzAZ-XlGpOJD87foD5_-iFKcEYGSPoGl-QM6PacDXxktY99WGLEKgmhVqBuOFlHS9I4XxATCJkX7YDMht2Wc5SV9pnAdZlVRRlBrp5-RdG_p6eEb1lr8STdnT7jO5MUBJvoI1aYDfTjhoZRYUcSmaSAhjNzmZ2MbJ8vAc6w5diGRokw37k3nBY7PwM3fdUXRWH2dWvVM68Yg_4Tgz7-e3PyI3xA0E6VK1oNnjRNVTJ4zaoBCBLDNR-LWx35xEb2vU3jdf24xfFnmI0SaH6dsUbtcJNpWcrZ3ndVyHeRKWeWriBE6-ttmbh2dig5ZLm_IfCGJCQbveDK47yDKoph1GMLI0-2VjSxiPhidIs6LB_sJeGg7jVkMPqrWT7XHz5hxyCTj54Pd2CWRVGQuwcUVirS4n9dss3yNSutcLRAEvlA1PJ_bksAmEzENqRkdBFNccIqCh3oz3oqT4lU4u0ulEpBfDv88cADN-fifXuMfjd99NLG4GFmAaADdKE-PtdrLOD5m0k2nk2ifvx2kcRmEZhqmNyZnMcrvGD08VV0bGjH3uYN7NMYDTKx2W3YVKXnroEaAYHz1Jecp0vIcuhcVccMwHFQQV-NGYDvaJK6GFK3iCWH8Kr5D4BYH0kZwPhO8lG5ExCo4ZzkA0stdwj5F4QOBgkggHgPgIfkI4ExoWYmLPkij3k6iqyrIwwsPJjj-op96c8K4GFVEEx6Ksi5iUXR7U5sCbHXtEWvs4LkjnI0zvjDYFFuUSXcGEz-NgCnBT9KmDVUawfFTcNgN5luGLUSv_LNQROfBRe36qfmBlnyHbJqeI58cEQWSG7k-7LyvRyaUHB7KHs4LmIFDPHrHjhoNRviSiWYlzmo_rlSIpUEu5whFWstrxvOxtIShKOZ6zitQjWm0ntf-QbX17mr4WNrKK4HT4Segb_uZk7lvR_eAsfGcv6T7anJ7grdaYpgU3CT4qZ1jWC7tkt3joHfc8c8V9D_1WnhAnDJJJu6jbUfnNtVmJfnixGyUm5zvLcb2VZFCSoYIwdHY5gaKnvkfqJIhbdz5Xr8QHmx7-snFTVzo845ebNS-yY62uL4Z-c36BSvzTNy9nbsgX6RnYVU8-Bc73H3oQHDiGQ9HrzcrOG97hIxAe5p0tr-guUPzJh2He_oTIFaMPuBcooODqlQCF1_hLmT2V8gJ1Z_2oP4wU45og5AroKg2TUhaO59tWYrCa0_1KKmirIqjqXIgKOJu0mo6psqCrcjyiXAK-sfgEghnsrk99S1HRJUI2LLRCWWgqdIXAqytXw9GwC3XZhMVVNUEQF0VVidzqbbYmg3PoH1tKQcdqorr0w0Q2qcUhONUV1ANvK4qgfZlgr6RhWsZllFqpY-okWAHx4PIGbXPFoVRGtqnw51kpEeUwH_8Fh0dGZ17HISV0_OMA9WagcbwK9r3TjOaEBAe7NuCwcNK6iqaidxU4HRwDJsRLjLadY7aO9_RPL_F8XyKK8GgrrsYrrwEJdD5hnQhsxsYXTRoPIb9vGB0FAcVL8bBRaBJDc4ot9Cupw4KoBdJwPVLm2Yu3bz88__H1mxc_ffjz05c_vniuX3iuX9jMj6LMGicNNHGm8T0MN6BZfZYljHwuYTGHGflG2GAZiFqM3jFebNakl1CgGtNteDmXKpZ9JLtPR_JXgSf4zNhno3f2-tVPL__y4qf3H8D2OgM53sNZoAQec7BmZB-D0ERuqng5EsbI6_vzS1IcRnOOhMN_PCDqJYy1BfZkSQ4HeRcjju9lNsX7XgEkv2ew_wkxSd4INnbwIOHM2o7jzOo843e4zUqnV7bP2iEFnWjA_l9OKDdYVcJjAtGrzXVgoBPmpw-2h5_FAlipPlpOQQ9TfOjhdTgI_LlSMAHYaHzJE5XIruBjht-heADZu54PkjN-8PD0QMiXotsw9AQVViaQzWqC4eV-FjRREadpZYwLp-zHHsN7bLUOHVaLo6iqy6ooqBY_cypbwEM99ra6G2qwIvGrohR-WCSGhzqlOAzbe3gFjattHUNpupjqigQtt-sl4MaxwcLgMEa5HI3a6apGP7xqWgQSW931LZ8tzpSnFiZMwkD5ZRBo2P6nZNSSImu-QJ2pQXx2oCOE9iCsmNXpK5DQsJ3EYQgaQaoK-6McFYdP3Nufn3O6J76-U0FjKyMFni1_XaGmuNbeYJvjM3XW_Kb268ZPyrIy--kUKlH7eVt9ET1YnDdpA7SVh-bgOiVHrKr9mEoh48K17MGa3_PMzJwzY4Fgs-0VU5YMuw-JSLoeuScvOrymd2bCasDJ6QMojJ-vl-M1cuhr5AvXaNxOwb2KOixlXdVRk9QWCWHqmWjo41QZEq28pGFZ1llRxtLZKFOZxKztIwqKbF2kyQo4fTuQIo5cXOOepPKjKqd7sD3YU4WqGXX4CQ-wVToHqccD69j4ZIn8WRqOhDqZWNamwb4qcZGHucFkODVP9iXEvUuVUD7YBC_3g7xI8zoUdWAh37aGyR4vf0zpEe2byus0y3J4RhNbQ9ZUI7FIzAcXERkEIkQYXKX1TW5KooMDaDUqpAmoi-cdmKRtxaT0V9JNFkaT4r0G1QdzsFSKJQXRXO-gdkfMDHqOkXMGYafgc_zsFpO5UOACzTmoOkL-DDTvrsIgB3PAxWGkHQPtjIu3h7UAK57zUlHdU7FklOly1MoC27M1iqg1h1H5WawyH4PSiswXX0gxfBXOst-jYkYxKOWRd8QB3DC06kD-O0oQgVY_mQMNKDRIsgyGxn2i8ZU7iKF49AKjUQOF3SK9pxxsEOcCVSQYnViDShPacg5pzPsJexgu0SYk6CPpjPo0A-ckZDWe9moLsTclaJImFXla-IV18TiVafaP7L0LyrDJPm6GT-0nko9bcH61kScMZVe5sD2sddMQhPSCnPMb91BqV9kEF4hikWeFzJrQcAGneM0eF3hY3RkNHc7SIImKPGpioz46pWjM-X94FRk05ce18hRZAKt2XSEOXgWxFzw2R7cYUGID1tg2is-X8lYeMljOzwd5Tr4gJUOU2qK164uWrLsVIjQxs4NHOuFogDRhbWVBaag_kDQ6wrQupB72ltzXdHqAF7mBQuQbSE4qHg4qfKP0MEsFbLgjqI59uCqoTeON2h2_Jr-kjnFPhW_8Kqj8TESpb7i4U6Jn_xzcu7qO2nfB4OAejsGWrCGRbu1Mlu98dii4I9csECiZlQ8LflwZR_dpp3y6nkRPEz1t4oxklR_4ogTh2BhPulPlZ--MfIHiPDpoG4dZkYN89K2LxqnXYw7Mw8vsAFVdSqDXmrRzB84hlT8YZn13t67j01VCyMaDX2FMhbOOHNcp5hxojB6K2g8Gr3XtbTrrWqYgvrKP3WvaTttaBA3YdB-7_jOh_Oc3BZjIIDmxX86X6H3bhudh9EnYHCMdhOI3-ZtCY_Norkf6kn1QEiSTBnYD00HfjnLK9J9VAJWTtTytT3jvCFIFCrzZLwWT8lo3hYieTwZXi7bmegF8otdpoNtujJlDDq456sAsFOvZdFjuY_lJ1nPzMsCeBpSsU5aXTIIg9OsqAE5gYoK2NtMBgXjfkkoLlbZqpnXakQxw_P4z0kvo_fGQg31jQDsELO4UNIF-pQ1T_PkUmO2aSgwp7VEhUTU7_8Nosj8m0t5AJYBXjsLUeiacYk97rOHhNZo0820yUYLErippDFSnbJMD43hwtSUFAdG26A4URPn99vAgjNXYgoHMGLdBmYoLUuAU1od1QSTdkb3vuAGK7-xgR-wsaMiFxv4Q40GWQpWECBSiMqQJNWKjTBUvhPZwLhwAysKF_Sw06EcfDxbym3WPGQ8VTP0c22Ue0EOUvkxSzLgwLjaXDOkCAUMAAlJIOVzTdg2ptiY-DoePWUYlCLxuU70Y20ZT-XOL5Mq7iARKPTVx8axoZdCB1j-A_3zU1L3B_V1ewUeNE0QEGgi-Tk4e8CRrijwRgQXNOQW3Drgx71sny_w4I1F82ilXmqtgCgeRaRJdZ9rvryh8CheXRllZlTG8izmjThGuvTN6r0JaOhKUiiBq0sjPbCKBU1vL-jYeXB8LtTsCRNDm8TFBj-dmpWUArU9nSRCJeG6xcjWrv8pGuyK3Eh1m8iQYxxM8YsZK04xz4JRg16CVN6BEoAcRZcT5BsYYYGrs2jM8PPH9PSclfDlH63EHpcGiwM1omhMCif36Vb-6YrIp8YygcUQA6HENljMYQlLWfCG-K4dYxVqphUhpDqPFjw7N2ewQnMbPBM7W-sViPfQbdIde9D2p6Jh8z4deGVjkKZ-rA6RqD00cIz-to6Qp4zo20Dunptn-Mbp3XTJWnC-QPeOetRgRwAgAmxwgyGAFllSzB40HGK7tdDLwTIkhxwDR2hXuKaeln4KWxaDk2xJQatCTiyxJZWZRhrYymo0e317uzOAWmyYOqrIBoWqUb1sBzUmpeWhZsw0RH_oFJpyXdZmJuJZBU0hbIcAWPdvNb39QJbO9y-bIGeEyvMTb-9_OZYvjtl5oQDEN7Xk33KSvwltuGn3_SoZT3ev6fnWPy4nbTK4JmqjTq4aQ-FteXivYo01Mc420e9_MEc3JWfWmysDf33k3js16xG049qhJ_BJxBzbLxilzZ3DGD69dp8wP9K-NrESxw27bYajyWfbgcGK8Ar1w6Lt-My6nNOfYFzICnhjE0oI2bW08yynuV-TOJKn7iV_4YZA0xnB26t45Mv-2cnZa706bpkqKKBSlWXenwp2jdz-4cB2bgCa-vEC1G65E2c3OS-v-tJFGDTlQMW7lQz3gPGW_lNlpnUaDMb_DVieK06b9FbUC5e_GfJ-Oy1KMCnXAwSnDhBaGHOZkK5B1qzWWmwUk5mBGfh5j3qSRGrZW31bBh_sW3DOZmYEUYDs1jMfnMJatwWcbKT-4kB6H2R3kq-Q6Ue84gZzkNug-x8oBNjOASKVssU_fjGZiATBKdKTKswld1-R4y3dGDqwBa0KQ0kPOMyX7Zxq-qKIFaypmgKh3m7pyzEofmcM7DitU1ojsKDsO8TztJSLgkH1oMxupIzkyiQNU1AQrrKgSJroAC1uMC2UwkjloImf4u9Iw06OtzAGdHLDQmZ83DW8NPJbwtrKLqg1D40_EOYMql34ciFga775TAFEL-EdUMdRUgSgZduyriIUt2zVuCGIi0Bbc0uU5FPrPvrS6zFYM47RT-rI68crUHy_7j1IfEJo3hrDIB-cEFpgKphygeRDmpUiisjJr4xRetLz6zmUUDbI1SmWTZbLJbZKRraxo8GyPqpOoEboJ4quFSKTFfTilEw0Hf3ghRI9LuTkQV1WMBTmDdq68o-JjVDaroygDOhUukUHi1g4dWn6UVErBBnSwAnGJFbpagNbABNGsnsBdCIhC5oHKPqKZTYYTPrIfOKzJNYEcuC15OMHCaSvFBmBI4HWMiv_cKbeLdtG2TvYmF5Yz0Cp2z7GvjkDzck0gFhpJpaQgHdAEMVGVAW8UdwDbDnPbyEn0-IoCk_GKyPfrAhh_bTJbncKUlnofVFpSI6NEHglQzeq6NDECp9qkesjj6kWqoOhMhb8Xe4FtJ6A925H-s139Tcdlj_ihXEJQpzKi4UeuKioMhRnzP6kaEBqleaJYkhWLbELBsQfpRh5uxNhjXEJXHOIoFGdOqqfaJGjloaRIm_EiXVt1VMXWKCShIg1yxejqE4wCcjSZUEidAK3jM_yhcN1MeORPoyqCo3q4k5TZw8utMFhOkWq4pjdAkWvvpQO9evl81HFCiuco-2WmsvUUtwbOy15-RAUB12XTRr8zOyDqHq1tXdKF3-t6J8uPU5IEJjnO6dXslLdceCeIDgG-gKqi4-N4Eb5Qz3xHh81gXmDUC8xeBR4kFz_1KuvxRQcntaLSMZVh4uQ6WWFE9D_ZhW4VfqwrwzN882rB_AaEPByN9QU89lBxUwObrkCRjkRQxUaXduqdOtX27lu11Gj_MgFdX9SJTX1xCpmqBzymHOnxFCg8icBWyEWSG3ejU6LUapoPLzR6icoYQlKWrGmwiviWAAWkbc61A3kXnsO636sbw_esymHgbLEdNFs4AsFJ_GeF7dlkPAOuARvu-a4_lXkrOdJ04sUnx86bYOgiaYJQZGWSC2MuOAVWtdbwiDKprihjdY2dklREEXSOvqFcoe4wLNMpAbg0OWcEhtHeb0f9MwgQDsbD1TVnXJLBsIVV0J5TvnZ90Q50aY_o9Zs9nbrSCAPIyHKiIl7dfsj7l99xlVVB2N9gTeFIU1lTPN2y_lBePTn-B7kkfn2CVVsZorz3vbYx97-nhGzzg6pK-eSX32dfrdQpcOihLYnAP4DW1GJNVhVp-oDce-RSt-iB7wd8VV12V7V0QwywcsP8ioVeebe4iC1MW7cbx1KqtqGOqZvqdFq-uXCqdsewQBW29C8IBTgOsr6tv6-pjPqlH7ffO91W9HTKGB-oiXrjkHs9Gpwymg8c8kCLBVPc0a1bb0pF3jjSXtlmpwqhs7ZbZQ3vPphTP2yyG_UdFs2p3nXPofYXy5YqOdQW-YZyKHefqlNk40uMv1_9O66Csg7rB41_uD8KRkv6pjEODl0xTiXkGTXPlLvmAg7rqaZgMmtAH9me5V8pRvwXjVt6Lqt25NrIk00nbr5tqt9pGoHQzB89AVXwg-6kG28t-UE8n_Ao_WqCTiqR5VEo5GMn-LTjXKxzoTwpK-UvseKZ9PszVQPsjAPqcMHTqQ28Zxf1O7CDe_Ujv8t4X6rF8R2eNdXq9yk97AbsEa71m-G-Im6qWe8jH3evrryPfNbeMk41s_3Sz5rqQful13Cq3-yXfq-pRrFf-r3qtAbFrjnULS34Ez3rcJrWjDnXHTtc32EkdjdSYiXpR7e1sc9FFITFV5j2XXtdJ0WQB35Yf4UpPCZzbupsBlEQN0nwFWZ8117XWZX6YVXnX2XRvlav68qvJDpcv8Kk79TrOqgikQZf5fmPSTab6m6cBXldi-QrzPiO-WMKh4axwmq5Ya9BN7XGX6qD9B34-xfr_XwXuXVb1-a-pHxr64ohNqL8Cd591ZpbuzA__HH376H88Gftd0L_Uh2F7_BeX6z_6x3e6zF9SO9iid-9h-Yd7O579L68w9we0a7wDpt4_w52d6H4R_V623_Afo-2h_dGu4tf48Fdze6wNg9vR3bTzH-BkZaivbzRFbp7_w0uzKnLHO_j5GXWozh1meMlnLrMcQFOXeY496Yucxx3k3OzTrmpyxzf2tRljotsS1O4wUF14zWOD-nmcawb58ZrHF_K1LQdB8nkZdbvMXWZ47KYHM26GqYuc7wEkxtkDfxp4jG2-dRljlk9ud3WIp58U2vM3rhTjuV44zWOaXfjNY4xdeM1jrVzM3VZ4-LGaxwD4OZrrMp98zVWyZ1aRkc_ndw7q1pOchurEk5d5mhzk-RnFbGpyxwdapJLW_VnkndZNWZy3ax-Mnk0rOIxyVetBjG5blYnmLzMCvbJg2ZF9CSvsMJ277JfHAH825PPF9gDkyxsrxHdHLO4WmVmckk0rY_baLzJJ3cAfWLA9AYT6VPhCa7eS2V6dWLITOWp1dapZJ6gmw6yfkT5SvtR5VFVa72hgdyoa3PoooQIAe2HI-xzeee-o1WURQWIsDr2A7_wsQNHXYmmtn1H3yNGiuLnChvOLn7Znl-sLXRjr00kITl4_rq9lkI3bbnZVDhIdRfbAugcOW1NbRNPt7npb99CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxN9CxP-_CBHveHajAMSwCLK0DP28EqJOsrBIS2Su6K6m1COWWMdBOLMDH0fp7zPtOHY9r_gM7s6LT1C-FxR36s8PSCog4_QUlh-whV8tmjgvZREFSeoXfhGmxATHvll_aOCIyoFytumOsQyORZCmsvLrphJ-kUtsjZNnRQ7mrsyAYdcyiApgpFEpJRjvfllUWRTloWiyMmmkf8fXw9-fhH6Yzv1sHqbvg-Q4yOH_3_v-Meku9v2TJg_SOqueuKvy21fLqSISYYe2Lp4AV-dNmZVp1Ng6pcbHrTM6vbv7nM-p5jZ5jCZTPZMqTmoQW2WW2XqI1t2tOTBl7GKvvb0gALd_oSnYxf7uu4n8zqpOmxCsJVnZSlCViPzML7ezVw94qCd6QEZpBHRYwQkwVXXLMCz9qnDKEzylAj5clMs2-MDEW9X3w4RtMAuQ11JVYNS9ZEwJva3i0rpuNpxvzsqjPnhYjbBdq4oRtbhCA0BpidRXxkpObE-71dB0IkO2qYtYRKCwicQm5NuwwW4tLZuIimU8rEMNP-17cfFbKqZtG0YrbcW0gVUFQXRpZ1g9x4mIv2gD2luYgpZKy9kdAxuRXsLP7tM5RKSW4vtDKsUtNZ6qOCuBC2VVlZgiak4MxInfjE6qKRfVNPUV3WxUXU9cF4lWs51hQBHfHKuH8BvPVLG-7SigKSm57Ecu2Djq4lE9VcmQK9atsSsr5vu-dPrYq3JyVCUYq6uamhpU4xFLEgJFq2J0VFR4vKByESpL_bQbN6XKVTYx0a1DfDRFaWWZ1HUIaoktHpeA2Jfxdjm6EDUJbgakWcJ0vcekAYqVtYxyU8m88JPcT0S8W7HIBJVuHq6Is6rIQplGQWWLYZkQlW2MACO845L7powcuzB-gkuO_jlie6iZ99e-61XPqJmuQULNXrA8Giwl1dx49uPLmSofNfPevnj3XinYsnyHXm9d15RKefxIjGSlgqRYPxlpx3YmgYfI5XJm65ZWWA9nxrUZuQC_oiynKkq1bHG93z3_dy48spOqDoNh-eYlV4emrjkUTj57QeNxiec3mIuN9Vjg-0_-UXjkn-GpMM0J2YTVBGrqxaL4bav5X9-_-tHEvqn2NRf8PVGrxUQ5N5U0bJssLFShlYqJTPWyCMOoycu6quxJroWI02q3TfBWxHCCUtLMD2HKcRbZEvo2BGkohRxdtBaqyRVmonOEnSpZqmg2qBvIMlA1R86x7nFfz5RTApfYw_T3gWoZAU25XgbtJKCCzlidXldLpv5iplUS4hd6qum6lOeiuqIKxFR1iCNmupOBohzqpKty7qm32zAHtYTcDSVH6FURC6f_0oyln6kk3PWf5zuABBxMx_hRs1hfceUslpBUv4zlGhfPMQVDTCHg9xdyx3eg-krYHsr6FbBAk-F-uikIV5-0HQmc5h-UjX-w0cfIVcH4wThJYoz1VncEbnXmNC3mFkNc0wKYJcln2MBzbtZMJ5IT9Mej2yq705E4VNzdNuwUVLV8bSZFOlxPteea9pwVDb2Ahoy0rmfF7sKIXNW7hcrGYefRzUDSl8OtyL8kl1LW0ptqGekqMQO7eWmKKDy4Hpcu7-JUd6mwTqxLsO8IHsOtrrlgG1VZ_ySWGyxJoxjlEUhUrwO-PzpVOrb6hyyp3Rdo9ciT6CX1y6pFN4Xh2RGgy0K5nQmxraCqHajKw7j1cRdaVae95AIseA3oA0gi-HiszDLBlSJfFgkYj1XRmPorSRxmcVhVW1IxOuJuYdSeUTVBo0o106USD7T3TkBJz0QiH9LeG6V1WuVZnDSGieZVE8pCyu0KsMQuPrWjCl9253PUBGvLaiZUBTBzmqQO8yy3re0cOIajlI6uSmpi21goAgUed8RhVYq7hddP1z_MNPN9CloXl87EP6m3gGIoij1RQFzBkHSzZdWaAH1i9LP6jHVZ4PNp9_spSK-te7w_epuOitx616ax5rWnv6G6jLdpoTIFa1aINCrMNjqgErUgu4gvUg5Ou__x-Ipe_9OoE6ed6l980WLvIzjppRhAjsxUgI4ffMYs54xYkmL_bgUcbhYFh-1sb8VJSnW6whUhOFBvUD5vZi8jlbTSdbI9VV1Z1mbhj7zXna4s7PReQAkMqmxH1XpwVD3ftmZBpEnn4MsSF1fYOd2g4sSF-iEHkwp1siPGTrsdOWYeDU8AvrdQfh1mymvvCnQ-23BDcB0a-AGsA90DCrs3AqOZ0riLHKt51nVjC6GnSVnFdRTd0H7-lrqddRFWKVYGtRp8FKIvwt8-_KruY9-AsbdRVc3JSEFHFQtPV33pnVbuUwWtiyCqwiICrctUKIyqOAhyl_k4bIFMri3ECzEKhLzAbmPh-nJoZTPjYv26Gv-Gygq2_UAEQUoQnvuNRN7Brawa6h7Wd6-b56Cq3cRRbB8LuFNxBnwS2Kt_1DbptamqCX_quprXiInREu1aF0U67UbNT1rgJ7_Svdytpe0-wME4J90bOAtDZeAvrLMJ_1ToTVjSAZlkMzniOWUdpGVjFjjPqib2I2eDz_AdzlSzolHX_t9q2aLrHLlNHU7Qe2F0MV4weCVdvvCw4x_3rAEFTGl44xR1-EURxImfFbWpKRmLOpdlVd7Q9X27rNYk7ddR4vtNGsvI1noWWRKK4gDtkdpHT_ltl_J-0CxGcZZ__OIBXeC1r-gLuIMbYCmr_y2SJ8l5-OuH2VYT-B9mtj48EZd5H6okuSMOdSsabnAlLnk8C16GzzAbpXGaT1bPpOvpjNDhvoHoFZk_c4flmWjF8NhIWRoNienYu6xWQKdcu_Jaab_0M7LNAZg9nllJ2OF6phTa17oREJ-tScqugyAWgaizKDRurhrbg-exQ9nUBIrZuFtYTcccWIles2asGw2BGurU5Jzpos0z5PiKpSncti3a5hSjVk3wrIOMS0G3OtI21UsjrIUsk0JWiXF--kFW-kGdbxP8rfjKiaqwuS-jvMoD4ZtazQ4GdZvud7veHkYbcvOCJXZ669fvNPzjhxlR5TvTLwjtC_PJJSBzNgwcfOsyzcJVT7e3Uox998OMXa5KASRBxH-h9vWOW-FoHq069drZG3zkzNCumfdM1YVTN-GLOJ271Nn9gdva_eD2tVvT56UY1y_Q4DRHZ7uKO7H7f23khvi5brF4bTrWXbPXUdb0u_IpXutmNbeciqKucz-SfpgFhqk5AGBTwN6lfPRzquXmBk2qhjawBS4n6lazNp0rB4myDfi9tvO8p27NT7A8L8Qnqot3ZQp5nnjctYcoyVwiONoNKgMsBnq6sRMYGlxYBdRxXLGxZqxRbZpigWJ2Frj2aQmWIs1YV8S1PdKV87WU689YVlpR9tS5BMs28kUWg55ii05a2LOjJj0Uucyd_MgHAzbNDF3GWiOhLiU9uviw3PV6EC3XQNZuNwePRjrO3DRM5DMwQ5GsuhAyozcFVRWWxuRbeK5nmRJO0XtCNfWxRrQ47fTq_2HEh32ixqV0HMmHNDitlba7fe51Ky7jpAzTRgSpbYxpIdoOp7sX2FpHe5I8z5o0asLKnAIHf73N4h6IpFby2uVP1OeNDvoP6gOYp3-62par-nurQBJQ2nAGwk5fm8tQ5WtHrLV769mPwiyMs6qugziw5b4NqFvHuB4Bz2a6wp9hKopfnZ14nWyp4i0nQWH4AOtqKxcShrT1spAHaIU2AhfclUhL3HcOaWdTjljDEmszqzPJyiPVSlb8hpkAqNfwjIH6cU-I06iO8zAFjTEyym_j10lTxP42kb2-QwjRz_IqjmsRZJmtph74WPR8n6h0Z7hbSYqbiinbZTO0KFCU7Jo5vQQNAblGxx-paxtRiG5DdY3VjD9wMwA0E7h4NehfG9XYERsDXJs4myloDvLFdm7D6x01Hx-gurddwxRRnePQ4SQ1pnEeZFVSRVFqzmCYgCCqXMvj2Y02AscxdgGj1qjcKeaMfonTjluzAoVgQ64GeNZEnFRmQRGXoomEsM2U8iRuaplu9xzRvRKcPn0HWvTNuIsyh-l2evXttN07Ngs_c9cddfPq48zaj8roHvEnHGfGbQC5kyjVGx8l7YV66oRXMihEIMtMFH5tIvlB5Nd11Ww1AfFicmRQuHDcUEfTu_UaKMoiDxHvkZmWMIWQWZ4Uu7EYBrhOM_A6rsM8Ccs8NeF6EWa1iMOtPowv0WqeYW3mGgz7l9R2i2zmma6Pv_gTszHTz5uDNc91w7X_wN49xu9kww2WG1Jt4hOjqLVr5cfWZi7XIqfB_sJRAC51zbmgFsM7VUP_gE8X-EqdCD9_iE83q8pYJEKKxLp1ikAkBbt5zPL9ibrUUVdfjKJQ2MOFt1KFZzf6wU3ZqRz5AlvLLZQTlk7syWEfCzIPqRmd6tywr92wm16UBCPRAGgNeSbDG_595gAW8fM7ucY9Hr_7bmJxQROu0gC4UZoY1zPSUZAU8gafmc0mmiD4Bhh_KUOR2OYaTo6SXWP0R7mNa_ClKxRlQ8vBr3daO7vBi6GSgLFpLvUYUUYyh6O0oEQfJkOIrcI0LnZyFXQIZLtJ4Kbj3mPUUYyL6Rs8Hl3x3XfcIJu7R6ry9kqN_u4759Bge1itJahOsjpeoBRjUpdYvnFYWslJ3LQT7FkthxHXR3CVcBL21N2S_F5cOr7Za4uFOis1AAV6BRmHhdoZuMGv_QkBougsERNkkkS5n0QVdjGxOmMpImA66U22t0oRm9AZcqCHukrSPDdc10k7M0TyxjTP3m3Kjt0WO7R9YEUMQtiWKTeavYOggRtGA-YoJdhYrepVoiMe6mJuQU0tMaktOzZHusSwKGn8DIQAzo9haN1NSSl1-BjW-1XskhQQQt2TxUAdfwf2fDA2Z6cgOxMvJwRVbpn8lejkEmaN8SVCGgCl7x1MpBRqyIKEvBLnNB_kysa_jhKLelio_kzTJe8TUOpy5AmVMB14ZCD9rIqDGxyNLnb6liY8VQQn2U9C3_DioK4KkMTbLYW5EZYgn8kMY5wL1clZ-RXhO1i68478DhTMxq3f3ku6jzanX8otzyIt-HMd2zYIjoVdsrv3IWcOvh-t3mrcSw98Qf69BVgwKkhrm3l3bptp9jBQpJd1Dr2V5F0jIwtryM-2M8goXq_akJguB2x54sNfNm7L9g6ZAzbXokV2XHfri6HfnCNjQ2j2zA3_UAMUD60dj2gabJehByGHYzgUvd6s7LzhHT4C4SmDn1tJjeTQNW9PEfZ2rQwbFKZw9UqAcm6iUczX4PCinq8f9QfuoDJByBXQVRompSwCw2984ISx3GkllYCtv43VpFYX06TsB1WdC1EBS5RWKwNjynejTy8Eaq4Eyqf-XUuJTh61fLZeBOGVau6pa9Hrhl15Tz_1LSGalojytGhMZQcqGAfDUhxtTCM11WVHU51EgiAuiqoSudUxM5GFUS4PNS6-Yw7vzcsXRXXph4ls0syEM1KZZHleNm47LoyqE6hhqg-KH1d1VMYRsBHr_rYJyIat_AwWArk-w_B77pc2rlkFptN6dtR9uhyqs5l3puIx8Ce_1rrvl1SsA3fq2UtCK_2Nu9QRKInR6bivZyXoYaCdjP-CAyWjM69jTIOOjNebgeurUD8SzXwMzoT9uHCGVHdqFX4C7gdHg4nzEuEe5xg89p7-6SWe-UusL0JIJk9clq0CIRFQjrwa4xoDD9wEnRcgyEGRumiBOEFSgGLJDZOYgBygG74t0q3WJxBBpJBd1gNJcV51VhmRpTvXATGcaSwwYwRpxM-yhAU9l6g6sSObraqByMRoKuPFZk0ynEBdCKbjNVsq3NeR7D4dyV8FHt0zBzB39vrVTy__8uKn9x_AQIQdXPdwCKjxtTlRMzLiVX95xcRxAUZeRGxnR42d9QESDuPxuAvrdtce1Qyz9na79uF7IdXSR-97lcbwPXfKOiHuyEAptsjwBOHMuCemOci6EZsyPJSBtnaAPLoPKEfBOKRumg5R1gRmAHIHz62uP9ihG-ZgPKh7SETt6gYhZSnjxPtLuzZ9uAzqgKgYvVdsq6MbRDd9Jhi59vTOja-FRMsugBeHOVtZMsRGr2dT9rwPxpyfxQL4vT7_mZ9kYVw1h5vHg0YlF7oHN5Cpem1S3BlEqw7-zy9PdKNM9gMBFQNR4oacqPRFBYs3TJmac1706_kguT20hjSDKbJhbGtFgGck5s1qgisXeV3GDYL1cxOdcood7HHlu6SYbxUfmmTRcQIGXQYaul9Zfd3WPtAuVIbQ3phzrWPvWRiGQZ42SWMFjC1uYFj0n4G7AG3PseVktQ31sZhfF7ayi8nR7mgmxlEZxQbC02zo6GzDUlhDMseFxDN3X3eWko_DMdHmDQ2YPwULxQ9BctCF9Dv9oI0Y7D-tcsHP1MUf4BvDhnDsrRt-UFf98X_BQPf_qu4lR8y8WoIavFBo1xomPEceqtrdE7iR2jdx8z6XLC5V_1hs6nm5ufSsAHCUQXRyMiNyuv2pwZVP1NFatYBD3PStgDCGVL9HWbIV1NrGL_EtN6GYHCogndjBLzEtnKhYNymft8BvpzxSfgN2a-MnZVkZXaWKw7hpaieOeFsevT4INWZXg22VWPy9U3lj1wSiMNKSm-ru1TzTeRhLaswnUAfcQpApVBk5SHE4PDvKb2Gjb3qvVNU21Dthz5Trw_HnvQOJ6OyVszEOySjZaCGqrFkhFdIGkDhnnslGGMdPDepr_xWNEaBPMsghS3Q_v5z0JIaZTANQY22ek1N4xDYwt0zyeCruGUqZVpms_NxSgSktYjbOZOUzxZnydCo9390f-x4OHVI_U7uvjND0JBoSFmS37knPV_4O6qH52YHdH8CinygLawTrlFRewi1q_W1ExQ-PldUIFFdRbGhOTkzLYzzclqVth8nmOezOlN89TSvfr_wij4TZEKdiygE5Te_DS4ChAD74g8SgnXFikxHv2s-2eflOAzyzFBpuqV3dWpGxDgAts_nckMLOHfNOO02Rmh9NCHAhAlGCodNkpbSxV1O2ZV-AP6Dayi12ahNHUVWXVVFklbVTTQkWNYXbKqdo31Ba-0EYVTKrjULiFFMxZ-DhNVBqrStij0SSh7uoGzTPFBoF_zQRaxahoP3zqpyZ1AND0YP4bBETnAaBR8dx8FVwyiTKIULkM9KVomiOs8Oo-i7BnQ_yXCGkrH-OlRbDaEn2MJelR7bcyhlf8pyxAzo0vLW91K72ntLJKRdzP-kksyT0k0DUcWk1Tlv4xUqnx9RrGRdu7OK77_ZjTzMn4Wu25_Hk5XGwEHblTF4CEZo5-Oq8s_UEC-CdfXZSeugDctDr5XiNht81qvDX6GXHX-3mfJKOnqZBoGK9BqqZMk-KOixlXdVRkxiPqlOYRidZTtWT0eevlmFU5mmRWKSIU2JmXwbduzIMhY912CJgv6Ue7KnKBhk1rA8FgfFfqYeYGDQfnFU_UsxjKiYVhgWQXeEzDJdfylah2ZcK9y4eIw1m2CzBacfZpwZa8tykpe6z_u5KL9EEr_eDvEjzOhR1YPamFH7Z5EF2iNffpV7MLc2Hk1wWTZKCRWadaE41HJvLua1ns3W-eA08GOtvYKCBunyrvAXt2tEmz4lOlFpzptxeL3CdRblrJfyVlMGFceswh9_AMJhwz2yDrAG-_E_Gh3ZjOpbGfsDGaZptuRzvlqnAeMq9dDidC4fTplgaRl3ZIKcUZZsmR84o7mEuLahpcTh1jjPnrDoCS4nqOqXPk-tKGfwcllPOBNdGE-SLZLSPmg_LKA2xopDXFsMTFHZcw-qQSxnoQrvlLbO8aOuauktT2EgYTCUmpLHFW8Mp79eMy3U7th87CrmSk_Wuoo4-LkInKgSGI0XhhqGVrnMJIyfUlVi3gmfLhdBLn4gkWYuk1D5av9GIWWEJbKvPvKPmkaatWmdvBdh0qYETjtJcol-d0JHkftNsDH0NA1rCSLpbKXZTumyYNnlV1KJKDUzBqQ61z7XEbrI8A0spo0YlfE7RNLwC1RpgBcIk2ityQlNX6vxWzOMUTYNU6Lgy3unuz-K006RgCKwdTXC677bpaCpq4MdpVCZRWAYWBWarVu2xvLvUdnJwq7fksedpXmZBGQZGqDolrAzve76VwmpjyVvxOZoB2DJyWBvcOJlE41rF6mw6reO5IOcKvcBoDu28_4yslF9SZYaow9MPuN1UN9wNUZuiA86kOOam45RYuWC7PzfDrjiVwmKuL02IQqesHnBSK11VGuyxQltqsQdsA0ljhbmf6IfhkUztd006Sg3ik4PlizYY9dTKrnoYQyXomANrcxFsyGKR7hWkG5hYozQGK6bYJ0U2JQ9Goppu2wHCKoz2NuhCRVAY-4YDulaxJrfNqDHRRk_fFjns-9AI5i2YwZri3xohPsEr4sCPgjIKEy55xsEuWwJtn1fgK9qlGiSjpg8U1eis457L6xs1xlFwtsqGAEuRwy5w5Qjjw-sLQ5aImBgxzWlG3_788rTjgAjFFRhFMBryn1EeOhMmVdzQaX5CQ08QvDm01QQrySo_8EUJClNjvSt5GKR13RxiJXcp3aZj6dMGsmwiv8oiKcPc4s1szTjDSJQscqLo2us1NwIbkwA59E3EpzPV0dkCh6umMJdDfVIhFWDWdwccOGgDlTZiUZVYdUKV0HGccuiR1al0qH59MGlV10AO1udBUFgVFHGvAVVa-cgIYLvpPnbA5JQL9zBMi2zfE_vlfIlx4e0sOsRwKR5ESB2d78QeMIprMxoHWSGFTjWyd7aTf8LrouGo9ikKzYCj7_kVdbzghEmEI3EX7TmcCjVZPN4Lu4wLzhxjtKlNnnJVMSTq5VJiHaQVovI4i2PLfUkv9zeVcc9L5QJBLjnMi45TnbwP7B_Duyok2n9WPlkuq-RpBdp7R67urrfao0rV8lT-lSNSyLvRXiJ3XWBUeFDMcjuIOLspkGSR2EoIbDptRs3Ny4CgGDp645v5okyCIPTrKohSY_nFaZZkYVUf1qHqmnVzwgIh9zPSWxC4AoGbHcF3FnSYFnyU7BqfdgqLZ0hzRnoIvT9V9AAJMposLbRVdGUi_JU2TElK4LBLBC4q-WGyYbVg_cNoyj7czPfCJhXwylGYWvdcFDZgwCXhIb53xzKSEyUOmkyUIs-AL9sqZpHw8yjYhmCBeYc57Y4Tip6HNVVwrRDCOkdB0DagNA-oYwy6woQCsitnzg5aXEXd9yDjDOfeQorP1GHDmmIL0vkVXJLNBwY0mFosWpZtw8vtLGjIhWYixFVNlR7CjatKtQQst-CuihdCR6wXDkZ94WYGLHRegD4erG5t1j1Wtahg6ufnrG3vKp_KxKIqMVYLIXHOziXCGJMNwz78tmvIGjIQWjh8zDIqgXXUhJN6RIlyNJU_t0iuvItIoEsCqpZXjqbBuGStCTaK7-LiktqwvFKGJhshlzA19KpNlP8Iwqbx06IqAuOgcGqkHnD4q0N0qLjY5wuEr-yUAFN-HgzcKwZw2uG920eCs7Y7eeC0HH7dZQvm01VFBWZOO5aFHAWgUmKqSJij8kxl3qRRVlZlnGSNOeJBmuR1ncSHjvjN1VsnioSlIoiaNPIzWwshDlKRBNmW3_YF8KWrBcISMB1AOcsIGzMHykN5TwjYOR0KNFTmyxaPJyueBLmmvVceG-CGm5UWIcSFncAinoG5zcap2Y5RXoErcvASLyD3nXH8wiNmbMzOuNiTUno0LP4NKFgYIEARc76BMQaYGuOHjAhIfH8vsABfztFfsYP3ZkniFr2ZU2idQTkgxxk3AeZcT3TJOdzjelOOYHNLWfOF-K7sgRFrhR1yqPAA9RnxQ9P4mfLLte61WIPagpC3i74nWwtLaioMOdvyBB2Zq_PHzowpeExepXns13VtNVynevD-KVx_7smbShpMDet7hTg0zOnpdg4lskm96qBtSUl71qKrS5Utwd5fZFItqTQvWoFLbJqlgUZcPpK43fxcOOht1xOgrBnQbqy9qfVT3HkFL6p6Tr6-rdBGDYZGkSWpzGyyU9QUhZ9vl-rbKVA8YUNkTRMHVdmA4LYe_ijKRB5s58TKX9F_tRJXDA1CdJ78hKoTG1HsrFTwKfL_oLQDQtgQhaK76niqsJDflHEIDxUGB-nUcd6tdnkDikWs2oUJj8BG4iXe3v92LkNYywLDtLcOO8cUhtuH5ctoWJ0xTUN73g036avwlptG37-Ssz3udX2_usflxMLsmtzhbfEQjNNPoEvU8KR3Ty462jHj5BXo6bhldbVVMdr6Sa7Zfe-bGSgyOavelDD9-zvvxrFZebol_zIrpcByyUUU2hCTLUlukSCoaSLnWWObv39hSBKYFbvydXE1VY20HVVYBLQrNCrZ5kI_9MiaIzu2tx3rqpDIXs6OQIQjGKtdvxnJdXa2c7yobJTotjov2qCzAdyTo3PX1D3tnPqD23WaZspNg2qXJFGj7VVtJgP_m-CksS9kBCwniKXNrSujIAryLdXGy44YLq3DPrp74iRXLQs_8Qs_DJLGpFFWIZanjYptxekN-XdvrWiZpk1TJUAEojRpTTIL00aKbewVmtLaGLbFTIRGSc1t_B4U43atJDBnFeG9BmG7QNMHrkQFiGMONmqBXKIfkL8rXK5G-arQx4GYh2ohqQlPl1ORoIsctvwJkNv-iqqVwg6j66IjlCONxzA7jLUbNrQw1Dkne408DFrtm3BylmUW-XmM9bOMVG2yJGzKcLdO7WSl_omciyYRWZjFmbTH2OkFYNs1vlb4HhUgPjZhw87A3Rz0RufEhWc6ojIjHC9ZoIzAQsjVPgRvpkpvMDLYYoJOu_DIe8flHUllgoN1rDzFM5NBpvRcjh-aB5tAIoYfYaToyHvuVHZE994xJwuYQP2M6xjwnewmdwOG8AggnIo8YXvFP2bafa5HCy1obzf86r4sL02_voApxkfeT5znoHLtjm2Ebzctz-RIkvk0IJJLuZQZlUDjKlyayu9TESJUIkld3AlOwASSI7cwyzGbEeSf2XEPo_pPZ5BKRmECR3uJmVC4utrvw7W3t0D_e6X_MMxD4FN4OOiJr9pfyRagfJWrXQ8-1upmh8dC-TvIm2GwEsig6ZnGy_Dz2x_tz3i78geQ9UvGD35JVtEE8CSocunHgYiliZGlmQBjNHDY827KAiUqlWBdYWFl7YYUKosJawz2FFHmSs9srqsquk7cFZj7oGVTq4prlHLLPmSB9M--tKrvViQW676QDaYYoPI-jZf9R6n5Bc0bYQTk83akI9PBVMAhD8K8FElUVmZt8tKv43wnO-xw54-pHMcolU2WySZ3gqJlUkdh7GY2oQtn0y3xQLCJpS1-XcdnHBkPMKHwh2leJ0UYlYE0UROnfYkRaK_IaYE1S52i6Ctc6tFUy0FPFnpDQSMwcnpk_xyjHpQ_TJXURu6o_X3vqGkFNVjoKASJfq5LPOO4tUOH3gSqtUaRSAxoAHGJFXr_gNaA1WjJR_BghIEgV0QDEvNaTa4IPlIl7_6VK7w7iZfEmcBqbivFCGBIYP2cWP25U55AHRJpnaJmVAHe5tqwx5jdx5R3Lddkh6pgLOX2oiFviN0WYWKRberuunViDBW3HCqWOuvXPBf1jXqzlMMJ9ULAXGOqN2U96uaJ2qloUlkVKgNf0iByb6jAqeaGrRaozvkUxAEBanVRgcJlmyc0cRlU28UCvNv72ExkmZR1VDXSr-vcKHlOsxz1kGvvLQzrXYP-QmNirOram8_nnvovfrTrA0Z7dYEqPHwJjFhtzEzhnBZ7CCYHuTTb0bhmuyq8hrAc8UMdRXk0XK6k3Aj22HROiXgzQ52ndQ2CgzMwHOLk3BdCDhhmuTXlE5b-pAtuVnCUavSFgZpKXTVoWrZCoXLdExjAuFevrcmiwv8USFPxRUR_Y7bviaUmwsJ2AlRBxJmrPGPHmlj1WIlLPdwpfabqYY9OQWyNcrn2XjpA4JfPRw1loCiuMqJ1dS61DMD_OfyF6hjwfrav1WP_-7_-LwU8JmnOUJ___q__21RhwpAXwxE9B4eLjPjae3E4_H_iQgo0hh4BY1htRlf9MnlJWu1XE_qzqTvAclwlTFI9GdJB4LmMJLGojvE2MImjAigfmCkvtdANBhZaT9TUwE7Hukffma4bxTt-vVM7SJuE5-2a61I53T1cr_8JwjCBb6Nl4_g1X4Qv1DPfVaCSmlfXgIM3ICPk4qde1VJ6gcWuKqooXhkhS-7SFcJZ_lMqaIY2l7HcOM_wzasFywNQrICrgBbqXR9qj2USnCuw-yIRVLEx_fwyymXeRNutdCb7Tt3Mx_K0kCIIJGJxDR-zLbnUA2ySGavqXB0HhH17frHeRuvY7PAS47-TCdBJKtKi9v1Ylsaj6bTssobRc5ueDao7aLpwAlbe99spoWC53BD5_X43gZCtkwN5LHCpIRxbcR9Ick3ZXaRMst3wFq0jLoQ_1wdpFwXLCv7rPeDY97c5jlk5R5DCYhug4AT23XA-XJ_palrTQVa4EjTD57tRGhZ85J7XRRg-OY6PCWnbVJVI0yQqSluxzumMpvVGhpJxQioJAFU-GfMlHFWkHEmG6WQRPnzKNkPfvEai9axoCaX2bCk8lAvN0RBq00QZuVzwydrQ2IGHGD3J5aUGXG-DmTV6mkbkPBoch6IlZCIKBU9Xoxl4o2Jspn2QA9PmqM5O0yR-wvqiHegB4rS7JMOMN2_h7KM21WxAkcQ15qJrT58OHrK7Zc-W-OV3-P__B1uh4Qc)

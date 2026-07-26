[//]: # (ob:63b4d6fd)
# Competitive boundary

[//]: # (ob:33de6069)
Status: **strategic framing — 2026-07-26**. This is a product-boundary note,
grounded in a source review of the named open-source products on 2026-07-26.

[//]: # (ob:d35df8f0)
| Product category | Their center of gravity | OmniCowork's different job |
| --- | --- | --- |
| Plane / Linear | Commitments: work records, ownership, prioritization, planning. | Make a work item executable by a chosen AI team and preserve the run/outcome trail. |
| Notion | Knowledge: documents and databases edited by people, with AI assistance. | Coordinate agent execution; results may link to Notion rather than replace it. |
| AionUi | Conversation/run-centered agent cockpit with Team Mode. | Persistent work system: a Work Item outlives individual sessions and can have several run trees. |
| Integrated cowork systems such as OpenLoaf | Native project/team/runtime in one product. | Use Omnigent's separate, open execution ecosystem: any compatible harness, capability, host, policy, multiplayer and deployment surface. |
| [OpenWorker](https://github.com/andrewyng/openworker) | Outcome-first local cowork app: a simple task composer, folders/connectors, approvals, artifacts, and scheduled work around a supervised agent process. | Adopt low-friction intake and approval-inbox patterns while keeping durable Board/List work state and Omnigent as the replaceable execution substrate. |
| [OpenWork](https://github.com/different-ai/openwork) | Local-first control plane and UI over OpenCode, with rich conversation/tool rendering and desktop process supervision. | Do not rebuild a second chat/runtime client; organize work before and after execution, and treat the runtime UI as an optional drill-down. |
| [Kortny](https://github.com/boffti/kortny) | Slack-first task execution with event timelines, artifacts, sandboxes, MCP, and memory. | Reuse the operational lesson—durable events and artifacts—without making Slack or a task transcript the canonical work surface. |
| Harness routers such as [HarnessRouter](https://harnessrouter.ai/) | Cloud API for selecting and running agents in isolated execution environments. | An optional execution provider; OmniCowork retains the work record, decisions, and provider-neutral Outcome history. |
| Artifact-ledger tooling such as Proofpress | Versioned, claim-bearing, independently verifiable knowledge artifacts. | Native application-level evidence: link accepted artifact history and verification to the Work Item, Attempt, Decision, and Outcome. |
| Omnigent | Execution substrate. | Flagship project/work organization application and ecosystem pressure test. |

[//]: # (ob:47671e11)
## Consequences

[//]: # (ob:b38841ce)
- Do not win by duplicating generic PM breadth or a document editor.
- Do not create a parallel OmniCowork plugin ecosystem; compose Omnigent's.
- Default to one natural-language intake, automatic routing, Board/List work
  state, and one approval inbox. Runtime projects, agents, packs, hosts, and
  diagnostics belong behind progressive disclosure.
- Adopt process supervision, restart reconciliation, approval routing, and
  deliverable-first result presentation as product requirements.
- Do not make a transcript or rich tool renderer the main product surface;
  Omnigent and harness-native UIs already cover that layer.
- Integrations with Plane/Linear/Notion are a distribution and interoperability
  path, not a declaration of war on their system of record.
- Treat cloud harness routers as replaceable providers rather than as the
  canonical home of a user's work state.
- The defensible loop is **work item → configured agent team → execution tree
  → accepted artifact ledger → verified outcome**, backed by an open runtime
  and an open verification path rather than a captive one.
- Cloud collaboration can be valuable, but it may add coordination and
  governance without becoming the exclusive owner or verifier of artifacts.

[//]: # (proofpress:meta:eyJhcnRpZmFjdF9pZCI6InBwX2E3MjNhMzJmMWZhOTA0YWQ4ZGYyNmFkZSIsInBvbGljeSI6ImxvY2FsIiwicHJvb2ZwcmVzcyI6MX0)

# FAQ

**How is this different from Claude Cowork / ChatGPT-work?**
Same workflow, three structural differences: **any agent** (Claude Code,
Codex, Pi — mixed, plus fan-out to a parallel team), **open source +
self-hosted** (your data never leaves your machine), and **artifacts**
(finished work settles into a versioned library instead of dying in
scrollback). Also multiplayer: sessions are shareable threads.

**How is this different from AO / coding orchestrators?**
They orchestrate *coding* (worktrees, PRs, CI). OmniCowork is for
knowledge work — briefs, analyses, docs — where the deliverable is an
artifact, not a merge.

**Where do reviews/approvals live?**
They don't. A reviewer here is just an agent role that posts critique
into the thread. Version-ledger machinery (semantic diff, approvals,
process versioning) is the separate OmniDocs project, which can plug in
underneath later.

**Does it phone home?**
No. Zero telemetry — the instance talks only to your own model
providers via omnigent.

**Do I need omnigent?**
For real agents, yes (it's the engine: harnesses, auth, sandboxes,
sharing). For a look around, no — `--demo` runs the whole product on
canned agents.

**Can agents use it too?**
Yes — the `ocw` CLI is a thin client over the same API, so your agents
can create sessions and save artifacts programmatically.

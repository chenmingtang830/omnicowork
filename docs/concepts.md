# Concepts

Three ideas, one click. (Normative details: [POSITIONING.md](POSITIONING.md).)

## Session — the conversation is the workspace
Describe work on Home; a worker agent (any omnigent harness) does it in a
live thread while its deliverables stream into the **Files** panel
(`artifacts/` in its workspace). Teammates join via share link and post
into the same thread; a **reviewer agent** is one button away and posts
critique as just another participant. Messages you send while the agent
is working **queue** — they never break its stride; **Stop** is the only
hard interrupt.

**Fan-out**: pick *orchestrator (fan-out)* and one sentence becomes a
parent session that spawns parallel child sessions on mixed harnesses —
each child is a full session (own thread, own files, own board card),
and the parent synthesizes.

## Artifact — where finished work settles
When the work is done, click **Complete & save to Artifacts**: pick the
files, write a one-line note, done. Each file becomes a versioned
artifact linked to the session that produced it (the transcript IS the
change record). **Continue working** on any artifact opens a fresh
session with the latest version and history imported; old sessions stay
archived and readable forever.

## Board — sessions at a glance
Projects hold sessions; the board shows them as **In progress · Waiting
on you · Settled**. Cards carry attributes (assignee, priority, labels,
due) that never gate anything — there are no approval workflows here, on
purpose. That deeper machinery is [OmniDocs](https://github.com/omnidocs)'
territory.

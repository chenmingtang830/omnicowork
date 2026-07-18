# Skills Curation Policy

OmniCowork ships a curated bundle of knowledge-work skills. Sourcing rules:

## 1. Curate first (primary path)

Candidates from the open ecosystem — starting points:

- ComposioHQ/awesome-claude-skills (curated index)
- sickn33/agentic-awesome-skills (MIT, large collection)
- obra/superpowers (MIT)
- K-Dense-AI/claude-scientific-writer (document-processing skills)
- mxyhi/ok-skills (Apache-2.0)

Acceptance checklist for every curated skill (no exceptions):

- [ ] **License**: MIT/Apache/BSD at the repo level.
- [ ] **Provenance**: content is NOT a copy or paraphrase of Anthropic's
      proprietary skills (`anthropics/skills` — docx/pptx/xlsx/pdf carry a
      proprietary LICENSE.txt forbidding redistribution and derivative
      works; a permissive repo license on stolen content doesn't clean it).
      Diff suspicious skills against the Anthropic originals before accepting.
- [ ] **Tested**: runs green against our smoke tasks on at least two harnesses.
- [ ] **Attribution**: upstream repo + commit recorded in the skill's
      frontmatter (`source:` field).

## 2. Self-built: artifact-semantic skills only (v0)

The two skills no one else can ship, because they bind to our review loop:

- `submit-for-review/` — package the session's work product as an artifact
  version, open a change request, attach the working context needed for
  later revision.
- `revise-from-feedback/` — consume reviewer comments on a CR, revise the
  proposed version in the same session, resubmit.

## 3. Deferred: workflow-level skills

Research briefs, competitive analysis, financial modeling, internal comms —
NOT built until we have an eval harness that can demonstrate quality
(golden tasks + rubric scoring). Community contributions accepted early via
the same acceptance checklist; first-party authorship waits for the eval
story.

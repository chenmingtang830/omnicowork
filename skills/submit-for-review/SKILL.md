---
name: submit-for-review
description: >-
  Submit the session's finished work product to the OmniCowork artifact
  store as a proposed version and open (or update) a change request for
  human review. Use whenever a knowledge-work deliverable — document,
  research brief, analysis — is ready for review, or when resubmitting
  after revisions. This is the ONLY way work leaves a session.
license: Apache-2.0
---

# Submit for review

Package the deliverable as an artifact version and open a change request
(CR) against the OmniCowork artifact service.

## Preconditions

- The deliverable is a single Markdown file in the workspace (v0 constraint;
  split multi-file work into one artifact per file).
- You can state, in one paragraph, what changed and what you are least
  confident about. If you can't, the work isn't ready.

## Steps

1. Resolve the artifact service endpoint from `$OMNICOWORK_API` (default
   `http://localhost:8400`).
2. If revising an existing CR (you'll know: the feedback arrived via
   `revise-from-feedback`), POST the new content as a proposed version on
   that CR:
   `POST /v1/change-requests/{cr_id}/versions`
   with body `{content, resubmission_note}`. The note must address every
   reviewer comment: what you changed, or why you didn't.
3. Otherwise open a new CR:
   `POST /v1/change-requests`
   with body `{artifact_id?, title, kind, content, self_summary, session_id}`.
   Omit `artifact_id` to create a new artifact; include it to propose a
   change to an existing one. `session_id` is your current omnigent session
   id — it is how reviewer feedback finds its way back to you.
4. Report the CR URL from the response to the user. Do not paste the full
   artifact content into chat.

## Self-summary rules

Reviewers read the self-summary before the diff. It must include:
- what the deliverable is and the one-line thesis;
- what you are least sure about (data quality, an assumption, a thin source);
- for revisions: a comment-by-comment account of what you did with the
  feedback.

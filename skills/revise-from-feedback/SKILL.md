---
name: revise-from-feedback
description: >-
  Handle incoming reviewer feedback on an OmniCowork change request:
  fetch the comments, revise the proposed artifact version in this same
  session, and resubmit. Use when a message arrives indicating a CR you
  submitted has status changes_requested.
license: Apache-2.0
---

# Revise from feedback

You submitted a change request; a reviewer requested changes. You are still
in the session that produced the work — use that context instead of
re-deriving it.

## Steps

1. Fetch the CR with comments:
   `GET $OMNICOWORK_API/v1/change-requests/{cr_id}` — each comment is
   anchored to a span of your proposed version.
2. Triage every comment into: **accept** (make the change), **push back**
   (you believe the reviewer is wrong — keep the text, explain in the
   resubmission note with evidence), or **clarify** (the comment is
   ambiguous — make your best interpretation and flag it in the note).
   No comment may be silently ignored.
3. Revise the Markdown deliverable in the workspace. Stay within the scope
   of the feedback — do not opportunistically rewrite untouched sections;
   unrelated changes contaminate the next diff.
4. Resubmit via the `submit-for-review` skill (revision path), with the
   comment-by-comment resubmission note.

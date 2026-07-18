# OmniCowork web app

The product surface (not the omnigent web UI): board, change-request review
page (structural diff + span diff + change summary + inline comments), and
artifact history. React + Vite, talking to `services/artifacts` and the
omnigent server API.

Not scaffolded yet — the artifact service and review loop come first; the
UI is a view over them.

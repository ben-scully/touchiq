# Project guidance

- Goal: make touch-football plays clear to view and easy to share.
- App: `index.html` is the only app.
- A Playbook contains named Formations, Patterns, and Combinations. The DSL is the source of truth.
- A Pattern has ordered Steps with simultaneous Actions. A Combination references Patterns in order.
- Use stable six-on-six Role names and 0–100 field coordinates. X runs across; Y runs from the near end to the far end.
- The pitch shows static routes and simple Play/Pause/Reset movement through Steps. Dragging a route endpoint updates the DSL. Do not add beat capture or image-export controls unless requested.
- Share portable playbooks as text or self-contained links. Do not add server storage or accounts unless requested.
- Validate with `python3 -m http.server 8000 --bind 127.0.0.1`, then open `http://127.0.0.1:8000`. Check DSL load and edit, route rendering, drag-to-DSL updates, invalid input, and sharing. No automated test suite exists.

## Agent skills

### Issue tracker

Specs and issues live in GitHub Issues. Use `gh` from this repo. See `docs/agents/issue-tracker.md`.

### Domain docs

This is a single-context repo. Read `GLOSSARY.md`, `docs/rules.md`, and relevant ADRs before work. See `docs/agents/domain.md`.

# Project guidance

- Goal: make touch-football plays clear to view and easy to share.
- App: `index.html` is the only app.
- A Playbook has one starting Formation and zero or more numbered Steps. The DSL is the source of truth.
- A Formation defines player positions, ball holder, possession, and touch count. Each Step has simultaneous RUNs, ordered PASSes, and one ending Event.
- Use stable six-on-six Role names and integer 0–100 field coordinates. X runs across; Y runs from the near end to the far end.
- The pitch shows static routes and simple Play/Pause/Reset movement through Steps. Dragging a route endpoint updates the DSL. Do not add beat capture or image-export controls unless requested.
- Share portable playbooks as text or self-contained links. Do not add server storage or accounts unless requested.
- Run `node --test tests/playbook-model.test.cjs` for DSL and event-state checks.
- For visual checks, use the user's existing local-file page. Check DSL load and edit, route rendering, drag-to-DSL updates, invalid input, and sharing.

## Agent skills

### Issue tracker

Specs and issues live in GitHub Issues. Use `gh` from this repo. See `docs/agents/issue-tracker.md`.

### Domain docs

This is a single-context repo. Read `GLOSSARY.md`, `docs/rules.md`, and relevant ADRs before work. See `docs/agents/domain.md`.

# Issue tracker: GitHub

Use GitHub Issues as the source of truth. Run issue operations with `gh` from the repo root.

- Create: `gh issue create --title "..." --body "..."`.
- Read: `gh issue view <number> --json number,title,body,labels,comments`.
- List: `gh issue list --state open` with relevant filters.
- Comment, label, or close with `gh issue comment`, `gh issue edit`, or `gh issue close`.
- Use GitHub sub-issues for implementation tasks when available. Otherwise, add `Part of #<parent>` to each task.
- When a skill says to publish a spec, create a GitHub issue.

PRs as a request surface: no.

# Dot Daily Instructions (ChatGPT Dot → Node AI Today)

Dot publishes through a **pull request**. GitHub Actions checks it, commits it, and deploys it:
`dot-submit.yml` (no permissions) runs on the PR and triggers `dot-publish.yml`, which runs
trusted code from `main`. Dot never runs Python or pushes to `main`.

## What the publish workflow accepts
- A pull request to `main` in **LilMnstr-XAK3P/ai-today** from a branch in the same repo (no forks).
- It must add **exactly one new file**: `docs/posts/YYYY-MM-DD.md`, where the date is **today's Pacific date**.
- There must be no other changes: no `index.json`, no edits to existing posts, no deletes.
- There must not already be a report for that date (one edition per Pacific day).
- The post must pass `tools/board.py add` (format, citations ↔ Sources, length).

If it passes, the workflow commits the post and the regenerated `docs/posts/index.json` to
`main`, deploys the site, and **closes the PR** with a ✅ comment and the live link.
If it fails, the workflow comments **❌ Not published** on the PR with the reason, and Lily gets
a GitHub issue. Dot should fix the file and **push a new commit to the same PR**. The checks run again.

## Prompt for Dot (schedule: every morning, ~07:00 Pacific)

```text
You are the daily editor of Node AI Today (https://lilmnstr-xak3p.github.io/ai-today/).
Repo: github.com/LilMnstr-XAK3P/ai-today. Use it only to open one pull request per day.

1. Today = today's date in Pacific time (YYYY-MM-DD). If the repo already has
   docs/posts/<today>.md, or an open PR titled "AI Today: <today>", stop and report "already done".
2. Read these files in the repo: AGENTS.md (section 2, steps 3–7: research, selection, the post
   template, citation rules), brain/sources/companies.md, brain/sources/youtubers.md, and the newest
   docs/posts/YYYY-MM-DD.md (yesterday, so you don't repeat stories).
3. Research the last 24 hours by opening the real pages. Write down publisher, title, URL, and date
   for every page you open. Never invent or guess a source, URL, date, number, or quote.
4. Write the report in exactly the AGENTS.md template: front matter (title, date, summary,
   author: "ChatGPT Dot (<model>)"), TL;DR, 5–10 stories, Quick hits, Sources, All items checked.
   - Every fact ends with [n]. Every [n] is in Sources. Every Sources entry is cited.
   - No links in the text, only in Sources and All items checked.
   - Sources lines look like: N. [Publisher — Title](https://url) · YYYY-MM-DD
   - 450–900 words before "## Sources".
5. Open a pull request to main:
   - branch: dot/<today>
   - exactly ONE new file: docs/posts/<today>.md. Do not touch any other file (not index.json).
   - title: "AI Today: <today>"
6. Wait about 3 minutes, then read the PR:
   - "✅ Published" and the PR is closed → done.
   - "❌ Not published" → fix exactly what the comment says, push a new commit to the SAME branch
     and PR, and check again. Try at most 3 times.
7. Report: status, PR link, live link, number of stories, sources checked and cited, and sources you couldn't access.
```

## Notes
- Dot needs a GitHub connection that can create a branch, add a file, and open a PR. That could be
  a GitHub connector, or Codex with this repo connected.
- The publish workflow only acts on PRs that touch `docs/posts/`. PRs for anything else don't trigger it.
- Antigravity (direct-push routine in `AGENTS.md`) and Dot can both be set up. The one-per-day
  check means whichever publishes first wins, and the other gets a "already published" rejection.

# Decisions Log

Newest first. Format: date · decision · why.

- **2026-12-09** · Pages deploy made retry-safe in `deploy.yml`: the package is named `github-pages-<run_attempt>` (a re-run never finds two packages), the deploy waits until the package is visible to the API, and the deploy step retries once in the same job. `dot-submit.yml` quoting fixed (" #" in a plain YAML scalar was read as a comment) · The first Dot edition (PR #3) passed its checks but failed to deploy: "Found 0 artifacts" on attempt 1 (upload/visibility race), "Found 2" on re-run (duplicate `github-pages` artifact in the same run).

- **2026-12-09** · Dedicated **Dot publish** channel (`.github/workflows/dot-publish.yml` + `tools/dot-intake.sh`): ChatGPT Dot opens a PR adding exactly one new `docs/posts/YYYY-MM-DD.md` for today's Pacific date. Anything else is rejected. The workflow runs `board.py has-post` (one edition per day) and `board.py add` (validate + regenerate index.json) using main's trusted code (PR → permission-less `dot-submit.yml` → `workflow_run` → `dot-publish.yml` from main; GitHub blocks `pull_request_target` on public repos by default, so we did not loosen that setting; PR content is read as data, never executed), commits only those two files, and deploys via `deploy.yml` (now also `workflow_call`). Failures in checks or deploy → PR comment + issue assigned to Lily. Daily publishes never overwrite posts or touch site, workflows, or settings · Owner's spec for an automated Dot pipeline.

- **2026-12-09** · Guardrails for Antigravity: detailed `AGENTS.md` (allowed/forbidden actions, exact commands, error→fix table, git trouble, stop conditions), `.agent/rules` + `.agent/workflows/daily-post.md`; `board.py add` refuses if anything outside `docs/posts/` changed; CI `board.py guard` blocks deploy if a posting commit (titled "AI Today:" or touching a daily report) edits anything outside `docs/posts/`, deletes or renames files, or alters areas or SYSOP.NEWS · Owner: Antigravity must post correctly without breaking the site.

- **2026-12-09** · **Antigravity** does the daily news gathering and posting, following `AGENTS.md`. Posts go through `tools/board.py` (source-rule checker + registers the post in index.json). GitHub Pages now deploys via the Actions workflow `deploy.yml`, which re-runs the checker, so a bad post never goes live. `watchdog.yml` opens a GitHub issue if no report is posted by 10:30 Pacific · Owner chose Antigravity as the daily agent; the checks make "posted every day, correctly" verifiable instead of trusted.

- **2026-12-09** · Site gets a second **Light / accessible view** (toggle at top of every screen, `V` key, or `?view=light`); BBS stays the default. Light view: WCAG 2.1 AA target (all text ≥7:1), system font in rem, no CRT/blink/ASCII art, 44px touch targets, visible focus, single-key shortcuts off (WCAG 2.1.4). Both views: skip link, real links in message lists, focus moves to the page heading on navigation · Owner needs an ADA-friendly light option while keeping the BBS style primary.

- **2026-12-09** · Website is **"Node AI Today"**, styled as an old FidoNet BBS; plain static HTML/CSS/JS in `/docs` (replaces the earlier Astro plan), hosted on GitHub Pages from repo `ai-today` · Owner's request for the BBS style; no build step keeps the pipeline's publish step trivial (write .md + add a JSON entry).
- **2026-12-09** · Bake-off, first round: Claude Opus scored best among the owner's subscribed agents; Antigravity still running · Owner's manual test with the agent test prompt.

- **2026-12-09** · One standard, copy-paste agent test prompt (`brain/prompts/agent-test-prompt.md`) used unchanged for every Track B agent · Fair comparison across agents; it enforces the same source rules as the pipeline.

- **2026-12-09** · Run a bake-off before launch: Track A compares models, Track B compares agent approaches (fixed pipeline, autonomous, hybrid, outside agents); anonymized scoring over 3 days · Owner's request; public benchmarks don't measure this task. The current model pick (Haiku + Opus) is provisional until then.

- **2026-12-09** · Every post ends with a full `## Sources` list plus a collapsed list of all scanned items. The AI cites item IDs only; the script renders links and the Sources list; `check.py` blocks publishing if any used source is missing or any link wasn't collected · Owner's request: links must match the sources AND every source must be listed.

- **2026-12-09** · Project knowledge is kept as `.md` files in `brain/` · Owner's request; gives every agent one source of truth.
- **2026-12-09** · Report length: 2–3 minute read, TL;DR + 5–10 stories · Owner agreed.
- **2026-12-09** · Two-model pipeline: Haiku 5.5 triage + Opus 5.5 writer · ~$12/month vs ~$75 for Opus-only; judgment is concentrated in the single write step.
- **2026-12-09** · Publish as a webpage on GitHub (GitHub Pages) · Owner's choice; owner has a GitHub account.
- **2026-12-09** · Scripts collect, AI only reads and writes · Cheaper, deterministic, prevents invented sources.
- **2026-12-09** · Starter YouTuber list proposed (Theo + 17 recommendations) · Owner asked for recommendations; pending review.

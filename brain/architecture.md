# Architecture

```
GitHub Actions cron (daily, ~06:00 local)
  │
  ├─ 1. COLLECT  (plain Python, no AI)
  │     • Company RSS / changelog pages → items from last 24h
  │     • YouTube channel RSS feeds → new videos from last 24h → fetch transcripts
  │     • Save raw items to data/raw/YYYY-MM-DD.json
  │
  ├─ 2. TRIAGE   (cheap model, one call per item)
  │     • Is this real AI news? Score 0–10 importance
  │     • 3–5 sentence summary + key facts + topic tags
  │     • Save to data/triaged/YYYY-MM-DD.json
  │
  ├─ 3. CLUSTER & WRITE  (strong model, one call)
  │     • Group items about the same story
  │     • Pick top 5–10 stories, write the report per editorial-guidelines.md
  │     • AI cites items by ID only (e.g. [#12]); it never writes URLs
  │     • Script replaces IDs with real links and generates the ## Sources
  │       section + "All items scanned" list from the collected data
  │     • Save to docs/posts/YYYY-MM-DD.md and add an entry to docs/posts/index.json (area AI.TODAY)
  │
  ├─ 4. CHECK    (script — post is NOT published if any check fails)
  │     • Every link in the post exists in the collected items (no invented sources)
  │     • Every item ID the AI used appears in ## Sources (no missing sources)
  │     • Every link in the body also appears in ## Sources
  │     • Every story has at least one source; official-tier claims cite an official item
  │     • Item count in "All items scanned" = number of items collected today
  │     • Length within limits, front-matter valid
  │
  └─ 5. PUBLISH  (git commit → GitHub Pages rebuilds)
```

## Planned repo layout
```
/brain/            ← project knowledge (this folder)
/pipeline/         ← Python: collect.py, triage.py, write.py, check.py
/config/           ← sources.yaml (generated from brain/sources/*.md)
/data/             ← raw + triaged JSON per day (kept for history / re-runs)
/docs/             ← the website "Node AI Today" (GitHub Pages serves this folder)
    index.html, assets/   ← FidoNet BBS-style front end (plain HTML/CSS/JS, no build step)
    posts/index.json      ← message base: areas + list of posts
    posts/*.md            ← one Markdown file per post
    pages/*.md            ← info, sources, help bulletins
/.github/workflows ← daily.yml
```

## Current operation (2026-12-09): Antigravity posts daily
Until our own pipeline (below) is built, **Antigravity** runs the daily routine in `AGENTS.md`:
research → write `docs/posts/YYYY-MM-DD.md` → `python3 tools/board.py add` (must print `[OK]`) → git push.

Safety net:
| Piece | What it does |
|---|---|
| `tools/board.py` | Validates a post (citations ↔ Sources both ways, no stray links, format, length) and registers it in `index.json` |
| `.github/workflows/deploy.yml` | On every push: `board.py guard` (posting commits may only add/edit `docs/posts/`), then `board.py check`; deploys `docs/` to Pages **only if both pass** |
| `dot-submit.yml` → `dot-publish.yml` + `tools/dot-intake.sh` | **Dot channel:** PR adding one new `docs/posts/<today>.md` → intake checks → `board.py has-post` + `add` → commit post + index to main → deploy via `deploy.yml` → close PR. Failure → PR comment + issue assigned to Lily. See `brain/prompts/dot-daily.md` |
| `.agent/rules`, `.agent/workflows` | Antigravity-specific always-on rules + `/daily-post` workflow (both defer to `AGENTS.md`) |
| `.github/workflows/watchdog.yml` | 10:30 Pacific daily: no report today → opens a `missed-post` issue (emails the owner); auto-closes it once the post appears |

## Tech choices
| Layer | Choice | Why |
|---|---|---|
| Language | Python | Best libraries for RSS (`feedparser`) and YouTube transcripts |
| AI | Claude API (see [models-and-costs.md](models-and-costs.md)) | |
| Scheduler | GitHub Actions cron | Free, runs in the cloud, no Mac needed |
| Site | **Node AI Today**: FidoNet BBS-style static site in `/docs`, served by GitHub Pages | No build step; the pipeline only has to write a Markdown file + one JSON entry. Two views: BBS (default) and Light / accessible (WCAG 2.1 AA) |
| Repo | github.com/LilMnstr-XAK3P/ai-today | |
| Secrets | `ANTHROPIC_API_KEY` in GitHub repo secrets | |

## Known risks
- **YouTube transcripts** can be blocked from cloud IPs. Fallback: video title + description only, or the official YouTube Data API captions.
- **Sites without RSS** (e.g. some company news pages) need a small HTML scraper; these break when sites redesign.
- **Timezone**: "last 24h" is computed in UTC; the post date uses local time.

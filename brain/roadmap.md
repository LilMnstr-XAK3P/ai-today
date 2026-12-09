# Roadmap

## Phase 0: Brain ✅
- [x] Project brain in `brain/`

## Phase 1: Working pipeline, run manually
- [ ] Owner approves the YouTuber + company lists
- [ ] Verify feeds and channel IDs, generate `config/sources.yaml`
- [ ] `collect.py`: RSS + YouTube transcripts
- [ ] `triage.py`: Haiku 5.5, structured output
- [ ] `write.py`: Opus 5.5 → Markdown post; replaces `[#ID]` citations with links and generates `## Sources` + "All items scanned"
- [ ] `check.py`: two-way source check (no invented links, no missing sources), format validation; blocks publish on failure
- [ ] First real report reviewed by the owner

## Phase 1.5: Bake-off (see [evaluation.md](evaluation.md))
- [ ] Track A: compare model setups on the same frozen day of data
- [ ] Track B: compare agent approaches (fixed pipeline vs autonomous vs hybrid vs outside agents)
- [ ] Score anonymized reports on 3 different days
- [ ] Pick the winner, log it in decisions-log.md, update models-and-costs.md

## Phase 2: Website — "Node AI Today" BBS
- [x] FidoNet BBS-style site in `/docs`: dial-up intro, main menu, message areas, FidoNet message reader, archive, sources, info, help, CRT toggle, keyboard + touch
- [x] Deploy to GitHub Pages (github.com/LilMnstr-XAK3P/ai-today)
- [x] Light / accessible view toggle (WCAG 2.1 AA target)
- [ ] Accessibility audit with a real screen reader (VoiceOver) + axe
- [ ] Post the first real report (from the Opus test run, once it passes the source rules)
- [ ] RSS feed for the AI.TODAY area

## Phase 2.5: Daily posting by Antigravity
- [x] `AGENTS.md` daily routine + `brain/prompts/antigravity-daily.md`
- [x] `tools/board.py` checker/publisher
- [x] Deploy via Actions with checks; missed-post watchdog
- [ ] Owner sets up Antigravity to run the routine every morning
- [ ] First Antigravity post goes live and passes checks

## Phase 2.6: Dot publishing channel
- [x] `dot-publish.yml` + `tools/dot-intake.sh`; deploy via `deploy.yml` (workflow_call)
- [x] Instructions + prompt: `brain/prompts/dot-daily.md`
- [ ] Owner connects Dot to GitHub (connector or Codex) and schedules the prompt
- [ ] First Dot PR published end-to-end

## Phase 3: Automation
- [ ] GitHub Actions daily cron
- [ ] API key in repo secrets
- [ ] Failure alert (GitHub issue or email if a run fails)

## Later ideas
- Weekly "best of" digest
- Email newsletter version
- Tag pages (per company / per topic)
- Hacker News as a "what people discuss" source

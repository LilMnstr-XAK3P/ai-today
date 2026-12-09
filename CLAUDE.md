# AI Updates — Project Entry Point

A daily AI-news blog written 100% by AI. Every morning, agents scan what big AI companies released
and what AI YouTubers are discussing, then publish one short, comprehensive report:
**"What's new in the AI world today."**

## Read the brain first
All project knowledge lives in [`brain/`](brain/). Before doing any work, read:

| File | What it holds |
|---|---|
| [brain/00-overview.md](brain/00-overview.md) | Vision, audience, what "done" looks like |
| [brain/architecture.md](brain/architecture.md) | Pipeline: collect → filter → write → publish |
| [brain/editorial-guidelines.md](brain/editorial-guidelines.md) | Report format, tone, trust rules |
| [brain/models-and-costs.md](brain/models-and-costs.md) | Which AI model does which job, and the budget |
| [brain/sources/companies.md](brain/sources/companies.md) | Official company sources to scan |
| [brain/sources/youtubers.md](brain/sources/youtubers.md) | YouTube creators to scan |
| [AGENTS.md](AGENTS.md) | Daily posting routine (Antigravity follows this) |
| [tools/board.py](tools/board.py) | Post checker + publisher |
| [brain/prompts/dot-daily.md](brain/prompts/dot-daily.md) | ChatGPT Dot publishing channel (PR → checks → publish) |
| [brain/prompts/](brain/prompts/) | The prompts the agents use |
| [brain/evaluation.md](brain/evaluation.md) | Bake-off plan comparing models and agents |
| [brain/decisions-log.md](brain/decisions-log.md) | Every decision made, with date and reason |
| [brain/roadmap.md](brain/roadmap.md) | What's built, what's next |

## Rules for any agent working here
1. **The brain is the source of truth.** If you change how something works, update the matching brain file in the same change.
2. **Log decisions.** Any new choice (tool, source, format) gets a dated line in `brain/decisions-log.md`.
3. **Never invent sources.** Every claim in a published report must link to a collected item.
4. **Keep it short.** Reports are a 2–3 minute read.

# Models & Costs

Prices from Anthropic's model table, cached 2026-11-03. Re-check before relying on them.

## Recommendation: two-model pipeline
| Job | Model | Why |
|---|---|---|
| **Triage** (read each item, summarize, score) | **Claude Haiku 5.5** (`claude-haiku-5-5`) | Bulk reading of long transcripts. Summarizing is simple, and at $0.10 / $0.50 per 1M tokens it's ~40× cheaper than Opus |
| **Write** (cluster stories, write the report) | **Claude Opus 5.5** (`claude-opus-5-5`), effort `high` | One call a day. Judgment matters most here: what's important, deduping, separating fact from opinion, writing well |

## Estimated daily cost
| Step | Volume | Cost |
|---|---|---|
| Triage | ~60 items × ~10K tokens in, ~500 out | ~$0.08 |
| Write | ~40K tokens in, ~5K out (plus thinking) | ~$0.30 |
| **Total** | | **~$0.40/day ≈ $12/month** |

The alternative, Opus for everything, would be about $2.50/day (~$75/month), because transcripts are long.

## Cost levers if needed
- **Batch API** for triage: 50% off, results within hours. Fine if the job starts early enough.
- **Prompt caching** on the shared system prompt.
- Skip transcripts for videos under X minutes or from low-signal channels.

## Settings notes
- Opus 5.5 defaults to effort `medium`; set it explicitly to `high` for the write step.
- Haiku 5.5 runs at `low` effort for triage.
- Don't send `temperature` (rejected on current models).
- Use structured outputs (`output_config.format`) for triage JSON.
- Opus 5.5: enable server-side refusal `fallbacks: "default"` so the daily post doesn't fail silently.

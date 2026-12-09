# Editorial Guidelines

## Post format
```markdown
---
title: "AI Today — <Month D, YYYY>"
date: YYYY-MM-DD
summary: "<one sentence>"
tags: [...]
---

> 🤖 Written entirely by AI from N sources. [How this works](/about)

## TL;DR
- 3–5 bullets, one line each, most important first

## <Story headline>
**What happened:** 1–2 sentences. [Official source](url)
**Why it matters:** 1–2 sentences.
**What creators are saying:** optional, 1–2 sentences. Covered by [Theo](url), [AI Explained](url)

... 5–10 stories ...

## Quick hits
- One-liners for smaller items, each with a link

## Sources
### Official
1. [OpenAI — <post title>](url) · <date>
### Creators
2. [Theo — <video title>](url) · <date>
...

<details><summary>All N items scanned today</summary>
Every collected item, including ones not used in the post.
</details>
```

## Source rules (enforced by `check.py`)
- **Every item used in the post appears in `## Sources`.** No exceptions: this includes stories, "covered by" credits, and Quick hits.
- **Every link in the post body appears in `## Sources`**, and every Sources entry is a collected item. Nothing outside the collected data.
- **The Sources section is built by the script, not written by the AI.** The AI returns which item IDs it used for each story; `write.py` renders the links and the Sources list from the collected data. This means the AI can't leave a source out, misspell a URL, or invent one.
- **All scanned items** (including unused ones) go in the collapsed list, for full transparency.

## Length
- Target: **2–3 minute read** (~500–800 words).
- Hard cap: 10 main stories. The rest goes to Quick hits or gets cut.

## Trust tiers
| Tier | Source | How to write it |
|---|---|---|
| 1. Fact | Official company post, docs, changelog | State plainly |
| 2. Reported | Multiple creators independently report it, no official post | "Reportedly…" / "Several creators report…" |
| 3. Opinion / rumor | One creator's take or speculation | "Theo argues…" / "Rumor:" — never as fact |

## Ranking (what goes first)
1. New model releases or major model updates
2. New products/features from big labs
3. Pricing, policy, safety, or legal news with broad impact
4. Research with practical consequences
5. Creator discussions / hot takes, only if widely discussed

## Tone
Clear, neutral, no hype words ("game-changer", "insane", "revolutionary"). Write for a smart
non-specialist. Explain jargon in a few words the first time.

## Never
- Invent facts, numbers, quotes, or links
- Present opinion as fact
- Cover the same story twice in one post
- Repeat yesterday's story unless there's genuinely new information (then say "Update:")

# Evaluation: Models & Agents Bake-off

Goal: pick the setup that writes the best daily report, based on evidence rather than public
leaderboards (none of them measure this job). Run once before launch, then again whenever a major
new model or agent comes out.

## What we compare

### Track A: Models (same pipeline, same collected data)
Identical input: one day's `data/raw/` file. Only the models change.

| ID | Read/triage | Write | Est. cost/month |
|---|---|---|---|
| A1 | Haiku 5.5 | Opus 5.5 (effort high) | ~$12 (current pick) |
| A2 | Opus 5.5 | Opus 5.5 | ~$75 (quality ceiling) |
| A3 | Sonnet 5.5 | Sonnet 5.5 | ~$40 |
| A4 | Another company's model (GPT / Gemini), same prompts | | TBD |

### Track B: Agents (different ways of doing the whole job)
Each agent gets the same brief and the same source lists: the copy-paste prompt in
[prompts/agent-test-prompt.md](prompts/agent-test-prompt.md), used unchanged. They differ in how much they decide for themselves.

| ID | Approach | What it tests |
|---|---|---|
| B1 | **Our fixed pipeline** (winner of Track A) | Baseline: script collects, AI only reads and writes |
| B2 | **Autonomous Claude agent** with web search/fetch (Claude Managed Agents or Claude Code) | Does letting the agent browse on its own find stories the feeds miss? |
| B3 | **Hybrid**: our collected data + agent may search for extra context | Best of both? |
| B4 | **Other companies' research agents** (e.g. OpenAI / Google deep-research modes) | Is any outside agent clearly better? |

Agents in Track B gather their own sources, so their output must still pass the same source
rules: every claim linked, every source listed. If an agent can't produce a verifiable source
list, it fails the "Accuracy" score automatically.

## How we score (same for every entry)
Reports are anonymized (labeled X, Y, Z…) before review so nobody knows which setup wrote which.

| Criterion | How it's measured | Weight |
|---|---|---|
| **Accuracy** | Every claim checked against its source (script for links + owner/second model spot-check of facts) | 30% |
| **Coverage** | Against a "gold list": the union of all real stories found by any entry that day, confirmed by the owner. How many did this entry miss? | 25% |
| **Source completeness** | Passes `check.py`: every used source listed, no invented links | 15% (pass/fail gate) |
| **Dedupe & ranking** | Same story merged once; most important stories first | 10% |
| **Fact vs. opinion labels** | Opinion and rumor clearly marked | 10% |
| **Readability** | Owner's gut check: would you read this every morning? | 10% |

Also recorded (not scored, but used to decide ties): **cost per report**, **run time**, **reliability** (did it fail or need a retry?).

## Protocol
1. Collect one day's data once; freeze it.
2. Run every Track A entry on the frozen data. Run Track B entries the same morning.
3. Build the gold story list from all entries; the owner confirms which stories are real and important.
4. Anonymize, score, and record the results in `eval/results/YYYY-MM-DD.md`.
5. Repeat on **3 different days** (one should be a big-news day) before deciding. One day is too noisy.
6. Log the winner and why in `decisions-log.md`.

## Prerequisites
- Claude API access (all Claude entries)
- API keys for any outside providers in A4 / B4. Optional: skip them if not wanted.

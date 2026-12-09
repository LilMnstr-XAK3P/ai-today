# Overview

## Vision
A public webpage, hosted on GitHub, that publishes **one AI-written report every morning** about
what changed in AI in the last 24 hours. No human writing. Humans only curate the source lists.

## Who it's for
People who want to stay current on AI in ~3 minutes a day without watching hours of YouTube or
reading ten company blogs.

## Inputs
1. **Big AI companies**: official blogs, changelogs, release notes ([sources/companies.md](sources/companies.md))
2. **AI YouTubers**: new videos + their transcripts ([sources/youtubers.md](sources/youtubers.md))

## Output
One Markdown post per day → rendered on a static website on GitHub Pages.
Each post has a TL;DR, 5–10 stories, and links to every source. See [editorial-guidelines.md](editorial-guidelines.md).

## Principles
- **Facts vs. commentary.** Official announcements are facts; YouTuber takes are labeled commentary.
- **Dedupe hard.** Ten videos about one launch = one story, with "covered by" credits.
- **Transparent.** Every post says it was written by AI and shows its sources.
- **Cheap and boring to run.** Scripts collect, AI only reads and writes.

## Definition of done (v1)
- [ ] Runs automatically every morning without anyone touching it
- [ ] Publishes a readable post to the GitHub Pages site
- [ ] Every story links to its sources
- [ ] Costs under ~$15/month

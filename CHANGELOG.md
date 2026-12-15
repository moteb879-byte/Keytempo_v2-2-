# Changelog

## 3.0.0 · 2026-12-15 · Final local verification

- Verified all 14 Playwright Chromium tests on the first attempt. All three Lighthouse routes scored 100 in each category.
- Verified the distribution digest against the desktop run and recorded the results in docs/lighthouse-final.json. The tested application files are unchanged.

## 3.0.0 · 2026-12-15 · Stable trainer and isolated preview

- Generated the initial title, level, count and prompt from the same passage. Reused its word nodes and reserved all five keyboard rows before setup.
- Deferred timer ticks and language formatters until needed. Kept both language libraries intact.
- Bound the server to the project's own dist directory. Verified pages against local files, isolated Playwright workers on ephemeral ports and checked Lighthouse's final URL and title.
- Recorded the second local Lighthouse audit (93/100/100/100 on the home page). Future local reports compare against this run.

## 3.0.0 · 2026-12-15 · Startup and audit fixes

- Embedded the default prompts from the bilingual source files. Load the full catalog and settings code when needed.
- Reused the keyboard across restarts, deferred error spans and speech setup, and used CSS to anchor the resting caret without synchronous geometry reads.
- Routed pasted input to a private custom practice draft without scoring it. Preserved ordinary typing, corrections and composition.
- Reduced distributed JS and CSS whitespace and added negotiated gzip to the local server.
- Added UTF-8 BOM to PowerShell Markdown reports and included the five Lighthouse metrics and baseline comparison. Kept the 95-point threshold on each page and category.

## 3.0.0 · 2026-12-14 · Local development

- Retained the existing typing engine, physical key map, history keys, appearance settings, timer modes, hand drills, burst training, metronome and pacing aids.
- Moved 72 existing texts into language-specific JSON and added 300 new passages per language, ten categories, four levels, search, preview and filtered rotation.
- Added optional goals, next-level practice, cumulative key drills, a daily challenge shortcut, downloadable PNG results and validated JSON migration. History now retains up to 100 attempts.
- Restored random words and corrected early spaces, relaxed hamza scoring, pending Arabic input and single-event bests. Incremental appends reuse scored records. Edits fall back to full reconciliation.
- Refined typography, mobile controls, keyboard contrast, error feedback, dialog layout and keyboard focus across three themes.
- Limited dictation to voices reported as local on built-in material. Excluded custom and targeted character errors from new history and exports.
- Added 32 bilingual static pages, eight educational articles, crawlable navigation, metadata, sitemap, robots, manifest, icons and social artwork.
- Added disabled article-only ad templates, domain migration and Search Console guidance, unit and browser tests, and a repeatable performance comparison.
- Reviewed 344 Arabic and 328 English passages, revised 84 records and verified every preview against its training text in WebKit.
- Added passage progress, timed entry links, keyboard skip links, a shared reading layout, bilingual 404 page, sample cards, article navigation and clearer library counts.
- Preserved unreadable history, prevented duplicate test slot loads, added teardown on consent withdrawal and matched local security headers to static host rules.
- Added production origin and output checks, a local PowerShell runner, axe checks, viewport and passage verification, review screenshots and a 90-day organic search plan.

- Added a Windows runner that locates the matching Chromium Shell, checks preview reachability, and saves independent Playwright and Lighthouse logs, JSON and HTML per run.
- Added a loopback port fallback and reproducible diversity statistics across both language libraries.

See [READINESS.md](READINESS.md) for release blockers and evidence.

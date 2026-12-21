# Daily AI journal

The “每日 AI 博客更新” automation publishes at 20:00 Singapore / Beijing time (UTC+8). The same task checks again at 22:00 and 08:00. The owner authorizes automatic research, writing, archive repairs, GitHub pushes and Netlify publication. Keep unrelated local work, the résumé, portrait and biography untouched.

## Find every due date

1. Check the worktree and sync safely with `origin/main`. Read the archive in `site/journal.json` before choosing stories.
2. Run `npm run journal:audit` and `npm run journal:status` every time. The calendar starts on 2026-09-29. Before 20:00 local time the last due edition is yesterday. At 20:00 today becomes due. If the evening trigger arrives a few minutes early, wait and check again at 20:00. The morning check ends after handling previous days.
3. Check `missing` from oldest to newest, including today when due. Review `errors`, `mapOnly` and `repeatedSources`. Check titles and events for duplicate coverage even if URLs differ. A reused reference deserves review for a genuinely new development.
4. Append one entry per missing date. Use `YYYY-MM-DD-ai-briefing` for new slugs. Preserve all existing dates, permanent slugs and copy. Repair an existing entry in place. Never prune the archive or make a second edition for the same date.

## Resume interrupted work

The status check compares the working copy with a fresh copy of `origin/main` and the Netlify archive. It also checks the homepage, archive links, sitemap and latest article. A scheduler timestamp alone cannot establish publication.

- When `current` is true and the audit has no outstanding repairs, finish without editing or pushing.
- Resolve `errors`, `sync` and `review` first. Preserve local edits. If fetching GitHub or the website fails, retry the check before deciding which dates are absent.
- For `resume`, inspect the existing local draft or unpushed commit and finish its checks. For `deployment`, check the previous push and Netlify. Recover a live-only article from its original version.
- Only `write` lists dates eligible for new research. Recheck main before committing. After a push conflict, fetch again, keep any edition already published by another run and retry only outstanding work.
- After publication run `npm run journal:status -- --strict`. A nonzero exit means some work remains. The read-only GitHub workflow checks main and the public site independently at 20:40, 22:40 and 08:40 Singapore time. A failed check lists outstanding work in the Actions log. Only the original automation writes articles.

## Research and write

Read primary announcements, papers or original repositories. Verify release and event dates. For the current edition, select three to five useful AI or machine learning developments from the past 24 hours. Use fewer stories when appropriate or clearly date a review of the preceding week.

For each missed day, research its own local calendar day from midnight to the following midnight, excluding the endpoint. Convert known timestamps to UTC+8. Do not invent a time when only a date is available. Use only verified news from that day. Keep its date in the slug and record the original date, timezone and “Backfilled on YYYY-MM-DD” with the actual publication date in `scope`.

Aim for 600–1,000 words in English. Give a short introduction, what changed, why it matters, a use case and limitations, direct source links and a closing observation. Attribute vendor claims, separate analysis from facts and label the edition as an AI-assisted news digest. Avoid invented tests, employer details and confidential material.

## Pictures and practical examples

- Every new edition and backfill needs at least one relevant, verified source image and one actionable example. If reliable news or an authorized picture is unavailable after checking alternatives, leave that date pending, report why and retry next run. Continue with the other dates.
- Inspect original publisher artwork, product screenshots, source figures or licensed photos. Confirm permission and follow reuse terms. Provide attribution and a link to the original. Do not use generated images, decorative homemade covers, unrelated pictures or duplicate artwork.
- Use `post.cover` or `item.image`. Include `src` (HTTPS), `alt`, `caption`, `credit`, `source` (original page), `width` and `height`. Include `license` and `licenseUrl` together when available. Check browser decoding, dimensions and legibility. The archive automatically uses the cover or first story image. Keep the cover out of the story images.
- Give at least one story a nonempty `item.example`. Include a concrete scenario, input or action and a checkable result or decision criterion. State assumptions. Readers can expand each example. Add more where useful.
- An optional `post.visual` provides a labelled editorial reading map with `focus` and one `branches` entry per story, each with `label` and `detail`. Preserve older maps. Only legacy editions through 2026-12-19 may use a map alone for their visual. Audit older pictures for breakage and add relevant authorized images to older editions when available.

## Validate and publish

Recheck the remote and the dates before committing to avoid concurrent duplicate work. Run `npm run journal:audit`, `npm run build` and `npm test`. Use `npm run journal:audit -- --strict` to require a complete calendar. The standard audit lists gaps without blocking other verified dates. The build rejects malformed or duplicate dates and slugs, missing required visuals and missing examples.

The builder generates article pages, the index from `site/ai.html`, search data, the homepage's latest entry and the sitemap. Keep generated files out of manual edits. Check original links, pictures, example expansion, mobile layout and discovery on every changed page.

Commit only relevant files and push to `origin/main` without force. Wait for GitHub checks, then verify the actual Netlify pages and navigation. Retry while deployment propagates. Report verified titles, live links, commit, backfill dates and any pending dates or deployment issues.

# AGENTS.md — working on Reading Buddy

Read `README.md` first. This file is the short contributor contract.

## Ground rules

- **No secrets in frontend files.** `config.js`, `app.js`, `index.html` and everything under `dist/` are public. Keys belong in `backend/.dev.vars` locally or `wrangler secret put` in Cloudflare. Never commit `.dev.vars`.
- **Static-first.** `content/stories.json` and `content/book-notes.json` are the offline source of truth. The backend is only called for a new AI story or a page range not covered by bundled notes.
- **Honest page notes.** Only seed notes that were checked against a specific edition. A section is used only when `section.from >= pageFrom && section.to <= pageTo`. Otherwise fall back to backend lookup and then the retell option. Never invent page events or silently widen a range.
- **Hallmark Hum rules.** Keep colours and fonts on `:root` tokens only (`tokens.css`). No emoji icons, no middle-dot (`·`) meta strings in UI copy or content. Keep visible `:focus-visible` rings, a `prefers-reduced-motion` fallback for every animation, no cards inside cards, and the Buddy gate-80 waiver comment at the top of `styles.css`.

## Contracts to keep in sync

If you change one of these, update the others and run the tests:

1. **DOM ids** used by `app.js` (`el = { ... }`) must exist in `index.html`.
2. **Storage schema** `readingBuddy.v1` and draft `readingBuddy.draft.v1`. Session `kind` is `retell` (legacy sessions without `kind` migrate to this), `story` or `book`. `sanitizeSession` is the single gate for loaded data; it must recompute derived scores/points rather than trusting stored values.
3. **Scoring**: quiz `score = correct * 3 + 1`; points `10 + credit + score * 5 + bonus`, `bonus = 5` only for 3/3; `credit` is 5 for a story, page count for an own book, pages for retell. Keep `finishQuiz`, `sanitizeSession`, `renderDone` and `celebrationSpeech` aligned.
4. **API** shape and `/api/*` paths: `GET /api/health`, `POST /api/story`, `POST /api/questions` (see README). The frontend `requestJson` expects `{ ok: true, found, data | reason/message }` or `{ ok: false, error: { code, message } }`.
5. **Service worker** `APP_SHELL` in `sw.js` must list every offline asset, including `config.js` and both content JSON files. Bump `CACHE_VERSION` whenever a shipped static file changes. Never cache `/api/*`.
6. **Bundle boundary**: `scripts/build-cloudflare.mjs` copies only the public allow-list into `dist/`. Do not add backend, scripts or dotfiles.

## Content file rules

- `content/stories.json`: `version: 1`, `levels` with `easy`/`growing`/`stretch`, at least 3 stories per level. Word counts must match the tokenizer used by `scripts/validate-content.mjs`: Easy 80–155, Just right 140–270, Stretch 230–390. Every story has exactly 3 questions, 3 distinct options, one `answer` index (0–2), and a `hint`.
- `content/book-notes.json`: `version: 1`, `notes[]` with `id`, `title`, `author`, `aliases` (include the title), `edition`, and ordered non-overlapping `sections[]`. Each section has `from`, `to`, `label`, `sourceNote` and 3 questions. Record the edition in `edition` and in `sourceNote` whenever you add a book.
- Run `npm run validate:content` after any edit. It also checks for middle-dot separators and duplicate ids/prompts.

## Backend / AI

- `backend/worker.js` runs unchanged on Cloudflare Workers and in the local Node server, so avoid Node-only APIs. Keep the `SEARCH_FN` / `LLM_FN` injection points for tests.
- `POST /api/story` retries once if the model returns a bad word count or malformed JSON; failures return a child-friendly JSON error. Do not leak provider messages or keys to the client.
- `POST /api/questions` must return `found: false` with `reason: "not-verified"` when the model is unsure about the edition/page mapping, and `no-research` when search returns nothing useful. Only return URLs that came from search results.
- Rate limiting is best-effort in memory per isolate (40 requests per 10 minutes per IP). Keep it enabled in production; `backend/server.mjs` sets `DISABLE_RATE_LIMIT=1` locally.

## Local workflow

```sh
npm test                              # content + API contract tests
npm start                             # http://127.0.0.1:4173 (reads backend/.dev.vars)
npm run build:cloudflare              # rebuild dist/
npx wrangler dev                      # optional: preview Worker + assets locally
npm run deploy                        # validate, build, wrangler deploy
```

Before shipping a UI change:

1. `node --check app.js` and `node --check backend/worker.js`.
2. `npm test`.
3. Run the browser flow + overflow suites if you touched `index.html`, `app.js` or `styles.css` (they are kept outside the repo; see README).
4. `HALLMARK_PUPPETEER=/Users/dwayneprimeau/.local/lib/node_modules node ~/.agents/skills/hallmark/scripts/sloplint.mjs index.html --genre playful --scope app --render` and fix every FAIL.

## Deployment notes

- Production is one Cloudflare Worker with Static Assets: `wrangler.toml` has `main = "backend/worker.js"`, `[assets] directory = "./dist"`, `run_worker_first = ["/api/*"]`, and the custom domain `reading.humangood.ai`. The Worker also answers on its `workers.dev` address.
- Cloudflare redirects `/index.html` to `/`. Never cache or serve `index.html` from the service worker: `APP_DOCUMENT = './'` is the cached shell document, otherwise offline reloads fail with a redirected response.
- Required secret: `GROQ_API_KEY`. Optional: `BRAVE_SEARCH_API_KEY` or `TAVILY_API_KEY` for dependable cloud web lookup.
- When a custom domain is attached, update `ALLOWED_ORIGINS` to that HTTPS origin and redeploy.
- After deploying, bump `CACHE_VERSION` in `sw.js` for every static change so installed PWAs pick up the new shell.

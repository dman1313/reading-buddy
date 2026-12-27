# Reading Buddy

An iPad-friendly reading companion and installable PWA. A child can read a story on Buddy’s shelf, read their own real book, answer three questions, get a score out of 10 and collect points. Telling Buddy about a real book in their own words is still there as a second path.

**Live:** https://reading.humangood.ai (also https://reading-buddy.dwayneprimeau.workers.dev).

Buddy is the yellow cut-paper book friend (Hallmark **Hum** theme, `playful` genre, app-screen scope). No ads, no child analytics. Each child signs up with a name, username and 4–6 digit PIN; reading progress and minutes are stored per account in Cloudflare D1, and the app stays locked until someone logs in.

## What is in the app

- **Reading-cycle graphics** follow before, during and after reading. The home screen shows the three-step reading cycle with original SVG art and the strategies used at each step. Every shelf story has its own cover art, the reading passage repeats that art in a “During reading” banner, and the Talk panel has a seven-key progress track that marks each strategy as Worked on, Now or Next and lets the child jump between keys without losing what they typed.
- **7 Keys video** is a 1 min 36 s narrated, captioned explainer of all seven strategies, opened from “Watch the 7 Keys video” on the home screen. It plays in a dialog (pauses on close) and ships with burned-in captions, a poster image and an SRT caption file. The MP4 is streamed from jsDelivr (pinned to a commit of this public repo) because iPad Safari needs HTTP Range responses and Cloudflare Workers Static Assets returns the whole file; the poster is precached, the MP4 is not.
- **Read something here** opens a shelf of nine original stories across Easy, Just right and Stretch, three at each level, each with three questions. Stories can also be read aloud with Read to me.
- **Ask Buddy for a new story** asks the backend for a fresh story and three questions at the chosen level and topic.
- **I read my own book** takes a title, optional author and a page range. Buddy first checks bundled page notes for the exact range. If the range is not covered it asks the backend to check the web. If the pages cannot be verified Buddy says so honestly and offers comprehension questions first, then the child writes or tells what happened.
- **Tell Buddy instead** is the original retell flow: dictate or type the retelling, hear “Well done!”, get a story score and points. The retell screen also has tappable sentence starters (This book is about, First, Then, After that, At the end, My favorite part was) that insert into the answer box. Answers given to the 7 Keys questions before retelling are kept with that reading session and appear in the child’s reading log.
- **Questions and reread** asks three questions by tap or voice. Getting one or fewer right prompts the child to read the story again instead of celebrating; the attempt is still logged.
- **Minutes, pages and certificate** asks how long the child read and which pages (for an own book or retell), prefilled from the session. Saving updates the individual’s account total; 60 total minutes unlocks a printable “Congratulations, you’ve read 60 minutes” certificate.
- **Talk about your reading** offers open-ended prompts based on the seven keys of comprehension from Susan Zimmermann and Chryse Hutchins (*7 Keys to Comprehension*). Each key has a ready-made bank of generic prompts across three lenses: **Inside the book**, **Outside the book** and **Teach someone** (including explaining and inferencing). The bank works offline, and each new pass through the seven keys moves to the next lens and asks the backend for fresh questions for that key, lens, reading level and past answers, avoiding repeats. Answers can be typed or spoken, and typed answers save automatically under the signed-in child’s profile and appear in that child’s reading log. The log dialog is titled with the child’s name.
- **Reading log** loads the signed-in account’s D1 history (minutes, pages, books, scores and Talk answers) and exports it as JSON.

### Scoring

| Session | Score out of 10 | Points |
| --- | --- | --- |
| Story or own-book quiz | `correct × 3 + 1` (0/3 → 1, 3/3 → 10) | `10 + credit + score × 5 + perfect bonus (5)` |
| Retell | original rubric | `10 + pages + score × 5 + clues bonus` |

`credit` is 5 for a story and the number of pages read for a real book.

## Bundled content

- `content/stories.json`: nine original stories with word counts, levels, source notes and three questions each.
- `content/book-notes.json`: page notes and questions for **The Twits** only, matched to the 41-page school PDF edition (pages 2–41). Page numbers differ in other print editions, so only sections fully inside the requested page range are used.

Both files are validated by `npm run validate:content` and are precached by the service worker, so the shelf and seeded own-book questions work offline after the first visit.

## Run locally

Requires Node 20+ (developed on Node 24). No dependencies to install for local use.

```sh
cp backend/.dev.vars.example backend/.dev.vars   # add GROQ_API_KEY for AI features
npm start                                         # http://127.0.0.1:4173
```

`backend/server.mjs` serves the static app and mounts the Worker API on `/api/*`. Put secrets in `backend/.dev.vars` (gitignored) or the environment; never put them in `config.js`.

Environment variables:

| Variable | Needed | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` (or `LLM_API_KEY`, `OPENAI_API_KEY`) | for AI | Story and question generation. Default model `openai/gpt-oss-120b` via Groq. |
| `LLM_MODEL`, `LLM_BASE_URL` | no | Override the model or OpenAI-compatible endpoint. |
| `BRAVE_SEARCH_API_KEY` | recommended in cloud | Reliable web search for real-book lookup. |
| `TAVILY_API_KEY` | optional | Alternative search provider. |
| `ALLOWED_ORIGINS` | production | Comma-separated origins for CORS. Defaults to `*`. |
| `DISABLE_RATE_LIMIT=1` | local only | Turns off the best-effort in-memory rate limit. The local server sets this by default. |

Without a Brave or Tavily key the backend falls back to keyless DuckDuckGo/Brave HTML search. That works locally (the local server uses `curl` for the request), but cloud data-centre IPs are more likely to be rate-limited.

## API

All endpoints return JSON.

- `GET /api/health` → `{ ok: true, service, version, aiConfigured, search }`
- `POST /api/story` with `{ level: "easy" | "growing" | "stretch", topic }`
  - success: `{ ok: true, found: true, data: { id, title, level, levelLabel, topic, wordCount, minutes, text, questions, sourceNote, source: "ai" } }`
- `POST /api/questions` with `{ title, author?, pageFrom, pageTo }`
  - success: `{ ok: true, found: true, data: { title, author, pageFrom, pageTo, sourceNote, sources, questions, source: "web" } }`
  - honest miss: `{ ok: true, found: false, reason: "not-verified" | "no-research" | "no-key", message }`
- `POST /api/keys-questions` with `{ level, bookTitle?, author?, kind?, lens?, exclude? }` (`lens` is `inside`, `outside` or `teach`)
  - success: `{ ok: true, found: true, data: { questions: [{ key, lens, prompt }], source: "ai" } }` with one fresh prompt for each of the seven keys
  - fallback: `{ ok: true, found: false, reason: "no-key" | "unavailable", message }`
- `POST /api/auth/signup` with `{ name, username, pin }` → `{ ok: true, user, totals }` (sets an HttpOnly session cookie)
- `POST /api/auth/login` with `{ username, pin }` → `{ ok: true, user, totals }`
- `POST /api/auth/logout` → `{ ok: true }`
- `GET /api/auth/me` → `{ ok: true, user, totals }` (or `user: null` when signed out)
- `GET /api/reading/log` → `{ ok: true, sessions, totals }` for the signed-in account
- `POST /api/reading/log` saves or updates one session, including minutes, page range and Talk answers, and returns `{ ok: true, totals, certificateEarnedNow }`
- errors: `{ ok: false, error: { code, message } }` with `400`, `413`, `415`, `429`, `502` or `503`

The backend never accepts a page range wider than 200 pages and never guesses page-specific answers when it cannot find matching evidence. Account passwords are stored as PBKDF2 hashes with a per-user salt; only the hash of the session token is stored in D1.

## Tests

```sh
npm test               # content validation (622 checks) + 16 offline API contract tests
```

Browser suites (Puppeteer + local Chrome) live outside the repo because they need machine-specific Chrome and Puppeteer paths. They cover the full story, seeded own-book, lookup miss/retry/success, AI story, retell, log/export, migration, offline and history flows, plus overflow screenshots at iPad landscape and portrait. The graphics and video regression covers the home reading cycle, story cover and passage art, Talk key-track jumping with answer preservation, and opening, playing and pausing the 7 Keys video.

To rebuild the 7 Keys video locally (needs Google Chrome, `ffmpeg`, `ffprobe`, macOS `say` and `puppeteer-core`; set `PUPPETEER_PATH` if needed):

```sh
node scripts/video/build-7-keys-video.mjs
```

It rewrites `assets/video/7-keys-of-comprehension.mp4`, the poster JPG and the SRT captions. After committing a new MP4, update the pinned commit in the `<source>` URL in `index.html` (or drop the pin to `@main` if a short CDN cache delay is acceptable) and bump `CACHE_VERSION` in `sw.js`.

## Deploy on Cloudflare (free plan)

One Worker serves both the static app and the API. `wrangler.toml` points `[assets]` at `./dist`, which is built from public files only.

```sh
npx wrangler login
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put BRAVE_SEARCH_API_KEY   # optional but recommended for web lookup
npm run deploy
```

`npm run deploy` validates content, builds `dist/` and runs `wrangler deploy`. The first deploy prints the `https://reading-buddy.<subdomain>.workers.dev` URL. HTTPS is provided automatically, which Safari needs for the microphone.

The repository’s `wrangler.toml` is already configured for the custom domain `reading.humangood.ai` on the same Cloudflare account, with `ALLOWED_ORIGINS` locked to that HTTPS origin. To use another domain, replace the `routes` entry and `ALLOWED_ORIGINS`, then deploy again. The Worker stays available on its `workers.dev` address too.

The production Worker has `GROQ_API_KEY` and `BRAVE_SEARCH_API_KEY` set as secrets. With Brave configured, `/api/questions` still refuses to invent page events: if the search results do not tie events to the exact edition and pages requested, Buddy returns `found:false` with `not-verified` and the app offers comprehension questions first, then the retell path with sentence starters.

### Separate hosting

`config.js` can point the frontend at a separately hosted API (`apiBase: 'https://reading-buddy.example.workers.dev'`). In that setup set `ALLOWED_ORIGINS` on the Worker to the frontend origin. Never add secrets to `config.js`; it is public.

The static frontend can also be hosted on GitHub Pages, but Safari microphone access requires HTTPS, and custom domains are easiest with the single-Worker setup above.

## Project layout

```
index.html, styles.css, tokens.css, base.css, app.js, config.js, sw.js
manifest.webmanifest, assets/            PWA shell, Buddy artwork, icons, fonts
assets/video/                            7 Keys explainer MP4, poster and SRT captions
content/                                 bundled stories and book notes
backend/worker.js                        Cloudflare Worker API
backend/server.mjs                       local static + API server
backend/.dev.vars.example                local secret template (copy to .dev.vars)
scripts/validate-content.mjs             content checks
scripts/test-api.mjs                     API contract tests
scripts/build-cloudflare.mjs             builds dist/ for Workers Assets
scripts/video/build-7-keys-video.mjs     renders the 7 Keys video (HTML frames + say + ffmpeg)
wrangler.toml                            Cloudflare Worker + assets config
AGENTS.md                                contributor notes
```

## Privacy and safety notes

- Runtime API keys live only in Worker secrets or `backend/.dev.vars`; the browser only sees `config.js` with an optional `apiBase`.
- Each child’s reading log (book titles, minutes, pages, quiz answers, retellings and Talk answers) is stored in D1 scoped to their account, and a copy of recent sessions stays in `localStorage` for offline use.
- Only an own-book title, optional author and page range are sent to the backend when a range is not in the bundled notes. To tailor Talk questions, the backend receives the current book or story title, reading level and recently used prompts (never the child’s name or username).
- The reading log export contains the account’s reading history. Treat it as personal data.
- Book lookup is deliberately cautious: an unverified edition or page mapping returns an honest miss so Buddy never quizzes on pages the child did not read.

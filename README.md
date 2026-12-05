# QTF Journal

Trading journal for prop-firm futures trading: setups (T/M/I/target/RR/time), analytics, Monte Carlo prop simulator, accounts, cloud sync via Supabase.

- `npm install`
- `npm run dev` — local dev server
- `npm run build` — static site in `dist/`

Settings worth editing: `src/config.js` (instruments, point values, lists). Supabase URL and publishable key live in `src/cloud.js`; data is protected by row-level security.

## Tests

- `npm run test:e2e` — Playwright smoke tests (desktop + phone): every tab, number inputs, simulator + leaderboard, setup-code parsing, no sideways scroll.
  Uses Playwright's Chromium if installed (`npx playwright install chromium`), otherwise a system Chrome (`PW_CHROME=/path/to/chrome`).

## Agent skills

`.claude/skills/` holds Emil Kowalski's design-engineering and animation skills (MIT, github.com/emilkowalski/skills) — loaded automatically by Claude Code in this repo.

- `.claude/skills/design-taste-frontend` — taste-skill 2.5.1 by Leonxlnx (MIT, see LICENSE-taste-skill): anti-slop frontend design rules, references and a browser "finish gate". Aimed at marketing/company sites; for the app UI use it as design principles.

# QTF Journal

Trading journal for prop-firm futures trading: setups (T/M/I/target/RR/time), analytics, Monte Carlo prop simulator, accounts, cloud sync via Supabase.

- `npm install`
- `npm run dev` — local dev server
- `npm run build` — static site in `dist/`

Settings worth editing: `src/config.js` (instruments, point values, lists). Supabase URL and publishable key live in `src/cloud.js`; data is protected by row-level security.

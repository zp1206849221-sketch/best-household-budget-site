# HearthLedger — a household budget site

[![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/zp1206849221-sketch/best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/zp1206849221-sketch/best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site)

HearthLedger is a working household budget that runs entirely in the browser from static
files — no build step, no network, nothing loaded from anywhere else. It follows one fictional
but fully costed household, the Marlowes, through six months of real transactions, and every
figure on every page is computed from that ledger.

**Pages** (hash routes, each reached from the top navigation):

- **Overview** — the month at a glance: income, spending, what's left and the savings rate;
  a category donut and a six-month income-vs-spending chart drawn as inline SVG; the five
  tightest budgets; savings goals; next month's recurring bills; latest activity. A month
  switcher walks back through the summer.
- **Transactions** — the full ledger, newest first, with search and category/type filters,
  an add-transaction form and per-row delete. Edits persist in `localStorage` and flow into
  every other page; a reset button restores the seed data.
- **Budgets** — one editable monthly limit per category with spent/remaining bars and
  over-budget warnings, plus the family's month scored against the 50/30/20 rule of thumb.
- **Goals** — savings goals with progress, monthly amounts and projected finish dates;
  +$50/+$100 buttons move money in, and a form starts a new goal.
- **Insights** — a six-month spending trend, the biggest categories, a month-by-month table
  of what each month kept (with the running total), the recurring charges detected from the
  ledger itself, month-over-month movers, the month in numbers, and three written
  observations tied to the household's actual figures.

**Layout of the repository**

- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the output directory
  and writes `dossier.json` with the vendored library in `vendor/` (left unchanged, as the
  kit requires).
- `app/` — the site itself: `index.html` (shell and navigation), `data.js` (categories and
  the seed ledger), `store.js` (state, persistence and every aggregate), `charts.js` (the
  SVG charts), `views.js` (one function per page) and `main.js` (router and control wiring),
  styled by `style.css`. Source files each have one clear job.
- `screenshots/` — four JPEGs of the running site: overview, transactions and budgets on
  desktop, and the overview at a phone's size (see `shots.json`).
- `serve.ts` — a pocket static server for local use: `node serve.ts`, then open
  http://localhost:8080.

To hand it in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

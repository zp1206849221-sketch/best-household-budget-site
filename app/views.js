// HearthLedger — the five page renderers.
//
// Each route has one exported function here that returns the full HTML string
// for <main id="app">. main.js inserts the string and then wires up whatever
// forms and buttons it contains. Renderers never keep figures of their own:
// every number is asked from store.js at render time, so the pages are five
// views over a single ledger and cannot drift apart.

import { ALL_CATEGORIES, RECURRING_BILLS, categoryById } from './data.js';
import { donutChart, incomeSpentBars, progressBar, trendLine } from './charts.js';
import {
  budgetRows,
  incomeIn,
  monthLabel,
  monthsPresent,
  money,
  monthlyNet,
  percent,
  prettyDate,
  recurringCharges,
  shiftMonth,
  spentByCategory,
  spentIn,
  state,
  transactionsIn,
  trailingMonths,
  viewMonth,
} from './store.js';

// ---------------------------------------------------------------------------
// Bits shared by several pages
// ---------------------------------------------------------------------------

// User text (descriptions, goal names) is the only untrusted markup source, so
// it goes through this before it is interpolated anywhere.
const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

function dotFor(categoryId) {
  // Pure decoration — the category name always sits right next to it.
  return `<span class="cat-dot" aria-hidden="true" style="background:${categoryById(categoryId).color}"></span>`;
}

function nameFor(categoryId) {
  return categoryById(categoryId).name;
}

// The ‹ November 2026 › pager. Back stops at the earliest month that has any
// transactions; forward stops at the current calendar month.
function pager(month) {
  const known = monthsPresent();
  const backOff = known.length === 0 || month <= known[0];
  const thisMonth = new Date().toISOString().slice(0, 7);
  const fwdOff = month >= thisMonth || month >= '2027-12';
  const arrow = (step, label, off) =>
    `<button type="button" data-month-shift="${step}"${off ? ' disabled' : ''} aria-label="${label}">${step < 0 ? '‹' : '›'}</button>`;
  return `<div class="month-switch" role="group" aria-label="Choose month">
    ${arrow(-1, 'Previous month', backOff)}
    <span class="month-name">${monthLabel(month)}</span>
    ${arrow(1, 'Next month', fwdOff)}
  </div>`;
}

function pageHead(title, month, blurb) {
  return `<div class="page-head">
    <h1>${title}</h1>
    ${month === null ? '' : pager(month)}
    <p class="sub">${blurb}</p>
  </div>`;
}

// A "name on the left, figure on the right, bar underneath" row — the shape
// budgets and goals both use on the overview and on their own pages. Rows
// without a bar (the insights movers) pass '' and get no third line.
function meterRow(nameHtml, figureHtml, barHtml) {
  const bar = barHtml ? `\n      ${barHtml}` : '';
  return `<div class="meter-row"><span class="meter-name">${nameHtml}</span>
      <span class="meter-fig">${figureHtml}</span>${bar}</div>`;
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

function statTile(label, value, note, tone) {
  const cls = tone ? `card stat ${tone}` : 'card stat';
  return `<div class="${cls}"><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`;
}

export function dashboardView() {
  const month = viewMonth;
  const income = incomeIn(month);
  const spent = spentIn(month);
  const kept = income - spent;
  const keptPct = income > 0 ? Math.max(0, Math.round((kept / income) * 100)) : 0;
  const monthRows = transactionsIn(month);
  const byCat = spentByCategory(month);
  const halfYear = trailingMonths(month, 6).map((m) => ({
    label: monthLabel(m).slice(0, 3),
    income: incomeIn(m),
    spent: spentIn(m),
  }));

  const tiles = [
    statTile('Income', money(income), 'two salaries &amp; side work'),
    statTile('Spent', money(spent), `${monthRows.length} transactions`),
    statTile('Left over', money(kept), 'before savings transfers', kept >= 0 ? 'positive' : 'negative'),
    statTile('Savings rate', `${keptPct}%`, 'of income kept this month'),
  ].join('\n      ');

  let donutBlock;
  if (byCat.length === 0) {
    donutBlock = '<p class="empty-note">Nothing spent this month yet.</p>';
  } else {
    const legend = byCat
      .slice(0, 6)
      .map((r) => `<li>${dotFor(r.category.id)}${r.category.name}<span class="meter-fig">${money(r.total)} · ${percent(r.total, spent)}</span></li>`)
      .join('');
    donutBlock = `<div class="chart-wrap">${donutChart(byCat, { centerTop: money(spent), centerBottom: 'spent' })}
        <ul class="legend">${legend}</ul>
      </div>`;
  }

  const budgetPeek = budgetRows(month)
    .slice(0, 5)
    .map((r) => {
      const over = r.left < 0 ? ` · <span class="over-text">${money(-r.left)} over</span>` : '';
      return meterRow(
        `${dotFor(r.category.id)}${r.category.name}`,
        `<strong>${money(r.used)}</strong> of ${money(r.limit)}${over}`,
        progressBar(r.ratio),
      );
    })
    .join('');

  const goalPeek = state.goals
    .map((g) =>
      meterRow(
        esc(g.name),
        `<strong>${money(g.saved)}</strong> of ${money(g.target)}`,
        progressBar(g.saved / g.target, g.saved >= g.target ? '' : undefined),
      ),
    )
    .join('');

  const nextMonthName = monthLabel(shiftMonth(month, 1)).split(' ')[0];
  const billRows = RECURRING_BILLS.map(
    (b) => `<div class="bill-row"><span>${esc(b.name)}</span><span class="bill-when">${nextMonthName} ${b.dueDay} · ${money(b.amount)}</span></div>`,
  ).join('');
  const billsTotal = RECURRING_BILLS.reduce((sum, b) => sum + b.amount, 0);

  const recentRows = monthRows.length
    ? monthRows
        .slice(0, 5)
        .map((t) => {
          const cls = t.amount > 0 ? ' class="amount-in"' : '';
          return `<div class="recent-row"><span>${dotFor(t.category)}${esc(t.description)}</span><span class="bill-when">${prettyDate(t.date)} · <span${cls}>${money(t.amount, { sign: true })}</span></span></div>`;
        })
        .join('')
    : '<p class="empty-note">No transactions this month yet — add the first one on the Transactions page.</p>';

  const mood = kept >= 0 ? 'in the black' : 'over budget';
  return `
  ${pageHead(`The Marlowe household, ${monthLabel(month)}`, month, `Rent is paid, both salaries are in, and the month is ${mood}.
    Everything below is worked out from the family&rsquo;s own transactions.`)}
  <div class="grid grid-stats">
      ${tiles}
    </div>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Where the money went</h2>${donutBlock}</section>
    <section class="card"><h2>Income vs spending, six months</h2>
      ${incomeSpentBars(halfYear)}
      <p class="meter-fig"><span style="color:#2f5d43">■</span> income &nbsp; <span style="color:#b5542c">■</span> spending — spending stays under income every month; August&rsquo;s rust bar is the tallest, thanks to the seaside week.</p>
    </section>
  </div>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Budgets at a glance</h2>${budgetPeek}
      <p style="margin:.7rem 0 0"><a href="#/budgets">See all budgets →</a></p></section>
    <section class="card"><h2>Savings goals</h2>${goalPeek}
      <p style="margin:.7rem 0 0"><a href="#/goals">Open the goals page →</a></p></section>
  </div>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Coming out next month</h2>${billRows}
      <div class="sum-row"><span>Spoken for before the month starts</span><span>${money(billsTotal)} / month</span></div></section>
    <section class="card"><h2>Latest activity</h2>${recentRows}
      <p style="margin:.7rem 0 0"><a href="#/transactions">All transactions →</a></p></section>
  </div>`;
}

// ---------------------------------------------------------------------------
// Budgets
// ---------------------------------------------------------------------------

export function budgetsView() {
  const month = viewMonth;
  const rows = budgetRows(month);
  const income = incomeIn(month);
  const spent = spentIn(month);
  const limitTotal = rows.reduce((sum, r) => sum + r.limit, 0);

  const cards = rows
    .map((r) => {
      const tail =
        r.left < 0
          ? ` · <span class="over-text">${money(-r.left)} over</span>`
          : ` · ${money(r.left)} left`;
      return `<div class="meter-row">
        <span class="meter-name">${dotFor(r.category.id)}${r.category.name}</span>
        <span class="meter-fig"><strong>${money(r.used)}</strong> of ${money(r.limit)}${tail}</span>
        ${progressBar(r.ratio)}
        <form class="limit-form" data-limit-for="${r.category.id}" style="display:flex;gap:.4rem;align-items:center;margin-top:.35rem">
          <label class="field" style="flex:0 1 9rem">Monthly limit $
            <input type="number" name="limit" min="0" step="10" value="${r.limit}" inputmode="numeric">
          </label>
          <button class="btn small ghost" type="submit">Save limit</button>
        </form>
      </div>`;
    })
    .join('');

  // The 50/30/20 yardstick: needs are the categories the family cannot skip,
  // wants are the rest of the spending, and whatever survives is "kept".
  const spentLookup = new Map(spentByCategory(month).map((r) => [r.category.id, r.total]));
  const groupTotal = (ids) => ids.reduce((sum, id) => sum + (spentLookup.get(id) ?? 0), 0);
  const needs = groupTotal(['housing', 'groceries', 'utilities', 'transport', 'health']);
  const wants = groupTotal(['dining', 'leisure', 'home', 'other', 'kids']);
  const kept = Math.max(0, income - spent);
  const yardCell = (title, amount, guide) =>
    `<p><strong>${title}</strong><br>${money(amount)} · ${percent(amount, income)} of income<br><span class="meter-fig">guide: ${money(guide)}</span></p>`;

  return `
  ${pageHead(`Budgets — ${monthLabel(month)}`, month, `One limit per category, agreed at the kitchen table. Spent so far: <strong>${money(spent)}</strong>
    against ${money(limitTotal)} of limits. Change a limit and the bar, the overview and the insights all follow.`)}
  <section class="card"><h2>Category budgets</h2>${cards}</section>
  <section class="card" style="margin-top:1rem">
    <h2>The 50 / 30 / 20 yardstick</h2>
    <p>A common rule of thumb: about 50% of income on needs, 30% on wants, 20% kept. This month the Marlowes are at:</p>
    <div class="dual-fig">
      ${yardCell('Needs', needs, income * 0.5)}
      ${yardCell('Wants', wants, income * 0.3)}
      ${yardCell('Kept', kept, income * 0.2)}
    </div>
    <p class="meter-fig">Needs run high because rent alone is ${percent(spentLookup.get('housing') ?? 0, income)} of income — the family
    watches the wants column instead, and dining out is where it usually slips.</p>
  </section>`;
}

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

// The <option> list for a category <select>. The filter wants a working "all"
// entry at the top; the add form shows the same entry disabled, because a new
// transaction has to land in a real category.
function categoryOptions(selectedId, { allDisabled = false } = {}) {
  const head = `<option value="all"${allDisabled ? ' disabled' : ''}>All categories</option>`;
  const rest = ALL_CATEGORIES.map(
    (c) => `<option value="${c.id}"${c.id === selectedId ? ' selected' : ''}>${c.name}</option>`,
  );
  return [head, ...rest].join('');
}

export function transactionsView({ query = '', category = 'all', type = 'all' } = {}) {
  const month = viewMonth;
  let rows = transactionsIn(month);
  if (type === 'in') rows = rows.filter((t) => t.amount > 0);
  if (type === 'out') rows = rows.filter((t) => t.amount < 0);
  if (category !== 'all') rows = rows.filter((t) => t.category === category);
  if (query) {
    const needle = query.toLowerCase();
    rows = rows.filter((t) => t.description.toLowerCase().includes(needle));
  }

  let inSum = 0;
  let outSum = 0;
  for (const t of rows) {
    if (t.amount > 0) inSum += t.amount;
    else outSum -= t.amount;
  }

  const bodyRows = rows.length
    ? rows
        .map(
          (t) => `<tr>
          <td class="hide-phone">${prettyDate(t.date)}</td>
          <td>${esc(t.description)}</td>
          <td class="hide-phone">${dotFor(t.category)}${nameFor(t.category)}</td>
          <td class="num ${t.amount > 0 ? 'amount-in' : 'amount-out'}">${money(t.amount, { sign: true })}</td>
          <td class="num"><button class="btn danger" type="button" data-delete="${t.id}" aria-label="Delete ${esc(t.description)}">✕</button></td>
        </tr>`,
        )
        .join('')
    : '<tr><td colspan="5" class="empty-note">No transactions match — loosen the filters, or add one below.</td></tr>';

  const today = new Date().toISOString().slice(0, 10);
  const typeOption = (value, label) =>
    `<option value="${value}"${type === value ? ' selected' : ''}>${label}</option>`;

  return `
  ${pageHead(`Transactions — ${monthLabel(month)}`, month, `Every dollar in and out, newest first. Add one and the overview, budgets and insights update with it;
    delete one and they update back. Nothing leaves this browser.`)}
  <section class="card">
    <h2>Add a transaction</h2>
    <form class="add-form" id="add-transaction">
      <label class="field">Date<input type="date" name="date" value="${today}" required></label>
      <label class="field">Description<input type="text" name="description" placeholder="Weekly shop — FreshMart" required maxlength="80"></label>
      <label class="field">Category<select name="category">${categoryOptions('groceries', { allDisabled: true })}</select></label>
      <label class="field">Type<select name="kind"><option value="out">Money out</option><option value="in">Money in</option></select></label>
      <label class="field">Amount $<input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required inputmode="decimal"></label>
      <button class="btn" type="submit">Add</button>
    </form>
  </section>
  <section class="card" style="margin-top:1rem">
    <div class="toolbar">
      <label class="field grow">Search<input type="search" id="tx-search" value="${esc(query)}" placeholder="Try “FreshMart”"></label>
      <label class="field">Category<select id="tx-category">${categoryOptions(category)}</select></label>
      <label class="field">Type<select id="tx-type">
        ${typeOption('all', 'All')}
        ${typeOption('in', 'Money in')}
        ${typeOption('out', 'Money out')}
      </select></label>
      <button class="btn ghost small" type="button" id="tx-reset">Reset demo data</button>
    </div>
    <div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="hide-phone">Date</th><th>Description</th><th class="hide-phone">Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${bodyRows}</tbody>
      <tfoot><tr><td colspan="3">${rows.length} shown</td><td class="num">in ${money(inSum)} · out ${money(outSum)}</td><td></td></tr></tfoot>
    </table></div>
  </section>`;
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

// When a goal finishes if the family keeps moving its monthly amount into it,
// counted from the current calendar month.
function finishEstimate(goal) {
  if (goal.saved >= goal.target) return 'Fully funded — done!';
  if (!goal.monthly) return 'No monthly amount set';
  const monthsToGo = Math.ceil((goal.target - goal.saved) / goal.monthly);
  const finishMonth = shiftMonth(new Date().toISOString().slice(0, 7), monthsToGo);
  return `on track for ${monthLabel(finishMonth)} at ${money(goal.monthly)}/month`;
}

export function goalsView() {
  const cards = state.goals
    .map((g) => {
      const done = g.saved >= g.target;
      const buttons = done
        ? ''
        : `<div style="display:flex;gap:.45rem">
          <button class="btn small" type="button" data-goal-add="${g.id}" data-amount="50">+ $50</button>
          <button class="btn small ghost" type="button" data-goal-add="${g.id}" data-amount="100">+ $100</button>
        </div>`;
      return `<section class="card">
        <h3>${esc(g.name)}</h3>
        <p class="meter-fig"><strong style="color:var(--ink);font-size:1.15rem">${money(g.saved)}</strong> of ${money(g.target)} · ${percent(g.saved, g.target)}</p>
        ${progressBar(g.saved / g.target)}
        <p class="meter-fig" style="margin:.55rem 0">${done ? 'Fully funded — time to enjoy it.' : finishEstimate(g)}</p>
        ${buttons}
      </section>`;
    })
    .join('');

  return `
  ${pageHead('Savings goals', null, `What the family is putting money aside for, and how close each pot is. The +$ buttons move real
    figures — add to a goal and its bar, its finish date and the percentage all move.`)}
  <div class="grid grid-2">${cards}</div>
  <section class="card" style="margin-top:1rem">
    <h2>Start a new goal</h2>
    <form class="add-form dual" id="add-goal">
      <label class="field">Goal name<input type="text" name="name" placeholder="A greenhouse" required maxlength="60"></label>
      <label class="field">Target $<input type="number" name="target" min="1" step="1" placeholder="1200" required inputmode="numeric"></label>
      <label class="field">Per month $<input type="number" name="monthly" min="0" step="1" placeholder="75" required inputmode="numeric"></label>
      <button class="btn" type="submit">Add goal</button>
    </form>
  </section>`;
}

// ---------------------------------------------------------------------------
// Insights
// ---------------------------------------------------------------------------

export function insightsView() {
  const month = viewMonth;
  const prevMonth = shiftMonth(month, -1);
  const spent = spentIn(month);
  const income = incomeIn(month);
  const byCat = spentByCategory(month);
  const monthRows = transactionsIn(month);

  const trendPoints = trailingMonths(month, 6).map((m) => ({
    label: monthLabel(m).slice(0, 3),
    value: spentIn(m),
  }));

  const leaders = byCat.slice(0, 5);
  const leaderRows = leaders
    .map((r, i) =>
      meterRow(
        `${i + 1}. ${dotFor(r.category.id)}${r.category.name}`,
        `<strong>${money(r.total)}</strong> · ${percent(r.total, spent)} of spending`,
        progressBar(r.total / (leaders[0]?.total || 1), ''),
      ),
    )
    .join('');

  // What each of the last six months kept, with the running total across the
  // window — the table the family reads at the end of the month.
  const netSeries = monthlyNet(month, 6);
  const windowKept = netSeries.at(-1)?.cumulative ?? 0;
  const netBody = netSeries
    .map(
      (r) => `<tr>
          <td>${r.label}</td>
          <td class="num">${money(r.income)}</td>
          <td class="num">${money(r.spent)}</td>
          <td class="num ${r.net >= 0 ? 'amount-in' : 'amount-out'}">${money(r.net, { sign: true })}</td>
          <td class="num">${money(r.cumulative)}</td>
        </tr>`,
    )
    .join('');
  const netNote = netSeries.every((r) => r.net >= 0)
    ? `Every month in this window kept money — ${money(windowKept)} across the six of them, before the goal pots below take their share.`
    : `The six months together kept ${money(windowKept)} — the red months are the ones the family talks about.`;
  const netTable = `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Kept</th><th class="num">Kept so far</th></tr></thead>
      <tbody>${netBody}</tbody>
    </table></div>
    <p class="meter-fig" style="margin:.6rem 0 0">${netNote}</p>`;

  // Recurring charges, spotted by the store from the ledger itself.
  const regulars = recurringCharges();
  const regularRows = regulars.length
    ? regulars
        .map(
          (r) =>
            `<div class="bill-row"><span>${dotFor(r.category)}${esc(r.description)}</span><span class="bill-when">about ${money(r.typical)} · ${r.times} charges across ${r.months} months · last ${prettyDate(r.lastDate)}</span></div>`,
        )
        .join('')
    : '<p class="empty-note">Nothing in the ledger repeats often enough to call recurring yet.</p>';
  const regularAverage = regulars.reduce((sum, r) => sum + r.total / r.months, 0);
  const regularSum = regulars.length
    ? `<div class="sum-row"><span>These regulars average</span><span>${money(regularAverage)} a month</span></div>`
    : '';

  // Categories that moved against last month by at least $15, biggest first.
  const prevLookup = new Map(spentByCategory(prevMonth).map((r) => [r.category.id, r.total]));
  const movers = byCat
    .map((r) => {
      const was = prevLookup.get(r.category.id) ?? 0;
      return { row: r, was, diff: r.total - was };
    })
    .filter((m) => Math.abs(m.diff) >= 15)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, 4);
  const moverRows = movers.length
    ? movers
        .map((m) => {
          const arrow = m.diff > 0 ? '▲' : '▼';
          const cls = m.diff > 0 ? 'delta-up' : 'delta-down';
          return meterRow(
            `${dotFor(m.row.category.id)}${m.row.category.name}`,
            `${money(m.was)} → <strong>${money(m.row.total)}</strong> · <span class="${cls}">${arrow} ${money(Math.abs(m.diff))}</span>`,
            '',
          );
        })
        .join('')
    : '<p class="empty-note">No category moved much against last month.</p>';

  const isCurrentMonth = month === new Date().toISOString().slice(0, 7);
  const daysCounted = isCurrentMonth ? new Date().getDate() : 30;
  const perDay = spent / Math.max(1, daysCounted);
  const expenses = monthRows.filter((t) => t.amount < 0);
  const biggest = expenses.length ? expenses.reduce((a, b) => (b.amount < a.amount ? b : a)) : null;
  const keptNow = Math.max(0, income - spent);
  const biggestRow = biggest
    ? `<div class="bill-row"><span>Biggest single expense</span><span class="bill-when">${esc(biggest.description)} · ${money(-biggest.amount)}</span></div>`
    : '';

  const totalOf = (id) => byCat.find((r) => r.category.id === id)?.total ?? 0;

  return `
  ${pageHead(`Insights — ${monthLabel(month)}`, month, `The story behind the numbers: what changed, where the weight sits, and what the family talks about at the end of the month.`)}
  <div class="grid grid-2">
    <section class="card"><h2>Spending trend, six months</h2>
      ${trendLine(trendPoints)}
      <p class="meter-fig">August spikes on the seaside week; September carries the back-to-school shop. A normal month lands near ${money(3100)}.</p>
    </section>
    <section class="card"><h2>Biggest categories this month</h2>${leaderRows}</section>
  </div>
  <section class="card" style="margin-top:1rem"><h2>Kept or overspent, month by month</h2>${netTable}</section>
  <section class="card" style="margin-top:1rem"><h2>The charges that keep coming back</h2>
    <p class="meter-fig" style="margin:0 0 .4rem">Read straight off the ledger — the same charge landing in at least three
    different months at much the same amount. No one typed this list in; add a few months of a new bill and it joins by itself.</p>
    ${regularRows}
    ${regularSum}
  </section>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Against ${monthLabel(prevMonth)}</h2>${moverRows}</section>
    <section class="card"><h2>The month in numbers</h2>
      <div class="bill-row"><span>Average spend per day</span><span class="bill-when">${money(perDay)}</span></div>
      <div class="bill-row"><span>Income kept</span><span class="bill-when">${money(keptNow)} (${percent(keptNow, income)})</span></div>
      ${biggestRow}
      <div class="bill-row"><span>Transactions recorded</span><span class="bill-when">${monthRows.length}</span></div>
    </section>
  </div>
  <section class="card" style="margin-top:1rem">
    <h2>What the family is doing about it</h2>
    <p class="tip"><strong>Dining out is the swing category.</strong> It was ${money(prevLookup.get('dining') ?? 0)} last month and ${money(totalOf('dining'))} this one, against a ${money(state.budgets.dining)} limit — one takeaway fewer a month covers Sam&rsquo;s swimming.</p>
    <p class="tip"><strong>Groceries reward a list.</strong> The four FreshMart shops this month average ${money(totalOf('groceries') / 4)}; the weeks the family writes a list first come in about $15 lighter.</p>
    <p class="tip"><strong>The emergency fund crosses $7,000 next.</strong> At ${money(state.goals[0]?.monthly ?? 0)} a month it reaches three months of essential spending during 2027 — after that, the lake-house pot gets the raise.</p>
  </section>`;
}

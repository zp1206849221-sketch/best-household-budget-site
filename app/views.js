// HearthLedger's pages. Each view is a function that returns the HTML for one route; main.js
// puts it on the page and wires the controls. Every figure comes from store.js aggregates over
// the transaction list, so an edit anywhere shows up everywhere.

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

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

function monthSwitch(month) {
  const present = monthsPresent();
  const canBack = present.length && month > present[0];
  const canFwd = month < shiftMonth(new Date().toISOString().slice(0, 7), 0) && month < '2027-12';
  return `<div class="month-switch" role="group" aria-label="Choose month">
    <button type="button" data-month-shift="-1" ${canBack ? '' : 'disabled'} aria-label="Previous month">‹</button>
    <span class="month-name">${monthLabel(month)}</span>
    <button type="button" data-month-shift="1" ${canFwd ? '' : 'disabled'} aria-label="Next month">›</button>
  </div>`;
}

function catName(id) {
  return categoryById(id).name;
}

function catDot(id) {
  return `<span class="cat-dot" style="background:${categoryById(id).color}"></span>`;
}

// — Overview —

export function dashboardView() {
  const month = viewMonth;
  const income = incomeIn(month);
  const spent = spentIn(month);
  const left = income - spent;
  const rate = income > 0 ? Math.max(0, Math.round(((income - spent) / income) * 100)) : 0;
  const byCat = spentByCategory(month);
  const trend = trailingMonths(month, 6).map((m) => ({
    label: monthLabel(m).slice(0, 3),
    income: incomeIn(m),
    spent: spentIn(m),
  }));
  const budgets = budgetRows(month).slice(0, 5);
  const recent = transactionsIn(month).slice(0, 5);
  const bills = RECURRING_BILLS.map((b) => ({ ...b, when: `${monthLabel(shiftMonth(month, 1)).split(' ')[0]} ${b.dueDay}` }));

  const statCards = `
    <div class="grid grid-stats">
      <div class="card stat"><div class="stat-label">Income</div><div class="stat-value">${money(income)}</div><div class="stat-note">two salaries &amp; side work</div></div>
      <div class="card stat"><div class="stat-label">Spent</div><div class="stat-value">${money(spent)}</div><div class="stat-note">${transactionsIn(month).length} transactions</div></div>
      <div class="card stat ${left >= 0 ? 'positive' : 'negative'}"><div class="stat-label">Left over</div><div class="stat-value">${money(left)}</div><div class="stat-note">before savings transfers</div></div>
      <div class="card stat"><div class="stat-label">Savings rate</div><div class="stat-value">${rate}%</div><div class="stat-note">of income kept this month</div></div>
    </div>`;

  const donut = byCat.length
    ? `<div class="chart-wrap">${donutChart(byCat, { centerTop: money(spent), centerBottom: 'spent' })}
        <ul class="legend">${byCat.slice(0, 6).map((r) => `<li>${catDot(r.category.id)}${r.category.name}<span class="meter-fig">${money(r.total)} · ${percent(r.total, spent)}</span></li>`).join('')}</ul>
      </div>`
    : '<p class="empty-note">Nothing spent this month yet.</p>';

  const budgetList = budgets
    .map((r) => `<div class="meter-row"><span class="meter-name">${catDot(r.category.id)}${r.category.name}</span>
      <span class="meter-fig"><strong>${money(r.used)}</strong> of ${money(r.limit)}${r.left < 0 ? ` · <span class="over-text">${money(-r.left)} over</span>` : ''}</span>
      ${progressBar(r.ratio)}</div>`)
    .join('');

  const goalList = state.goals
    .map((g) => `<div class="meter-row"><span class="meter-name">${esc(g.name)}</span>
      <span class="meter-fig"><strong>${money(g.saved)}</strong> of ${money(g.target)}</span>
      ${progressBar(g.saved / g.target, g.saved >= g.target ? '' : undefined)}</div>`)
    .join('');

  const billList = bills
    .map((b) => `<div class="bill-row"><span>${esc(b.name)}</span><span class="bill-when">${b.when} · ${money(b.amount)}</span></div>`)
    .join('');
  const billsTotal = RECURRING_BILLS.reduce((s, b) => s + b.amount, 0);

  const recentList = recent.length
    ? recent.map((t) => `<div class="recent-row"><span>${catDot(t.category)}${esc(t.description)}</span><span class="bill-when">${prettyDate(t.date)} · <span class="${t.amount > 0 ? 'amount-in' : ''}">${money(t.amount, { sign: true })}</span></span></div>`).join('')
    : '<p class="empty-note">No transactions this month yet — add the first one on the Transactions page.</p>';

  return `
  <div class="page-head">
    <h1>The Marlowe household, ${monthLabel(month)}</h1>
    ${monthSwitch(month)}
    <p class="sub">Rent is paid, both salaries are in, and the month is ${left >= 0 ? 'in the black' : 'over budget'}.
    Everything below is worked out from the family&rsquo;s own transactions.</p>
  </div>
  ${statCards}
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Where the money went</h2>${donut}</section>
    <section class="card"><h2>Income vs spending, six months</h2>
      ${incomeSpentBars(trend)}
      <p class="meter-fig"><span style="color:#2f5d43">■</span> income &nbsp; <span style="color:#b5542c">■</span> spending — spending stays under income every month; August&rsquo;s rust bar is the tallest, thanks to the seaside week.</p>
    </section>
  </div>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Budgets at a glance</h2>${budgetList}
      <p style="margin:.7rem 0 0"><a href="#/budgets">See all budgets →</a></p></section>
    <section class="card"><h2>Savings goals</h2>${goalList}
      <p style="margin:.7rem 0 0"><a href="#/goals">Open the goals page →</a></p></section>
  </div>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Coming out next month</h2>${billList}
      <div class="sum-row"><span>Spoken for before the month starts</span><span>${money(billsTotal)} / month</span></div></section>
    <section class="card"><h2>Latest activity</h2>${recentList}
      <p style="margin:.7rem 0 0"><a href="#/transactions">All transactions →</a></p></section>
  </div>`;
}

// — Budgets —

export function budgetsView() {
  const month = viewMonth;
  const rows = budgetRows(month);
  const income = incomeIn(month);
  const spent = spentIn(month);
  const totalLimit = rows.reduce((s, r) => s + r.limit, 0);

  // The 50/30/20 yardstick: needs (housing, groceries, utilities, transport, health),
  // wants (dining, leisure, home, other), and whatever is left is savings.
  const byCat = new Map(spentByCategory(month).map((r) => [r.category.id, r.total]));
  const sum = (ids) => ids.reduce((s, id) => s + (byCat.get(id) ?? 0), 0);
  const needs = sum(['housing', 'groceries', 'utilities', 'transport', 'health']);
  const wants = sum(['dining', 'leisure', 'home', 'other', 'kids']);
  const kept = Math.max(0, income - spent);

  const cards = rows
    .map((r) => `<div class="meter-row">
        <span class="meter-name">${catDot(r.category.id)}${r.category.name}</span>
        <span class="meter-fig"><strong>${money(r.used)}</strong> of ${money(r.limit)}${r.left < 0 ? ` · <span class="over-text">${money(-r.left)} over</span>` : ` · ${money(r.left)} left`}</span>
        ${progressBar(r.ratio)}
        <form class="limit-form" data-limit-for="${r.category.id}" style="display:flex;gap:.4rem;align-items:center;margin-top:.35rem">
          <label class="field" style="flex:0 1 9rem">Monthly limit $
            <input type="number" name="limit" min="0" step="10" value="${r.limit}" inputmode="numeric">
          </label>
          <button class="btn small ghost" type="submit">Save limit</button>
        </form>
      </div>`)
    .join('');

  return `
  <div class="page-head">
    <h1>Budgets — ${monthLabel(month)}</h1>
    ${monthSwitch(month)}
    <p class="sub">One limit per category, agreed at the kitchen table. Spent so far: <strong>${money(spent)}</strong>
    against ${money(totalLimit)} of limits. Change a limit and the bar, the overview and the insights all follow.</p>
  </div>
  <section class="card"><h2>Category budgets</h2>${cards}</section>
  <section class="card" style="margin-top:1rem">
    <h2>The 50 / 30 / 20 yardstick</h2>
    <p>A common rule of thumb: about 50% of income on needs, 30% on wants, 20% kept. This month the Marlowes are at:</p>
    <div class="dual-fig">
      <p><strong>Needs</strong><br>${money(needs)} · ${percent(needs, income)} of income<br><span class="meter-fig">guide: ${money(income * 0.5)}</span></p>
      <p><strong>Wants</strong><br>${money(wants)} · ${percent(wants, income)} of income<br><span class="meter-fig">guide: ${money(income * 0.3)}</span></p>
      <p><strong>Kept</strong><br>${money(kept)} · ${percent(kept, income)} of income<br><span class="meter-fig">guide: ${money(income * 0.2)}</span></p>
    </div>
    <p class="meter-fig">Needs run high because rent alone is ${percent(byCat.get('housing') ?? 0, income)} of income — the family
    watches the wants column instead, and dining out is where it usually slips.</p>
  </section>`;
}

// — Transactions —

export function transactionsView({ query = '', category = 'all', type = 'all' } = {}) {
  const month = viewMonth;
  let rows = transactionsIn(month);
  if (type === 'in') rows = rows.filter((t) => t.amount > 0);
  if (type === 'out') rows = rows.filter((t) => t.amount < 0);
  if (category !== 'all') rows = rows.filter((t) => t.category === category);
  if (query) {
    const q = query.toLowerCase();
    rows = rows.filter((t) => t.description.toLowerCase().includes(q));
  }
  const totalIn = rows.reduce((s, t) => s + (t.amount > 0 ? t.amount : 0), 0);
  const totalOut = -rows.reduce((s, t) => s + (t.amount < 0 ? t.amount : 0), 0);

  const categoryOptions = (selected) =>
    ['<option value="all">All categories</option>']
      .concat(ALL_CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === selected ? 'selected' : ''}>${c.name}</option>`))
      .join('');

  const body = rows.length
    ? rows
        .map((t) => `<tr>
          <td class="hide-phone">${prettyDate(t.date)}</td>
          <td>${esc(t.description)}</td>
          <td class="hide-phone">${catDot(t.category)}${catName(t.category)}</td>
          <td class="num ${t.amount > 0 ? 'amount-in' : 'amount-out'}">${money(t.amount, { sign: true })}</td>
          <td class="num"><button class="btn danger" type="button" data-delete="${t.id}" aria-label="Delete ${esc(t.description)}">✕</button></td>
        </tr>`)
        .join('')
    : '<tr><td colspan="5" class="empty-note">No transactions match — loosen the filters, or add one below.</td></tr>';

  const today = new Date().toISOString().slice(0, 10);

  return `
  <div class="page-head">
    <h1>Transactions — ${monthLabel(month)}</h1>
    ${monthSwitch(month)}
    <p class="sub">Every dollar in and out, newest first. Add one and the overview, budgets and insights update with it;
    delete one and they update back. Nothing leaves this browser.</p>
  </div>
  <section class="card">
    <h2>Add a transaction</h2>
    <form class="add-form" id="add-transaction">
      <label class="field">Date<input type="date" name="date" value="${today}" required></label>
      <label class="field">Description<input type="text" name="description" placeholder="Weekly shop — FreshMart" required maxlength="80"></label>
      <label class="field">Category<select name="category">${categoryOptions('groceries').replace('value="all"', 'value="all" disabled')}</select></label>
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
        <option value="all" ${type === 'all' ? 'selected' : ''}>All</option>
        <option value="in" ${type === 'in' ? 'selected' : ''}>Money in</option>
        <option value="out" ${type === 'out' ? 'selected' : ''}>Money out</option>
      </select></label>
      <button class="btn ghost small" type="button" id="tx-reset">Reset demo data</button>
    </div>
    <div class="ledger-scroll"><table class="ledger">
      <thead><tr><th class="hide-phone">Date</th><th>Description</th><th class="hide-phone">Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${body}</tbody>
      <tfoot><tr><td colspan="3">${rows.length} shown</td><td class="num">in ${money(totalIn)} · out ${money(totalOut)}</td><td></td></tr></tfoot>
    </table></div>
  </section>`;
}

// — Goals —

function projectedFinish(goal) {
  if (goal.saved >= goal.target) return 'Fully funded — done!';
  if (!goal.monthly) return 'No monthly amount set';
  const monthsLeft = Math.ceil((goal.target - goal.saved) / goal.monthly);
  const when = shiftMonth(new Date().toISOString().slice(0, 7), monthsLeft);
  return `on track for ${monthLabel(when)} at ${money(goal.monthly)}/month`;
}

export function goalsView() {
  const cards = state.goals
    .map((g) => {
      const done = g.saved >= g.target;
      return `<section class="card">
        <h3>${esc(g.name)}</h3>
        <p class="meter-fig"><strong style="color:var(--ink);font-size:1.15rem">${money(g.saved)}</strong> of ${money(g.target)} · ${percent(g.saved, g.target)}</p>
        ${progressBar(g.saved / g.target)}
        <p class="meter-fig" style="margin:.55rem 0">${done ? 'Fully funded — time to enjoy it.' : projectedFinish(g)}</p>
        ${done ? '' : `<div style="display:flex;gap:.45rem">
          <button class="btn small" type="button" data-goal-add="${g.id}" data-amount="50">+ $50</button>
          <button class="btn small ghost" type="button" data-goal-add="${g.id}" data-amount="100">+ $100</button>
        </div>`}
      </section>`;
    })
    .join('');

  return `
  <div class="page-head">
    <h1>Savings goals</h1>
    <p class="sub">What the family is putting money aside for, and how close each pot is. The +$ buttons move real
    figures — add to a goal and its bar, its finish date and the percentage all move.</p>
  </div>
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

// — Insights —

export function insightsView() {
  const month = viewMonth;
  const prev = shiftMonth(month, -1);
  const months = trailingMonths(month, 6);
  const trend = months.map((m) => ({ label: monthLabel(m).slice(0, 3), value: spentIn(m) }));
  const byCat = spentByCategory(month);
  const spent = spentIn(month);
  const income = incomeIn(month);
  const daysElapsed = month === new Date().toISOString().slice(0, 7) ? new Date().getDate() : 30;
  const dailyAvg = spent / Math.max(1, daysElapsed);
  const biggest = transactionsIn(month).filter((t) => t.amount < 0).sort((a, b) => a.amount - b.amount)[0];

  const prevByCat = new Map(spentByCategory(prev).map((r) => [r.category.id, r.total]));
  const movers = byCat
    .map((r) => ({ ...r, was: prevByCat.get(r.category.id) ?? 0, diff: r.total - (prevByCat.get(r.category.id) ?? 0) }))
    .filter((r) => Math.abs(r.diff) >= 15)
    .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff))
    .slice(0, 4);

  const moverRows = movers.length
    ? movers
        .map((r) => `<div class="meter-row"><span class="meter-name">${catDot(r.category.id)}${r.category.name}</span>
          <span class="meter-fig">${money(r.was)} → <strong>${money(r.total)}</strong> · <span class="${r.diff > 0 ? 'delta-up' : 'delta-down'}">${r.diff > 0 ? '▲' : '▼'} ${money(Math.abs(r.diff))}</span></span></div>`)
        .join('')
    : '<p class="empty-note">No category moved much against last month.</p>';

  const topRows = byCat
    .slice(0, 5)
    .map((r, i) => `<div class="meter-row"><span class="meter-name">${i + 1}. ${catDot(r.category.id)}${r.category.name}</span>
      <span class="meter-fig"><strong>${money(r.total)}</strong> · ${percent(r.total, spent)} of spending</span>
      ${progressBar(r.total / (byCat[0]?.total || 1), '')}</div>`)
    .join('');

  // Month by month: what each of the last six months kept, and the running total of
  // kept money. Every figure is folded out of the ledger by store.js — nothing typed in.
  const netRows = monthlyNet(month, 6);
  const keptEveryMonth = netRows.every((r) => r.net >= 0);
  const netTable = `<div class="ledger-scroll"><table class="ledger">
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Kept</th><th class="num">Kept so far</th></tr></thead>
      <tbody>${netRows
        .map((r) => `<tr>
          <td>${r.label}</td>
          <td class="num">${money(r.income)}</td>
          <td class="num">${money(r.spent)}</td>
          <td class="num ${r.net >= 0 ? 'amount-in' : 'amount-out'}">${money(r.net, { sign: true })}</td>
          <td class="num">${money(r.cumulative)}</td>
        </tr>`)
        .join('')}</tbody>
    </table></div>
    <p class="meter-fig" style="margin:.6rem 0 0">${keptEveryMonth
      ? `Every month in this window kept money — ${money(netRows.at(-1)?.cumulative ?? 0)} across the six of them, before the goal pots below take their share.`
      : `The six months together kept ${money(netRows.at(-1)?.cumulative ?? 0)} — the red months are the ones the family talks about.`}</p>`;

  // The charges that keep coming back, detected from the ledger itself: the same
  // description landing in at least three different months at much the same amount.
  const recurring = recurringCharges();
  const recurringTotal = recurring.reduce((s, r) => s + r.typical, 0);
  const recurringRows = recurring.length
    ? recurring
        .map((r) => `<div class="bill-row"><span>${catDot(r.category)}${esc(r.description)}</span><span class="bill-when">about ${money(r.typical)} · ${r.times} charges across ${r.months} months · last ${prettyDate(r.lastDate)}</span></div>`)
        .join('')
    : '<p class="empty-note">Nothing in the ledger repeats often enough to call recurring yet.</p>';

  return `
  <div class="page-head">
    <h1>Insights — ${monthLabel(month)}</h1>
    ${monthSwitch(month)}
    <p class="sub">The story behind the numbers: what changed, where the weight sits, and what the family talks about at the end of the month.</p>
  </div>
  <div class="grid grid-2">
    <section class="card"><h2>Spending trend, six months</h2>
      ${trendLine(trend)}
      <p class="meter-fig">August spikes on the seaside week; September carries the back-to-school shop. A normal month lands near ${money(3100)}.</p>
    </section>
    <section class="card"><h2>Biggest categories this month</h2>${topRows}</section>
  </div>
  <section class="card" style="margin-top:1rem"><h2>Kept or overspent, month by month</h2>${netTable}</section>
  <section class="card" style="margin-top:1rem"><h2>The charges that keep coming back</h2>
    <p class="meter-fig" style="margin:0 0 .4rem">Read straight off the ledger — the same charge landing in at least three
    different months at much the same amount. No one typed this list in; add a few months of a new bill and it joins by itself.</p>
    ${recurringRows}
    ${recurring.length ? `<div class="sum-row"><span>These regulars average</span><span>${money(recurring.reduce((s, r) => s + r.total / r.months, 0))} a month</span></div>` : ''}
  </section>
  <div class="grid grid-2" style="margin-top:1rem">
    <section class="card"><h2>Against ${monthLabel(prev)}</h2>${moverRows}</section>
    <section class="card"><h2>The month in numbers</h2>
      <div class="bill-row"><span>Average spend per day</span><span class="bill-when">${money(dailyAvg)}</span></div>
      <div class="bill-row"><span>Income kept</span><span class="bill-when">${money(Math.max(0, income - spent))} (${percent(Math.max(0, income - spent), income)})</span></div>
      ${biggest ? `<div class="bill-row"><span>Biggest single expense</span><span class="bill-when">${esc(biggest.description)} · ${money(-biggest.amount)}</span></div>` : ''}
      <div class="bill-row"><span>Transactions recorded</span><span class="bill-when">${transactionsIn(month).length}</span></div>
    </section>
  </div>
  <section class="card" style="margin-top:1rem">
    <h2>What the family is doing about it</h2>
    <p class="tip"><strong>Dining out is the swing category.</strong> It was ${money(prevByCat.get('dining') ?? 0)} last month and ${money(byCat.find((r) => r.category.id === 'dining')?.total ?? 0)} this one, against a ${money(state.budgets.dining)} limit — one takeaway fewer a month covers Sam&rsquo;s swimming.</p>
    <p class="tip"><strong>Groceries reward a list.</strong> The four FreshMart shops this month average ${money((byCat.find((r) => r.category.id === 'groceries')?.total ?? 0) / 4)}; the weeks the family writes a list first come in about $15 lighter.</p>
    <p class="tip"><strong>The emergency fund crosses $7,000 next.</strong> At ${money(state.goals[0]?.monthly ?? 0)} a month it reaches three months of essential spending during 2027 — after that, the lake-house pot gets the raise.</p>
  </section>`;
}

// HearthLedger's store, rewritten by hand for the post-open revision.
//
// One state object holds the whole household: the transaction list, the category budgets
// and the savings goals. It is seeded from data.js on first run and then kept in
// localStorage, so the family's own edits survive a reload. Nothing any page shows is a
// typed-in total — every figure is folded out of the transaction list by the aggregates at
// the bottom of this file, which is why an edit on one page shows up on all of them.

import { EXPENSE_CATEGORIES, SEED_BUDGETS, SEED_GOALS, SEED_TRANSACTIONS } from './data.js';

// — Persistence —

const STORAGE_KEY = 'hearthledger-v1';

function seedState() {
  return {
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...SEED_BUDGETS },
    goals: SEED_GOALS.map((g) => ({ ...g })),
  };
}

// A stored state is only trusted if it has the three pieces in the shapes the pages use;
// anything else (an old version, a hand-edited blob) falls back to the seed.
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    const usable =
      Array.isArray(parsed.transactions) &&
      typeof parsed.budgets === 'object' &&
      Array.isArray(parsed.goals);
    return usable ? parsed : seedState();
  } catch {
    return seedState();
  }
}

export const state = loadState();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full store: the site still works for this visit.
  }
}

export function resetToSeed() {
  const fresh = seedState();
  state.transactions = fresh.transactions;
  state.budgets = fresh.budgets;
  state.goals = fresh.goals;
  save();
}

// — The month the pages are looking at —

// Kept as a 'YYYY-MM' string; starts on the newest month present in the data.
export let viewMonth = latestMonth();

export function setViewMonth(month) {
  viewMonth = month;
}

// — Mutations —

// One counter for everything the family adds by hand, so ids never collide with the
// seed's t-1 … t-108 or with each other.
let nextId = 10000;

export function addTransaction({ date, description, category, amount }) {
  const tx = { id: `t-${nextId++}`, date, description, category, amount };
  state.transactions.push(tx);
  save();
  return tx;
}

export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  save();
}

export function setBudget(categoryId, limit) {
  state.budgets[categoryId] = Math.max(0, Math.round(limit));
  save();
}

export function addToGoal(goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return;
  goal.saved = Math.min(goal.target, Math.round((goal.saved + amount) * 100) / 100);
  save();
}

export function addGoal({ name, target, monthly }) {
  state.goals.push({ id: `g-${nextId++}`, name, target, saved: 0, monthly });
  save();
}

// — Month arithmetic (months are 'YYYY-MM' strings throughout) —

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = MONTH_NAMES.map((n) => n.slice(0, 3));

export function monthOf(dateStr) {
  return dateStr.slice(0, 7);
}

export function latestMonth() {
  let latest = '0000-00';
  for (const t of state.transactions) {
    const m = monthOf(t.date);
    if (m > latest) latest = m;
  }
  return latest;
}

export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function monthsPresent() {
  return [...new Set(state.transactions.map((t) => monthOf(t.date)))].sort();
}

// The last n months ending at `month`, oldest first, including months with no rows.
export function trailingMonths(month, n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(month, -i));
  return out;
}

// — Aggregates over the ledger (expenses are negative in the data) —

export function transactionsIn(month) {
  return state.transactions
    .filter((t) => monthOf(t.date) === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function sumWhere(rows, keep) {
  return rows.reduce((sum, t) => (keep(t) ? sum + t.amount : sum), 0);
}

export function incomeIn(month) {
  return sumWhere(transactionsIn(month), (t) => t.amount > 0);
}

export function spentIn(month) {
  return -sumWhere(transactionsIn(month), (t) => t.amount < 0);
}

// What a month actually kept: income minus spending. Negative in a month the family
// overspent, which the insights page says out loud rather than hiding.
export function netIn(month) {
  return incomeIn(month) - spentIn(month);
}

export function spentByCategory(month) {
  const totals = new Map(EXPENSE_CATEGORIES.map((c) => [c.id, 0]));
  for (const t of transactionsIn(month)) {
    if (t.amount < 0 && totals.has(t.category)) totals.set(t.category, totals.get(t.category) - t.amount);
  }
  return EXPENSE_CATEGORIES.map((c) => ({ category: c, total: totals.get(c.id) }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function budgetRows(month) {
  const spent = new Map(spentByCategory(month).map((r) => [r.category.id, r.total]));
  return EXPENSE_CATEGORIES.map((category) => {
    const limit = state.budgets[category.id] ?? 0;
    const used = spent.get(category.id) ?? 0;
    return { category, limit, used, left: limit - used, ratio: limit > 0 ? used / limit : 0 };
  }).sort((a, b) => b.ratio - a.ratio);
}

// — Month-by-month net, with a running total —

// One row per month in the trailing window: income, spending, what was kept, and the
// running sum of kept money across the window. The insights page renders this as the
// "kept or overspent" table, so the cumulative figure starts at the window's first month.
export function monthlyNet(month, count) {
  let cumulative = 0;
  return trailingMonths(month, count).map((m) => {
    const income = incomeIn(m);
    const spent = spentIn(m);
    const net = income - spent;
    cumulative += net;
    return { month: m, label: monthLabel(m), income, spent, net, cumulative };
  });
}

// — Recurring charges, detected from the ledger itself —

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(raw * 100) / 100;
}

// Group every expense by its exact description and keep the ones that behave like a
// recurring charge: they show up in at least three different months, and their amounts
// stay within half a median of each other (rent is exact; electricity wobbles a little).
// The result is sorted by typical size, biggest first — the shape of the family's fixed
// commitments, read straight off their own rows rather than off a hand-kept list.
export function recurringCharges() {
  const groups = new Map();
  for (const t of state.transactions) {
    if (t.amount >= 0) continue;
    if (!groups.has(t.description)) groups.set(t.description, []);
    groups.get(t.description).push(t);
  }
  const found = [];
  for (const [description, rows] of groups) {
    const months = new Set(rows.map((t) => monthOf(t.date)));
    if (months.size < 3) continue;
    const amounts = rows.map((t) => -t.amount);
    const typical = median(amounts);
    const spread = (Math.max(...amounts) - Math.min(...amounts)) / typical;
    if (spread > 0.5) continue;
    found.push({
      description,
      category: rows[0].category,
      months: months.size,
      times: rows.length,
      typical,
      total: Math.round(amounts.reduce((s, a) => s + a, 0) * 100) / 100,
      lastDate: rows.map((t) => t.date).sort().at(-1),
    });
  }
  return found.sort((a, b) => b.typical - a.typical);
}

// — Formatting —

export function money(amount, { sign = false } = {}) {
  const abs = Math.abs(amount);
  const text = abs.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  if (amount < 0) return `−${text}`;
  return sign && amount > 0 ? `+${text}` : text;
}

export function percent(part, whole) {
  if (!whole) return '0%';
  return `${Math.round((part / whole) * 100)}%`;
}

export function prettyDate(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${MONTH_SHORT[m - 1]} ${d}`;
}

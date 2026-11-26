// HearthLedger's store: the household's money as one small state object, kept in localStorage
// so the family's own edits survive a reload, and every aggregate the pages show computed from
// the transaction list — nothing on the site is a typed-in total.

import { EXPENSE_CATEGORIES, SEED_BUDGETS, SEED_GOALS, SEED_TRANSACTIONS } from './data.js';

const STORAGE_KEY = 'hearthledger-v1';

function seedState() {
  return {
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...SEED_BUDGETS },
    goals: SEED_GOALS.map((g) => ({ ...g })),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || typeof parsed.budgets !== 'object' || !Array.isArray(parsed.goals)) {
      return seedState();
    }
    return parsed;
  } catch {
    return seedState();
  }
}

export const state = loadState();

// The month the pages are looking at, as 'YYYY-MM'. Starts on the newest month in the data.
export let viewMonth = latestMonth();

export function setViewMonth(month) {
  viewMonth = month;
}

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

// — Transactions —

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

// — Month helpers —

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
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${names[m - 1]} ${y}`;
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

// — Aggregates (all money in dollars, expenses negative in the data) —

export function transactionsIn(month) {
  return state.transactions
    .filter((t) => monthOf(t.date) === month)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function incomeIn(month) {
  return transactionsIn(month).reduce((sum, t) => sum + (t.amount > 0 ? t.amount : 0), 0);
}

export function spentIn(month) {
  return -transactionsIn(month).reduce((sum, t) => sum + (t.amount < 0 ? t.amount : 0), 0);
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
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1]} ${d}`;
}

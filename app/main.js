// HearthLedger's entry point, rewritten by hand for the post-open revision.
//
// A small hash router plus the wiring for every control the views render:
//   #/               overview      #/budgets     category budgets
//   #/transactions   the ledger    #/goals       savings goals
//   #/insights       the story behind the numbers
// The views are pure HTML strings; this file puts them on the page and makes their
// buttons and forms do things. window.__shotReady is false while a page renders and
// true once it is on screen, so a screenshot script knows when to capture.

import {
  addGoal,
  addToGoal,
  addTransaction,
  deleteTransaction,
  resetToSeed,
  setBudget,
  setViewMonth,
  shiftMonth,
  viewMonth,
} from './store.js';
import { budgetsView, dashboardView, goalsView, insightsView, transactionsView } from './views.js';

const app = document.getElementById('app');

const TITLES = {
  dashboard: 'HearthLedger — the Marlowe household budget',
  transactions: 'Transactions | HearthLedger',
  budgets: 'Budgets | HearthLedger',
  goals: 'Savings goals | HearthLedger',
  insights: 'Insights | HearthLedger',
};

const VIEWS = {
  dashboard: () => dashboardView(),
  budgets: () => budgetsView(),
  goals: () => goalsView(),
  insights: () => insightsView(),
  transactions: () => transactionsView(txFilters),
};

// The ledger's filters live here, outside the render, so they survive a re-render
// after adding or deleting a row — the search box does not forget what was typed.
const txFilters = { query: '', category: 'all', type: 'all' };

// — Routing —

// First matching prefix wins; anything unrecognised is the overview.
function route() {
  const hash = location.hash || '#/';
  for (const name of ['transactions', 'budgets', 'goals', 'insights']) {
    if (hash.startsWith(`#/${name}`)) return name;
  }
  return 'dashboard';
}

function render() {
  window.__shotReady = false;
  const page = route();
  document.title = TITLES[page];
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  app.innerHTML = VIEWS[page]();
  wire(page);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// — Wiring shared by every page: the month switcher —

function wire(page) {
  for (const btn of app.querySelectorAll('[data-month-shift]')) {
    btn.addEventListener('click', () => {
      setViewMonth(shiftMonth(viewMonth, Number(btn.dataset.monthShift)));
      render();
    });
  }
  if (page === 'transactions') wireTransactions();
  if (page === 'budgets') wireBudgets();
  if (page === 'goals') wireGoals();
}

// — Transactions: the add form, the three filters, delete, reset —

function wireTransactions() {
  app.querySelector('#add-transaction').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const amount = Math.abs(Number(form.get('amount')));
    if (!amount || !form.get('description')) return;
    addTransaction({
      date: String(form.get('date')),
      description: String(form.get('description')).trim(),
      category: String(form.get('category')),
      amount: form.get('kind') === 'in' ? amount : -amount,
    });
    render();
  });

  // Re-rendering on every keystroke would lose the caret, so after the render the
  // fresh search box is refocused with the caret put back at the end of the query.
  const search = app.querySelector('#tx-search');
  search.addEventListener('input', () => {
    txFilters.query = search.value;
    render();
    const again = app.querySelector('#tx-search');
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  });
  app.querySelector('#tx-category').addEventListener('change', (event) => {
    txFilters.category = event.target.value;
    render();
  });
  app.querySelector('#tx-type').addEventListener('change', (event) => {
    txFilters.type = event.target.value;
    render();
  });
  for (const btn of app.querySelectorAll('[data-delete]')) {
    btn.addEventListener('click', () => {
      deleteTransaction(btn.dataset.delete);
      render();
    });
  }
  app.querySelector('#tx-reset').addEventListener('click', () => {
    resetToSeed();
    txFilters.query = '';
    txFilters.category = 'all';
    txFilters.type = 'all';
    render();
  });
}

// — Budgets: one limit form per category row —

function wireBudgets() {
  for (const form of app.querySelectorAll('.limit-form')) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const limit = Number(new FormData(form).get('limit'));
      if (Number.isFinite(limit)) setBudget(form.dataset.limitFor, limit);
      render();
    });
  }
}

// — Goals: the +$ buttons and the new-goal form —

function wireGoals() {
  for (const btn of app.querySelectorAll('[data-goal-add]')) {
    btn.addEventListener('click', () => {
      addToGoal(btn.dataset.goalAdd, Number(btn.dataset.amount));
      render();
    });
  }
  app.querySelector('#add-goal').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const target = Number(form.get('target'));
    if (!form.get('name') || !target) return;
    addGoal({ name: String(form.get('name')).trim(), target, monthly: Number(form.get('monthly')) || 0 });
    render();
  });
}

// — Boot —

window.addEventListener('hashchange', render);
render();

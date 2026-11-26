// HearthLedger's entry point: a small hash router and the wiring for every control the views
// render. Routes:
//   #/               overview      #/budgets     category budgets
//   #/transactions   the ledger    #/goals       savings goals
//   #/insights       the story behind the numbers
// window.__shotReady is false while a page renders and true once it is on screen, so a
// screenshot script knows when to capture.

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

// The ledger's filters live here so they survive a re-render after adding a row.
const txFilters = { query: '', category: 'all', type: 'all' };

function route() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#/transactions')) return 'transactions';
  if (hash.startsWith('#/budgets')) return 'budgets';
  if (hash.startsWith('#/goals')) return 'goals';
  if (hash.startsWith('#/insights')) return 'insights';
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
  app.innerHTML =
    page === 'transactions'
      ? transactionsView(txFilters)
      : page === 'budgets'
        ? budgetsView()
        : page === 'goals'
          ? goalsView()
          : page === 'insights'
            ? insightsView()
            : dashboardView();
  wire(page);
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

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

window.addEventListener('hashchange', render);
render();

// HearthLedger's seed data: the Marlowe household — Maya, Tom and two kids in a rented
// three-bedroom — and their money from June to November 2026. Amounts are dollars; expenses are
// negative, income positive. The store (store.js) loads this on first run and then keeps the
// household's own edits in localStorage, so every figure on the site is computed from these rows.

export const EXPENSE_CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#a9502c' },
  { id: 'groceries', name: 'Groceries', color: '#5f7f3a' },
  { id: 'utilities', name: 'Utilities', color: '#c08a1e' },
  { id: 'transport', name: 'Transport', color: '#46689c' },
  { id: 'dining', name: 'Dining out', color: '#9c4667' },
  { id: 'health', name: 'Health', color: '#2f7e6e' },
  { id: 'kids', name: 'Kids & school', color: '#6e56a8' },
  { id: 'leisure', name: 'Leisure', color: '#c2613a' },
  { id: 'home', name: 'Home & garden', color: '#7c5a3e' },
  { id: 'other', name: 'Other', color: '#8a8d93' },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', color: '#2f5d43' },
  { id: 'side', name: 'Side work', color: '#7a9a4d' },
  { id: 'other-in', name: 'Other income', color: '#b7a642' },
];

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function categoryById(id) {
  return ALL_CATEGORIES.find((c) => c.id === id) ?? ALL_CATEGORIES[ALL_CATEGORIES.length - 1];
}

// Monthly spending limits the family agreed at the kitchen table, per expense category.
export const SEED_BUDGETS = {
  housing: 1500,
  groceries: 720,
  utilities: 280,
  transport: 260,
  dining: 180,
  health: 160,
  kids: 240,
  leisure: 170,
  home: 130,
  other: 110,
};

// Savings goals: target and what is already set aside, plus the monthly amount the family
// moves into each one on payday.
export const SEED_GOALS = [
  { id: 'g-emergency', name: 'Emergency fund', target: 10000, saved: 6350, monthly: 250 },
  { id: 'g-lake', name: 'A week at the lake, July 2027', target: 2400, saved: 950, monthly: 120 },
  { id: 'g-bike', name: "Tom's new bike", target: 650, saved: 210, monthly: 60 },
  { id: 'g-sofa', name: 'Replace the sofa', target: 800, saved: 800, monthly: 0 },
];

// Bills that land every month whether anyone remembers them or not, with the day they are due.
export const RECURRING_BILLS = [
  { name: 'Rent — 14 Willow Lane', amount: 1350, dueDay: 1 },
  { name: 'Electricity — City Power', amount: 96, dueDay: 6 },
  { name: 'Broadband — Northlink', amount: 59, dueDay: 9 },
  { name: 'Water & waste — City Utilities', amount: 48, dueDay: 14 },
  { name: 'Home insurance — Haven Mutual', amount: 142, dueDay: 15 },
  { name: 'Phones — two lines, Pico Mobile', amount: 74, dueDay: 21 },
];

// One row per transaction: [date, description, category, amount].
const ROWS = [
  // — November 2026 (the current month, kept in full) —
  ['2026-11-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-11-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-11-02', 'Weekly shop — FreshMart', 'groceries', -118.4],
  ['2026-11-03', 'Bus passes — two adults, monthly', 'transport', -96],
  ['2026-11-04', 'Pharmacy — prescriptions', 'health', -42.6],
  ['2026-11-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-11-06', 'Electricity — City Power', 'utilities', -96.2],
  ['2026-11-07', 'Saturday market — vegetables & eggs', 'groceries', -54.75],
  ['2026-11-08', 'Pizza night — Forno Bravo', 'dining', -38.5],
  ['2026-11-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-11-09', 'School trip contribution — June', 'kids', -45],
  ['2026-11-10', 'Weekly shop — FreshMart', 'groceries', -124.9],
  ['2026-11-11', 'Fuel — the estate car', 'transport', -52.3],
  ['2026-11-12', 'Side work — Maya, tutoring (4 sessions)', 'side', 240],
  ['2026-11-13', 'Cinema — family matinee', 'leisure', -36],
  ['2026-11-14', 'Water & waste — City Utilities', 'utilities', -48.35],
  ['2026-11-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-11-15', 'New winter boots — Sam', 'kids', -64.99],
  ['2026-11-16', 'Weekly shop — FreshMart', 'groceries', -109.6],
  ['2026-11-17', 'Dentist — check-up, June', 'health', -55],
  ['2026-11-18', 'Coffee & cake — Maple Café', 'dining', -18.75],
  ['2026-11-19', 'Light bulbs & batteries — Hartley Hardware', 'home', -23.4],
  ['2026-11-20', 'Side work — Tom, weekend inventory shift', 'side', 180],
  ['2026-11-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-11-21', 'Saturday market — meat & cheese', 'groceries', -61.2],
  ['2026-11-22', 'Swimming — family swim, leisure centre', 'leisure', -21.5],
  ['2026-11-23', 'Weekly shop — FreshMart', 'groceries', -131.85],
  ['2026-11-24', 'Train tickets — visiting Grandma Rose', 'transport', -88],
  ['2026-11-24', 'Birthday gift — nephew Leo', 'other', -30],
  ['2026-11-25', 'School photos — both kids', 'kids', -38],
  ['2026-11-25', 'Takeaway — Golden Wok', 'dining', -42.9],
  ['2026-11-26', 'Prescription refill & vitamins', 'health', -28.4],
  // — October 2026 —
  ['2026-10-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-10-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-10-03', 'Weekly shop — FreshMart', 'groceries', -121.3],
  ['2026-10-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-10-06', 'Electricity — City Power', 'utilities', -88.4],
  ['2026-10-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-10-10', 'Weekly shop — FreshMart', 'groceries', -115.2],
  ['2026-10-12', 'Car service & MOT', 'transport', -214],
  ['2026-10-14', 'Water & waste — City Utilities', 'utilities', -46.9],
  ['2026-10-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-10-17', 'Weekly shop — FreshMart', 'groceries', -128.45],
  ['2026-10-19', 'Halloween costumes — both kids', 'kids', -52.5],
  ['2026-10-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-10-22', 'Dinner out — anniversary, Osteria Luna', 'dining', -96],
  ['2026-10-24', 'Weekly shop — FreshMart', 'groceries', -119.8],
  ['2026-10-26', 'Side work — Maya, tutoring (3 sessions)', 'side', 180],
  ['2026-10-28', 'Garden — bulbs & compost', 'home', -34.6],
  ['2026-10-30', 'Fuel — the estate car', 'transport', -48.9],
  // — September 2026 —
  ['2026-09-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-09-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-09-03', 'School shoes & uniforms', 'kids', -132],
  ['2026-09-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-09-06', 'Electricity — City Power', 'utilities', -81.7],
  ['2026-09-08', 'Weekly shop — FreshMart', 'groceries', -126.1],
  ['2026-09-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-09-12', 'Textbooks & stationery', 'kids', -74.5],
  ['2026-09-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-09-15', 'Weekly shop — FreshMart', 'groceries', -117.65],
  ['2026-09-19', 'Back-to-school shop — FreshMart', 'groceries', -142.3],
  ['2026-09-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-09-24', 'Weekly shop — FreshMart', 'groceries', -108.9],
  ['2026-09-26', 'Football boots — Sam', 'kids', -49.99],
  ['2026-09-27', 'Lunch out — The Copper Pan', 'dining', -44.2],
  ['2026-09-29', 'Fuel — the estate car', 'transport', -51.4],
  // — August 2026 (the seaside week) —
  ['2026-08-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-08-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-08-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-08-06', 'Electricity — City Power', 'utilities', -79.3],
  ['2026-08-08', 'Weekly shop — FreshMart', 'groceries', -104.7],
  ['2026-08-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-08-10', 'Seaside cottage — four nights', 'leisure', -420],
  ['2026-08-11', 'Fish & chips on the pier', 'dining', -36.8],
  ['2026-08-12', 'Fuel — drive to the coast', 'transport', -63.2],
  ['2026-08-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-08-18', 'Weekly shop — FreshMart', 'groceries', -98.4],
  ['2026-08-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-08-25', 'Weekly shop — FreshMart', 'groceries', -112.55],
  ['2026-08-29', 'Ice creams & arcade — last day of summer', 'leisure', -28.6],
  // — July 2026 —
  ['2026-07-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-07-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-07-04', 'Barbecue food — FreshMart', 'groceries', -86.9],
  ['2026-07-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-07-06', 'Electricity — City Power', 'utilities', -84.1],
  ['2026-07-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-07-11', 'Paddling pool & garden hose', 'home', -57.25],
  ['2026-07-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-07-16', 'Weekly shop — FreshMart', 'groceries', -121.75],
  ['2026-07-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-07-23', 'Weekly shop — FreshMart', 'groceries', -105.3],
  ['2026-07-30', 'Summer club — both kids, two weeks', 'kids', -180],
  // — June 2026 —
  ['2026-06-01', 'Rent — 14 Willow Lane', 'housing', -1350],
  ['2026-06-01', 'Salary — Maya, Northgate School', 'salary', 3120],
  ['2026-06-05', 'Salary — Tom, Fieldstone Logistics', 'salary', 2680],
  ['2026-06-06', 'Electricity — City Power', 'utilities', -92.55],
  ['2026-06-07', 'Weekly shop — FreshMart', 'groceries', -119.45],
  ['2026-06-09', 'Broadband — Northlink', 'utilities', -59],
  ['2026-06-13', 'Weekly shop — FreshMart', 'groceries', -111.2],
  ['2026-06-15', 'Home insurance — Haven Mutual', 'housing', -142],
  ['2026-06-18', 'Bike repair — June’s brakes', 'transport', -38.5],
  ['2026-06-21', 'Phones — Pico Mobile', 'utilities', -74],
  ['2026-06-24', 'Weekly shop — FreshMart', 'groceries', -123.6],
  ['2026-06-27', 'Picnic & park café', 'dining', -24.35],
];

export const SEED_TRANSACTIONS = ROWS.map(([date, description, category, amount], i) => ({
  id: `t-${i + 1}`,
  date,
  description,
  category,
  amount,
}));

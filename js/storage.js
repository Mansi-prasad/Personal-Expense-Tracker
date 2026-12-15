// Handles saving and loading transactions & monthly budget from localStorage

export const STORAGE_KEYS = {
  TRANSACTIONS: "expense_tracker_transactions_v1",
  BUDGET: "expense_tracker_budget_v1",
};

export const DEFAULT_BUDGET = 35000;

const STARTER_TRANSACTIONS = [
  {
    id: "tx_demo_1",
    type: "expense",
    title: "Blinkit Groceries & Milk",
    amount: 1240,
    category: "groceries",
    paymentMode: "upi",
    date: "2026-12-12",
    notes: "Vegetables & dairy",
  },
  {
    id: "tx_demo_2",
    type: "expense",
    title: "House Rent & Maintenance",
    amount: 18500,
    category: "housing",
    paymentMode: "netbanking",
    date: "2026-12-01",
    notes: "Flat rent",
  },
  {
    id: "tx_demo_3",
    type: "income",
    title: "Monthly Salary Credit",
    amount: 75000,
    category: "salary",
    paymentMode: "netbanking",
    date: "2026-12-01",
    notes: "Direct credit",
  },
];

export function getTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (raw === null) {
      // First visit: seed starter entries so the dashboard isn't blank
      saveTransactions(STARTER_TRANSACTIONS);
      return [...STARTER_TRANSACTIONS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error("Could not read transactions from storage:", err);
    return [];
  }
}

export function saveTransactions(transactions) {
  try {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  } catch (err) {
    console.error("Could not save transactions to storage:", err);
  }
}

export function getBudget() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BUDGET);
    if (raw === null) return DEFAULT_BUDGET;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : DEFAULT_BUDGET;
  } catch (err) {
    console.error("Could not read budget from storage:", err);
    return DEFAULT_BUDGET;
  }
}

export function saveBudget(amount) {
  try {
    localStorage.setItem(STORAGE_KEYS.BUDGET, String(amount));
  } catch (err) {
    console.error("Could not save budget to storage:", err);
  }
}

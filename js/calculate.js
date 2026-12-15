// Pure helpers for formatting, filtering, sorting, and financial calculations

export const CATEGORIES = {
  groceries: { label: "Groceries & Ration", badge: "Groceries", icon: "🛒" },
  food: { label: "Food & Dining", badge: "Food", icon: "🍽️" },
  housing: { label: "Rent & Maintenance", badge: "Housing", icon: "🏠" },
  utilities: { label: "Bills & Recharge", badge: "Bills", icon: "⚡" },
  transport: { label: "Travel & Fuel", badge: "Travel", icon: "🚇" },
  shopping: { label: "Shopping", badge: "Shopping", icon: "🛍️" },
  health: { label: "Medical & Pharmacy", badge: "Health", icon: "💊" },
  family: { label: "Family & Transfers", badge: "Family", icon: "👪" },
  entertainment: { label: "Entertainment", badge: "Fun", icon: "🎬" },
  salary: { label: "Salary", badge: "Salary", icon: "💼" },
  freelance: { label: "Business / Freelance", badge: "Business", icon: "💻" },
  other: { label: "Other", badge: "Other", icon: "📌" },
};

export const PAYMENT_MODES = {
  upi: "UPI",
  cash: "Cash",
  card: "Card",
  netbanking: "Net Banking",
};

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount) {
  const num = Number(amount) || 0;
  return inrFormatter.format(num);
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function getCategoryMeta(categoryKey) {
  return CATEGORIES[categoryKey] || CATEGORIES.other;
}

export function getPaymentLabel(modeKey) {
  return PAYMENT_MODES[modeKey] || "Other";
}

export function filterAndSortTransactions(transactions, filters) {
  const search = (filters.search || "").trim().toLowerCase();

  const filtered = transactions.filter((tx) => {
    if (filters.type !== "all" && tx.type !== filters.type) return false;
    if (filters.category !== "all" && tx.category !== filters.category) return false;
    if (filters.payment !== "all" && tx.paymentMode !== filters.payment) return false;
    if (filters.month && !tx.date.startsWith(filters.month)) return false;

    if (search) {
      const catLabel = getCategoryMeta(tx.category).label.toLowerCase();
      const payLabel = getPaymentLabel(tx.paymentMode).toLowerCase();
      const haystack = `${tx.title} ${tx.notes || ""} ${catLabel} ${payLabel}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.sort) {
      case "date-asc":
        return a.date.localeCompare(b.date);
      case "amount-desc":
        return b.amount - a.amount;
      case "amount-asc":
        return a.amount - b.amount;
      case "date-desc":
      default:
        return b.date.localeCompare(a.date);
    }
  });
}

export function calculateSummary(transactions, budget) {
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const tx of transactions) {
    if (tx.type === "income") {
      totalIncome += tx.amount;
      incomeCount += 1;
    } else {
      totalExpenses += tx.amount;
      expenseCount += 1;
    }
  }

  const netBalance = totalIncome - totalExpenses;
  const budgetRemaining = budget - totalExpenses;
  const budgetUsedPercent = budget > 0 ? (totalExpenses / budget) * 100 : 0;

  return {
    totalIncome,
    totalExpenses,
    netBalance,
    incomeCount,
    expenseCount,
    budget,
    budgetRemaining,
    budgetUsedPercent,
  };
}

export function calculateCategoryBreakdown(transactions) {
  const expenses = transactions.filter((tx) => tx.type === "expense");
  const total = expenses.reduce((sum, tx) => sum + tx.amount, 0);

  if (total === 0) return [];

  const grouped = {};
  for (const tx of expenses) {
    grouped[tx.category] = (grouped[tx.category] || 0) + tx.amount;
  }

  return Object.entries(grouped)
    .map(([category, amount]) => ({
      category,
      label: getCategoryMeta(category).label,
      amount,
      percent: (amount / total) * 100,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function calculatePaymentSplit(transactions) {
  const expenses = transactions.filter((tx) => tx.type === "expense");
  const total = expenses.reduce((sum, tx) => sum + tx.amount, 0);

  const totals = { netbanking: 0, upi: 0, card: 0, cash: 0 };
  for (const tx of expenses) {
    const mode = totals[tx.paymentMode] !== undefined ? tx.paymentMode : "cash";
    totals[mode] += tx.amount;
  }

  return {
    total,
    items: [
      { key: "netbanking", label: "Net Banking", amount: totals.netbanking },
      { key: "upi", label: "UPI", amount: totals.upi },
      { key: "card", label: "Card", amount: totals.card },
      { key: "cash", label: "Cash", amount: totals.cash },
    ].map((item) => ({
      ...item,
      percent: total > 0 ? (item.amount / total) * 100 : 0,
    })),
  };
}

export function calculateInsights(transactions, summary, categoryBreakdown) {
  const expenses = transactions.filter((tx) => tx.type === "expense");

  const topCategory = categoryBreakdown.length > 0 ? categoryBreakdown[0].label : "—";
  const avgExpense = expenses.length > 0 ? summary.totalExpenses / expenses.length : 0;
  const maxExpense = expenses.reduce((max, tx) => (tx.amount > max ? tx.amount : max), 0);
  const savingsRate =
    summary.totalIncome > 0
      ? ((summary.totalIncome - summary.totalExpenses) / summary.totalIncome) * 100
      : 0;

  return { topCategory, avgExpense, maxExpense, savingsRate };
}

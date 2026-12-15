// Main application state and event listeners
import { getTransactions, saveTransactions, getBudget, saveBudget } from "./storage.js";
import {
  formatINR,
  getCategoryMeta,
  getPaymentLabel,
  filterAndSortTransactions,
  calculateSummary,
  calculateCategoryBreakdown,
  calculatePaymentSplit,
  calculateInsights,
} from "./calculate.js";
import {
  dom,
  renderPeriodLabel,
  renderSummary,
  renderTransactions,
  renderCategoryBreakdown,
  renderPaymentSplit,
  renderInsights,
  openTransactionModal,
  closeTransactionModal,
  showToast,
  toggleBudgetForm,
  showFormError,
  clearFormError,
} from "./ui.js";

const API_URL = "https://jsonplaceholder.typicode.com";
const state = {
  transactions: getTransactions(),
  budget: getBudget(),
  filters: {
    search: "",
    type: "all",
    category: "all",
    payment: "all",
    month: "",
    sort: "date-desc",
  },
};

const apiLoading = document.getElementById("api-loading");
const apiError = document.getElementById("api-error");
const apiStatusText = document.getElementById("api-status-text");
const apiList = document.getElementById("api-list");

async function apiRequest(path, options = {}) {
  apiLoading.hidden = false;
  apiError.hidden = true;

  try {
    const response = await fetch(`${API_URL}${path}`, options);
    if (!response.ok) {
      throw new Error(`API request failed (HTTP ${response.status})`);
    }

    const data = response.status === 204 ? null : await response.json();
    return { data, status: response.status };
  } catch (error) {
    apiError.textContent =
      error instanceof Error ? error.message : "Could not connect to the API.";
    apiError.hidden = false;
    throw error;
  } finally {
    apiLoading.hidden = true;
  }
}

async function refreshApiData() {
  try {
    const result = await apiRequest("/posts?_limit=5");
    apiStatusText.textContent = `Connected - HTTP ${result.status}`;
    apiList.innerHTML = "";

    result.data.forEach((post) => {
      const item = document.createElement("li");
      item.className = "api-item";

      const title = document.createElement("strong");
      title.textContent = post.title;

      const detail = document.createElement("span");
      detail.textContent = `Sample API record #${post.id}`;

      item.append(title, detail);
      apiList.appendChild(item);
    });
  } catch (error) {
    apiStatusText.textContent = "API unavailable - local data is still usable";
  }
}

async function syncTransaction(method, transaction) {
  let path = "/posts";
  let body = undefined;

  if (method === "POST") {
    body = JSON.stringify({
      title: transaction.title,
      amount: transaction.amount,
      type: transaction.type,
      category: transaction.category,
      date: transaction.date,
      notes: transaction.notes,
    });
  } else if (method === "PUT" || method === "DELETE") {
    path = `/posts/${encodeURIComponent(transaction.id)}`;
    if (method === "PUT") body = JSON.stringify(transaction);
  }

  const options = { method, headers: {} };
  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = body;
  }

  try {
    const result = await apiRequest(path, options);
    apiStatusText.textContent = `Last sync: ${method} - HTTP ${result.status}`;
  } catch (error) {
    apiStatusText.textContent = "Sync failed - saved locally";
  }
}

function renderAll() {
  // Summary, category breakdown, and payment split respect the active month filter
  const periodTransactions = state.filters.month
    ? state.transactions.filter((tx) => tx.date.startsWith(state.filters.month))
    : state.transactions;

  const visibleTransactions = filterAndSortTransactions(state.transactions, state.filters);
  const summary = calculateSummary(periodTransactions, state.budget);
  const categoryBreakdown = calculateCategoryBreakdown(periodTransactions);
  const paymentSplit = calculatePaymentSplit(periodTransactions);
  const insights = calculateInsights(periodTransactions, summary, categoryBreakdown);

  renderPeriodLabel(state.filters.month);
  renderSummary(summary);
  renderTransactions(visibleTransactions);
  renderCategoryBreakdown(categoryBreakdown);
  renderPaymentSplit(paymentSplit);
  renderInsights(insights);
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const title = dom.expenseTitle.value.trim();
  const amount = Number(dom.expenseAmount.value);
  const date = dom.expenseDate.value;
  const type = dom.typeIncome.checked ? "income" : "expense";
  const category = dom.expenseCategory.value;
  const paymentMode = dom.expensePayment.value;
  const notes = dom.expenseNotes.value.trim();
  const existingId = dom.expenseId.value;

  if (!title) {
    showFormError("Please enter a title name.");
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    showFormError("Please enter a valid amount greater than ₹0.");
    return;
  }
  if (!date) {
    showFormError("Please select a date.");
    return;
  }

  let changedTransaction = null;

  if (existingId) {
    state.transactions = state.transactions.map((tx) =>
      tx.id === existingId
        ? { ...tx, type, title, amount, category, paymentMode, date, notes }
        : tx
    );
    changedTransaction = state.transactions.find((tx) => tx.id === existingId);
    showToast("Transaction updated");
  } else {
    const newTx = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title,
      amount,
      category,
      paymentMode,
      date,
      notes,
    };
    state.transactions.unshift(newTx);
    changedTransaction = newTx;
    showToast("Transaction added");
  }

  saveTransactions(state.transactions);
  closeTransactionModal();
  renderAll();

  if (changedTransaction) {
    await syncTransaction(existingId ? "PUT" : "POST", changedTransaction);
  }
}

async function handleListClick(event) {
  const item = event.target.closest(".transaction-item");
  if (!item) return;

  const id = item.dataset.id;

  if (event.target.closest(".btn-edit")) {
    const tx = state.transactions.find((t) => t.id === id);
    if (tx) openTransactionModal(tx);
    return;
  }

  if (event.target.closest(".btn-delete")) {
    if (!confirm("Delete this transaction?")) return;
    const transaction = state.transactions.find((tx) => tx.id === id);
    state.transactions = state.transactions.filter((t) => t.id !== id);
    saveTransactions(state.transactions);
    renderAll();
    showToast("Transaction deleted");
    if (transaction) await syncTransaction("DELETE", transaction);
  }
}

function handleBudgetSubmit(event) {
  event.preventDefault();
  const newBudget = Number(dom.budgetInput.value);

  if (!Number.isFinite(newBudget) || newBudget < 0) {
    showToast("Enter a valid budget amount");
    return;
  }

  state.budget = newBudget;
  saveBudget(newBudget);
  toggleBudgetForm(false);
  renderAll();
  showToast("Monthly budget updated");
}

function resetFilters() {
  state.filters = {
    search: "",
    type: "all",
    category: "all",
    payment: "all",
    month: "",
    sort: "date-desc",
  };
  document.getElementById("filters-form").reset();
  renderAll();
}

async function clearAllTransactions() {
  if (state.transactions.length === 0) {
    showToast("Nothing to clear");
    return;
  }
  if (!confirm("Delete all transactions? This cannot be undone.")) return;

  const transactionsToDelete = [...state.transactions];
  state.transactions = [];
  saveTransactions(state.transactions);
  renderAll();
  showToast("All transactions cleared");

  await Promise.all(
    transactionsToDelete.map((transaction) => syncTransaction("DELETE", transaction))
  );
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

function exportToCsv() {
  const rows = filterAndSortTransactions(state.transactions, state.filters);
  if (rows.length === 0) {
    showToast("No transactions to export");
    return;
  }

  const headers = ["Date", "Title", "Type", "Category", "Payment Mode", "Amount (INR)", "Notes"];
  const lines = [
    headers.join(","),
    ...rows.map((tx) =>
      [
        escapeCsvCell(tx.date),
        escapeCsvCell(tx.title),
        escapeCsvCell(tx.type),
        escapeCsvCell(getCategoryMeta(tx.category).label),
        escapeCsvCell(getPaymentLabel(tx.paymentMode)),
        tx.amount.toFixed(2),
        escapeCsvCell(tx.notes),
      ].join(",")
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  showToast("CSV exported");
}

function bindEvents() {
  // Modal open / close
  document.getElementById("add-expense-btn").addEventListener("click", () => openTransactionModal());
  document.getElementById("empty-add-btn").addEventListener("click", () => openTransactionModal());
  document.getElementById("close-modal-btn").addEventListener("click", closeTransactionModal);
  document.getElementById("cancel-expense-btn").addEventListener("click", closeTransactionModal);

  dom.modal.addEventListener("click", (e) => {
    if (e.target === dom.modal) closeTransactionModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dom.modal.hidden) closeTransactionModal();
  });

  // Switch default category nicely when user toggles Expense / Income
  dom.typeIncome.addEventListener("change", () => {
    if (dom.typeIncome.checked && !dom.expenseId.value) {
      dom.expenseCategory.value = "salary";
    }
  });
  dom.typeExpense.addEventListener("change", () => {
    if (dom.typeExpense.checked && !dom.expenseId.value) {
      dom.expenseCategory.value = "groceries";
    }
  });

  dom.expenseForm.addEventListener("submit", handleFormSubmit);
  dom.expenseList.addEventListener("click", handleListClick);

  // Budget controls
  document
    .getElementById("edit-budget-btn")
    .addEventListener("click", () => toggleBudgetForm(dom.budgetForm.hidden, state.budget));
  document
    .getElementById("cancel-budget-btn")
    .addEventListener("click", () => toggleBudgetForm(false));
  dom.budgetForm.addEventListener("submit", handleBudgetSubmit);

  // Filters & actions
  document.getElementById("search-input").addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    renderAll();
  });
  document.getElementById("filter-type").addEventListener("change", (e) => {
    state.filters.type = e.target.value;
    renderAll();
  });
  document.getElementById("filter-category").addEventListener("change", (e) => {
    state.filters.category = e.target.value;
    renderAll();
  });
  document.getElementById("filter-payment").addEventListener("change", (e) => {
    state.filters.payment = e.target.value;
    renderAll();
  });
  document.getElementById("filter-month").addEventListener("change", (e) => {
    state.filters.month = e.target.value;
    renderAll();
  });
  document.getElementById("sort-by").addEventListener("change", (e) => {
    state.filters.sort = e.target.value;
    renderAll();
  });

  document.getElementById("reset-filters-btn").addEventListener("click", resetFilters);
  document.getElementById("clear-all-btn").addEventListener("click", clearAllTransactions);
  document.getElementById("export-csv-btn").addEventListener("click", exportToCsv);
  document.getElementById("api-refresh-btn").addEventListener("click", refreshApiData);
}

// Start app
bindEvents();
renderAll();
refreshApiData();

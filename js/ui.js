// Handles DOM rendering, modal state, inline budget form, and toast messages
import {
  formatINR,
  formatDisplayDate,
  getCategoryMeta,
  getPaymentLabel,
} from "./calculate.js";

export const dom = {
  periodLabel: document.getElementById("current-period-label"),
  netBalance: document.getElementById("net-balance"),
  balanceMeta: document.getElementById("balance-meta"),
  totalIncome: document.getElementById("total-income"),
  incomeCount: document.getElementById("income-count"),
  totalExpenses: document.getElementById("total-expenses"),
  expenseCount: document.getElementById("expense-count"),

  budgetRemaining: document.getElementById("budget-remaining"),
  budgetPercentBadge: document.getElementById("budget-percent-badge"),
  budgetProgressBar: document.getElementById("budget-progress-bar"),
  budgetStatusText: document.getElementById("budget-status-text"),
  budgetForm: document.getElementById("budget-form"),
  budgetInput: document.getElementById("budget-input"),

  transactionsCount: document.getElementById("transactions-count"),
  expenseList: document.getElementById("expense-list"),
  emptyState: document.getElementById("empty-state"),

  categoryBreakdown: document.getElementById("category-breakdown"),
  breakdownEmpty: document.getElementById("breakdown-empty"),
  paymentSplitBar: document.getElementById("payment-split-bar"),
  paymentBreakdown: document.getElementById("payment-breakdown"),

  insightTopCategory: document.getElementById("insight-top-category"),
  insightAvgExpense: document.getElementById("insight-avg-expense"),
  insightMaxExpense: document.getElementById("insight-max-expense"),
  insightSavingsRate: document.getElementById("insight-savings-rate"),

  modal: document.getElementById("expense-modal"),
  modalTitle: document.getElementById("modal-title"),
  expenseForm: document.getElementById("expense-form"),
  expenseId: document.getElementById("expense-id"),
  typeExpense: document.getElementById("type-expense"),
  typeIncome: document.getElementById("type-income"),
  expenseTitle: document.getElementById("expense-title"),
  expenseAmount: document.getElementById("expense-amount"),
  expenseDate: document.getElementById("expense-date"),
  expenseCategory: document.getElementById("expense-category"),
  expensePayment: document.getElementById("expense-payment"),
  expenseNotes: document.getElementById("expense-notes"),
  formError: document.getElementById("form-error"),
  toast: document.getElementById("toast"),
};

let toastTimer = null;

export function renderPeriodLabel(monthValue) {
  if (!monthValue) {
    dom.periodLabel.textContent = "Track daily UPI, card & cash spends";
    return;
  }
  const [year, month] = monthValue.split("-").map(Number);
  const label = new Date(year, month - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  dom.periodLabel.textContent = `Showing overview for ${label}`;
}

export function renderSummary(summary) {
  const balanceSign = summary.netBalance < 0 ? "-" : "";
  dom.netBalance.textContent = `${balanceSign}${formatINR(Math.abs(summary.netBalance))}`;
  dom.netBalance.classList.toggle("text-expense", summary.netBalance < 0);
  dom.balanceMeta.textContent =
    summary.netBalance >= 0 ? "Income minus expenses" : "Expenses exceed income";

  dom.totalIncome.textContent = formatINR(summary.totalIncome);
  dom.incomeCount.textContent = `${summary.incomeCount} ${
    summary.incomeCount === 1 ? "credit" : "credits"
  } this period`;

  dom.totalExpenses.textContent = formatINR(summary.totalExpenses);
  dom.expenseCount.textContent = `${summary.expenseCount} ${
    summary.expenseCount === 1 ? "spend" : "spends"
  } this period`;

  const remaining = summary.budgetRemaining;
  dom.budgetRemaining.textContent =
    remaining < 0 ? `-${formatINR(Math.abs(remaining))}` : formatINR(remaining);
  dom.budgetRemaining.classList.toggle("text-expense", remaining < 0);

  const clampedWidth = Math.min(summary.budgetUsedPercent, 100);
  dom.budgetProgressBar.style.width = `${clampedWidth.toFixed(1)}%`;
  dom.budgetProgressBar.classList.toggle(
    "is-warning",
    summary.budgetUsedPercent >= 80 && summary.budgetUsedPercent <= 100
  );
  dom.budgetProgressBar.classList.toggle("is-over", summary.budgetUsedPercent > 100);

  dom.budgetPercentBadge.textContent = `${summary.budgetUsedPercent.toFixed(1)}% used`;
  dom.budgetStatusText.textContent = `${formatINR(summary.totalExpenses)} of ${formatINR(
    summary.budget
  )} limit`;
}

function createTransactionElement(tx) {
  const cat = getCategoryMeta(tx.category);
  const isIncome = tx.type === "income";

  const li = document.createElement("li");
  li.className = "transaction-item";
  li.dataset.id = tx.id;

  const main = document.createElement("div");
  main.className = "tx-main";

  const avatar = document.createElement("span");
  avatar.className = `tx-avatar avatar-${tx.category}`;
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = cat.icon;

  const details = document.createElement("div");
  details.className = "tx-details";

  const titleRow = document.createElement("div");
  titleRow.className = "tx-title-row";

  const title = document.createElement("span");
  title.className = "tx-title";
  title.textContent = tx.title;

  const badge = document.createElement("span");
  badge.className = `category-badge badge-${tx.category}`;
  badge.textContent = cat.badge;

  titleRow.append(title, badge);

  const meta = document.createElement("span");
  meta.className = "tx-meta";

  const dateText = document.createTextNode(`${formatDisplayDate(tx.date)} · `);
  const payChip = document.createElement("span");
  payChip.className = "payment-chip";
  payChip.textContent = getPaymentLabel(tx.paymentMode);

  meta.append(dateText, payChip);
  if (tx.notes) {
    meta.append(document.createTextNode(` · ${tx.notes}`));
  }

  details.append(titleRow, meta);
  main.append(avatar, details);

  const right = document.createElement("div");
  right.className = "tx-right";

  const amount = document.createElement("span");
  amount.className = `tx-amount ${isIncome ? "amount-income" : "amount-expense"}`;
  amount.textContent = `${isIncome ? "+" : "-"}${formatINR(tx.amount)}`;

  const actions = document.createElement("div");
  actions.className = "tx-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn-icon btn-edit";
  editBtn.setAttribute("aria-label", "Edit");
  editBtn.textContent = "Edit";

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn-icon btn-delete";
  deleteBtn.setAttribute("aria-label", "Delete");
  deleteBtn.textContent = "Del";

  actions.append(editBtn, deleteBtn);
  right.append(amount, actions);
  li.append(main, right);

  return li;
}

export function renderTransactions(transactions) {
  dom.expenseList.innerHTML = "";

  const count = transactions.length;
  dom.transactionsCount.textContent = `Showing ${count} ${
    count === 1 ? "transaction" : "transactions"
  }`;

  if (count === 0) {
    dom.emptyState.hidden = false;
    return;
  }

  dom.emptyState.hidden = true;
  const fragment = document.createDocumentFragment();
  for (const tx of transactions) {
    fragment.appendChild(createTransactionElement(tx));
  }
  dom.expenseList.appendChild(fragment);
}

export function renderCategoryBreakdown(breakdown) {
  dom.categoryBreakdown.innerHTML = "";

  if (breakdown.length === 0) {
    dom.breakdownEmpty.hidden = false;
    return;
  }

  dom.breakdownEmpty.hidden = true;

  for (const item of breakdown) {
    const li = document.createElement("li");

    const row = document.createElement("div");
    row.className = "breakdown-row";

    const name = document.createElement("span");
    name.className = "legend-name";

    const dot = document.createElement("span");
    dot.className = `dot dot-${item.category}`;
    name.append(dot, document.createTextNode(item.label));

    const val = document.createElement("span");
    val.className = "breakdown-val";
    val.textContent = `${formatINR(item.amount)} (${item.percent.toFixed(1)}%)`;

    row.append(name, val);

    const track = document.createElement("div");
    track.className = "progress-track";

    const fill = document.createElement("div");
    fill.className = `progress-fill fill-${item.category}`;
    fill.style.width = `${item.percent.toFixed(1)}%`;

    track.appendChild(fill);
    li.append(row, track);
    dom.categoryBreakdown.appendChild(li);
  }
}

export function renderPaymentSplit(split) {
  dom.paymentSplitBar.innerHTML = "";
  dom.paymentBreakdown.innerHTML = "";

  for (const item of split.items) {
    if (item.percent > 0) {
      const seg = document.createElement("span");
      seg.className = `split-seg seg-${item.key}`;
      seg.style.width = `${item.percent.toFixed(1)}%`;
      dom.paymentSplitBar.appendChild(seg);
    }

    const li = document.createElement("li");
    li.className = "legend-item";

    const label = document.createElement("span");
    label.className = "legend-name";

    const dot = document.createElement("span");
    dot.className = `dot dot-${item.key}`;
    label.append(dot, document.createTextNode(item.label));

    const strong = document.createElement("strong");
    strong.textContent = formatINR(item.amount);

    li.append(label, strong);
    dom.paymentBreakdown.appendChild(li);
  }
}

export function renderInsights(insights) {
  dom.insightTopCategory.textContent = insights.topCategory;
  dom.insightAvgExpense.textContent = formatINR(insights.avgExpense);
  dom.insightMaxExpense.textContent = formatINR(insights.maxExpense);
  dom.insightSavingsRate.textContent = `${insights.savingsRate.toFixed(1)}%`;

  dom.insightSavingsRate.classList.toggle("text-income", insights.savingsRate >= 0);
  dom.insightSavingsRate.classList.toggle("text-expense", insights.savingsRate < 0);
}

function getTodayISO() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function openTransactionModal(transaction = null) {
  clearFormError();

  if (transaction) {
    dom.modalTitle.textContent = "Edit Transaction";
    dom.expenseId.value = transaction.id;
    dom.typeExpense.checked = transaction.type === "expense";
    dom.typeIncome.checked = transaction.type === "income";
    dom.expenseTitle.value = transaction.title;
    dom.expenseAmount.value = transaction.amount;
    dom.expenseDate.value = transaction.date;
    dom.expenseCategory.value = transaction.category;
    dom.expensePayment.value = transaction.paymentMode;
    dom.expenseNotes.value = transaction.notes || "";
  } else {
    dom.modalTitle.textContent = "Add Transaction";
    dom.expenseForm.reset();
    dom.expenseId.value = "";
    dom.typeExpense.checked = true;
    dom.expenseDate.value = getTodayISO();
    dom.expenseCategory.value = "groceries";
    dom.expensePayment.value = "upi";
  }

  dom.modal.hidden = false;
  dom.expenseTitle.focus();
}

export function closeTransactionModal() {
  dom.modal.hidden = true;
  clearFormError();
}

export function showFormError(message) {
  dom.formError.textContent = message;
  dom.formError.hidden = false;
}

export function clearFormError() {
  dom.formError.textContent = "";
  dom.formError.hidden = true;
}

export function toggleBudgetForm(show, currentBudget = 0) {
  dom.budgetForm.hidden = !show;
  if (show) {
    dom.budgetInput.value = currentBudget;
    dom.budgetInput.focus();
  }
}

export function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 2400);
}

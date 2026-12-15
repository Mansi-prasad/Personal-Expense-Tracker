# Personal Expense Tracker

A lightweight, responsive personal finance and expense tracking web app built with vanilla HTML, CSS, and JavaScript. Designed for everyday a person spending, including UPI, cash, card, and net banking tracking, with offline persistence in `localStorage`.

** LINK:  https://personal-expense-tracker06.netlify.app/

## Features

- **Add, Edit & Delete Transactions**: Track both **Expenses** and **Income** with title, amount (`₹`), date, category, payment mode, and optional notes.
- **Monthly Budget Tracker**: Set and edit a monthly spending limit (defaults to `₹35,000`) with a live progress bar that highlights warning (`>= 80%`) and over-budget (`> 100%`) states.
- **Search, Filter & Sort**:
  - Search by title, notes, category, or payment mode.
  - Filter by transaction type (`Expense` / `Income`), category, payment mode (`UPI`, `Cash`, `Card`, `Net Banking`), and month.
  - Sort by newest/oldest date or highest/lowest amount.
- **Visual Breakdowns & Insights**:
  - **Spending by Category** progress bars.
  - **Payment Mode Expenses** stacked split bar and totals.
  - **Quick Insights**: Top spend category, average expense, largest expense, and savings rate.
- **CSV Export**: Download currently filtered transactions as a `.csv` file (`expenses-YYYY-MM-DD.csv`) ready for Excel or Google Sheets.
- **Persistent Storage**: Automatically saves transactions and budget settings in browser `localStorage` (seeds 3 sample entries on first visit).
- **REST API Integration**: Uses `fetch()` and `async/await` with JSONPlaceholder for demo API reads and CRUD requests. API loading, success, HTTP status, and error states are displayed in the dashboard.
- **Offline-first Behavior**: Transactions remain usable from `localStorage` even when the API is unavailable.
- **ES Modules**: JavaScript is split into readable storage, calculation, UI, and application modules.
- **Responsive Design**: Adapts cleanly across desktop, tablet, and mobile screens.

## Project Structure

```text
Personal Expense Tracker/
├── index.html          # App layout, KPI cards, filter bar, sidebar, and transaction modal
├── css/
│   └── style.css       # Responsive styles, theme variables, badges, and modal layout
├── js/
│   ├── storage.js      # localStorage read/write helpers and initial demo data
│   ├── calculate.js    # Currency/date formatters, filtering, sorting, and analytics
│   ├── ui.js           # DOM rendering, modal controls, inline budget form, and toasts
│   └── app.js          # Application state, event listeners, and CSV export
└── README.md
```

## Getting Started

No build tools, package managers, or backend server are required.

1. Download or clone this repository.
2. Open the project in VS Code.
3. Start a local static server, for example with the Live Server extension.
4. Open the local server URL in any modern browser.

ES modules should be served through HTTP rather than opened with a `file://` URL.

### API behavior

The project uses [JSONPlaceholder](https://jsonplaceholder.typicode.com/) as a demo REST API.
It demonstrates `GET`, `POST`, `PUT`, and `DELETE` requests using JSON and HTTP status codes.
JSONPlaceholder is suitable for API demonstrations but does not permanently store expense changes.
The expense tracker therefore keeps actual transactions in browser `localStorage`; API requests are
displayed as synchronization activity and do not prevent the app from working offline.

## Categories & Payment Modes

- **Categories**: Groceries & Ration, Food & Dining, Rent & Maintenance, Bills & Recharge, Travel & Fuel, Shopping, Medical & Pharmacy, Family & Transfers, Entertainment, Salary, Business / Freelance, Other.
- **Payment Modes**: UPI, Cash, Debit / Credit Card, Net Banking.

## Data Storage & Privacy

All data stays locally in your browser via `localStorage`:
- `expense_tracker_transactions_v1` — stored list of transactions
- `expense_tracker_budget_v1` — stored monthly budget limit

Use the **Clear All** button inside the app (or clear your browser's site data) to reset stored entries.

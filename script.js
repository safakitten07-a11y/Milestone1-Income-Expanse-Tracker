
// ========================================
// LAVENDER FINANCE - TRANSACTION TRACKER
// ========================================

// GET HTML ELEMENTS

const transactionForm = document.getElementById("transaction-form");
const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const incomeDisplay = document.getElementById("income");
const expenseDisplay = document.getElementById("expense");
const balanceDisplay = document.getElementById("balance");

const transactionList = document.getElementById("transaction-list");
const filterInput = document.getElementById("filter");
const searchInput = document.getElementById("search");

const submitButton = document.getElementById("submit-btn");
const cancelButton = document.getElementById("cancel-btn");
const formMessage = document.getElementById("form-message");
const emptyMessage = document.getElementById("empty-message");

// STORAGE

const STORAGE_KEY = "lavenderFinanceTransactions";

let transactions = [];
let editingId = null;

// LOAD SAVED TRANSACTIONS

try {
    const savedTransactions = localStorage.getItem(STORAGE_KEY);
    transactions = savedTransactions
        ? JSON.parse(savedTransactions)
        : [];

    if (!Array.isArray(transactions)) {
        transactions = [];
    }
} catch (error) {
    transactions = [];
    console.error("Could not load saved transactions:", error);
}

// FORMAT CURRENCY

function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);
}

// SAVE DATA

function saveTransactions() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        showMessage("Could not save data in this browser.");
        console.error(error);
    }
}

// SHOW MESSAGE

function showMessage(message) {
    formMessage.textContent = message;
}

// RESET FORM

     function resetForm() {
        transactionForm.reset();
        editingId = null;

       submitButton.textContent = "+ Add Transaction";
       cancelButton.hidden = true;

       dateInput.value = "";
   }

// GET TODAY'S DATE

function getTodayDate() {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 10);
}

// DISPLAY TODAY'S DATE

document.getElementById("today-date").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

// INITIAL DATE

  dateInput.value = "";

// UPDATE SUMMARY

function updateSummary() {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(transaction => {
        const amount = Number(transaction.amount);

        if (transaction.type === "income") {
            totalIncome += amount;
        } else if (transaction.type === "expense") {
            totalExpense += amount;
        }
    });

    const balance = totalIncome - totalExpense;

    incomeDisplay.textContent = formatCurrency(totalIncome);
    expenseDisplay.textContent = formatCurrency(totalExpense);
    balanceDisplay.textContent = formatCurrency(balance);
}

// CREATE TRANSACTION ROW

function createCell(text, className = "") {
    const cell = document.createElement("td");
    cell.textContent = text;

    if (className) {
        cell.className = className;
    }

    return cell;
}

// DISPLAY TRANSACTIONS

function displayTransactions() {
    transactionList.replaceChildren();

    const selectedFilter = filterInput.value;
    const searchText = searchInput.value.trim().toLowerCase();

    const filteredTransactions = transactions
        .filter(transaction => {
            const matchesFilter =
                selectedFilter === "all" ||
                transaction.type === selectedFilter;

            const matchesSearch = [
                transaction.description,
                transaction.category,
                transaction.date
            ].some(value =>
                String(value).toLowerCase().includes(searchText)
            );

            return matchesFilter && matchesSearch;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

    filteredTransactions.forEach(transaction => {
        const row = document.createElement("tr");

        // Description
        const descriptionCell = createCell(
            transaction.description,
            "transaction-description"
        );

        // Category
        const categoryCell = document.createElement("td");
        const categoryBadge = document.createElement("span");
        categoryBadge.className = "category-badge";
        categoryBadge.textContent = transaction.category;
        categoryCell.appendChild(categoryBadge);

        // Date
        const dateCell = createCell(
            new Date(
                transaction.date + "T00:00:00"
            ).toLocaleDateString("en-IN")
        );

        // Amount
        const sign = transaction.type === "income" ? "+" : "-";

        const amountCell = createCell(
            sign + formatCurrency(Number(transaction.amount)),
            transaction.type === "income"
                ? "amount-income"
                : "amount-expense"
        );

        // Actions
        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";
        editButton.dataset.action = "edit";
        editButton.dataset.id = transaction.id;
        editButton.setAttribute(
            "aria-label",
            "Edit " + transaction.description
        );

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = transaction.id;
        deleteButton.setAttribute(
            "aria-label",
            "Delete " + transaction.description
        );

        actionCell.append(editButton, deleteButton);

        row.append(
            descriptionCell,
            categoryCell,
            dateCell,
            amountCell,
            actionCell
        );

        transactionList.appendChild(row);
    });

    emptyMessage.hidden = filteredTransactions.length !== 0;

    if (transactions.length === 0) {
        emptyMessage.textContent =
            "No transactions yet. Add your first transaction! ♡";
    } else if (filteredTransactions.length === 0) {
        emptyMessage.textContent =
            "No matching transactions found.";
    }
}

// ADD OR UPDATE TRANSACTION

transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // VALIDATION

    if (!description || !category || !date) {
        showMessage("Please complete all the fields.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        showMessage("Please enter a valid amount greater than zero.");
        return;
    }

    const transactionData = {
        description,
        amount,
        type,
        category,
        date
    };

    // UPDATE EXISTING TRANSACTION

    if (editingId !== null) {
        transactions = transactions.map(transaction =>
            transaction.id === editingId
                ? { ...transaction, ...transactionData }
                : transaction
        );

        showMessage("Transaction updated successfully! 💜");
    }

    // ADD NEW TRANSACTION

    else {
        const newTransaction = {
            id: (crypto.randomUUID
                ? crypto.randomUUID()
                : Date.now().toString() + Math.random().toString(16).slice(2)),
            ...transactionData
        };

        transactions.push(newTransaction);

        showMessage("Transaction added successfully! ✨");
    }

    saveTransactions();
    updateSummary();
    displayTransactions();
    resetForm();
});

// EDIT AND DELETE TRANSACTIONS

transactionList.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    const transaction = transactions.find(item => item.id === id);

    if (!transaction) return;

    // EDIT

    if (action === "edit") {
        editingId = id;

        descriptionInput.value = transaction.description;
        amountInput.value = transaction.amount;
        typeInput.value = transaction.type;
        categoryInput.value = transaction.category;
        dateInput.value = transaction.date;

        submitButton.textContent = "Save Changes";
        cancelButton.hidden = false;

        showMessage("Editing transaction: " + transaction.description);

        document.getElementById("add-transaction").scrollIntoView({
            behavior: "smooth"
        });
    }

    // DELETE

    if (action === "delete") {
        const confirmed = window.confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmed) return;

        transactions = transactions.filter(
            item => item.id !== id
        );

        if (editingId === id) {
            resetForm();
        }

        saveTransactions();
        updateSummary();
        displayTransactions();

        showMessage("Transaction deleted successfully.");
    }
});

// CANCEL EDITING

cancelButton.addEventListener("click", function() {
    resetForm();
    showMessage("Editing cancelled.");
});

// FILTER

filterInput.addEventListener("change", displayTransactions);

// SEARCH

searchInput.addEventListener("input", displayTransactions);

// INITIAL DISPLAY

updateSummary();
displayTransactions();

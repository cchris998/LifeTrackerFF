// ===============================
// Data Fetching & State
// ===============================
const STORAGE_DEBTS = 'ws_mockup_debts';
const STORAGE_GAMES = 'ws_mockup_games_v2';
const STORAGE_BOOKS = 'ws_mockup_books';

let debts = [];
let games = [];
let books = [];

function loadData() {
    try {
        const d = localStorage.getItem(STORAGE_DEBTS);
        if (d) debts = JSON.parse(d);

        const g = localStorage.getItem(STORAGE_GAMES);
        if (g) games = JSON.parse(g);

        const b = localStorage.getItem(STORAGE_BOOKS);
        if (b) books = JSON.parse(b);
    } catch (e) {
        console.error("Failed to load dashboard data", e);
    }
}

// ===============================
// Helpers & Calculations
// ===============================

const formatCAD = (num) => {
    if (num === 0) return "$0";
    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(num);
};

// ===============================
// Dashboard Updates
// ===============================

let isMasterStatHidden = false;
let computedMasterStat = "0%";

window.toggleMasterStat = function () {
    isMasterStatHidden = !isMasterStatHidden;
    const el = document.getElementById('home-master-stat');
    const eyeEl = document.querySelector('.stat-eye');

    if (isMasterStatHidden) {
        el.textContent = "••••••";
        eyeEl.className = "fa-regular fa-eye-slash stat-eye";
    } else {
        el.textContent = computedMasterStat;
        eyeEl.className = "fa-regular fa-eye stat-eye";
    }
};

function checkThemeToggleIcon() {
    const icon = document.getElementById('theme-toggle-icon');
    if (!icon) return;
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    icon.className = currentTheme === 'dark' ? 'fa-solid fa-moon' : 'fa-solid fa-sun';
}

function updateFinanceUI() {
    let sumTotals = 0;
    let sumCurrent = 0;

    debts.forEach(debt => {
        sumTotals += Number(debt.totalAmount || 0);
        sumCurrent += Number(debt.currentBalance || 0);
    });

    const sumPaidPortions = Math.max(0, sumTotals - sumCurrent);
    let overallPct = 0;

    if (sumTotals > 0) {
        overallPct = Math.max(0, Math.min(100, (sumPaidPortions / sumTotals) * 100));
    }

    if (debts.length === 0) {
        document.getElementById('oc-finance-val').textContent = "$0";
        document.getElementById('oc-finance-sub').textContent = "No debts added yet";
        document.getElementById('oc-finance-pct').textContent = "0%";
        document.getElementById('oc-finance-bar').style.width = "0%";

        document.getElementById('row-finance-val').textContent = "Add Debt";
        document.getElementById('row-finance-sub').textContent = "Tap to start tracking";
    } else {
        document.getElementById('oc-finance-val').textContent = formatCAD(sumCurrent);
        document.getElementById('oc-finance-sub').textContent = `${debts.length} active tracker${debts.length > 1 ? 's' : ''}`;
        document.getElementById('oc-finance-pct').textContent = `${overallPct.toFixed(1)}%`;
        document.getElementById('oc-finance-bar').style.width = `${overallPct}%`;

        document.getElementById('row-finance-val').textContent = formatCAD(sumCurrent);
        document.getElementById('row-finance-sub').textContent = `${overallPct.toFixed(0)}% paid off`;
    }

    return overallPct;
}

function updateGamingUI() {
    let completed = 0;
    let totalPct = 0;

    games.forEach(g => {
        if (g.status === 'Completed') completed++;
        totalPct += g.currentCompletionPercentage;
    });

    const inProgress = games.length - completed;
    let avgPct = 0;
    if (games.length > 0) {
        avgPct = totalPct / games.length;
    }

    if (games.length === 0) {
        document.getElementById('oc-gaming-val').textContent = "0";
        document.getElementById('oc-gaming-sub').textContent = "No games tracked yet";
        document.getElementById('oc-gaming-pct').textContent = "0%";
        document.getElementById('oc-gaming-bar').style.width = "0%";

        document.getElementById('row-gaming-val').textContent = "Add Game";
        document.getElementById('row-gaming-sub').textContent = "Tap to start tracking";
    } else {
        document.getElementById('oc-gaming-val').textContent = games.length.toString();
        document.getElementById('oc-gaming-sub').textContent = `${inProgress} playing, ${completed} finished`;
        document.getElementById('oc-gaming-pct').textContent = `${avgPct.toFixed(1)}%`;
        document.getElementById('oc-gaming-bar').style.width = `${avgPct}%`;

        document.getElementById('row-gaming-val').textContent = `${avgPct.toFixed(0)}% avg`;
        document.getElementById('row-gaming-sub').textContent = `${inProgress} active`;
    }

    return avgPct;
}

function updateBooksUI() {
    let completed = 0;
    let totalPct = 0;
    let pagesRead = 0;

    books.forEach(b => {
        if (b.status === 'Completed') completed++;
        totalPct += b.currentCompletionPercentage;
        pagesRead += b.currentPage;
    });

    const inProgress = books.length - completed;
    let avgPct = 0;
    if (books.length > 0) {
        avgPct = totalPct / books.length;
    }

    if (books.length === 0) {
        document.getElementById('oc-books-val').textContent = "0";
        document.getElementById('oc-books-sub').textContent = "No books tracked yet";
        document.getElementById('oc-books-pct').textContent = "0%";
        document.getElementById('oc-books-bar').style.width = "0%";

        document.getElementById('row-books-val').textContent = "Add Book";
        document.getElementById('row-books-sub').textContent = "Tap to start tracking";
    } else {
        document.getElementById('oc-books-val').textContent = new Intl.NumberFormat().format(pagesRead);
        document.getElementById('oc-books-sub').textContent = `${inProgress} reading, ${completed} finished`;
        document.getElementById('oc-books-pct').textContent = `${avgPct.toFixed(1)}%`;
        document.getElementById('oc-books-bar').style.width = `${avgPct}%`;

        document.getElementById('row-books-val').textContent = `${pagesRead} pgs`;
        document.getElementById('row-books-sub').textContent = `${avgPct.toFixed(0)}% avg`;
    }

    return avgPct;
}

function renderDashboard() {
    loadData();
    checkThemeToggleIcon();

    const financePct = updateFinanceUI();
    const gamingPct = updateGamingUI();
    const booksPct = updateBooksUI();

    // Master Stat: Weighted Average of Progress
    // We average the three percentages to get a combined "Total Progress Score"
    let sectorsWithData = 0;
    let combinedScore = 0;

    if (debts.length > 0) { combinedScore += financePct; sectorsWithData++; }
    if (games.length > 0) { combinedScore += gamingPct; sectorsWithData++; }
    if (books.length > 0) { combinedScore += booksPct; sectorsWithData++; }

    let masterAvg = 0;
    if (sectorsWithData > 0) {
        masterAvg = combinedScore / sectorsWithData;
    }

    computedMasterStat = `${masterAvg.toFixed(1)}%`;

    if (!isMasterStatHidden) {
        document.getElementById('home-master-stat').textContent = computedMasterStat;
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', renderDashboard);

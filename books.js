// ===============================
// Data & State Management
// ===============================
const STORAGE_KEY = 'ws_mockup_books';
let editingBookId = null;

// Initial dummy data with rich history
const today = new Date();
const d1 = new Date(today.getTime() - 14 * 86400000).toISOString().split('T')[0];
const d2 = new Date(today.getTime() - 10 * 86400000).toISOString().split('T')[0];
const d3 = new Date(today.getTime() - 5 * 86400000).toISOString().split('T')[0];
const dCurrent = today.toISOString().split('T')[0];

const initialBooks = [
    {
        id: '1',
        title: 'Atomic Habits',
        author: 'James Clear',
        totalPages: 320,
        currentPage: 110,
        currentCompletionPercentage: 34.4,
        status: 'In Progress',
        createdAt: new Date(today.getTime() - 20 * 86400000).toISOString(),
        updatedAt: today.toISOString(),
        startedDate: d1,
        progressHistory: [
            { id: 'h1', page: 25, percentage: 7.8, date: d1, note: "Started reading" },
            { id: 'h2', page: 70, percentage: 21.9, date: d2, note: "Finished Part 1" },
            { id: 'h3', page: 110, percentage: 34.4, date: dCurrent, note: "Good progress" }
        ]
    },
    {
        id: '2',
        title: 'The Psychology of Money',
        author: 'Morgan Housel',
        totalPages: 252,
        currentPage: 252,
        currentCompletionPercentage: 100,
        status: 'Completed',
        createdAt: new Date(today.getTime() - 60 * 86400000).toISOString(),
        updatedAt: new Date(today.getTime() - 5 * 86400000).toISOString(),
        completedAt: new Date(today.getTime() - 5 * 86400000).toISOString(),
        startedDate: new Date(today.getTime() - 50 * 86400000).toISOString().split('T')[0],
        progressHistory: [
            { id: 'h10', page: 50, percentage: 19.8, date: new Date(today.getTime() - 40 * 86400000).toISOString().split('T')[0] },
            { id: 'h11', page: 120, percentage: 47.6, date: new Date(today.getTime() - 25 * 86400000).toISOString().split('T')[0], note: "Halfway there" },
            { id: 'h12', page: 252, percentage: 100, date: new Date(today.getTime() - 5 * 86400000).toISOString().split('T')[0], note: "Finished!" }
        ]
    },
    {
        id: '3',
        title: 'Fourth Wing',
        author: 'Rebecca Yarros',
        totalPages: 528,
        currentPage: 67,
        currentCompletionPercentage: 12.7,
        status: 'In Progress',
        createdAt: today.toISOString(),
        updatedAt: today.toISOString(),
        startedDate: dCurrent,
        progressHistory: [
            { id: 'h20', page: 67, percentage: 12.7, date: dCurrent, note: "Great start" }
        ]
    }
];

// Load Books
let books = [];
try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        books = JSON.parse(stored);
    } else {
        books = [...initialBooks];
        saveBooks();
    }
} catch (e) {
    books = [...initialBooks];
}

function saveBooks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

// ===============================
// Helpers & Math
// ===============================

const calcPercent = (current, total) => {
    if (total <= 0) return 0;
    let pct = (current / total) * 100;
    return Math.max(0, Math.min(100, parseFloat(pct.toFixed(1))));
};

function sortBooksList(list, sortBy) {
    return [...list].sort((a, b) => {
        if (sortBy === 'completion') return b.currentCompletionPercentage - a.currentCompletionPercentage;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        // Default to updated (most recent first)
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

function calculateConsistency(book) {
    const history = book.progressHistory || [];
    if (history.length <= 1) return { label: 'Just Started', avgIncrease: 0, avgIncreasePgs: 0 };

    const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let totalIncreasePages = 0;
    for (let i = 1; i < sorted.length; i++) {
        const diff = sorted[i].page - sorted[i - 1].page;
        if (diff > 0) totalIncreasePages += diff;
    }

    // First entry counts as an increase assuming they started at 0
    totalIncreasePages += sorted[0].page;

    const avgIncreasePgs = totalIncreasePages / sorted.length;

    const lastUpdateTs = new Date(sorted[sorted.length - 1].date).getTime();
    const daysSinceLastUpdate = (Date.now() - lastUpdateTs) / 86400000;

    let label = 'Steady';
    if (book.status === 'Completed') label = 'Finished';
    else if (daysSinceLastUpdate > 30) label = 'Stalled';
    else if (daysSinceLastUpdate > 14) label = 'Slowing Down';
    else if (history.length > 3) label = 'Consistent';

    return { label, avgIncreasePgs: Math.round(avgIncreasePgs) };
}

function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// ===============================
// Render Summary Top
// ===============================

function renderSummary() {
    const total = books.length;
    let completed = 0;
    let sumPct = 0;
    let totalUpdates = 0;
    let totalPagesRead = 0;
    let mostRecentBook = null;
    let mostRecentTime = 0;

    books.forEach(b => {
        if (b.status === 'Completed') completed++;
        sumPct += b.currentCompletionPercentage;
        totalUpdates += (b.progressHistory ? b.progressHistory.length : 0);
        totalPagesRead += b.currentPage;

        const updatedTime = new Date(b.updatedAt).getTime();
        if (updatedTime > mostRecentTime) {
            mostRecentTime = updatedTime;
            mostRecentBook = b.title;
        }
    });

    const inProgress = total - completed;
    const avgPct = total > 0 ? (sumPct / total) : 0;

    document.getElementById('summary-total').textContent = total;
    document.getElementById('summary-progress').textContent = inProgress;
    document.getElementById('summary-completed').textContent = completed;
    document.getElementById('summary-pages-read').textContent = totalPagesRead;
    document.getElementById('summary-avg-pct').textContent = `${avgPct.toFixed(1)}%`;
    document.getElementById('summary-total-updates').textContent = totalUpdates;
    document.getElementById('summary-recent-book').textContent = mostRecentBook || '-';
}

// ===============================
// Render Lists & Cards
// ===============================

function createBookCard(book) {
    const isCompleted = book.status === 'Completed';
    const barColor = isCompleted ? 'progress-green' : 'progress-blue';
    const badgeHtml = isCompleted ? `<span class="book-badge">Completed ✅</span>` : '';

    const historyCount = book.progressHistory ? book.progressHistory.length : 0;
    const { label: consistencyLabel } = calculateConsistency(book);

    const card = document.createElement('div');
    card.className = 'book-card';
    card.innerHTML = `
        <div class="book-header">
            <div>
                <h4 class="book-title">${book.title}</h4>
                ${book.author ? `<div class="book-author">by ${book.author}</div>` : ''}
                ${badgeHtml}
            </div>
            <button class="btn-icon" onclick="openHistoryModal('${book.id}')" title="View Reading Log">
                <i class="fa-solid fa-chart-simple"></i>
            </button>
        </div>

        <div class="huge-pct">${book.currentCompletionPercentage}% <span style="font-size:14px; font-weight:500; color:var(--text-secondary); letter-spacing:0;">of ${book.totalPages} pgs</span></div>
        <div class="page-count">On page ${book.currentPage}</div>
        
        <div class="progress-bar-bg">
            <div class="progress-fill ${barColor}" style="width: ${book.currentCompletionPercentage}%;"></div>
        </div>
        
        <div class="book-metadata" style="justify-content: space-between;">
            <span class="meta-item"><i class="fa-solid fa-timeline"></i> ${historyCount} updates</span>
            <span class="meta-item ${consistencyLabel === 'Stalled' ? 'text-red' : ''}"><i class="fa-solid fa-bolt"></i> ${consistencyLabel}</span>
        </div>

        <div class="card-actions">
            <button class="btn-primary-outline" onclick="editBook('${book.id}')">Log Pages</button>
            <button class="btn-danger-outline" onclick="deleteBook('${book.id}')" style="flex: 0; padding: 6px 16px;"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;
    return card;
}

function renderBooksList() {
    const sortBy = document.getElementById('sort-select').value;
    const sortedBooks = sortBooksList(books, sortBy);

    const inProgressList = sortedBooks.filter(b => b.status !== 'Completed');
    const completedList = sortedBooks.filter(b => b.status === 'Completed');

    const progContainer = document.getElementById('in-progress-container');
    const compContainer = document.getElementById('completed-container');

    progContainer.innerHTML = '';
    compContainer.innerHTML = '';

    if (inProgressList.length === 0) {
        progContainer.innerHTML = `<p style="color: var(--text-secondary); text-align: center; padding: 20px 0;">No books in progress.</p>`;
    } else {
        inProgressList.forEach(b => progContainer.appendChild(createBookCard(b)));
    }

    const compHeader = document.getElementById('completed-header');
    if (completedList.length === 0) {
        compHeader.style.display = 'none';
        compContainer.style.display = 'none';
    } else {
        compHeader.style.display = 'flex';
        compContainer.style.display = 'flex';
        completedList.forEach(b => compContainer.appendChild(createBookCard(b)));
    }
}

// ===============================
// Form Submission & Editing
// ===============================

document.getElementById('sort-select').addEventListener('change', renderBooksList);

document.getElementById('book-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorMsg = document.getElementById('form-error');
    errorMsg.classList.add('hidden');

    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const totalPages = parseInt(document.getElementById('book-total-pages').value, 10);
    const currentPage = parseInt(document.getElementById('book-current-page').value, 10);
    const note = document.getElementById('book-update-note').value.trim();
    const startedDate = document.getElementById('book-started').value;

    if (!title) {
        errorMsg.textContent = "Title is required.";
        errorMsg.classList.remove('hidden'); return;
    }
    if (totalPages <= 0) {
        errorMsg.textContent = "Total pages must be greater than 0.";
        errorMsg.classList.remove('hidden'); return;
    }
    if (currentPage < 0) {
        errorMsg.textContent = "Current page cannot be negative.";
        errorMsg.classList.remove('hidden'); return;
    }
    if (currentPage > totalPages) {
        errorMsg.textContent = "Current page cannot exceed total pages.";
        errorMsg.classList.remove('hidden'); return;
    }

    const completion = calcPercent(currentPage, totalPages);
    const nowIso = new Date().toISOString();
    const nowDay = nowIso.split('T')[0];

    // Create history entry
    const newHistoryEntry = {
        id: 'h_' + Date.now(),
        page: currentPage,
        percentage: completion,
        date: nowDay,
        note: note
    };

    if (editingBookId) {
        const idx = books.findIndex(b => b.id === editingBookId);
        if (idx > -1) {
            const b = books[idx];
            b.title = title;
            b.author = author;
            b.totalPages = totalPages;

            // Log history if page changed OR note added
            if (b.currentPage !== currentPage || note) {
                if (!b.progressHistory) b.progressHistory = [];
                b.progressHistory.push(newHistoryEntry);
            }

            b.currentPage = currentPage;
            b.currentCompletionPercentage = completion;
            b.updatedAt = nowIso;

            if (currentPage === totalPages) {
                b.status = 'Completed';
                if (!b.completedAt) b.completedAt = nowIso;
            } else {
                b.status = 'In Progress';
                b.completedAt = null;
            }

            editingBookId = null;
            document.getElementById('cancel-edit-btn').classList.add('hidden');
            document.getElementById('form-title').innerHTML = '<i class="fa-solid fa-book-open"></i> Add New Book';
            document.getElementById('submit-btn').textContent = 'Save Book';
            document.getElementById('first-add-fields').style.display = 'flex';
            document.getElementById('first-add-date').style.display = 'flex';
        }
    } else {
        const newBook = {
            id: 'b_' + Date.now(),
            title,
            author,
            totalPages,
            currentPage,
            currentCompletionPercentage: completion,
            status: currentPage === totalPages ? 'Completed' : 'In Progress',
            createdAt: nowIso,
            updatedAt: nowIso,
            startedDate: startedDate || nowDay,
            completedAt: currentPage === totalPages ? nowIso : null,
            progressHistory: [newHistoryEntry]
        };
        books.push(newBook);
    }

    saveBooks();
    renderSummary();
    renderBooksList();
    e.target.reset();
});

window.editBook = function (id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    editingBookId = id;

    document.getElementById('book-title').value = book.title;
    document.getElementById('book-author').value = book.author || '';
    document.getElementById('book-total-pages').value = book.totalPages;
    document.getElementById('book-current-page').value = book.currentPage;
    document.getElementById('book-update-note').value = '';

    // Hide static form fields config
    document.getElementById('first-add-fields').style.display = 'none';
    document.getElementById('first-add-date').style.display = 'none';

    document.getElementById('form-title').innerHTML = `<i class="fa-solid fa-pen"></i> Log Pages: ${book.title}`;
    document.getElementById('submit-btn').textContent = 'Update Progress';
    document.getElementById('cancel-edit-btn').classList.remove('hidden');

    document.getElementById('form-card').scrollIntoView({ behavior: 'smooth' });
};

window.cancelEdit = function () {
    editingBookId = null;
    document.getElementById('book-form').reset();
    document.getElementById('first-add-fields').style.display = 'flex';
    document.getElementById('first-add-date').style.display = 'flex';
    document.getElementById('cancel-edit-btn').classList.add('hidden');
    document.getElementById('form-title').innerHTML = '<i class="fa-solid fa-book-open"></i> Add New Book';
    document.getElementById('submit-btn').textContent = 'Save Book';
};

window.deleteBook = function (id) {
    if (confirm("Are you sure you want to delete this book?")) {
        books = books.filter(b => b.id !== id);
        if (editingBookId === id) cancelEdit();
        saveBooks();
        renderSummary();
        renderBooksList();
    }
};

// ===============================
// History Modal
// ===============================

window.openHistoryModal = function (id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    document.getElementById('modal-book-title').textContent = `${book.title} Log`;

    const { label, avgIncreasePgs } = calculateConsistency(book);
    document.getElementById('modal-consistency').textContent = label;
    document.getElementById('modal-avg-inc').textContent = `+${avgIncreasePgs} pgs`;

    const timelineEl = document.getElementById('modal-timeline');
    timelineEl.innerHTML = '';

    if (!book.progressHistory || book.progressHistory.length === 0) {
        timelineEl.innerHTML = '<p style="color: var(--text-secondary);">No history yet.</p>';
    } else {
        const sortedHistory = [...book.progressHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        sortedHistory.forEach((entry) => {
            const d = new Date(entry.date + 'T00:00:00'); // Prevent timezone shift
            const shortDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            const item = document.createElement('div');
            item.className = 'bar-chart-col';
            item.innerHTML = `
                <span class="bar-chart-pct-v">${entry.percentage}%</span>
                <div class="bar-chart-track-v" title="Pg ${entry.page}${entry.note ? ' - ' + entry.note : ''}">
                    <div class="bar-chart-fill-v progress-green" style="height: ${entry.percentage}%;"></div>
                </div>
                <span class="bar-chart-label-v">${shortDate}</span>
            `;
            timelineEl.appendChild(item);
        });
    }

    document.getElementById('history-modal').classList.remove('hidden');
};

window.closeHistoryModal = function () {
    document.getElementById('history-modal').classList.add('hidden');
};

// Initial Render
renderSummary();
renderBooksList();

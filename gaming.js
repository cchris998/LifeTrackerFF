// ===============================
// Data & State Management
// ===============================
const STORAGE_KEY = 'ws_mockup_games_v2'; // unique key for new structure
let editingGameId = null;

// Initial dummy data with rich history
const today = new Date();
const d1 = new Date(today.getTime() - 14 * 86400000).toISOString().split('T')[0]; // 14 days ago
const d2 = new Date(today.getTime() - 10 * 86400000).toISOString().split('T')[0]; // 10 days ago
const d3 = new Date(today.getTime() - 5 * 86400000).toISOString().split('T')[0];  // 5 days ago
const dCurrent = today.toISOString().split('T')[0];

const initialGames = [
    {
        id: '1',
        title: 'Final Fantasy Rebirth',
        platform: 'PlayStation',
        currentCompletionPercentage: 67,
        status: 'In Progress',
        genre: 'RPG',
        createdAt: new Date(today.getTime() - 20 * 86400000).toISOString(),
        updatedAt: today.toISOString(),
        startedDate: d1,
        progressHistory: [
            { id: 'h1', percentage: 20, date: d1, note: "Started game, finished intro" },
            { id: 'h2', percentage: 35, date: d2, note: "Reached Junon" },
            { id: 'h3', percentage: 50, date: d3, note: "Main story push" },
            { id: 'h4', percentage: 67, date: dCurrent, note: "Finished Chapter 10" }
        ]
    },
    {
        id: '2',
        title: 'Spider-Man 2',
        platform: 'PlayStation',
        currentCompletionPercentage: 100,
        status: 'Completed',
        genre: 'Action',
        createdAt: new Date(today.getTime() - 60 * 86400000).toISOString(),
        updatedAt: new Date(today.getTime() - 5 * 86400000).toISOString(),
        completedAt: new Date(today.getTime() - 5 * 86400000).toISOString(),
        startedDate: new Date(today.getTime() - 50 * 86400000).toISOString().split('T')[0],
        progressHistory: [
            { id: 'h10', percentage: 10, date: new Date(today.getTime() - 50 * 86400000).toISOString().split('T')[0], note: "Swinging through NYC!" },
            { id: 'h11', percentage: 100, date: new Date(today.getTime() - 5 * 86400000).toISOString().split('T')[0], note: "Platinum trophy obtained" }
        ]
    }
];

// Load Games
let games = [];
try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        games = JSON.parse(stored);
    } else {
        games = [...initialGames];
        saveGames();
    }
} catch (e) {
    games = [...initialGames];
}

function saveGames() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

// ===============================
// Helpers & Math
// ===============================

const clampPercent = (num) => Math.max(0, Math.min(100, parseInt(num) || 0));

function getPlatformBadgeClass(platform) {
    switch (platform) {
        case 'PlayStation': return 'badge-ps';
        case 'Xbox': return 'badge-xbox';
        case 'Nintendo': return 'badge-nin';
        default: return 'badge-pc';
    }
}

function sortGamesList(list, sortBy) {
    return [...list].sort((a, b) => {
        if (sortBy === 'completion') return b.currentCompletionPercentage - a.currentCompletionPercentage;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        // Default to updated (most recent first)
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
}

function calculateConsistency(game) {
    const history = game.progressHistory || [];
    if (history.length <= 1) return { label: 'Just Started', avgIncrease: 0 };

    // Sort chronology strictly
    const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let totalIncrease = 0;
    for (let i = 1; i < sorted.length; i++) {
        const diff = sorted[i].percentage - sorted[i - 1].percentage;
        if (diff > 0) totalIncrease += diff;
    }

    const avgIncrease = totalIncrease / (sorted.length - 1);

    // Determine consistency label
    const lastUpdateTs = new Date(sorted[sorted.length - 1].date).getTime();
    const daysSinceLastUpdate = (Date.now() - lastUpdateTs) / 86400000;

    let label = 'Steady';
    if (game.status === 'Completed') label = 'Finished';
    else if (daysSinceLastUpdate > 30) label = 'Stalled';
    else if (daysSinceLastUpdate > 14) label = 'Slowing Down';
    else if (history.length > 3 && avgIncrease >= 5) label = 'Consistent';

    return { label, avgIncrease: Math.round(avgIncrease) };
}

function formatDate(dateString) {
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// ===============================
// Render Summary Top
// ===============================

function renderSummary() {
    const total = games.length;
    let completed = 0;
    let sumPct = 0;
    let totalUpdates = 0;
    let mostRecentGame = null;
    let mostRecentTime = 0;

    games.forEach(g => {
        if (g.status === 'Completed') completed++;
        sumPct += g.currentCompletionPercentage;
        totalUpdates += (g.progressHistory ? g.progressHistory.length : 0);

        const updatedTime = new Date(g.updatedAt).getTime();
        if (updatedTime > mostRecentTime) {
            mostRecentTime = updatedTime;
            mostRecentGame = g.title;
        }
    });

    const inProgress = total - completed;
    const avgPct = total > 0 ? (sumPct / total) : 0;

    document.getElementById('summary-total').textContent = total;
    document.getElementById('summary-progress').textContent = inProgress;
    document.getElementById('summary-completed').textContent = completed;
    document.getElementById('summary-avg-pct').textContent = `${avgPct.toFixed(1)}%`;
    document.getElementById('summary-total-updates').textContent = totalUpdates;
    document.getElementById('summary-recent-game').textContent = mostRecentGame || '-';
}

// ===============================
// Render Lists & Cards
// ===============================

function createGameCard(game) {
    const isCompleted = game.status === 'Completed';
    const barColor = isCompleted ? 'progress-green' : 'progress-blue';
    const badgeHtml = isCompleted ? `<span class="game-badge badge-completed">Completed ✅</span>` : '';

    // Quick calculations for the card body
    const historyCount = game.progressHistory ? game.progressHistory.length : 0;
    const { label: consistencyLabel } = calculateConsistency(game);

    const card = document.createElement('div');
    card.className = 'game-card';
    card.innerHTML = `
        <div class="game-header">
            <div>
                <h4 class="game-title">${game.title}</h4>
                <div style="margin-top: 4px;">
                    <span class="game-badge ${getPlatformBadgeClass(game.platform)}">${game.platform}</span>
                    ${badgeHtml}
                </div>
            </div>
            <button class="btn-icon" onclick="openHistoryModal('${game.id}')" title="View History">
                <i class="fa-solid fa-chart-simple"></i>
            </button>
        </div>

        <div class="huge-pct">${game.currentCompletionPercentage}% <span style="font-size:14px; font-weight:500; color:var(--text-secondary); letter-spacing:0;">${isCompleted ? 'Done' : 'In Progress'}</span></div>
        
        <div class="progress-bar-bg">
            <div class="progress-fill ${barColor}" style="width: ${game.currentCompletionPercentage}%;"></div>
        </div>
        
        <div class="game-metadata" style="justify-content: space-between;">
            <span class="meta-item"><i class="fa-solid fa-timeline"></i> ${historyCount} updates</span>
            <span class="meta-item ${consistencyLabel === 'Stalled' ? 'text-red' : ''}"><i class="fa-solid fa-bolt"></i> ${consistencyLabel}</span>
        </div>

        <div class="card-actions">
            <button class="btn-primary-outline" onclick="editGame('${game.id}')">Log Progress</button>
            <button class="btn-danger-outline" onclick="deleteGame('${game.id}')" style="flex: 0; padding: 6px 16px;"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;
    return card;
}

function renderGamesList() {
    const sortBy = document.getElementById('sort-select').value;
    const sortedGames = sortGamesList(games, sortBy);

    const inProgressList = sortedGames.filter(g => g.status !== 'Completed');
    const completedList = sortedGames.filter(g => g.status === 'Completed');

    const progContainer = document.getElementById('in-progress-container');
    const compContainer = document.getElementById('completed-container');

    progContainer.innerHTML = '';
    compContainer.innerHTML = '';

    if (inProgressList.length === 0) {
        progContainer.innerHTML = `<p style="color: var(--text-secondary); text-align: center; padding: 20px 0;">No games in progress.</p>`;
    } else {
        inProgressList.forEach(g => progContainer.appendChild(createGameCard(g)));
    }

    const compHeader = document.getElementById('completed-header');
    if (completedList.length === 0) {
        compHeader.style.display = 'none';
        compContainer.style.display = 'none';
    } else {
        compHeader.style.display = 'flex';
        compContainer.style.display = 'flex';
        completedList.forEach(g => compContainer.appendChild(createGameCard(g)));
    }
}

// ===============================
// Form Submission & Editing
// ===============================

document.getElementById('sort-select').addEventListener('change', renderGamesList);

document.getElementById('game-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorMsg = document.getElementById('form-error');
    errorMsg.classList.add('hidden');

    const title = document.getElementById('game-title').value.trim();
    const platform = document.getElementById('game-platform').value;
    const completion = clampPercent(document.getElementById('game-completion').value);
    const note = document.getElementById('game-update-note').value.trim();
    const genre = document.getElementById('game-genre').value.trim();
    const startedDate = document.getElementById('game-started').value;

    if (!title) {
        errorMsg.textContent = "Title is required.";
        errorMsg.classList.remove('hidden'); return;
    }

    const nowIso = new Date().toISOString();
    const nowDay = nowIso.split('T')[0];

    // Create history entry
    const newHistoryEntry = {
        id: 'h_' + Date.now(),
        percentage: completion,
        date: nowDay,
        note: note
    };

    if (editingGameId) {
        // Edit Mode: update existing
        const gameIdx = games.findIndex(g => g.id === editingGameId);
        if (gameIdx > -1) {
            const game = games[gameIdx];
            game.title = title;
            game.platform = platform;

            // Only add to history if percentage changed OR a new note was provided
            if (game.currentCompletionPercentage !== completion || note) {
                if (!game.progressHistory) game.progressHistory = [];
                game.progressHistory.push(newHistoryEntry);
            }

            game.currentCompletionPercentage = completion;
            game.updatedAt = nowIso;

            // Manage status based on 100% boundary
            if (completion === 100) {
                game.status = 'Completed';
                if (!game.completedAt) game.completedAt = nowIso;
            } else {
                game.status = 'In Progress';
                game.completedAt = null;
            }

            // Sync forms
            editingGameId = null;
            document.getElementById('cancel-edit-btn').classList.add('hidden');
            document.getElementById('form-title').innerHTML = '<i class="fa-solid fa-gamepad"></i> Add New Game';
            document.getElementById('submit-btn').textContent = 'Save Game';
            document.getElementById('first-add-fields').style.display = 'flex';
        }
    } else {
        // Add Mode: completely new game
        const newGame = {
            id: 'g_' + Date.now(),
            title,
            platform,
            currentCompletionPercentage: completion,
            status: completion === 100 ? 'Completed' : 'In Progress',
            genre,
            createdAt: nowIso,
            updatedAt: nowIso,
            startedDate: startedDate || nowDay,
            completedAt: completion === 100 ? nowIso : null,
            progressHistory: [newHistoryEntry]
        };
        games.push(newGame);
    }

    saveGames();
    renderSummary();
    renderGamesList();
    e.target.reset();
});

window.editGame = function (id) {
    const game = games.find(g => g.id === id);
    if (!game) return;

    editingGameId = id;

    document.getElementById('game-title').value = game.title;
    document.getElementById('game-platform').value = game.platform;
    document.getElementById('game-completion').value = game.currentCompletionPercentage;
    document.getElementById('game-update-note').value = ''; // Blank note for new update

    // Hide original config fields to focus strictly on progress updating
    document.getElementById('first-add-fields').style.display = 'none';

    document.getElementById('form-title').innerHTML = `<i class="fa-solid fa-pen"></i> Log Progress: ${game.title}`;
    document.getElementById('submit-btn').textContent = 'Update Progress';
    document.getElementById('cancel-edit-btn').classList.remove('hidden');

    document.getElementById('form-card').scrollIntoView({ behavior: 'smooth' });
};

window.cancelEdit = function () {
    editingGameId = null;
    document.getElementById('game-form').reset();
    document.getElementById('first-add-fields').style.display = 'flex';
    document.getElementById('cancel-edit-btn').classList.add('hidden');
    document.getElementById('form-title').innerHTML = '<i class="fa-solid fa-gamepad"></i> Add New Game';
    document.getElementById('submit-btn').textContent = 'Save Game';
};

window.deleteGame = function (id) {
    if (confirm("Are you sure you want to delete this game?")) {
        games = games.filter(g => g.id !== id);
        if (editingGameId === id) cancelEdit();
        saveGames();
        renderSummary();
        renderGamesList();
    }
};

// ===============================
// History Modal
// ===============================

window.openHistoryModal = function (id) {
    const game = games.find(g => g.id === id);
    if (!game) return;

    document.getElementById('modal-game-title').textContent = `${game.title} History`;

    // Analytics
    const { label, avgIncrease } = calculateConsistency(game);
    document.getElementById('modal-consistency').textContent = label;
    document.getElementById('modal-avg-inc').textContent = `+${avgIncrease}%`;

    // Timeline Rendering
    const timelineEl = document.getElementById('modal-timeline');
    timelineEl.innerHTML = '';

    if (!game.progressHistory || game.progressHistory.length === 0) {
        timelineEl.innerHTML = '<p style="color: var(--text-secondary);">No history yet.</p>';
    } else {
        // Render Newest First
        const sortedHistory = [...game.progressHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        sortedHistory.forEach((entry) => {
            const d = new Date(entry.date + 'T00:00:00'); // Prevent timezone shift
            const shortDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            const item = document.createElement('div');
            item.className = 'bar-chart-col';
            item.innerHTML = `
                <span class="bar-chart-pct-v">${entry.percentage}%</span>
                <div class="bar-chart-track-v" title="${entry.note || 'Progress logged'}">
                    <div class="bar-chart-fill-v progress-blue" style="height: ${entry.percentage}%;"></div>
                </div>
                <span class="bar-chart-label-v">${shortDate}</span>
            `;
            timelineEl.appendChild(item);
        });
    }

    // Show modal
    document.getElementById('history-modal').classList.remove('hidden');
};

window.closeHistoryModal = function () {
    document.getElementById('history-modal').classList.add('hidden');
};

// Initial Render
renderSummary();
renderGamesList();

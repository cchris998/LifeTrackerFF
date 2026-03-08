// ===============================
// Data & State Management
// ===============================
const STORAGE_KEY = 'ws_mockup_debts';
let editingDebtId = null;

// Initial dummy data
const initialDebts = [
    {
        id: '1',
        name: 'RBC Visa',
        category: 'Credit Card',
        totalAmount: 30000,
        currentBalance: 9000,
        interestRate: 19.99,
        minPayment: 90,
        notes: 'Main credit card'
    }
];

// Load Debts
let debts = [];
try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        debts = JSON.parse(stored);
    } else {
        debts = [...initialDebts];
        saveDebts();
    }
} catch (e) {
    console.error("Failed to load from local storage", e);
    debts = [...initialDebts];
}

function saveDebts() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(debts));
}

// ===============================
// Helpers & Calculations
// ===============================

const formatCAD = (num) => {
    return new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(num);
};

// Returns { paidPortion, paidOffPercent }
function calculateDebtMath(total, current) {
    if (total <= 0) return { paidPortion: 0, paidOffPercent: 0 };

    // For all types: Paid Portion = Limit/Original - Used/Remaining
    const paidPortion = Math.max(0, total - current);
    let paidOffPercent = (paidPortion / total) * 100;

    // Clamp between 0 and 100
    paidOffPercent = Math.max(0, Math.min(100, paidOffPercent));

    return { paidPortion, paidOffPercent };
}

// ===============================
// Updating the UI
// ===============================

function renderSummary() {
    let sumTotals = 0;
    let sumCurrent = 0;
    let sumPaidPortions = 0;

    debts.forEach(debt => {
        sumTotals += Number(debt.totalAmount);
        sumCurrent += Number(debt.currentBalance);

        const { paidPortion } = calculateDebtMath(debt.totalAmount, debt.currentBalance);
        sumPaidPortions += paidPortion;
    });

    // Update DOM
    document.getElementById('summary-total-used').textContent = formatCAD(sumCurrent);
    document.getElementById('summary-total-limit').textContent = formatCAD(sumTotals);

    // Calculate Overall Weighted % Paid Off
    let overallPct = 0;
    if (sumTotals > 0) {
        overallPct = (sumPaidPortions / sumTotals) * 100;
    }

    document.getElementById('summary-overall-pct').textContent = `${overallPct.toFixed(1)}%`;
    document.getElementById('summary-overall-bar').style.width = `${overallPct}%`;
}

function getBadgeClass(category) {
    if (category === 'Credit Card') return 'badge-credit';
    if (category === 'Loan') return 'badge-loan';
    return 'badge-misc';
}

function renderDebtsList() {
    const container = document.getElementById('debts-list-container');
    container.innerHTML = '';

    if (debts.length === 0) {
        container.innerHTML = `<p style="color: var(--text-secondary); text-align: center; padding: 20px 0;">No debts added yet. You're debt-free!</p>`;
        return;
    }

    debts.forEach(debt => {
        const { paidOffPercent } = calculateDebtMath(debt.totalAmount, debt.currentBalance);

        const isCredit = debt.category === 'Credit Card';
        const lblTotal = isCredit ? 'Limit' : 'Original';
        const lblCurrent = isCredit ? 'Used' : 'Remaining';

        const card = document.createElement('div');
        card.className = 'debt-card';
        card.innerHTML = `
            <div class="debt-header">
                <div>
                    <h4 class="debt-title">${debt.name}</h4>
                    <span class="debt-badge ${getBadgeClass(debt.category)}">${debt.category}</span>
                </div>
            </div>

            <div class="debt-amounts">
                <div class="amount-block">
                    <span class="amount-label">${lblCurrent} Balance</span>
                    <span class="amount-val" style="color: var(--text-primary);">${formatCAD(debt.currentBalance)}</span>
                </div>
                <div class="amount-block right">
                    <span class="amount-label">${lblTotal} Amount</span>
                    <span class="amount-val">${formatCAD(debt.totalAmount)}</span>
                </div>
            </div>

            <div class="paid-off-huge">${paidOffPercent.toFixed(1)}% <span style="font-size:14px; font-weight:500; color:var(--text-secondary); letter-spacing:0;">Paid Off</span></div>
            
            <div class="progress-bar-bg">
                <div class="progress-bar-fill progress-green" style="width: ${paidOffPercent}%;"></div>
            </div>
            
            <div class="debt-actions">
                <button class="btn-primary-outline" onclick="editDebt('${debt.id}')">Edit</button>
                <button class="btn-danger-outline" onclick="deleteDebt('${debt.id}')">Delete</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// Update the form labels based on Category
document.getElementById('debt-category').addEventListener('change', (e) => {
    const isCredit = e.target.value === 'Credit Card';
    document.getElementById('label-total').innerHTML = (isCredit ? 'Credit Limit' : 'Original Amount') + ' <span class="req">*</span>';
    document.getElementById('label-used').innerHTML = (isCredit ? 'Amount Used' : 'Remaining Balance') + ' <span class="req">*</span>';
});

// Add Debt Form Submission
document.getElementById('add-debt-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const errorMsg = document.getElementById('form-error');
    errorMsg.classList.add('hidden');

    const name = document.getElementById('debt-name').value.trim();
    const category = document.getElementById('debt-category').value;
    const totalAmount = parseFloat(document.getElementById('debt-total').value);
    const currentBalance = parseFloat(document.getElementById('debt-used').value);
    const interestRate = parseFloat(document.getElementById('debt-interest').value) || 0;
    const minPayment = parseFloat(document.getElementById('debt-min-payment').value) || 0;
    const notes = document.getElementById('debt-notes').value.trim();

    // Validation
    if (totalAmount <= 0) {
        errorMsg.textContent = "Limit/Original amount must be greater than 0.";
        errorMsg.classList.remove('hidden');
        return;
    }
    if (currentBalance < 0) {
        errorMsg.textContent = "Used/Remaining balance cannot be negative.";
        errorMsg.classList.remove('hidden');
        return;
    }
    if (currentBalance > totalAmount) {
        errorMsg.textContent = "Used/Remaining balance cannot exceed Limit/Original amount.";
        errorMsg.classList.remove('hidden');
        return;
    }

    const newDebt = {
        id: editingDebtId || Date.now().toString(),
        name,
        category,
        totalAmount,
        currentBalance,
        interestRate,
        minPayment,
        notes
    };

    if (editingDebtId) {
        debts = debts.map(d => d.id === editingDebtId ? newDebt : d);
        editingDebtId = null;
        const submitBtn = document.querySelector('#add-debt-form button[type="submit"]');
        submitBtn.textContent = 'Add Debt';

        // Remove cancel button if it exists
        const cancelBtn = document.getElementById('cancel-edit-btn');
        if (cancelBtn) cancelBtn.remove();
    } else {
        debts.push(newDebt);
    }

    saveDebts();

    // Refresh UI
    renderSummary();
    renderDebtsList();

    // Reset form
    e.target.reset();
    // Re-trigger category change to reset labels
    document.getElementById('debt-category').dispatchEvent(new Event('change'));
});

// Delete Debt function (must be global for onclick inline)
window.deleteDebt = function (id) {
    if (confirm("Are you sure you want to delete this debt?")) {
        debts = debts.filter(d => d.id !== id);
        if (editingDebtId === id) cancelEdit();
        saveDebts();
        renderSummary();
        renderDebtsList();
    }
};

window.editDebt = function (id) {
    const debt = debts.find(d => d.id === id);
    if (!debt) return;

    editingDebtId = id;

    // Populate form
    document.getElementById('debt-name').value = debt.name;
    document.getElementById('debt-category').value = debt.category;
    document.getElementById('debt-total').value = debt.totalAmount;
    document.getElementById('debt-used').value = debt.currentBalance;
    document.getElementById('debt-interest').value = debt.interestRate || '';
    document.getElementById('debt-min-payment').value = debt.minPayment || '';
    document.getElementById('debt-notes').value = debt.notes || '';

    document.getElementById('debt-category').dispatchEvent(new Event('change'));

    // Change submit button text
    const submitBtn = document.querySelector('#add-debt-form button[type="submit"]');
    submitBtn.textContent = 'Update Debt';

    // Add a cancel button if it doesn't exist
    if (!document.getElementById('cancel-edit-btn')) {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.id = 'cancel-edit-btn';
        cancelBtn.className = 'btn-danger-outline';
        cancelBtn.style.marginTop = '8px';
        cancelBtn.style.marginLeft = '8px';
        cancelBtn.style.padding = '16px';
        cancelBtn.style.border = 'none';
        cancelBtn.style.background = 'transparent';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.onclick = cancelEdit;
        submitBtn.parentNode.insertBefore(cancelBtn, submitBtn.nextSibling);
    }

    // Scroll to form
    document.getElementById('add-debt-form').scrollIntoView({ behavior: 'smooth' });
};

window.cancelEdit = function () {
    editingDebtId = null;
    document.getElementById('add-debt-form').reset();
    document.getElementById('debt-category').dispatchEvent(new Event('change'));

    const submitBtn = document.querySelector('#add-debt-form button[type="submit"]');
    submitBtn.textContent = 'Add Debt';

    const cancelBtn = document.getElementById('cancel-edit-btn');
    if (cancelBtn) cancelBtn.remove();
};

// Initial Render
renderSummary();
renderDebtsList();

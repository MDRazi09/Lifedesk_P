/**
 * LifeDesk - Dashboard Module
 * Derives live metrics and alerts from actual user records
 */
import { getCachedExpenses, openExpenseModal } from './expenses.js';
import { getCachedAssets, openAssetModal } from './assets.js';
import { getCachedDocuments, openDocumentModal } from './documents.js';
import { getCachedBills, openBillModal } from './bills.js';
import { getCachedReminders, openReminderModal } from './reminders.js';
import { renderExpenseCategoryChart, renderMonthlyTrendChart } from '../charts/dashboardCharts.js';
import { formatCurrency, formatDate, daysFromToday, escapeHtml } from '../utils/formatters.js';
import { navigateTo } from '../router.js';

export function updateDashboard() {
  const expenses = getCachedExpenses();
  const assets = getCachedAssets();
  const documents = getCachedDocuments();
  const bills = getCachedBills();
  const reminders = getCachedReminders();

  // 1. Calculate Monthly Expense & Income
  const currentMonth = new Date().toISOString().substring(0, 7); // 'YYYY-MM'
  let monthExpense = 0;
  let totalExpense = 0;

  expenses.forEach(item => {
    const amt = Number(item.amount) || 0;
    if (item.type !== 'Income') {
      totalExpense += amt;
      if (item.expense_date && item.expense_date.startsWith(currentMonth)) {
        monthExpense += amt;
      }
    }
  });

  const statMonthlyExpense = document.getElementById('stat-monthly-expense');
  if (statMonthlyExpense) {
    statMonthlyExpense.textContent = formatCurrency(monthExpense);
  }

  // 2. Calculate Total Asset Value
  let totalAssetVal = 0;
  assets.forEach(a => {
    totalAssetVal += Number(a.purchase_price) || 0;
  });

  const statTotalAssets = document.getElementById('stat-total-assets');
  if (statTotalAssets) {
    statTotalAssets.textContent = `${formatCurrency(totalAssetVal)} (${assets.length})`;
  }

  // 3. Pending Bills
  let pendingBillCount = 0;
  let pendingBillAmount = 0;
  const upcomingBills = [];

  bills.forEach(b => {
    if (b.status !== 'Paid') {
      pendingBillCount++;
      pendingBillAmount += Number(b.amount) || 0;
      upcomingBills.push(b);
    }
  });

  const statPendingBills = document.getElementById('stat-pending-bills');
  if (statPendingBills) {
    statPendingBills.textContent = `${formatCurrency(pendingBillAmount)} (${pendingBillCount})`;
  }

  // 4. Pending / Overdue Reminders
  let pendingReminders = 0;
  const upcomingRemindersList = [];

  reminders.forEach(r => {
    if (r.status !== 'Completed') {
      pendingReminders++;
      upcomingRemindersList.push(r);
    }
  });

  const statPendingReminders = document.getElementById('stat-pending-reminders');
  if (statPendingReminders) {
    statPendingReminders.textContent = `${pendingReminders} Task${pendingReminders === 1 ? '' : 's'}`;
  }

  // 5. Expiring Documents (Within 30 days or already expired)
  const expiringDocs = [];
  documents.forEach(d => {
    const days = daysFromToday(d.expiry_date);
    if (days !== null && days <= 30) {
      expiringDocs.push({ ...d, days });
    }
  });

  const statExpiringDocs = document.getElementById('stat-expiring-docs');
  if (statExpiringDocs) {
    statExpiringDocs.textContent = `${expiringDocs.length} Document${expiringDocs.length === 1 ? '' : 's'}`;
  }

  // Render Upcoming Attention Lists on Dashboard
  renderDashboardUpcomingLists(upcomingBills, expiringDocs, upcomingRemindersList);

  // Render Charts
  renderExpenseCategoryChart('chart-expense-category', expenses);
  renderMonthlyTrendChart('chart-monthly-trend', expenses);
}

function renderDashboardUpcomingLists(bills, docs, reminders) {
  // Due Bills
  const billsContainer = document.getElementById('dashboard-due-bills');
  if (billsContainer) {
    if (bills.length === 0) {
      billsContainer.innerHTML = '<div class="text-muted text-center py-2" style="font-size: 0.85rem;">All bills are settled! 🎉</div>';
    } else {
      billsContainer.innerHTML = bills.slice(0, 4).map(b => {
        const days = daysFromToday(b.due_date);
        const isUrgent = days !== null && days <= 2;
        return `
          <div class="due-item ${isUrgent ? 'urgent' : ''}">
            <div>
              <div class="due-item-title">${escapeHtml(b.bill_name)}</div>
              <div class="due-item-subtitle">Due: ${formatDate(b.due_date)} (${days < 0 ? Math.abs(days) + 'd overdue' : days === 0 ? 'Today' : 'in ' + days + 'd'})</div>
            </div>
            <strong class="text-right ${isUrgent ? 'text-danger' : ''}">${formatCurrency(b.amount)}</strong>
          </div>
        `;
      }).join('');
    }
  }

  // Expiring Documents
  const docsContainer = document.getElementById('dashboard-expiring-docs');
  if (docsContainer) {
    if (docs.length === 0) {
      docsContainer.innerHTML = '<div class="text-muted text-center py-2" style="font-size: 0.85rem;">No document expiries soon. 👍</div>';
    } else {
      docsContainer.innerHTML = docs.slice(0, 4).map(d => {
        const isExpired = d.days < 0;
        return `
          <div class="due-item ${isExpired ? 'urgent' : 'warning'}">
            <div>
              <div class="due-item-title">${escapeHtml(d.document_name)}</div>
              <div class="due-item-subtitle">${escapeHtml(d.category)} &bull; ${isExpired ? 'Expired ' + Math.abs(d.days) + 'd ago' : 'Expires in ' + d.days + 'd'}</div>
            </div>
            <span class="badge ${isExpired ? 'badge-danger' : 'badge-warning'}">${isExpired ? 'Expired' : 'Soon'}</span>
          </div>
        `;
      }).join('');
    }
  }

  // Pending Reminders
  const remindersContainer = document.getElementById('dashboard-pending-reminders');
  if (remindersContainer) {
    if (reminders.length === 0) {
      remindersContainer.innerHTML = '<div class="text-muted text-center py-2" style="font-size: 0.85rem;">No tasks pending! 🚀</div>';
    } else {
      remindersContainer.innerHTML = reminders.slice(0, 4).map(r => {
        const days = daysFromToday(r.due_date);
        return `
          <div class="due-item ${days !== null && days < 0 ? 'urgent' : ''}">
            <div>
              <div class="due-item-title">${escapeHtml(r.title)}</div>
              <div class="due-item-subtitle">Due: ${formatDate(r.due_date)} &bull; Priority: ${escapeHtml(r.priority)}</div>
            </div>
            <span class="badge ${r.priority === 'High' ? 'badge-danger' : 'badge-info'}">${escapeHtml(r.priority)}</span>
          </div>
        `;
      }).join('');
    }
  }
}

export function setupDashboardUI() {
  // Bind metric cards to open respective module
  document.querySelectorAll('[data-goto]').forEach(card => {
    card.addEventListener('click', () => {
      const target = card.dataset.goto;
      if (target) navigateTo(target);
    });
  });

  // Quick Action Buttons
  const btnQuickExpense = document.getElementById('btn-quick-expense');
  if (btnQuickExpense) {
    btnQuickExpense.addEventListener('click', () => openExpenseModal());
  }

  const btnQuickAsset = document.getElementById('btn-quick-asset');
  if (btnQuickAsset) {
    btnQuickAsset.addEventListener('click', () => openAssetModal());
  }

  const btnQuickDoc = document.getElementById('btn-quick-doc');
  if (btnQuickDoc) {
    btnQuickDoc.addEventListener('click', () => openDocumentModal());
  }

  const btnQuickBill = document.getElementById('btn-quick-bill');
  if (btnQuickBill) {
    btnQuickBill.addEventListener('click', () => openBillModal());
  }

  const btnQuickReminder = document.getElementById('btn-quick-reminder');
  if (btnQuickReminder) {
    btnQuickReminder.addEventListener('click', () => openReminderModal());
  }
}

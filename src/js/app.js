/**
 * LifeDesk - Main Application Controller
 * Bootstraps modules, manages global authentication states, and sets up event listeners
 */
import { initAuth, onAuthChange, getCurrentUser, getCurrentProfile } from './auth/authService.js';
import { setupAuthUI } from './auth/authUI.js';
import { setupRouter, navigateTo, onViewChange } from './router.js';
import { setupExpensesUI, fetchExpenses, setOnExpensesChanged, getCachedExpenses } from './modules/expenses.js';
import { setupAssetsUI, fetchAssets, setOnAssetsChanged, getCachedAssets } from './modules/assets.js';
import { setupDocumentsUI, fetchDocuments, setOnDocumentsChanged, getCachedDocuments } from './modules/documents.js';
import { setupBillsUI, fetchBills, setOnBillsChanged, getCachedBills } from './modules/bills.js';
import { setupRemindersUI, fetchReminders, setOnRemindersChanged, getCachedReminders } from './modules/reminders.js';
import { setupMaintenanceUI, fetchMaintenance, setOnMaintenanceChanged } from './modules/maintenance.js';
import { setupDashboardUI, updateDashboard } from './modules/dashboard.js';
import { renderExpenseCategoryChart, renderMonthlyTrendChart, renderAssetCategoryChart } from './charts/dashboardCharts.js';
import { isConfigured } from './config/supabase.js';
import { closeModal } from './utils/dom.js';
import { formatDate, formatCurrency } from './utils/formatters.js';

async function bootstrap() {
  console.log('Initializing LifeDesk...');

  // Setup UI event listeners
  setupAuthUI();
  setupRouter();
  setupDashboardUI();
  setupExpensesUI();
  setupAssetsUI();
  setupDocumentsUI();
  setupBillsUI();
  setupRemindersUI();
  setupMaintenanceUI();
  setupGlobalModals();

  // Show config warning if .env.local keys are missing
  if (!isConfigured) {
    const banner = document.getElementById('config-warning-banner');
    if (banner) banner.classList.remove('hidden');
  }

  // Hook data changes to auto-refresh the Dashboard
  const refreshAllDashboard = () => {
    updateDashboard();
    updateReportsView();
  };

  setOnExpensesChanged(refreshAllDashboard);
  setOnAssetsChanged(refreshAllDashboard);
  setOnDocumentsChanged(refreshAllDashboard);
  setOnBillsChanged(refreshAllDashboard);
  setOnRemindersChanged(refreshAllDashboard);
  setOnMaintenanceChanged(refreshAllDashboard);

  // Hook view changes to re-render charts when visible
  onViewChange(viewName => {
    if (viewName === 'dashboard') {
      updateDashboard();
    } else if (viewName === 'reports') {
      updateReportsView();
    } else if (viewName === 'profile') {
      updateProfileView();
    }
  });

  // Auth state listener
  onAuthChange((user, profile) => {
    const authWrapper = document.getElementById('auth-wrapper');
    const appShell = document.getElementById('app-shell');

    if (user) {
      if (authWrapper) authWrapper.classList.add('hidden');
      if (appShell) appShell.classList.remove('hidden');

      // Update sidebar profile meta
      const nameEl = document.getElementById('sidebar-user-name');
      const emailEl = document.getElementById('sidebar-user-email');
      const avatarEl = document.getElementById('sidebar-user-avatar');

      const displayName = profile?.fullName || user.email.split('@')[0];
      if (nameEl) nameEl.textContent = displayName;
      if (emailEl) emailEl.textContent = user.email;
      if (avatarEl) avatarEl.textContent = displayName.charAt(0).toUpperCase();

      // Fetch all user records
      loadAllUserData();
      navigateTo('dashboard');
    } else {
      if (authWrapper) authWrapper.classList.remove('hidden');
      if (appShell) appShell.classList.add('hidden');
    }
  });

  // Check initial session
  await initAuth();
}

async function loadAllUserData() {
  try {
    await Promise.all([
      fetchExpenses(),
      fetchAssets(),
      fetchDocuments(),
      fetchBills(),
      fetchReminders(),
      fetchMaintenance()
    ]);
    updateDashboard();
  } catch (err) {
    console.error('Error loading initial data:', err);
  }
}

function updateReportsView() {
  const expenses = getCachedExpenses();
  const assets = getCachedAssets();

  renderExpenseCategoryChart('chart-reports-expense-cat', expenses);
  renderMonthlyTrendChart('chart-reports-monthly-trend', expenses);
  renderAssetCategoryChart('chart-reports-asset-cat', assets);

  // Calculate summary stats for reports
  let totalSpent = 0;
  let totalIncome = 0;
  expenses.forEach(e => {
    const amt = Number(e.amount) || 0;
    if (e.type === 'Income') totalIncome += amt;
    else totalSpent += amt;
  });

  const repSpent = document.getElementById('reports-total-spent');
  const repIncome = document.getElementById('reports-total-income');
  const repBalance = document.getElementById('reports-net-balance');

  if (repSpent) repSpent.textContent = formatCurrency(totalSpent);
  if (repIncome) repIncome.textContent = formatCurrency(totalIncome);
  if (repBalance) {
    const balance = totalIncome - totalSpent;
    repBalance.textContent = formatCurrency(balance);
    repBalance.className = balance >= 0 ? 'text-success font-bold' : 'text-danger font-bold';
  }
}

function updateProfileView() {
  const user = getCurrentUser();
  const profile = getCurrentProfile();
  if (!user) return;

  const nameInput = document.getElementById('profile-display-name');
  const emailInput = document.getElementById('profile-display-email');
  const idInput = document.getElementById('profile-user-id');
  const createdInput = document.getElementById('profile-created-at');

  if (nameInput) nameInput.value = profile?.fullName || 'User';
  if (emailInput) emailInput.value = user.email || '';
  if (idInput) idInput.value = user.id || '';
  if (createdInput) createdInput.value = formatDate(user.created_at);
}

function setupGlobalModals() {
  // Close modals on 'x' button or clicking cancel button
  document.querySelectorAll('[data-dismiss="modal"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modal = btn.closest('.modal');
      if (modal) closeModal(modal.id);
    });
  });

  // Close when clicking modal backdrop
  document.querySelectorAll('.modal-backdrop').forEach(bd => {
    bd.addEventListener('click', () => {
      const modal = bd.closest('.modal');
      if (modal) closeModal(modal.id);
    });
  });
}

// Start application when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}

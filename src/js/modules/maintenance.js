/**
 * LifeDesk - Maintenance Records Module
 * Full CRUD, asset linking, service cost tracking, and history view
 * Aligned with database schema: maintenance_id (PK), user_id, asset_id (FK), service_date, description, cost
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { getCachedAssets } from './assets.js';
import { isDemoMode, getDemoData, addDemoMaintenance, updateDemoMaintenance, deleteDemoMaintenance } from './demoData.js';
import { formatCurrency, formatDate, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let maintenanceCache = [];
let onDataChangedCallback = null;

export function setOnMaintenanceChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchMaintenance() {
  if (isDemoMode()) {
    maintenanceCache = getDemoData().maintenance || [];
    renderMaintenanceTable(maintenanceCache);
    if (onDataChangedCallback) onDataChangedCallback(maintenanceCache);
    return maintenanceCache;
  }

  const user = getCurrentUser();
  if (!user || !isConfigured || !supabase) {
    maintenanceCache = [];
    renderMaintenanceTable([]);
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('maintenance')
      .select('*, assets (asset_id, asset_name)')
      .eq('user_id', user.id)
      .order('service_date', { ascending: false });

    if (error) throw error;
    maintenanceCache = data || [];
    renderMaintenanceTable(maintenanceCache);
    if (onDataChangedCallback) onDataChangedCallback(maintenanceCache);
    return maintenanceCache;
  } catch (err) {
    console.error('Error fetching maintenance records:', err);
    showToast('Failed to load maintenance records: ' + err.message, 'error');
    return [];
  }
}

export function getCachedMaintenance() {
  return maintenanceCache;
}

export function renderMaintenanceTable(list) {
  const tbody = document.getElementById('maintenance-table-body');
  const emptyState = document.getElementById('maintenance-empty-state');
  const totalCostEl = document.getElementById('maintenance-total-cost');

  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (totalCostEl) totalCostEl.textContent = formatCurrency(0);
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  let totalCost = 0;

  tbody.innerHTML = list.map(item => {
    const cost = Number(item.cost) || 0;
    totalCost += cost;

    let assetName = 'General / Other';
    if (item.assets?.asset_name) {
      assetName = item.assets.asset_name;
    } else if (item.asset_id) {
      const match = getCachedAssets().find(a => (a.asset_id || a.id) === item.asset_id);
      if (match) assetName = match.asset_name;
    }

    const recordId = item.maintenance_id || item.id;

    return `
      <tr>
        <td><strong>${formatDate(item.service_date)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(assetName)}</span></td>
        <td>${escapeHtml(item.description)}</td>
        <td class="font-semibold">${formatCurrency(item.cost)}</td>
        <td class="text-right">
          <button class="btn btn-sm btn-secondary btn-edit-maintenance" data-id="${recordId}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-delete-maintenance" data-id="${recordId}" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  if (totalCostEl) {
    totalCostEl.textContent = `Total Maintenance Spent: ${formatCurrency(totalCost)}`;
  }

  bindMaintenanceRowActions();
}

function bindMaintenanceRowActions() {
  document.querySelectorAll('.btn-edit-maintenance').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = maintenanceCache.find(x => String(x.maintenance_id || x.id) === String(id));
      if (item) openMaintenanceModal(item);
    };
  });

  document.querySelectorAll('.btn-delete-maintenance').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to remove this maintenance entry?')) {
        await deleteMaintenance(id);
      }
    };
  });
}

export function openMaintenanceModal(item = null) {
  const form = document.getElementById('maintenance-form');
  const title = document.getElementById('maintenance-modal-title');
  const assetSelect = document.getElementById('maintenance-asset-id');
  if (!form) return;

  clearFormError(form);
  form.reset();

  if (assetSelect) {
    const assets = getCachedAssets();
    assetSelect.innerHTML = `
      <option value="">-- No specific asset (General) --</option>
      ${assets.map(a => `<option value="${a.asset_id || a.id}">${escapeHtml(a.asset_name)} (${escapeHtml(a.category)})</option>`).join('')}
    `;
  }

  if (item) {
    title.textContent = 'Edit Maintenance Record';
    document.getElementById('maintenance-id').value = item.maintenance_id || item.id || '';
    if (assetSelect) assetSelect.value = item.asset_id || '';
    document.getElementById('maintenance-service-date').value = item.service_date;
    document.getElementById('maintenance-cost').value = item.cost || 0;
    document.getElementById('maintenance-description').value = item.description || '';
  } else {
    title.textContent = 'Add Maintenance Record';
    document.getElementById('maintenance-id').value = '';
    document.getElementById('maintenance-service-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-maintenance');
}

export async function saveMaintenance(formData) {
  if (isDemoMode()) {
    const id = formData.id;
    const payload = {
      asset_id: formData.asset_id || null,
      service_date: formData.service_date,
      description: formData.description,
      cost: parseFloat(formData.cost) || 0
    };

    if (id) {
      updateDemoMaintenance({ maintenance_id: id, ...payload });
      showToast('Demo maintenance updated (Demo Mode)', 'info');
    } else {
      addDemoMaintenance(payload);
      showToast('Demo maintenance added (Demo Mode)', 'info');
    }
    await fetchMaintenance();
    return;
  }

  const user = getCurrentUser();
  if (!user) throw new Error('You must be signed in to save records.');

  const id = formData.id;
  const payload = {
    user_id: user.id,
    asset_id: formData.asset_id || null,
    service_date: formData.service_date,
    description: formData.description,
    cost: parseFloat(formData.cost) || 0
  };

  if (id) {
    const { error } = await supabase
      .from('maintenance')
      .update(payload)
      .eq('maintenance_id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    showToast('Maintenance record updated', 'success');
  } else {
    const { error } = await supabase
      .from('maintenance')
      .insert([payload]);
    if (error) throw error;
    showToast('Maintenance record saved', 'success');
  }

  await fetchMaintenance();
}

export async function deleteMaintenance(id) {
  if (isDemoMode()) {
    deleteDemoMaintenance(id);
    showToast('Demo maintenance removed (Demo Mode)', 'info');
    await fetchMaintenance();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('maintenance')
      .delete()
      .eq('maintenance_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast('Maintenance record removed', 'info');
    await fetchMaintenance();
  } catch (err) {
    console.error('Delete maintenance error:', err);
    showToast('Failed to delete maintenance: ' + err.message, 'error');
  }
}

export function setupMaintenanceUI() {
  const btnAdd = document.getElementById('btn-add-maintenance');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openMaintenanceModal());
  }

  const form = document.getElementById('maintenance-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormError(form);
      const submitBtn = form.querySelector('button[type="submit"]');

      const formData = {
        id: document.getElementById('maintenance-id').value,
        asset_id: document.getElementById('maintenance-asset-id').value,
        service_date: document.getElementById('maintenance-service-date').value,
        cost: document.getElementById('maintenance-cost').value,
        description: document.getElementById('maintenance-description').value.trim()
      };

      if (!formData.description) {
        showFormError(form, 'Please provide a service description.');
        return;
      }
      if (!formData.service_date) {
        showFormError(form, 'Please enter a service date.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Saving...');
      try {
        await saveMaintenance(formData);
        closeModal('modal-maintenance');
      } catch (err) {
        showFormError(form, err.message || 'Failed to save maintenance record.');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Search
  const searchInput = document.getElementById('maintenance-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase().trim();
      const filtered = maintenanceCache.filter(item => {
        return !query || (item.description && item.description.toLowerCase().includes(query));
      });
      renderMaintenanceTable(filtered);
    });
  }
}

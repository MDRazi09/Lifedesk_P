/**
 * LifeDesk - Assets & Personal Belongings Module
 * Full CRUD, warranty tracking, category filters, and asset selector helpers
 * Aligned with database schema: asset_id (PK), user_id, asset_name, category, purchase_date, purchase_price, warranty_end_date, notes
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { isDemoMode, getDemoData, addDemoAsset, updateDemoAsset, deleteDemoAsset } from './demoData.js';
import { formatCurrency, formatDate, getExpiryBadge, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let assetsCache = [];
let onDataChangedCallback = null;

export function setOnAssetsChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchAssets() {
  if (isDemoMode()) {
    assetsCache = getDemoData().assets || [];
    renderAssetsTable(assetsCache);
    if (onDataChangedCallback) onDataChangedCallback(assetsCache);
    return assetsCache;
  }

  const user = getCurrentUser();
  if (!user || !isConfigured || !supabase) {
    assetsCache = [];
    renderAssetsTable([]);
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('assets')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    assetsCache = data || [];
    renderAssetsTable(assetsCache);
    if (onDataChangedCallback) onDataChangedCallback(assetsCache);
    return assetsCache;
  } catch (err) {
    console.error('Error fetching assets:', err);
    showToast('Failed to load assets: ' + err.message, 'error');
    return [];
  }
}

export function getCachedAssets() {
  return assetsCache;
}

export function renderAssetsTable(list) {
  const tbody = document.getElementById('assets-table-body');
  const emptyState = document.getElementById('assets-empty-state');
  const totalValEl = document.getElementById('assets-total-value');

  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (totalValEl) totalValEl.textContent = formatCurrency(0);
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  let totalVal = 0;

  tbody.innerHTML = list.map(item => {
    const price = Number(item.purchase_price) || 0;
    totalVal += price;
    const recordId = item.asset_id || item.id;

    return `
      <tr>
        <td><strong>${escapeHtml(item.asset_name)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(item.category || 'General')}</span></td>
        <td>${formatDate(item.purchase_date)}</td>
        <td class="font-semibold">${formatCurrency(item.purchase_price)}</td>
        <td>${getExpiryBadge(item.warranty_end_date)}</td>
        <td>${escapeHtml(item.notes || '—')}</td>
        <td class="text-right">
          <button class="btn btn-sm btn-secondary btn-edit-asset" data-id="${recordId}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-delete-asset" data-id="${recordId}" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  if (totalValEl) {
    totalValEl.textContent = `Total Asset Value: ${formatCurrency(totalVal)}`;
  }

  bindAssetRowActions();
}

function bindAssetRowActions() {
  document.querySelectorAll('.btn-edit-asset').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = assetsCache.find(x => String(x.asset_id || x.id) === String(id));
      if (item) openAssetModal(item);
    };
  });

  document.querySelectorAll('.btn-delete-asset').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to remove this asset?')) {
        await deleteAsset(id);
      }
    };
  });
}

export function openAssetModal(item = null) {
  const form = document.getElementById('asset-form');
  const title = document.getElementById('asset-modal-title');
  if (!form) return;

  clearFormError(form);
  form.reset();

  if (item) {
    title.textContent = 'Edit Asset';
    document.getElementById('asset-id').value = item.asset_id || item.id || '';
    document.getElementById('asset-name').value = item.asset_name;
    document.getElementById('asset-category').value = item.category;
    document.getElementById('asset-purchase-date').value = item.purchase_date || '';
    document.getElementById('asset-purchase-price').value = item.purchase_price || 0;
    document.getElementById('asset-warranty-end-date').value = item.warranty_end_date || '';
    document.getElementById('asset-notes').value = item.notes || '';
  } else {
    title.textContent = 'Add New Asset';
    document.getElementById('asset-id').value = '';
    document.getElementById('asset-purchase-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-asset');
}

export async function saveAsset(formData) {
  if (isDemoMode()) {
    const id = formData.id;
    const payload = {
      asset_name: formData.asset_name,
      category: formData.category,
      purchase_date: formData.purchase_date || null,
      purchase_price: parseFloat(formData.purchase_price) || 0,
      warranty_end_date: formData.warranty_end_date || null,
      notes: formData.notes
    };

    if (id) {
      updateDemoAsset({ asset_id: id, ...payload });
      showToast('Demo asset updated (Demo Mode)', 'info');
    } else {
      addDemoAsset(payload);
      showToast('Demo asset added (Demo Mode)', 'info');
    }
    await fetchAssets();
    return;
  }

  const user = getCurrentUser();
  if (!user) throw new Error('You must be signed in to save records.');

  const id = formData.id;
  const payload = {
    user_id: user.id,
    asset_name: formData.asset_name,
    category: formData.category,
    purchase_date: formData.purchase_date || null,
    purchase_price: parseFloat(formData.purchase_price) || 0,
    warranty_end_date: formData.warranty_end_date || null,
    notes: formData.notes
  };

  if (id) {
    const { error } = await supabase
      .from('assets')
      .update(payload)
      .eq('asset_id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    showToast('Asset updated successfully', 'success');
  } else {
    const { error } = await supabase
      .from('assets')
      .insert([payload]);
    if (error) throw error;
    showToast('Asset added successfully', 'success');
  }

  await fetchAssets();
}

export async function deleteAsset(id) {
  if (isDemoMode()) {
    deleteDemoAsset(id);
    showToast('Demo asset removed (Demo Mode)', 'info');
    await fetchAssets();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('asset_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast('Asset removed', 'info');
    await fetchAssets();
  } catch (err) {
    console.error('Delete asset error:', err);
    showToast('Failed to delete asset: ' + err.message, 'error');
  }
}

export function setupAssetsUI() {
  const btnAdd = document.getElementById('btn-add-asset');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openAssetModal());
  }

  const form = document.getElementById('asset-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormError(form);
      const submitBtn = form.querySelector('button[type="submit"]');

      const formData = {
        id: document.getElementById('asset-id').value,
        asset_name: document.getElementById('asset-name').value.trim(),
        category: document.getElementById('asset-category').value.trim(),
        purchase_date: document.getElementById('asset-purchase-date').value,
        purchase_price: document.getElementById('asset-purchase-price').value,
        warranty_end_date: document.getElementById('asset-warranty-end-date').value,
        notes: document.getElementById('asset-notes').value.trim()
      };

      if (!formData.asset_name) {
        showFormError(form, 'Please enter an asset name.');
        return;
      }
      if (!formData.category) {
        showFormError(form, 'Please choose or enter a category.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Saving...');
      try {
        await saveAsset(formData);
        closeModal('modal-asset');
      } catch (err) {
        showFormError(form, err.message || 'Failed to save asset.');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Filter & Search
  const searchInput = document.getElementById('assets-search');
  const categoryFilter = document.getElementById('assets-filter-category');

  function applyFilter() {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const cat = categoryFilter?.value || 'all';

    const filtered = assetsCache.filter(item => {
      const matchQuery = !query || 
        (item.asset_name && item.asset_name.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query));
      
      const matchCat = cat === 'all' || item.category === cat;
      return matchQuery && matchCat;
    });

    renderAssetsTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (categoryFilter) categoryFilter.addEventListener('change', applyFilter);
}

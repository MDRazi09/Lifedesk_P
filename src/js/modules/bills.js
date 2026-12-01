/**
 * LifeDesk - Bills & Payment Tracking Module
 * Full CRUD, status toggle (Pending/Paid), due date alerts, and search
 * Aligned with database schema: bill_id (PK), user_id, bill_name, amount, due_date, status, category, notes
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { isDemoMode, getDemoData, addDemoBill, updateDemoBill, deleteDemoBill } from './demoData.js';
import { formatCurrency, formatDate, getStatusBadge, daysFromToday, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let billsCache = [];
let onDataChangedCallback = null;

export function setOnBillsChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchBills() {
  if (isDemoMode()) {
    billsCache = getDemoData().bills || [];
    renderBillsTable(billsCache);
    if (onDataChangedCallback) onDataChangedCallback(billsCache);
    return billsCache;
  }

  const user = getCurrentUser();
  if (!user || !isConfigured || !supabase) {
    billsCache = [];
    renderBillsTable([]);
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('bills')
      .select('*')
      .eq('user_id', user.id)
      .order('due_date', { ascending: true });

    if (error) throw error;
    billsCache = data || [];
    renderBillsTable(billsCache);
    if (onDataChangedCallback) onDataChangedCallback(billsCache);
    return billsCache;
  } catch (err) {
    console.error('Error fetching bills:', err);
    showToast('Failed to load bills: ' + err.message, 'error');
    return [];
  }
}

export function getCachedBills() {
  return billsCache;
}

export function renderBillsTable(list) {
  const tbody = document.getElementById('bills-table-body');
  const emptyState = document.getElementById('bills-empty-state');
  const pendingTotalEl = document.getElementById('bills-pending-total');

  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (pendingTotalEl) pendingTotalEl.textContent = formatCurrency(0);
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  let pendingSum = 0;

  tbody.innerHTML = list.map(item => {
    const isPaid = item.status === 'Paid';
    const days = daysFromToday(item.due_date);
    let dueClass = '';
    let dueNote = '';

    if (!isPaid && days !== null) {
      if (days < 0) {
        dueClass = 'text-danger font-semibold';
        dueNote = ` (${Math.abs(days)}d overdue)`;
      } else if (days <= 3) {
        dueClass = 'text-warning font-semibold';
        dueNote = ` (Due in ${days}d)`;
      }
      pendingSum += Number(item.amount) || 0;
    }

    const recordId = item.bill_id || item.id;

    return `
      <tr>
        <td><strong>${escapeHtml(item.bill_name)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(item.category || 'Utilities')}</span></td>
        <td class="font-semibold">${formatCurrency(item.amount)}</td>
        <td class="${dueClass}">${formatDate(item.due_date)}${dueNote}</td>
        <td>${getStatusBadge(item.status)}</td>
        <td>${escapeHtml(item.notes || '—')}</td>
        <td class="text-right">
          <button class="btn btn-sm ${isPaid ? 'btn-secondary' : 'btn-primary'} btn-toggle-bill-status" data-id="${recordId}" data-status="${item.status}">
            ${isPaid ? '↩ Mark Unpaid' : '✓ Mark Paid'}
          </button>
          <button class="btn btn-sm btn-secondary btn-edit-bill" data-id="${recordId}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-delete-bill" data-id="${recordId}" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  if (pendingTotalEl) {
    pendingTotalEl.textContent = `Pending Bills: ${formatCurrency(pendingSum)}`;
  }

  bindBillRowActions();
}

function bindBillRowActions() {
  document.querySelectorAll('.btn-toggle-bill-status').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      const currentStatus = btn.dataset.status;
      const newStatus = currentStatus === 'Paid' ? 'Pending' : 'Paid';
      await updateBillStatus(id, newStatus);
    };
  });

  document.querySelectorAll('.btn-edit-bill').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = billsCache.find(x => String(x.bill_id || x.id) === String(id));
      if (item) openBillModal(item);
    };
  });

  document.querySelectorAll('.btn-delete-bill').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to delete this bill?')) {
        await deleteBill(id);
      }
    };
  });
}

export function openBillModal(item = null) {
  const form = document.getElementById('bill-form');
  const title = document.getElementById('bill-modal-title');
  if (!form) return;

  clearFormError(form);
  form.reset();

  if (item) {
    title.textContent = 'Edit Bill';
    document.getElementById('bill-id').value = item.bill_id || item.id || '';
    document.getElementById('bill-name').value = item.bill_name;
    document.getElementById('bill-amount').value = item.amount;
    document.getElementById('bill-due-date').value = item.due_date;
    document.getElementById('bill-status').value = item.status || 'Pending';
    document.getElementById('bill-category').value = item.category || 'Utilities';
    document.getElementById('bill-notes').value = item.notes || '';
  } else {
    title.textContent = 'Add Bill';
    document.getElementById('bill-id').value = '';
    document.getElementById('bill-status').value = 'Pending';
    document.getElementById('bill-category').value = 'Utilities';
    document.getElementById('bill-due-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-bill');
}

export async function updateBillStatus(id, newStatus) {
  if (isDemoMode()) {
    updateDemoBill({ bill_id: id, status: newStatus });
    showToast(`Bill marked as ${newStatus} (Demo Mode)`, 'success');
    await fetchBills();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('bills')
      .update({ status: newStatus })
      .eq('bill_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast(`Bill marked as ${newStatus}`, 'success');
    await fetchBills();
  } catch (err) {
    console.error('Update bill status error:', err);
    showToast('Failed to update bill: ' + err.message, 'error');
  }
}

export async function saveBill(formData) {
  if (isDemoMode()) {
    const id = formData.id;
    const payload = {
      bill_name: formData.bill_name,
      amount: parseFloat(formData.amount),
      due_date: formData.due_date,
      status: formData.status,
      category: formData.category || 'Utilities',
      notes: formData.notes
    };

    if (id) {
      updateDemoBill({ bill_id: id, ...payload });
      showToast('Demo bill updated (Demo Mode)', 'info');
    } else {
      addDemoBill(payload);
      showToast('Demo bill added (Demo Mode)', 'info');
    }
    await fetchBills();
    return;
  }

  const user = getCurrentUser();
  if (!user) throw new Error('You must be signed in to save records.');

  const id = formData.id;
  const payload = {
    user_id: user.id,
    bill_name: formData.bill_name,
    amount: parseFloat(formData.amount),
    due_date: formData.due_date,
    status: formData.status,
    category: formData.category || 'Utilities',
    notes: formData.notes
  };

  if (id) {
    const { error } = await supabase
      .from('bills')
      .update(payload)
      .eq('bill_id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    showToast('Bill updated successfully', 'success');
  } else {
    const { error } = await supabase
      .from('bills')
      .insert([payload]);
    if (error) throw error;
    showToast('Bill added successfully', 'success');
  }

  await fetchBills();
}

export async function deleteBill(id) {
  if (isDemoMode()) {
    deleteDemoBill(id);
    showToast('Demo bill deleted (Demo Mode)', 'info');
    await fetchBills();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('bills')
      .delete()
      .eq('bill_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast('Bill deleted', 'info');
    await fetchBills();
  } catch (err) {
    console.error('Delete bill error:', err);
    showToast('Failed to delete bill: ' + err.message, 'error');
  }
}

export function setupBillsUI() {
  const btnAdd = document.getElementById('btn-add-bill');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openBillModal());
  }

  const form = document.getElementById('bill-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormError(form);
      const submitBtn = form.querySelector('button[type="submit"]');

      const formData = {
        id: document.getElementById('bill-id').value,
        bill_name: document.getElementById('bill-name').value.trim(),
        amount: document.getElementById('bill-amount').value,
        due_date: document.getElementById('bill-due-date').value,
        status: document.getElementById('bill-status').value,
        category: document.getElementById('bill-category').value.trim(),
        notes: document.getElementById('bill-notes').value.trim()
      };

      if (!formData.bill_name) {
        showFormError(form, 'Please enter a bill name.');
        return;
      }
      if (!formData.amount || parseFloat(formData.amount) <= 0) {
        showFormError(form, 'Please enter a valid amount.');
        return;
      }
      if (!formData.due_date) {
        showFormError(form, 'Please select a due date.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Saving...');
      try {
        await saveBill(formData);
        closeModal('modal-bill');
      } catch (err) {
        showFormError(form, err.message || 'Failed to save bill.');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Filter & Search
  const searchInput = document.getElementById('bills-search');
  const statusFilter = document.getElementById('bills-filter-status');

  function applyFilter() {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const st = statusFilter?.value || 'all';

    const filtered = billsCache.filter(item => {
      const matchQuery = !query || 
        (item.bill_name && item.bill_name.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query));
      
      const matchStatus = st === 'all' || item.status === st;
      return matchQuery && matchStatus;
    });

    renderBillsTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (statusFilter) statusFilter.addEventListener('change', applyFilter);
}

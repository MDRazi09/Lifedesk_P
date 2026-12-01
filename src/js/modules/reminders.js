/**
 * LifeDesk - Reminders & Tasks Module
 * Full CRUD, priority badges, completion toggle, and overdue alerts
 * Aligned with database schema: reminder_id (PK), user_id, title, due_date, priority, status, notes
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { isDemoMode, getDemoData, addDemoReminder, updateDemoReminder, deleteDemoReminder } from './demoData.js';
import { formatDate, getPriorityBadge, getStatusBadge, daysFromToday, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let remindersCache = [];
let onDataChangedCallback = null;

export function setOnRemindersChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchReminders() {
  if (isDemoMode()) {
    remindersCache = getDemoData().reminders || [];
    renderRemindersTable(remindersCache);
    if (onDataChangedCallback) onDataChangedCallback(remindersCache);
    return remindersCache;
  }

  const user = getCurrentUser();
  if (!user || !isConfigured || !supabase) {
    remindersCache = [];
    renderRemindersTable([]);
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user.id)
      .order('due_date', { ascending: true });

    if (error) throw error;
    remindersCache = data || [];
    renderRemindersTable(remindersCache);
    if (onDataChangedCallback) onDataChangedCallback(remindersCache);
    return remindersCache;
  } catch (err) {
    console.error('Error fetching reminders:', err);
    showToast('Failed to load reminders: ' + err.message, 'error');
    return [];
  }
}

export function getCachedReminders() {
  return remindersCache;
}

export function renderRemindersTable(list) {
  const tbody = document.getElementById('reminders-table-body');
  const emptyState = document.getElementById('reminders-empty-state');
  const pendingCountEl = document.getElementById('reminders-pending-count');

  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (pendingCountEl) pendingCountEl.textContent = '0 Pending';
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  let pendingCount = 0;

  tbody.innerHTML = list.map(item => {
    const isCompleted = item.status === 'Completed';
    const days = daysFromToday(item.due_date);
    let dueClass = '';
    let dueNote = '';

    if (!isCompleted) {
      pendingCount++;
      if (days !== null && days < 0) {
        dueClass = 'text-danger font-semibold';
        dueNote = ` (${Math.abs(days)}d overdue)`;
      } else if (days === 0) {
        dueClass = 'text-warning font-semibold';
        dueNote = ' (Today)';
      }
    }

    const recordId = item.reminder_id || item.id;

    return `
      <tr class="${isCompleted ? 'opacity-60' : ''}">
        <td>
          <input type="checkbox" class="reminder-checkbox" data-id="${recordId}" ${isCompleted ? 'checked' : ''} style="cursor: pointer; width: 18px; height: 18px;" />
        </td>
        <td>
          <strong class="${isCompleted ? 'line-through text-muted' : ''}">${escapeHtml(item.title)}</strong>
        </td>
        <td class="${dueClass}">${formatDate(item.due_date)}${dueNote}</td>
        <td>${getPriorityBadge(item.priority)}</td>
        <td>${getStatusBadge(item.status)}</td>
        <td>${escapeHtml(item.notes || '—')}</td>
        <td class="text-right">
          <button class="btn btn-sm btn-secondary btn-edit-reminder" data-id="${recordId}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-delete-reminder" data-id="${recordId}" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  if (pendingCountEl) {
    pendingCountEl.textContent = `${pendingCount} Pending Reminder${pendingCount === 1 ? '' : 's'}`;
  }

  bindReminderRowActions();
}

function bindReminderRowActions() {
  document.querySelectorAll('.reminder-checkbox').forEach(chk => {
    chk.onchange = async () => {
      const id = chk.dataset.id;
      const newStatus = chk.checked ? 'Completed' : 'Pending';
      await updateReminderStatus(id, newStatus);
    };
  });

  document.querySelectorAll('.btn-edit-reminder').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = remindersCache.find(x => String(x.reminder_id || x.id) === String(id));
      if (item) openReminderModal(item);
    };
  });

  document.querySelectorAll('.btn-delete-reminder').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to delete this reminder?')) {
        await deleteReminder(id);
      }
    };
  });
}

export function openReminderModal(item = null) {
  const form = document.getElementById('reminder-form');
  const title = document.getElementById('reminder-modal-title');
  if (!form) return;

  clearFormError(form);
  form.reset();

  if (item) {
    title.textContent = 'Edit Reminder';
    document.getElementById('reminder-id').value = item.reminder_id || item.id || '';
    document.getElementById('reminder-title').value = item.title;
    document.getElementById('reminder-due-date').value = item.due_date;
    document.getElementById('reminder-priority').value = item.priority || 'Medium';
    document.getElementById('reminder-status').value = item.status || 'Pending';
    document.getElementById('reminder-notes').value = item.notes || '';
  } else {
    title.textContent = 'Add Reminder';
    document.getElementById('reminder-id').value = '';
    document.getElementById('reminder-priority').value = 'Medium';
    document.getElementById('reminder-status').value = 'Pending';
    document.getElementById('reminder-due-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-reminder');
}

export async function updateReminderStatus(id, newStatus) {
  if (isDemoMode()) {
    updateDemoReminder({ reminder_id: id, status: newStatus });
    showToast(`Reminder marked as ${newStatus} (Demo Mode)`, 'success');
    await fetchReminders();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('reminders')
      .update({ status: newStatus })
      .eq('reminder_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast(`Reminder marked as ${newStatus}`, 'success');
    await fetchReminders();
  } catch (err) {
    console.error('Update reminder status error:', err);
    showToast('Failed to update reminder: ' + err.message, 'error');
  }
}

export async function saveReminder(formData) {
  if (isDemoMode()) {
    const id = formData.id;
    const payload = {
      title: formData.title,
      due_date: formData.due_date,
      priority: formData.priority,
      status: formData.status,
      notes: formData.notes
    };

    if (id) {
      updateDemoReminder({ reminder_id: id, ...payload });
      showToast('Demo reminder updated (Demo Mode)', 'info');
    } else {
      addDemoReminder(payload);
      showToast('Demo reminder added (Demo Mode)', 'info');
    }
    await fetchReminders();
    return;
  }

  const user = getCurrentUser();
  if (!user) throw new Error('You must be signed in to save records.');

  const id = formData.id;
  const payload = {
    user_id: user.id,
    title: formData.title,
    due_date: formData.due_date,
    priority: formData.priority,
    status: formData.status,
    notes: formData.notes
  };

  if (id) {
    const { error } = await supabase
      .from('reminders')
      .update(payload)
      .eq('reminder_id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    showToast('Reminder updated', 'success');
  } else {
    const { error } = await supabase
      .from('reminders')
      .insert([payload]);
    if (error) throw error;
    showToast('Reminder added', 'success');
  }

  await fetchReminders();
}

export async function deleteReminder(id) {
  if (isDemoMode()) {
    deleteDemoReminder(id);
    showToast('Demo reminder deleted (Demo Mode)', 'info');
    await fetchReminders();
    return;
  }

  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('reminders')
      .delete()
      .eq('reminder_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast('Reminder deleted', 'info');
    await fetchReminders();
  } catch (err) {
    console.error('Delete reminder error:', err);
    showToast('Failed to delete reminder: ' + err.message, 'error');
  }
}

export function setupRemindersUI() {
  const btnAdd = document.getElementById('btn-add-reminder');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openReminderModal());
  }

  const form = document.getElementById('reminder-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormError(form);
      const submitBtn = form.querySelector('button[type="submit"]');

      const formData = {
        id: document.getElementById('reminder-id').value,
        title: document.getElementById('reminder-title').value.trim(),
        due_date: document.getElementById('reminder-due-date').value,
        priority: document.getElementById('reminder-priority').value,
        status: document.getElementById('reminder-status').value,
        notes: document.getElementById('reminder-notes').value.trim()
      };

      if (!formData.title) {
        showFormError(form, 'Please enter a reminder title.');
        return;
      }
      if (!formData.due_date) {
        showFormError(form, 'Please select a due date.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Saving...');
      try {
        await saveReminder(formData);
        closeModal('modal-reminder');
      } catch (err) {
        showFormError(form, err.message || 'Failed to save reminder.');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Filter & Search
  const searchInput = document.getElementById('reminders-search');
  const statusFilter = document.getElementById('reminders-filter-status');

  function applyFilter() {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const st = statusFilter?.value || 'all';

    const filtered = remindersCache.filter(item => {
      const matchQuery = !query || 
        (item.title && item.title.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query));
      
      const matchStatus = st === 'all' || item.status === st;
      return matchQuery && matchStatus;
    });

    renderRemindersTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (statusFilter) statusFilter.addEventListener('change', applyFilter);
}

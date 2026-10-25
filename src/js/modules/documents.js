/**
 * LifeDesk - Documents & Expiry Tracking Module
 * Full CRUD, expiry tracking, search, and category filters
 * Aligned with database schema: document_id (PK), user_id, document_name, category, issue_date, expiry_date, notes
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { formatDate, getExpiryBadge, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let documentsCache = [];
let onDataChangedCallback = null;

export function setOnDocumentsChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchDocuments() {
  const user = getCurrentUser();
  if (!user || !isConfigured || !supabase) {
    documentsCache = [];
    renderDocumentsTable([]);
    return [];
  }

  try {
    const { data, error } = await supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id)
      .order('expiry_date', { ascending: true, nullsFirst: false });

    if (error) throw error;
    documentsCache = data || [];
    renderDocumentsTable(documentsCache);
    if (onDataChangedCallback) onDataChangedCallback(documentsCache);
    return documentsCache;
  } catch (err) {
    console.error('Error fetching documents:', err);
    showToast('Failed to load documents: ' + err.message, 'error');
    return [];
  }
}

export function getCachedDocuments() {
  return documentsCache;
}

export function renderDocumentsTable(list) {
  const tbody = document.getElementById('documents-table-body');
  const emptyState = document.getElementById('documents-empty-state');
  const totalCountEl = document.getElementById('documents-total-count');

  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    if (totalCountEl) totalCountEl.textContent = '0 Documents';
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  tbody.innerHTML = list.map(item => {
    const recordId = item.document_id || item.id;
    return `
      <tr>
        <td><strong>${escapeHtml(item.document_name)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(item.category || 'General')}</span></td>
        <td>${formatDate(item.issue_date)}</td>
        <td><strong>${formatDate(item.expiry_date)}</strong></td>
        <td>${getExpiryBadge(item.expiry_date)}</td>
        <td>${escapeHtml(item.notes || '—')}</td>
        <td class="text-right">
          <button class="btn btn-sm btn-secondary btn-edit-document" data-id="${recordId}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger btn-delete-document" data-id="${recordId}" title="Delete">🗑️</button>
        </td>
      </tr>
    `;
  }).join('');

  if (totalCountEl) {
    totalCountEl.textContent = `${list.length} Document${list.length === 1 ? '' : 's'}`;
  }

  bindDocumentRowActions();
}

function bindDocumentRowActions() {
  document.querySelectorAll('.btn-edit-document').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = documentsCache.find(x => String(x.document_id || x.id) === String(id));
      if (item) openDocumentModal(item);
    };
  });

  document.querySelectorAll('.btn-delete-document').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to delete this document record?')) {
        await deleteDocument(id);
      }
    };
  });
}

export function openDocumentModal(item = null) {
  const form = document.getElementById('document-form');
  const title = document.getElementById('document-modal-title');
  if (!form) return;

  clearFormError(form);
  form.reset();

  if (item) {
    title.textContent = 'Edit Document';
    document.getElementById('document-id').value = item.document_id || item.id || '';
    document.getElementById('document-name').value = item.document_name;
    document.getElementById('document-category').value = item.category;
    document.getElementById('document-issue-date').value = item.issue_date || '';
    document.getElementById('document-expiry-date').value = item.expiry_date || '';
    document.getElementById('document-notes').value = item.notes || '';
  } else {
    title.textContent = 'Add Document';
    document.getElementById('document-id').value = '';
    document.getElementById('document-issue-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-document');
}

export async function saveDocument(formData) {
  const user = getCurrentUser();
  if (!user) throw new Error('You must be signed in to save records.');

  const id = formData.id;
  const payload = {
    user_id: user.id,
    document_name: formData.document_name,
    category: formData.category,
    issue_date: formData.issue_date || null,
    expiry_date: formData.expiry_date || null,
    notes: formData.notes
  };

  if (id) {
    const { error } = await supabase
      .from('documents')
      .update(payload)
      .eq('document_id', id)
      .eq('user_id', user.id);
    if (error) throw error;
    showToast('Document updated successfully', 'success');
  } else {
    const { error } = await supabase
      .from('documents')
      .insert([payload]);
    if (error) throw error;
    showToast('Document added successfully', 'success');
  }

  await fetchDocuments();
}

export async function deleteDocument(id) {
  const user = getCurrentUser();
  if (!user) return;

  try {
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('document_id', id)
      .eq('user_id', user.id);

    if (error) throw error;
    showToast('Document deleted', 'info');
    await fetchDocuments();
  } catch (err) {
    console.error('Delete document error:', err);
    showToast('Failed to delete document: ' + err.message, 'error');
  }
}

export function setupDocumentsUI() {
  const btnAdd = document.getElementById('btn-add-document');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openDocumentModal());
  }

  const form = document.getElementById('document-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearFormError(form);
      const submitBtn = form.querySelector('button[type="submit"]');

      const formData = {
        id: document.getElementById('document-id').value,
        document_name: document.getElementById('document-name').value.trim(),
        category: document.getElementById('document-category').value.trim(),
        issue_date: document.getElementById('document-issue-date').value,
        expiry_date: document.getElementById('document-expiry-date').value,
        notes: document.getElementById('document-notes').value.trim()
      };

      if (!formData.document_name) {
        showFormError(form, 'Please enter a document name.');
        return;
      }
      if (!formData.category) {
        showFormError(form, 'Please select or enter a category.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Saving...');
      try {
        await saveDocument(formData);
        closeModal('modal-document');
      } catch (err) {
        showFormError(form, err.message || 'Failed to save document.');
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Filter & Search
  const searchInput = document.getElementById('documents-search');
  const categoryFilter = document.getElementById('documents-filter-category');

  function applyFilter() {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const cat = categoryFilter?.value || 'all';

    const filtered = documentsCache.filter(item => {
      const matchQuery = !query || 
        (item.document_name && item.document_name.toLowerCase().includes(query)) ||
        (item.notes && item.notes.toLowerCase().includes(query));
      
      const matchCat = cat === 'all' || item.category === cat;
      return matchQuery && matchCat;
    });

    renderDocumentsTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (categoryFilter) categoryFilter.addEventListener('change', applyFilter);
}

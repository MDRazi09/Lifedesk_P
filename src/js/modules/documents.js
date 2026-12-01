/**
 * LifeDesk - Documents & Expiry Tracking Module with Picture & Attachment Uploads
 * Full CRUD, expiry tracking, thumbnail gallery, lightbox preview, and Supabase Storage integration.
 * Aligned with database schema: document_id (PK), user_id, document_name, category, issue_date, expiry_date, notes, file_path, file_name, file_type
 */
import { supabase, isConfigured } from '../config/supabase.js';
import { getCurrentUser } from '../auth/authService.js';
import { isDemoMode, getDemoData, addDemoDocument, updateDemoDocument, deleteDemoDocument } from './demoData.js';
import { formatDate, getExpiryBadge, escapeHtml } from '../utils/formatters.js';
import { showToast, openModal, closeModal, setButtonLoading, showFormError, clearFormError } from '../utils/dom.js';

let documentsCache = [];
let onDataChangedCallback = null;
let selectedFileToUpload = null;

export function setOnDocumentsChanged(callback) {
  onDataChangedCallback = callback;
}

export async function fetchDocuments() {
  if (isDemoMode()) {
    documentsCache = getDemoData().documents || [];
    renderDocumentsTable(documentsCache);
    if (onDataChangedCallback) onDataChangedCallback(documentsCache);
    return documentsCache;
  }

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
    const hasFile = Boolean(item.file_path || item.file_name);
    const isImage = item.file_type?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(item.file_name || '');
    const isPdf = item.file_type === 'application/pdf' || /\.pdf$/i.test(item.file_name || '');

    // Thumbnail / Preview element
    let attachmentPreview = '<span class="text-muted" style="font-size: 0.8rem;">No file</span>';
    if (hasFile) {
      if (isImage) {
        attachmentPreview = `
          <div class="doc-thumb-wrapper" data-id="${recordId}" title="Click to view picture">
            <img src="${item.file_path || '/assets/doc-placeholder.png'}" alt="${escapeHtml(item.document_name)}" class="doc-thumb-img" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'40\\' height=\\'40\\' viewBox=\\'0 0 24 24\\'><text x=\\'2\\' y=\\'16\\' font-size=\\'12\\'>🖼️</text></svg>'" />
          </div>
        `;
      } else if (isPdf) {
        attachmentPreview = `
          <div class="doc-pdf-badge" data-id="${recordId}" title="Click to open PDF">
            📄 PDF
          </div>
        `;
      } else {
        attachmentPreview = `
          <div class="doc-pdf-badge" data-id="${recordId}" title="Click to download attachment">
            📎 File
          </div>
        `;
      }
    }

    return `
      <tr>
        <td style="width: 60px; text-align: center;">
          ${attachmentPreview}
        </td>
        <td><strong>${escapeHtml(item.document_name)}</strong></td>
        <td><span class="badge badge-info">${escapeHtml(item.category || 'General')}</span></td>
        <td>${formatDate(item.issue_date)}</td>
        <td><strong>${formatDate(item.expiry_date)}</strong></td>
        <td>${getExpiryBadge(item.expiry_date)}</td>
        <td>${escapeHtml(item.notes || '—')}</td>
        <td class="text-right">
          ${hasFile ? `<button class="btn btn-sm btn-secondary btn-view-doc" data-id="${recordId}" title="View Document Picture">👁️ View</button>` : ''}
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
  // Click on thumbnail or "View" button opens the lightbox modal
  document.querySelectorAll('.doc-thumb-wrapper, .doc-pdf-badge, .btn-view-doc').forEach(el => {
    el.onclick = () => {
      const id = el.dataset.id;
      const item = documentsCache.find(x => String(x.document_id || x.id) === String(id));
      if (item) openLightboxModal(item);
    };
  });

  // Edit document
  document.querySelectorAll('.btn-edit-document').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.id;
      const item = documentsCache.find(x => String(x.document_id || x.id) === String(id));
      if (item) openDocumentModal(item);
    };
  });

  // Delete document
  document.querySelectorAll('.btn-delete-document').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      if (confirm('Are you sure you want to delete this document record?')) {
        await deleteDocument(id);
      }
    };
  });
}

/**
 * Open Document Add/Edit Modal
 */
export function openDocumentModal(item = null) {
  const form = document.getElementById('document-form');
  const title = document.getElementById('document-modal-title');
  const previewZone = document.getElementById('doc-file-preview-zone');
  const fileInput = document.getElementById('document-file');
  if (!form) return;

  clearFormError(form);
  form.reset();
  selectedFileToUpload = null;

  if (previewZone) {
    previewZone.innerHTML = '';
    previewZone.classList.add('hidden');
  }

  if (item) {
    title.textContent = 'Edit Document';
    document.getElementById('document-id').value = item.document_id || item.id || '';
    document.getElementById('document-name').value = item.document_name;
    document.getElementById('document-category').value = item.category;
    document.getElementById('document-issue-date').value = item.issue_date || '';
    document.getElementById('document-expiry-date').value = item.expiry_date || '';
    document.getElementById('document-notes').value = item.notes || '';

    // Show existing attachment preview if present
    if (previewZone && (item.file_path || item.file_name)) {
      previewZone.classList.remove('hidden');
      const isImg = item.file_type?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(item.file_name || '');
      if (isImg) {
        previewZone.innerHTML = `
          <div class="file-preview-card">
            <img src="${item.file_path}" alt="Attached Picture" class="preview-img-box" />
            <div class="file-meta">
              <span>Attached: <strong>${escapeHtml(item.file_name || 'picture')}</strong></span>
              <a href="${item.file_path}" target="_blank" class="btn btn-sm btn-secondary">Open Full</a>
            </div>
          </div>
        `;
      } else {
        previewZone.innerHTML = `
          <div class="file-preview-card">
            <span style="font-size: 2rem;">📄</span>
            <div class="file-meta">
              <span>Attached: <strong>${escapeHtml(item.file_name || 'document.pdf')}</strong></span>
              <a href="${item.file_path}" target="_blank" class="btn btn-sm btn-secondary">Open PDF</a>
            </div>
          </div>
        `;
      }
    }
  } else {
    title.textContent = 'Add Document';
    document.getElementById('document-id').value = '';
    document.getElementById('document-issue-date').value = new Date().toISOString().split('T')[0];
  }

  openModal('modal-document');
}

/**
 * Open Lightbox Image / Document Viewer Modal
 */
export function openLightboxModal(item) {
  const modal = document.getElementById('modal-lightbox');
  const titleEl = document.getElementById('lightbox-title');
  const bodyEl = document.getElementById('lightbox-body');
  const downloadBtn = document.getElementById('lightbox-download-btn');
  if (!modal || !bodyEl) return;

  if (titleEl) titleEl.textContent = item.document_name || 'Document Attachment';

  const isImg = item.file_type?.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(item.file_name || '');
  const isPdf = item.file_type === 'application/pdf' || /\.pdf$/i.test(item.file_name || '');

  if (isImg) {
    bodyEl.innerHTML = `
      <div class="lightbox-img-container">
        <img src="${item.file_path}" alt="${escapeHtml(item.document_name)}" class="lightbox-img" />
      </div>
      <div class="lightbox-caption">
        <strong>${escapeHtml(item.document_name)}</strong> (${escapeHtml(item.category)})<br>
        <span class="text-muted">${escapeHtml(item.notes || 'No description provided')}</span>
      </div>
    `;
  } else if (isPdf) {
    bodyEl.innerHTML = `
      <div class="text-center py-4">
        <div style="font-size: 4rem; margin-bottom: 1rem;">📄</div>
        <h4>${escapeHtml(item.file_name || item.document_name)}</h4>
        <p class="text-muted">PDF Document Attachment</p>
        <a href="${item.file_path}" target="_blank" class="btn btn-primary" style="margin-top: 1rem;">Open PDF in New Tab</a>
      </div>
    `;
  } else {
    bodyEl.innerHTML = `
      <div class="text-center py-4">
        <div style="font-size: 4rem; margin-bottom: 1rem;">📎</div>
        <h4>${escapeHtml(item.file_name || 'Attached File')}</h4>
        <a href="${item.file_path}" target="_blank" download class="btn btn-primary" style="margin-top: 1rem;">Download Attachment</a>
      </div>
    `;
  }

  if (downloadBtn) {
    if (item.file_path) {
      downloadBtn.href = item.file_path;
      downloadBtn.download = item.file_name || 'document';
      downloadBtn.style.display = 'inline-flex';
    } else {
      downloadBtn.style.display = 'none';
    }
  }

  openModal('modal-lightbox');
}

/**
 * Upload an attachment to Supabase Storage
 */
async function uploadFileToStorage(user, file) {
  if (!file) return null;

  const fileExt = file.name.split('.').pop();
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${user.id}/${Date.now()}_${sanitizedName}`;

  try {
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.warn('Supabase storage upload error, falling back to base64 data URL:', error);
      // Fallback: convert to base64 data URL if storage bucket is not configured
      return await fileToDataUrl(file);
    }

    // Retrieve public URL from storage
    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath);

    return {
      file_path: urlData?.publicUrl || filePath,
      file_name: file.name,
      file_type: file.type
    };
  } catch (err) {
    console.warn('Storage exception, using base64 fallback:', err);
    return await fileToDataUrl(file);
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        file_path: reader.result,
        file_name: file.name,
        file_type: file.type
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Save Document (Insert or Update)
 */
export async function saveDocument(formData) {
  if (isDemoMode()) {
    if (formData.id) {
      updateDemoDocument(formData);
      showToast('Demo Mode: Document updated in preview (personal data unaffected)', 'info');
    } else {
      addDemoDocument(formData);
      showToast('Demo Mode: Document added to preview (personal data unaffected)', 'info');
    }
    await fetchDocuments();
    return;
  }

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

  // If a new picture/file was selected for upload
  if (selectedFileToUpload) {
    const uploadedMeta = await uploadFileToStorage(user, selectedFileToUpload);
    if (uploadedMeta) {
      payload.file_path = uploadedMeta.file_path;
      payload.file_name = uploadedMeta.file_name;
      payload.file_type = uploadedMeta.file_type;
    }
  }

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
    showToast('Document and attachment saved successfully', 'success');
  }

  selectedFileToUpload = null;
  await fetchDocuments();
}

/**
 * Delete Document
 */
export async function deleteDocument(id) {
  if (isDemoMode()) {
    deleteDemoDocument(id);
    showToast('Demo Mode: Record removed from preview', 'info');
    await fetchDocuments();
    return;
  }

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

/**
 * Setup Document UI event listeners
 */
export function setupDocumentsUI() {
  const btnAdd = document.getElementById('btn-add-document');
  if (btnAdd) {
    btnAdd.addEventListener('click', () => openDocumentModal());
  }

  // File input preview handling
  const fileInput = document.getElementById('document-file');
  const previewZone = document.getElementById('doc-file-preview-zone');

  if (fileInput) {
    fileInput.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) {
        selectedFileToUpload = null;
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showToast('File size exceeds 5MB limit. Please choose a smaller image.', 'error');
        fileInput.value = '';
        selectedFileToUpload = null;
        return;
      }

      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      if (!validTypes.includes(file.type)) {
        showToast('Unsupported file type. Please upload a JPG, PNG, WebP or PDF.', 'error');
        fileInput.value = '';
        selectedFileToUpload = null;
        return;
      }

      selectedFileToUpload = file;

      // Show live preview in modal
      if (previewZone) {
        previewZone.classList.remove('hidden');
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (rev) => {
            previewZone.innerHTML = `
              <div class="file-preview-card">
                <img src="${rev.target.result}" alt="Preview" class="preview-img-box" />
                <div class="file-meta">
                  <span>Selected: <strong>${escapeHtml(file.name)}</strong> (${(file.size / 1024).toFixed(1)} KB)</span>
                  <button type="button" id="btn-clear-doc-file" class="btn btn-sm btn-secondary">Remove</button>
                </div>
              </div>
            `;
            document.getElementById('btn-clear-doc-file').onclick = () => {
              fileInput.value = '';
              selectedFileToUpload = null;
              previewZone.innerHTML = '';
              previewZone.classList.add('hidden');
            };
          };
          reader.readAsDataURL(file);
        } else {
          // PDF preview icon
          previewZone.innerHTML = `
            <div class="file-preview-card">
              <span style="font-size: 2rem;">📄</span>
              <div class="file-meta">
                <span>Selected: <strong>${escapeHtml(file.name)}</strong> (${(file.size / 1024).toFixed(1)} KB)</span>
                <button type="button" id="btn-clear-doc-file" class="btn btn-sm btn-secondary">Remove</button>
              </div>
            </div>
          `;
          document.getElementById('btn-clear-doc-file').onclick = () => {
            fileInput.value = '';
            selectedFileToUpload = null;
            previewZone.innerHTML = '';
            previewZone.classList.add('hidden');
          };
        }
      }
    };
  }

  // Form Submission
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

      setButtonLoading(submitBtn, true, selectedFileToUpload ? 'Uploading picture & saving...' : 'Saving...');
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
        (item.notes && item.notes.toLowerCase().includes(query)) ||
        (item.file_name && item.file_name.toLowerCase().includes(query));
      
      const matchCat = cat === 'all' || item.category === cat;
      return matchQuery && matchCat;
    });

    renderDocumentsTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', applyFilter);
  if (categoryFilter) categoryFilter.addEventListener('change', applyFilter);
}

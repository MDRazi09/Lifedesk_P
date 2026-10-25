/**
 * LifeDesk - Data Formatters and Helper Utilities
 */

/**
 * Format currency in Indian Rupees (INR)
 */
export function formatCurrency(amount) {
  const num = Number(amount);
  if (isNaN(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(num);
}

/**
 * Format ISO date string to readable display (e.g. '25 Oct 2026')
 */
export function formatDate(dateString) {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    return dateString;
  }
}

/**
 * Calculate difference in days from today
 * Returns positive if in future, negative if in past, 0 if today
 */
export function daysFromToday(dateString) {
  if (!dateString) return null;
  const target = new Date(dateString);
  if (isNaN(target.getTime())) return null;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Render human friendly expiry/due badge based on days remaining
 */
export function getExpiryBadge(dateString) {
  const days = daysFromToday(dateString);
  if (days === null) return `<span class="badge badge-neutral">No Date</span>`;
  
  if (days < 0) {
    return `<span class="badge badge-danger">Expired (${Math.abs(days)}d ago)</span>`;
  } else if (days === 0) {
    return `<span class="badge badge-danger">Due Today</span>`;
  } else if (days <= 30) {
    return `<span class="badge badge-warning">Expiring in ${days}d</span>`;
  } else {
    return `<span class="badge badge-success">Active (${days}d left)</span>`;
  }
}

/**
 * Render bill or reminder status badge
 */
export function getStatusBadge(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'paid' || s === 'completed' || s === 'active') {
    return `<span class="badge badge-success">${escapeHtml(status)}</span>`;
  } else if (s === 'pending' || s === 'expiring soon') {
    return `<span class="badge badge-warning">${escapeHtml(status)}</span>`;
  } else if (s === 'overdue' || s === 'expired') {
    return `<span class="badge badge-danger">${escapeHtml(status)}</span>`;
  }
  return `<span class="badge badge-neutral">${escapeHtml(status || 'Unknown')}</span>`;
}

/**
 * Priority badge helper
 */
export function getPriorityBadge(priority) {
  const p = String(priority || '').toLowerCase();
  if (p === 'high') {
    return `<span class="badge badge-danger">High</span>`;
  } else if (p === 'medium') {
    return `<span class="badge badge-warning">Medium</span>`;
  } else if (p === 'low') {
    return `<span class="badge badge-info">Low</span>`;
  }
  return `<span class="badge badge-neutral">${escapeHtml(priority || 'Normal')}</span>`;
}

/**
 * Sanitize text to prevent XSS
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

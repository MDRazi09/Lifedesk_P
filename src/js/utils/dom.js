/**
 * LifeDesk - DOM and Notification Utilities
 */

/**
 * Show a toast notification banner on the screen
 * @param {string} message - Message to display
 * @param {'success'|'error'|'info'|'warning'} type - Style of toast
 * @param {number} duration - Auto dismiss timeout in ms (default 4000)
 */
export function showToast(message, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : type === 'warning' ? '⚠' : 'ℹ';
  
  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-message">${message}</span>
    <button class="toast-close" aria-label="Close">&times;</button>
  `;

  const closeBtn = toast.querySelector('.toast-close');
  closeBtn.addEventListener('click', () => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 250);
  });

  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(() => {
      if (toast.isConnected) {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 250);
      }
    }, duration);
  }
}

/**
 * Modal helpers
 */
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.classList.add('modal-open');
    const firstInput = modal.querySelector('input:not([type="hidden"]), select, textarea');
    if (firstInput) firstInput.focus();
  }
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    document.body.classList.remove('modal-open');
    // Clear form error alerts inside modal if any
    const errAlert = modal.querySelector('.form-error-alert');
    if (errAlert) errAlert.remove();
  }
}

/**
 * Set loading state on a button
 */
export function setButtonLoading(button, isLoading, loadingText = 'Processing...') {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner-sm"></span> ${loadingText}`;
  } else {
    button.disabled = false;
    if (button.dataset.originalText) {
      button.innerHTML = button.dataset.originalText;
    }
  }
}

/**
 * Display inline form error
 */
export function showFormError(formElement, message) {
  let errAlert = formElement.querySelector('.form-error-alert');
  if (!errAlert) {
    errAlert = document.createElement('div');
    errAlert.className = 'form-error-alert';
    formElement.prepend(errAlert);
  }
  errAlert.textContent = message;
  errAlert.style.display = 'block';
}

/**
 * Clear form errors
 */
export function clearFormError(formElement) {
  const errAlert = formElement.querySelector('.form-error-alert');
  if (errAlert) {
    errAlert.textContent = '';
    errAlert.style.display = 'none';
  }
}

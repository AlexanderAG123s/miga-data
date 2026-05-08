// Utilidades generales del sistema

// Formatear moneda
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
  }).format(amount);
}

// Formatear fecha
function formatDate(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  return new Intl.DateTimeFormat('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

// Formatear fecha y hora
function formatDateTime(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  return new Intl.DateTimeFormat('es-MX', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}

// Obtener fecha actual en formato ISO
function getCurrentDate() {
  return new Date().toISOString();
}

// Obtener solo la fecha (sin hora) en formato YYYY-MM-DD
function getDateOnly(date = new Date()) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  return date.toISOString().split('T')[0];
}

// Estado global de modo offline (simulación)
let isManualOffline = false;

// Verificar si hay conexión a internet (Respetando simulación)
function isOnline() {
  return navigator.onLine && !isManualOffline;
}

// Activar/Desactivar modo offline manual
function setManualOffline(enabled) {
  isManualOffline = enabled;
  // Disparar evento de cambio de estado
  window.dispatchEvent(new Event(isOnline() ? 'online' : 'offline'));
  updateConnectionStatus();
}

// Mostrar notificación toast
function showToast(message, type = 'info', duration = 3000, actionHTML = '', toastId = null) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  if (toastId) toast.id = toastId; // Assign ID
  
  if (actionHTML) {
      toast.innerHTML = `<span style="font-size:1.1em; display:block; margin-bottom:8px;">${message}</span>${actionHTML}`;
      duration = 10000; 
  } else {
      toast.textContent = message;
  }
  
  document.body.appendChild(toast);
  
  // Animación de entrada
  setTimeout(() => toast.classList.add('show'), 10);
  
  // Remover después de la duración
  setTimeout(() => {
    if (toast.parentNode) { // Check if still in DOM
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }
  }, duration);
}

// Mostrar modal de confirmación
function showConfirm(message, onConfirm, onCancel) {
  const modal = document.createElement('div');
  modal.className = 'modal'; // Changed from modal-overlay
  modal.style.display = 'flex'; // Force flex to show
  modal.innerHTML = `
    <div class="modal-content">
      <h3>Confirmación</h3>
      <p style="font-size: 1.1em; margin-bottom: 20px;">${message}</p>
      <div class="modal-actions">
        <button class="btn btn-secondary" id="cancelBtn">Cancelar</button>
        <button class="btn btn-primary" id="confirmBtn">Confirmar</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  document.getElementById('confirmBtn').addEventListener('click', () => {
    modal.remove();
    if (onConfirm) onConfirm();
  });
  
  document.getElementById('cancelBtn').addEventListener('click', () => {
    modal.remove();
    if (onCancel) onCancel();
  });
  
  // Cerrar al hacer click fuera del modal
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.remove();
      if (onCancel) onCancel();
    }
  });
}

// Generar ID único
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Validar número
function isValidNumber(value) {
  return !isNaN(parseFloat(value)) && isFinite(value);
}

// Redondear a 2 decimales
function round2(num) {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

// Actualizar indicador de estado de conexión
function updateConnectionStatus() {
  const statusIndicator = document.getElementById('connectionStatus');
  if (statusIndicator) {
    if (isManualOffline) {
      statusIndicator.className = 'status-indicator warning';
      statusIndicator.innerHTML = '<span class="status-dot" style="background:var(--accent-orange)"></span> Offline (Simulado)';
    } else if (isOnline()) {
      statusIndicator.className = 'status-indicator online';
      statusIndicator.innerHTML = '<span class="status-dot"></span> En línea';
    } else {
      statusIndicator.className = 'status-indicator offline';
      statusIndicator.innerHTML = '<span class="status-dot"></span> Sin conexión';
    }
  }
}

// Escuchar cambios en el estado de conexión
window.addEventListener('online', () => {
  updateConnectionStatus();
  showToast('Conexión restaurada', 'success');
  // Intentar sincronizar datos pendientes
  if (typeof syncManager !== 'undefined') {
    syncManager.syncAll();
  }
});

window.addEventListener('offline', () => {
  updateConnectionStatus();
  showToast('Sin conexión a internet. Trabajando en modo offline', 'warning', 5000);
});

// Inicializar estado de conexión al cargar
document.addEventListener('DOMContentLoaded', updateConnectionStatus);

// Debounce function para optimizar búsquedas
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Validar formulario
function validateForm(formId) {
  const form = document.getElementById(formId);
  if (!form) return false;
  
  const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
  let isValid = true;
  
  inputs.forEach(input => {
    if (!input.value.trim()) {
      input.classList.add('error');
      isValid = false;
    } else {
      input.classList.remove('error');
    }
  });
  
  return isValid;
}

// Limpiar formulario
function clearForm(formId) {
  const form = document.getElementById(formId);
  if (form) {
    form.reset();
    // Remover clases de error
    form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
  }
}

// Exportar funciones para uso en otros módulos
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    formatCurrency,
    formatDate,
    formatDateTime,
    getCurrentDate,
    getDateOnly,
    isOnline,
    setManualOffline,
    showToast,
    showConfirm,
    generateId,
    isValidNumber,
    round2,
    updateConnectionStatus,
    debounce,
    validateForm,
    clearForm
  };
}

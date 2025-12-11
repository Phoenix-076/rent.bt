import React from 'react';
import { useToast } from '../context/ToastContext';
import './Toast.css';

const ICONS = {
  success: 'OK',
  error: '!',
  warning: '!!',
  info: 'i',
};

const Toast = () => {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || 'info'}`}>
          <div className="toast-icon">{ICONS[toast.type] || ICONS.info}</div>
          <div className="toast-message">{toast.message}</div>
          <button
            type="button"
            className="toast-close"
            onClick={() => dismissToast(toast.id)}
            aria-label="Close notification"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
};

export default Toast;

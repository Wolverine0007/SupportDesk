import { FiAlertCircle, FiX } from 'react-icons/fi';

export default function ErrorMessage({ message, onDismiss, variant = 'danger' }) {
  if (!message) return null;

  return (
    <div
      className={`alert alert-${variant} d-flex align-items-start justify-content-between gap-2 py-2 px-3 mb-3`}
      role="alert"
    >
      <div className="d-flex align-items-center gap-2">
        <FiAlertCircle className="flex-shrink-0" />
        <span className="small">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-sm p-0 border-0 bg-transparent text-reset"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <FiX />
        </button>
      )}
    </div>
  );
}

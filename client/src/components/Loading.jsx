export default function Loading({ message = 'Loading...', fullPage = false }) {
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center gap-2 text-muted ${
        fullPage ? 'min-vh-100' : 'py-5'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="spinner-border text-primary" role="presentation" />
      <span className="small fw-medium">{message}</span>
    </div>
  );
}

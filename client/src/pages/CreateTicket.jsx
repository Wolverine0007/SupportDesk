import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSend } from 'react-icons/fi';
import {
  getErrorMessage,
  ticketAPI,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
} from '../services/api';
import ErrorMessage from '../components/ErrorMessage';

export default function CreateTicket() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: TICKET_CATEGORIES[0],
    priority: 'medium',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (form.title.trim().length < 3) {
      errs.title = 'Title must be at least 3 characters.';
    } else if (form.title.trim().length > 150) {
      errs.title = 'Title cannot exceed 150 characters.';
    }
    if (form.description.trim().length < 10) {
      errs.description = 'Description must be at least 10 characters.';
    }
    if (!TICKET_CATEGORIES.includes(form.category)) {
      errs.category = 'Please choose a valid category.';
    }
    if (!TICKET_PRIORITIES.includes(form.priority)) {
      errs.priority = 'Please choose a valid priority.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setError('');
    try {
      const { data } = await ticketAPI.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority,
      });
      navigate(`/tickets/${data.ticket._id}`, {
        replace: true,
        state: { notice: 'Ticket created successfully.' },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create ticket.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 760 }}>
      <Link
        to="/tickets"
        className="small text-muted d-inline-flex align-items-center gap-1 mb-3"
      >
        <FiArrowLeft size={14} />
        <span>Back to tickets</span>
      </Link>

      <div className="sd-page-header">
        <div>
          <h1 className="sd-page-title">Create Support Ticket</h1>
          <p className="sd-page-subtitle">
            Describe your issue clearly so our team can resolve it quickly.
          </p>
        </div>
      </div>

      <div className="sd-card p-4">
        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="ticket-title" className="form-label small fw-semibold">
              Title
            </label>
            <input
              id="ticket-title"
              type="text"
              name="title"
              maxLength={150}
              className={`form-control ${fieldErrors.title ? 'is-invalid' : ''}`}
              placeholder="Brief summary of the issue"
              value={form.title}
              onChange={handleChange}
            />
            {fieldErrors.title && <div className="invalid-feedback">{fieldErrors.title}</div>}
          </div>

          <div className="row g-3 mb-3">
            <div className="col-sm-6">
              <label htmlFor="ticket-category" className="form-label small fw-semibold">
                Category
              </label>
              <select
                id="ticket-category"
                name="category"
                className={`form-select ${fieldErrors.category ? 'is-invalid' : ''}`}
                value={form.category}
                onChange={handleChange}
              >
                {TICKET_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <div className="invalid-feedback">{fieldErrors.category}</div>
              )}
            </div>

            <div className="col-sm-6">
              <label htmlFor="ticket-priority" className="form-label small fw-semibold">
                Priority
              </label>
              <select
                id="ticket-priority"
                name="priority"
                className={`form-select ${fieldErrors.priority ? 'is-invalid' : ''}`}
                value={form.priority}
                onChange={handleChange}
              >
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </option>
                ))}
              </select>
              {fieldErrors.priority && (
                <div className="invalid-feedback">{fieldErrors.priority}</div>
              )}
            </div>
          </div>

          <div className="mb-4">
            <label htmlFor="ticket-description" className="form-label small fw-semibold">
              Description
            </label>
            <textarea
              id="ticket-description"
              name="description"
              rows={6}
              maxLength={3000}
              className={`form-control ${fieldErrors.description ? 'is-invalid' : ''}`}
              placeholder="Include steps to reproduce, expected behavior, or relevant details..."
              value={form.description}
              onChange={handleChange}
            />
            {fieldErrors.description && (
              <div className="invalid-feedback">{fieldErrors.description}</div>
            )}
            <div className="form-text text-end">{form.description.length}/3000</div>
          </div>

          <div className="d-flex align-items-center gap-2 justify-content-end">
            <Link to="/tickets" className="btn btn-outline-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary d-inline-flex align-items-center gap-2"
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="presentation" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <FiSend size={15} />
                  <span>Submit Ticket</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

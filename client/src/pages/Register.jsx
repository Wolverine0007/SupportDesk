import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiHeadphones, FiUserPlus } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      errs.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="sd-auth-page">
      <div className="sd-auth-card">
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center sd-brand-mark mb-3" style={{ width: 46, height: 46 }}>
            <FiHeadphones size={22} />
          </div>
          <h1 className="h4 fw-bold mb-1">Create your account</h1>
          <p className="small text-muted mb-0">Start submitting and tracking support tickets</p>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="register-name" className="form-label small fw-semibold">
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              name="name"
              autoComplete="name"
              className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
              placeholder="Jane Doe"
              value={form.name}
              onChange={handleChange}
            />
            {fieldErrors.name && <div className="invalid-feedback">{fieldErrors.name}</div>}
          </div>

          <div className="mb-3">
            <label htmlFor="register-email" className="form-label small fw-semibold">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
            />
            {fieldErrors.email && <div className="invalid-feedback">{fieldErrors.email}</div>}
          </div>

          <div className="mb-3">
            <label htmlFor="register-password" className="form-label small fw-semibold">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              name="password"
              autoComplete="new-password"
              className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
            />
            {fieldErrors.password && (
              <div className="invalid-feedback">{fieldErrors.password}</div>
            )}
          </div>

          <div className="mb-4">
            <label htmlFor="register-confirm" className="form-label small fw-semibold">
              Confirm password
            </label>
            <input
              id="register-confirm"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              className={`form-control ${fieldErrors.confirmPassword ? 'is-invalid' : ''}`}
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
            />
            {fieldErrors.confirmPassword && (
              <div className="invalid-feedback">{fieldErrors.confirmPassword}</div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary w-100 py-2 d-inline-flex align-items-center justify-content-center gap-2"
          >
            {submitting ? (
              <>
                <span className="spinner-border spinner-border-sm" role="presentation" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <FiUserPlus size={16} />
                <span>Create Account</span>
              </>
            )}
          </button>
        </form>

        <p className="text-center small text-muted mt-4 mb-0">
          Already have an account?{' '}
          <Link to="/login" className="fw-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

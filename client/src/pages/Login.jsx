import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiHeadphones, FiLogIn } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';

export default function Login() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    if (!form.password) errs.password = 'Password is required.';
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
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });

      const from = location.state?.from?.pathname;
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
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
          <h1 className="h4 fw-bold mb-1">Welcome back</h1>
          <p className="small text-muted mb-0">Sign in to manage your SupportDesk tickets</p>
        </div>

        <ErrorMessage
          message={sessionMessage}
          variant="warning"
          onDismiss={clearSessionMessage}
        />
        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <label htmlFor="login-email" className="form-label small fw-semibold">
              Email address
            </label>
            <input
              id="login-email"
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

          <div className="mb-4">
            <label htmlFor="login-password" className="form-label small fw-semibold">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
            />
            {fieldErrors.password && (
              <div className="invalid-feedback">{fieldErrors.password}</div>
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
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <FiLogIn size={16} />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        <p className="text-center small text-muted mt-4 mb-0">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="fw-semibold">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}

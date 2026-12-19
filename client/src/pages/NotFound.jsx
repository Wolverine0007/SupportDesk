import { Link } from 'react-router-dom';
import { FiArrowLeft, FiCompass } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { isAuthenticated, isAdmin } = useAuth();
  const homePath = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/login';

  return (
    <div className="sd-auth-page">
      <div className="sd-auth-card text-center">
        <div className="text-primary mb-3">
          <FiCompass size={42} />
        </div>
        <h1 className="h2 fw-bold mb-1">404</h1>
        <p className="text-muted mb-4">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          to={homePath}
          className="btn btn-primary d-inline-flex align-items-center gap-2"
        >
          <FiArrowLeft size={16} />
          <span>Go back home</span>
        </Link>
      </div>
    </div>
  );
}

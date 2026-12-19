import { FiLogOut, FiMenu } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sd-navbar">
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className="sd-mobile-toggle"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <FiMenu size={20} />
        </button>
        <div className="d-none d-sm-block">
          <span className="small text-muted">
            Signed in as{' '}
            <strong className="text-dark">{user?.name}</strong>
          </span>
        </div>
      </div>

      <div className="d-flex align-items-center gap-3">
        <span
          className={`sd-role-badge ${
            user?.role === 'admin' ? 'sd-role-admin' : 'sd-role-user'
          }`}
        >
          {user?.role}
        </span>
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
          onClick={handleLogout}
        >
          <FiLogOut size={14} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
}

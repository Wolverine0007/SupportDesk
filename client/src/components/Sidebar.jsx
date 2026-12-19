import { NavLink } from 'react-router-dom';
import {
  FiGrid,
  FiHeadphones,
  FiInbox,
  FiList,
  FiPlusCircle,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ isOpen, onClose }) {
  const { user, isAdmin } = useAuth();

  const userLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: FiGrid },
    { to: '/tickets', label: 'My Tickets', icon: FiList },
    { to: '/tickets/new', label: 'Create Ticket', icon: FiPlusCircle },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Admin Dashboard', icon: FiGrid },
    { to: '/tickets', label: 'All Tickets', icon: FiInbox },
    { to: '/tickets/new', label: 'Create Ticket', icon: FiPlusCircle },
  ];

  const links = isAdmin ? adminLinks : userLinks;

  return (
    <>
      <div
        className={`sd-sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sd-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sd-sidebar-brand justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <span className="sd-brand-mark">
              <FiHeadphones />
            </span>
            <span>SupportDesk</span>
          </div>
          <button
            type="button"
            className="btn btn-sm p-1 border-0 text-muted d-lg-none"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <FiX size={18} />
          </button>
        </div>

        <nav className="sd-sidebar-nav" aria-label="Main navigation">
          <div className="sd-nav-section-label">
            {isAdmin ? 'Administration' : 'Workspace'}
          </div>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onClick={onClose}
              className={({ isActive }) =>
                `sd-nav-link ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sd-sidebar-footer">
          <div className="fw-semibold small text-truncate">{user?.name}</div>
          <div className="text-muted small text-truncate">{user?.email}</div>
        </div>
      </aside>
    </>
  );
}

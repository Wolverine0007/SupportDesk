import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCheckCircle,
  FiClock,
  FiFolder,
  FiInbox,
  FiPlus,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, ticketAPI } from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import TicketTable from '../components/TicketTable';

export default function UserDashboard() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await ticketAPI.list({ page: 1, limit: 5 });
        if (!active) return;
        setTickets(data.tickets || []);
        setStats(data.stats || { total: 0, open: 0, inProgress: 0, resolved: 0 });
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load your dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    {
      label: 'Total Tickets',
      value: stats.total,
      icon: FiFolder,
      bg: '#eff6ff',
      color: '#2563eb',
    },
    {
      label: 'Open',
      value: stats.open,
      icon: FiInbox,
      bg: '#eef2ff',
      color: '#4f46e5',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: FiClock,
      bg: '#fffbeb',
      color: '#d97706',
    },
    {
      label: 'Resolved',
      value: stats.resolved,
      icon: FiCheckCircle,
      bg: '#ecfdf5',
      color: '#059669',
    },
  ];

  return (
    <div>
      <div className="sd-page-header">
        <div>
          <h1 className="sd-page-title">Welcome, {user?.name}</h1>
          <p className="sd-page-subtitle">
            Track the status of your support requests and stay in touch with our team.
          </p>
        </div>
        <Link
          to="/tickets/new"
          className="btn btn-primary d-inline-flex align-items-center gap-2"
        >
          <FiPlus size={16} />
          <span>New Ticket</span>
        </Link>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <Loading message="Loading dashboard..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            {statCards.map(({ label, value, icon: Icon, bg, color }) => (
              <div className="col-6 col-xl-3" key={label}>
                <div className="sd-stat-card">
                  <div>
                    <div className="sd-stat-label">{label}</div>
                    <div className="sd-stat-value">{value}</div>
                  </div>
                  <div
                    className="sd-stat-icon"
                    style={{ backgroundColor: bg, color }}
                  >
                    <Icon />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="sd-card">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h2 className="h6 fw-semibold mb-0">Recent Tickets</h2>
              <Link to="/tickets" className="small fw-semibold">
                View all
              </Link>
            </div>
            <TicketTable
              tickets={tickets}
              emptyTitle="No tickets yet"
              emptyDescription="Need help with something? Submit your first support ticket."
              emptyAction={
                <Link to="/tickets/new" className="btn btn-primary btn-sm">
                  Create your first ticket
                </Link>
              }
            />
          </div>
        </>
      )}
    </div>
  );
}

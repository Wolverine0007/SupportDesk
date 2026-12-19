import { useCallback, useEffect, useState } from 'react';
import {
  FiCheckCircle,
  FiClock,
  FiFolder,
  FiInbox,
  FiRotateCcw,
  FiSearch,
  FiUserX,
  FiUsers,
} from 'react-icons/fi';
import {
  adminAPI,
  getErrorMessage,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import TicketTable from '../components/TicketTable';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    const { data } = await adminAPI.analytics();
    setAnalytics(data.analytics);
  }, []);

  const loadTickets = useCallback(async () => {
    const params = { page, limit: 10 };
    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.status) params.status = filters.status;
    if (filters.priority) params.priority = filters.priority;

    const { data } = await adminAPI.listTickets(params);
    setTickets(data.tickets || []);
    setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
  }, [filters, page]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      setError('');
      try {
        await Promise.all([loadAnalytics(), loadTickets()]);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load admin dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [loadAnalytics]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(async () => {
      setTableLoading(true);
      setError('');
      try {
        await loadTickets();
      } catch (err) {
        setError(getErrorMessage(err, 'Failed to filter tickets.'));
      } finally {
        setTableLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [filters, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({ search: '', status: '', priority: '' });
    setPage(1);
  };

  const hasActiveFilters = filters.search || filters.status || filters.priority;

  const statCards = analytics
    ? [
        {
          label: 'Total Tickets',
          value: analytics.total,
          icon: FiFolder,
          bg: '#eff6ff',
          color: '#2563eb',
        },
        {
          label: 'Open',
          value: analytics.open,
          icon: FiInbox,
          bg: '#eef2ff',
          color: '#4f46e5',
        },
        {
          label: 'In Progress',
          value: analytics.inProgress,
          icon: FiClock,
          bg: '#fffbeb',
          color: '#d97706',
        },
        {
          label: 'Resolved',
          value: analytics.resolved,
          icon: FiCheckCircle,
          bg: '#ecfdf5',
          color: '#059669',
        },
        {
          label: 'Unassigned Active',
          value: analytics.unassigned,
          icon: FiUserX,
          bg: '#fef2f2',
          color: '#dc2626',
        },
        {
          label: 'Customers',
          value: analytics.totalUsers,
          icon: FiUsers,
          bg: '#f1f5f9',
          color: '#334155',
        },
      ]
    : [];

  return (
    <div>
      <div className="sd-page-header">
        <div>
          <h1 className="sd-page-title">Admin Dashboard</h1>
          <p className="sd-page-subtitle">
            Monitor support queue health, assign administrators, and resolve tickets.
          </p>
        </div>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <Loading message="Loading analytics and tickets..." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            {statCards.map(({ label, value, icon: Icon, bg, color }) => (
              <div className="col-6 col-lg-4 col-xl-2" key={label}>
                <div className="sd-stat-card p-3">
                  <div>
                    <div className="sd-stat-label">{label}</div>
                    <div className="sd-stat-value fs-3">{value}</div>
                  </div>
                  <div
                    className="sd-stat-icon"
                    style={{ backgroundColor: bg, color, width: 36, height: 36, fontSize: '1rem' }}
                  >
                    <Icon />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {analytics && (
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <div className="sd-card p-3 h-100">
                  <h2 className="h6 fw-semibold mb-3">Tickets by Priority</h2>
                  <div className="d-flex flex-column gap-2 small">
                    {['high', 'medium', 'low'].map((level) => {
                      const count = analytics.byPriority?.[level] || 0;
                      const pct =
                        analytics.total > 0 ? Math.round((count / analytics.total) * 100) : 0;
                      const barColor =
                        level === 'high'
                          ? '#dc2626'
                          : level === 'medium'
                          ? '#d97706'
                          : '#64748b';
                      return (
                        <div key={level}>
                          <div className="d-flex justify-content-between mb-1">
                            <span className="text-capitalize fw-medium">{level}</span>
                            <span className="text-muted">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="progress" style={{ height: 6 }}>
                            <div
                              className="progress-bar"
                              style={{ width: `${pct}%`, backgroundColor: barColor }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="col-md-6">
                <div className="sd-card p-3 h-100">
                  <h2 className="h6 fw-semibold mb-3">Tickets by Category</h2>
                  {analytics.byCategory?.length ? (
                    <div className="d-flex flex-column gap-2 small">
                      {analytics.byCategory.map(({ category, count }) => {
                        const pct =
                          analytics.total > 0 ? Math.round((count / analytics.total) * 100) : 0;
                        return (
                          <div key={category}>
                            <div className="d-flex justify-content-between mb-1">
                              <span className="fw-medium">{category}</span>
                              <span className="text-muted">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="progress" style={{ height: 6 }}>
                              <div
                                className="progress-bar bg-primary"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="small text-muted mb-0">No tickets submitted yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="sd-card p-3 mb-3">
            <div className="sd-filter-bar">
              <div className="input-group">
                <span className="input-group-text bg-white border-end-0 text-muted">
                  <FiSearch size={15} />
                </span>
                <input
                  type="text"
                  name="search"
                  className="form-control border-start-0"
                  placeholder="Search all tickets..."
                  value={filters.search}
                  onChange={handleFilterChange}
                />
              </div>

              <select
                name="status"
                className="form-select"
                value={filters.status}
                onChange={handleFilterChange}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {TICKET_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status === 'in-progress'
                      ? 'In Progress'
                      : status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>

              <select
                name="priority"
                className="form-select"
                value={filters.priority}
                onChange={handleFilterChange}
                aria-label="Filter by priority"
              >
                <option value="">All priorities</option>
                {TICKET_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority.charAt(0).toUpperCase() + priority.slice(1)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-1"
                onClick={resetFilters}
                disabled={!hasActiveFilters}
              >
                <FiRotateCcw size={14} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="sd-card">
            {tableLoading ? (
              <Loading message="Updating ticket list..." />
            ) : (
              <>
                <TicketTable
                  tickets={tickets}
                  showOwner
                  showAssignee
                  emptyTitle={hasActiveFilters ? 'No matching tickets' : 'Queue is empty'}
                  emptyDescription={
                    hasActiveFilters
                      ? 'Try adjusting your search or filter selections.'
                      : 'Submitted customer tickets will appear here automatically.'
                  }
                />

                {pagination.totalPages > 1 && (
                  <div className="d-flex align-items-center justify-content-between px-4 py-3 border-top flex-wrap gap-2">
                    <span className="small text-muted">
                      Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                    </span>
                    <div className="btn-group btn-group-sm">
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(p - 1, 1))}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

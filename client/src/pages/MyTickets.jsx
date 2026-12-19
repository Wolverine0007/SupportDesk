import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus, FiRotateCcw, FiSearch } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import {
  getErrorMessage,
  ticketAPI,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import TicketTable from '../components/TicketTable';

export default function MyTickets() {
  const { isAdmin } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', priority: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;

      const { data } = await ticketAPI.list(params);
      setTickets(data.tickets || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load tickets.'));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    const timer = setTimeout(fetchTickets, 200);
    return () => clearTimeout(timer);
  }, [fetchTickets]);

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

  return (
    <div>
      <div className="sd-page-header">
        <div>
          <h1 className="sd-page-title">{isAdmin ? 'All Tickets' : 'My Tickets'}</h1>
          <p className="sd-page-subtitle">
            {isAdmin
              ? 'Browse, search, and filter every ticket submitted across SupportDesk.'
              : 'Search, filter, and follow up on all tickets you have submitted.'}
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

      <div className="sd-card p-3 mb-4">
        <div className="sd-filter-bar">
          <div className="input-group">
            <span className="input-group-text bg-white border-end-0 text-muted">
              <FiSearch size={15} />
            </span>
            <input
              type="text"
              name="search"
              className="form-control border-start-0"
              placeholder="Search by title or description..."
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

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div className="sd-card">
        {loading ? (
          <Loading message="Loading tickets..." />
        ) : (
          <>
            <TicketTable
              tickets={tickets}
              showOwner={isAdmin}
              showAssignee={isAdmin}
              emptyTitle={hasActiveFilters ? 'No matching tickets' : 'No tickets yet'}
              emptyDescription={
                hasActiveFilters
                  ? 'Try clearing your search or changing the selected filters.'
                  : 'Create a ticket to get assistance from our support team.'
              }
              emptyAction={
                hasActiveFilters ? (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={resetFilters}
                  >
                    Clear filters
                  </button>
                ) : (
                  <Link to="/tickets/new" className="btn btn-primary btn-sm">
                    Create Ticket
                  </Link>
                )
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
    </div>
  );
}

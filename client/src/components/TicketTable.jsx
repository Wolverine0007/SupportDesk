import { Link } from 'react-router-dom';
import { FiChevronRight, FiInbox } from 'react-icons/fi';
import { PriorityBadge, StatusBadge } from './StatusBadge';

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function TicketTable({
  tickets = [],
  showOwner = false,
  showAssignee = false,
  emptyTitle = 'No tickets found',
  emptyDescription = 'Try adjusting your filters or create a new support ticket.',
  emptyAction = null,
}) {
  if (!tickets.length) {
    return (
      <div className="sd-empty-state">
        <div className="sd-empty-icon">
          <FiInbox />
        </div>
        <h3 className="h6 fw-semibold text-dark mb-1">{emptyTitle}</h3>
        <p className="small mb-3">{emptyDescription}</p>
        {emptyAction}
      </div>
    );
  }

  return (
    <div className="sd-table-wrap">
      <table className="sd-table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Category</th>
            {showOwner && <th>Requester</th>}
            <th>Priority</th>
            <th>Status</th>
            {showAssignee && <th>Assignee</th>}
            <th>Created</th>
            <th className="text-end">Action</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr key={ticket._id}>
              <td>
                <Link
                  to={`/tickets/${ticket._id}`}
                  className="sd-ticket-title-link"
                  title={ticket.title}
                >
                  {ticket.title}
                </Link>
              </td>
              <td className="text-muted text-nowrap">{ticket.category}</td>
              {showOwner && (
                <td className="text-nowrap">
                  <div className="fw-medium">{ticket.createdBy?.name || 'Unknown'}</div>
                  <div className="small text-muted">{ticket.createdBy?.email}</div>
                </td>
              )}
              <td>
                <PriorityBadge priority={ticket.priority} />
              </td>
              <td>
                <StatusBadge status={ticket.status} />
              </td>
              {showAssignee && (
                <td className="text-nowrap text-muted">
                  {ticket.assignedTo?.name || 'Unassigned'}
                </td>
              )}
              <td className="text-muted text-nowrap">{formatDate(ticket.createdAt)}</td>
              <td className="text-end">
                <Link
                  to={`/tickets/${ticket._id}`}
                  className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                >
                  <span>View</span>
                  <FiChevronRight size={14} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  FiArrowLeft,
  FiEdit2,
  FiMessageSquare,
  FiSave,
  FiSend,
  FiTrash2,
  FiX,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import {
  adminAPI,
  getErrorMessage,
  ticketAPI,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from '../services/api';
import Loading from '../components/Loading';
import ErrorMessage from '../components/ErrorMessage';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';

const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export default function TicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.notice || '');

  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [updatingAdmin, setUpdatingAdmin] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    let active = true;

    const loadTicketData = async () => {
      setLoading(true);
      setError('');
      try {
        const requests = [ticketAPI.getById(id), ticketAPI.getComments(id)];
        if (isAdmin) requests.push(adminAPI.listAdmins());

        const [ticketRes, commentsRes, adminsRes] = await Promise.all(requests);
        if (!active) return;

        const loadedTicket = ticketRes.data.ticket;
        setTicket(loadedTicket);
        setComments(commentsRes.data.comments || []);
        if (adminsRes?.data?.admins) setAdmins(adminsRes.data.admins);

        setEditForm({
          title: loadedTicket.title,
          description: loadedTicket.description,
          category: loadedTicket.category,
          priority: loadedTicket.priority,
        });
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load ticket details.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTicketData();
    return () => {
      active = false;
    };
  }, [id, isAdmin]);

  const isOwner = ticket && user && ticket.createdBy?._id === user.id;
  const canEdit = ticket && (isAdmin || (isOwner && ticket.status === 'open'));
  const canDelete = ticket && (isAdmin || (isOwner && ticket.status === 'open'));

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (editForm.title.trim().length < 3 || editForm.description.trim().length < 10) {
      setError('Title must be at least 3 characters and description at least 10 characters.');
      return;
    }
    setSavingEdit(true);
    setError('');
    try {
      const { data } = await ticketAPI.update(id, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        priority: editForm.priority,
      });
      setTicket(data.ticket);
      setIsEditing(false);
      setNotice('Ticket updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update ticket.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      await ticketAPI.remove(id);
      navigate(isAdmin ? '/admin' : '/tickets', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete ticket.'));
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    setUpdatingAdmin(true);
    setError('');
    try {
      const { data } = await ticketAPI.updateStatus(id, newStatus);
      setTicket(data.ticket);
      setNotice('Status updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingAdmin(false);
    }
  };

  const handlePriorityChange = async (newPriority) => {
    setUpdatingAdmin(true);
    setError('');
    try {
      const { data } = await ticketAPI.updatePriority(id, newPriority);
      setTicket(data.ticket);
      setNotice('Priority updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update priority.'));
    } finally {
      setUpdatingAdmin(false);
    }
  };

  const handleAssigneeChange = async (assignedTo) => {
    setUpdatingAdmin(true);
    setError('');
    try {
      const { data } = await adminAPI.assignTicket(id, assignedTo || null);
      setTicket(data.ticket);
      setNotice(assignedTo ? 'Ticket assigned.' : 'Ticket unassigned.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to assign ticket.'));
    } finally {
      setUpdatingAdmin(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError('Please enter a message before posting.');
      return;
    }
    setPostingComment(true);
    setCommentError('');
    try {
      const { data } = await ticketAPI.addComment(id, trimmed);
      setComments((prev) => [...prev, data.comment]);
      setCommentText('');
    } catch (err) {
      setCommentError(getErrorMessage(err, 'Failed to post comment.'));
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return <Loading message="Loading ticket details..." />;
  }

  if (!ticket) {
    return (
      <div>
        <Link
          to={isAdmin ? '/admin' : '/tickets'}
          className="small text-muted d-inline-flex align-items-center gap-1 mb-3"
        >
          <FiArrowLeft size={14} />
          <span>Back to tickets</span>
        </Link>
        <ErrorMessage message={error || 'Ticket not found.'} />
      </div>
    );
  }

  return (
    <div>
      <Link
        to={isAdmin ? '/admin' : '/tickets'}
        className="small text-muted d-inline-flex align-items-center gap-1 mb-3"
      >
        <FiArrowLeft size={14} />
        <span>Back to {isAdmin ? 'Admin Dashboard' : 'My Tickets'}</span>
      </Link>

      <ErrorMessage message={notice} variant="success" onDismiss={() => setNotice('')} />
      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div className="row g-4">
        <div className="col-lg-8">
          {/* Ticket Card */}
          <div className="sd-card p-4 mb-4">
            {isEditing ? (
              <form onSubmit={handleSaveEdit}>
                <h2 className="h6 fw-semibold mb-3">Edit Ticket</h2>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.title}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Category</label>
                    <select
                      className="form-select"
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, category: e.target.value }))
                      }
                    >
                      {TICKET_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Priority</label>
                    <select
                      className="form-select"
                      value={editForm.priority}
                      onChange={(e) =>
                        setEditForm((prev) => ({ ...prev, priority: e.target.value }))
                      }
                    >
                      {TICKET_PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority.charAt(0).toUpperCase() + priority.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Description</label>
                  <textarea
                    rows={5}
                    className="form-control"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    required
                  />
                </div>
                <div className="d-flex justify-content-end gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                    onClick={() => setIsEditing(false)}
                  >
                    <FiX size={14} />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
                  >
                    <FiSave size={14} />
                    <span>{savingEdit ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap mb-3">
                  <div>
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
                      <StatusBadge status={ticket.status} />
                      <PriorityBadge priority={ticket.priority} />
                      <span className="badge bg-light text-secondary border">
                        {ticket.category}
                      </span>
                    </div>
                    <h1 className="h4 fw-bold mb-1">{ticket.title}</h1>
                    <p className="small text-muted mb-0">
                      Opened by <strong>{ticket.createdBy?.name || 'Unknown'}</strong> on{' '}
                      {formatDateTime(ticket.createdAt)}
                    </p>
                  </div>

                  {(canEdit || canDelete) && (
                    <div className="d-flex gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                          onClick={() => setIsEditing(true)}
                        >
                          <FiEdit2 size={14} />
                          <span>Edit</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                          onClick={() => setConfirmDelete(true)}
                        >
                          <FiTrash2 size={14} />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {confirmDelete && (
                  <div className="alert alert-danger d-flex align-items-center justify-content-between flex-wrap gap-2 py-2 px-3 mb-3">
                    <span className="small fw-medium">
                      Permanently delete this ticket and all its comments?
                    </span>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deleting}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={handleDelete}
                        disabled={deleting}
                      >
                        {deleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                    </div>
                  </div>
                )}

                <hr className="my-3" />
                <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {ticket.description}
                </div>
              </>
            )}
          </div>

          {/* Conversation Card */}
          <div className="sd-card p-4">
            <h2 className="h6 fw-semibold d-flex align-items-center gap-2 mb-3">
              <FiMessageSquare />
              <span>Conversation ({comments.length})</span>
            </h2>

            {comments.length === 0 ? (
              <p className="small text-muted mb-4">
                No replies yet. Add a comment below to start the conversation.
              </p>
            ) : (
              <div className="d-flex flex-column gap-3 mb-4">
                {comments.map((comment) => {
                  const isStaffReply = comment.userId?.role === 'admin';
                  return (
                    <div
                      key={comment._id}
                      className={`sd-comment-item ${isStaffReply ? 'sd-comment-admin' : ''}`}
                    >
                      <div className="sd-comment-meta">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-semibold small">
                            {comment.userId?.name || 'Unknown'}
                          </span>
                          <span
                            className={`sd-role-badge ${
                              isStaffReply ? 'sd-role-admin' : 'sd-role-user'
                            }`}
                          >
                            {comment.userId?.role || 'user'}
                          </span>
                        </div>
                        <span className="small text-muted">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="sd-comment-message">{comment.message}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <ErrorMessage message={commentError} onDismiss={() => setCommentError('')} />

            <form onSubmit={handleAddComment}>
              <label htmlFor="new-comment" className="form-label small fw-semibold">
                Add a reply
              </label>
              <textarea
                id="new-comment"
                rows={3}
                maxLength={2000}
                className="form-control mb-2"
                placeholder="Write your message..."
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError('');
                }}
              />
              <div className="d-flex align-items-center justify-content-between">
                <span className="small text-muted">{commentText.length}/2000</span>
                <button
                  type="submit"
                  disabled={postingComment}
                  className="btn btn-primary btn-sm d-inline-flex align-items-center gap-2"
                >
                  <FiSend size={14} />
                  <span>{postingComment ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Metadata / Admin Controls Sidebar */}
        <div className="col-lg-4">
          <div className="sd-card p-4 mb-4">
            <h2 className="h6 fw-semibold mb-3">Ticket Details</h2>
            <dl className="row g-2 small mb-0">
              <dt className="col-5 text-muted fw-normal">Status</dt>
              <dd className="col-7 text-end">
                <StatusBadge status={ticket.status} />
              </dd>

              <dt className="col-5 text-muted fw-normal">Priority</dt>
              <dd className="col-7 text-end">
                <PriorityBadge priority={ticket.priority} />
              </dd>

              <dt className="col-5 text-muted fw-normal">Category</dt>
              <dd className="col-7 text-end fw-medium">{ticket.category}</dd>

              <dt className="col-5 text-muted fw-normal">Requester</dt>
              <dd className="col-7 text-end fw-medium">
                {ticket.createdBy?.name || 'Unknown'}
              </dd>

              <dt className="col-5 text-muted fw-normal">Assigned To</dt>
              <dd className="col-7 text-end fw-medium">
                {ticket.assignedTo?.name || 'Unassigned'}
              </dd>

              <dt className="col-5 text-muted fw-normal">Updated</dt>
              <dd className="col-7 text-end text-muted">
                {formatDateTime(ticket.updatedAt)}
              </dd>
            </dl>
          </div>

          {isAdmin && (
            <div className="sd-card p-4">
              <h2 className="h6 fw-semibold mb-3">Admin Controls</h2>
              <div className="mb-3">
                <label htmlFor="admin-status" className="form-label small fw-semibold">
                  Update Status
                </label>
                <select
                  id="admin-status"
                  className="form-select form-select-sm"
                  value={ticket.status}
                  disabled={updatingAdmin}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {TICKET_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status === 'in-progress'
                        ? 'In Progress'
                        : status.charAt(0).toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-3">
                <label htmlFor="admin-priority" className="form-label small fw-semibold">
                  Update Priority
                </label>
                <select
                  id="admin-priority"
                  className="form-select form-select-sm"
                  value={ticket.priority}
                  disabled={updatingAdmin}
                  onChange={(e) => handlePriorityChange(e.target.value)}
                >
                  {TICKET_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority.charAt(0).toUpperCase() + priority.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-assignee" className="form-label small fw-semibold">
                  Assign Administrator
                </label>
                <select
                  id="admin-assignee"
                  className="form-select form-select-sm"
                  value={ticket.assignedTo?._id || ''}
                  disabled={updatingAdmin}
                  onChange={(e) => handleAssigneeChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {admins.map((admin) => (
                    <option key={admin._id} value={admin._id}>
                      {admin.name} ({admin.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {!isAdmin && isOwner && ticket.status !== 'open' && (
            <div className="alert alert-light border small text-muted mb-0">
              This ticket is currently <strong>{ticket.status}</strong>. Editing and deletion
              are only available while a ticket is open, but you can still add comments above.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

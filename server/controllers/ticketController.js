const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');

const POPULATE_TICKET = [
  { path: 'createdBy', select: 'name email role' },
  { path: 'assignedTo', select: 'name email role' },
];

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildTicketFilter = (query, scopeFilter = {}) => {
  const filter = { ...scopeFilter };

  if (query.status) {
    filter.status = query.status;
  }
  if (query.priority) {
    filter.priority = query.priority;
  }
  if (query.category) {
    filter.category = query.category;
  }
  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  return filter;
};

const computeStats = async (scopeFilter = {}) => {
  const grouped = await Ticket.aggregate([
    { $match: scopeFilter },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const counts = { total: 0, open: 0, inProgress: 0, resolved: 0 };
  for (const row of grouped) {
    counts.total += row.count;
    if (row._id === 'open') counts.open = row.count;
    if (row._id === 'in-progress') counts.inProgress = row.count;
    if (row._id === 'resolved') counts.resolved = row.count;
  }
  return counts;
};

const canAccessTicket = (ticket, user) => {
  if (user.role === 'admin') return true;
  const ownerId = ticket.createdBy?._id || ticket.createdBy;
  return ownerId.toString() === user._id.toString();
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// POST /api/tickets
const createTicket = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;

    const ticket = await Ticket.create({
      title: title.trim(),
      description: description.trim(),
      category,
      priority: priority || 'medium',
      status: 'open',
      createdBy: req.user._id,
    });

    await ticket.populate(POPULATE_TICKET);

    res.status(201).json({
      success: true,
      message: 'Ticket created successfully.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/tickets
const getTickets = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    // Regular users only see their own tickets; admins can see all
    const scopeFilter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
    const filter = buildTicketFilter(req.query, scopeFilter);

    const [tickets, total, stats] = await Promise.all([
      Ticket.find(filter)
        .populate(POPULATE_TICKET)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter),
      computeStats(scopeFilter),
    ]);

    res.json({
      success: true,
      tickets,
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/tickets/:id
const getTicketById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findById(req.params.id).populate(POPULATE_TICKET);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have access to this ticket.',
      });
    }

    res.json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
};

// PUT /api/tickets/:id
const updateTicket = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    const isOwner = ticket.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to edit this ticket.',
      });
    }

    // Business rule: Regular users may only edit their own ticket while it is still open
    if (!isAdmin && ticket.status !== 'open') {
      return res.status(403).json({
        success: false,
        message: 'Tickets can only be edited while their status is open.',
      });
    }

    const allowedFields = ['title', 'description', 'category', 'priority'];
    let updated = false;
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        ticket[field] =
          typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
        updated = true;
      }
    }

    if (!updated) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    await ticket.save();
    await ticket.populate(POPULATE_TICKET);

    res.json({
      success: true,
      message: 'Ticket updated successfully.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tickets/:id
const deleteTicket = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    const isOwner = ticket.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to delete this ticket.',
      });
    }

    // Business rule: Regular users may only delete their own ticket while it is still open
    if (!isAdmin && ticket.status !== 'open') {
      return res.status(403).json({
        success: false,
        message: 'Tickets can only be deleted while their status is open.',
      });
    }

    await Promise.all([
      Comment.deleteMany({ ticketId: ticket._id }),
      ticket.deleteOne(),
    ]);

    res.json({
      success: true,
      message: 'Ticket deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tickets/:id/status (Admin only)
const updateTicketStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { returnDocument: 'after', runValidators: true }
    ).populate(POPULATE_TICKET);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    res.json({
      success: true,
      message: 'Ticket status updated.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tickets/:id/priority (Admin only)
const updateTicketPriority = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { priority: req.body.priority },
      { returnDocument: 'after', runValidators: true }
    ).populate(POPULATE_TICKET);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    res.json({
      success: true,
      message: 'Ticket priority updated.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  updateTicketStatus,
  updateTicketPriority,
  POPULATE_TICKET,
  buildTicketFilter,
  computeStats,
  canAccessTicket,
  isValidObjectId,
};

const Ticket = require('../models/Ticket');
const User = require('../models/User');
const {
  POPULATE_TICKET,
  buildTicketFilter,
  computeStats,
  isValidObjectId,
} = require('./ticketController');

// GET /api/admin/analytics
const getAnalytics = async (req, res, next) => {
  try {
    const [stats, byPriorityRaw, byCategoryRaw, totalUsers, totalAdmins, unassignedCount] =
      await Promise.all([
        computeStats({}),
        Ticket.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
        Ticket.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
        User.countDocuments({ role: 'user' }),
        User.countDocuments({ role: 'admin' }),
        Ticket.countDocuments({ assignedTo: null, status: { $ne: 'resolved' } }),
      ]);

    const byPriority = { low: 0, medium: 0, high: 0 };
    for (const row of byPriorityRaw) {
      if (row._id in byPriority) byPriority[row._id] = row.count;
    }

    const byCategory = byCategoryRaw.map((row) => ({
      category: row._id,
      count: row.count,
    }));

    res.json({
      success: true,
      analytics: {
        ...stats,
        unassigned: unassignedCount,
        totalUsers,
        totalAdmins,
        byPriority,
        byCategory,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/tickets
const getAllTickets = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const filter = buildTicketFilter(req.query, {});

    if (req.query.assignedTo) {
      if (req.query.assignedTo === 'unassigned') {
        filter.assignedTo = null;
      } else if (isValidObjectId(req.query.assignedTo)) {
        filter.assignedTo = req.query.assignedTo;
      }
    }

    const [tickets, total, stats] = await Promise.all([
      Ticket.find(filter)
        .populate(POPULATE_TICKET)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Ticket.countDocuments(filter),
      computeStats({}),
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

// GET /api/admin/admins — helper list for assigning tickets in the UI
const getAdminUsers = async (req, res, next) => {
  try {
    const admins = await User.find({ role: 'admin' })
      .select('name email role')
      .sort({ name: 1 });

    res.json({
      success: true,
      admins,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/admin/tickets/:id/assign
const assignTicket = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const { assignedTo } = req.body;
    let assigneeId = null;

    if (assignedTo !== null && assignedTo !== '' && assignedTo !== undefined) {
      if (!isValidObjectId(assignedTo)) {
        return res.status(400).json({ success: false, message: 'Invalid administrator ID.' });
      }

      const adminUser = await User.findById(assignedTo).select('name email role');
      if (!adminUser || adminUser.role !== 'admin') {
        return res.status(400).json({
          success: false,
          message: 'Tickets can only be assigned to an existing administrator.',
        });
      }
      assigneeId = adminUser._id;
    }

    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { assignedTo: assigneeId },
      { returnDocument: 'after', runValidators: true }
    ).populate(POPULATE_TICKET);

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    res.json({
      success: true,
      message: assigneeId ? 'Ticket assigned successfully.' : 'Ticket unassigned.',
      ticket,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAnalytics, getAllTickets, getAdminUsers, assignTicket };

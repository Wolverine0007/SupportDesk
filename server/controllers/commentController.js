const Ticket = require('../models/Ticket');
const Comment = require('../models/Comment');
const { canAccessTicket, isValidObjectId } = require('./ticketController');

// GET /api/tickets/:id/comments
const getComments = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have access to this ticket.',
      });
    }

    const comments = await Comment.find({ ticketId: ticket._id })
      .populate('userId', 'name email role')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      comments,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/tickets/:id/comments
const addComment = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid ticket ID.' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found.' });
    }

    if (!canAccessTicket(ticket, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. You cannot comment on this ticket.',
      });
    }

    const comment = await Comment.create({
      ticketId: ticket._id,
      userId: req.user._id,
      message: req.body.message.trim(),
    });

    await comment.populate('userId', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comment,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getComments, addComment };

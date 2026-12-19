const express = require('express');
const { body, query, param } = require('express-validator');
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  updateTicketStatus,
  updateTicketPriority,
} = require('../controllers/ticketController');
const commentRoutes = require('./commentRoutes');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = require('../utils/constants');

const router = express.Router();

const createTicketValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required.')
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required.')
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),
  body('category')
    .notEmpty()
    .withMessage('Category is required.')
    .isIn(TICKET_CATEGORIES)
    .withMessage('Invalid ticket category.'),
  body('priority')
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
];

const updateTicketValidation = [
  param('id').isMongoId().withMessage('Invalid ticket ID.'),
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 150 })
    .withMessage('Title must be between 3 and 150 characters.'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be between 10 and 3000 characters.'),
  body('category')
    .optional()
    .isIn(TICKET_CATEGORIES)
    .withMessage('Invalid ticket category.'),
  body('priority')
    .optional()
    .isIn(TICKET_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
];

const ticketQueryValidation = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(TICKET_STATUSES)
    .withMessage('Invalid status filter.'),
  query('priority')
    .optional({ values: 'falsy' })
    .isIn(TICKET_PRIORITIES)
    .withMessage('Invalid priority filter.'),
  query('category')
    .optional({ values: 'falsy' })
    .isIn(TICKET_CATEGORIES)
    .withMessage('Invalid category filter.'),
  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

const idParamValidation = [param('id').isMongoId().withMessage('Invalid ticket ID.')];

const statusValidation = [
  param('id').isMongoId().withMessage('Invalid ticket ID.'),
  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(TICKET_STATUSES)
    .withMessage('Status must be open, in-progress, or resolved.'),
];

const priorityValidation = [
  param('id').isMongoId().withMessage('Invalid ticket ID.'),
  body('priority')
    .notEmpty()
    .withMessage('Priority is required.')
    .isIn(TICKET_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
];

router.use(protect);

router.post('/', createTicketValidation, validateRequest, createTicket);
router.get('/', ticketQueryValidation, validateRequest, getTickets);
router.get('/:id', idParamValidation, validateRequest, getTicketById);
router.put('/:id', updateTicketValidation, validateRequest, updateTicket);
router.delete('/:id', idParamValidation, validateRequest, deleteTicket);

router.patch(
  '/:id/status',
  authorize('admin'),
  statusValidation,
  validateRequest,
  updateTicketStatus
);
router.patch(
  '/:id/priority',
  authorize('admin'),
  priorityValidation,
  validateRequest,
  updateTicketPriority
);

router.use('/:id/comments', commentRoutes);

module.exports = router;

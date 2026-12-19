const express = require('express');
const { body, param, query } = require('express-validator');
const {
  getAnalytics,
  getAllTickets,
  getAdminUsers,
  assignTicket,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');
const {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} = require('../utils/constants');

const router = express.Router();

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

const assignValidation = [
  param('id').isMongoId().withMessage('Invalid ticket ID.'),
  body('assignedTo')
    .optional({ values: 'null' })
    .custom((val) => val === '' || val === null || /^[a-f\d]{24}$/i.test(String(val)))
    .withMessage('assignedTo must be a valid administrator ID or null.'),
];

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/tickets', ticketQueryValidation, validateRequest, getAllTickets);
router.get('/admins', getAdminUsers);
router.patch('/tickets/:id/assign', assignValidation, validateRequest, assignTicket);

module.exports = router;

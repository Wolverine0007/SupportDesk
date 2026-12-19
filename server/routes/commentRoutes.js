const express = require('express');
const { body, param } = require('express-validator');
const { getComments, addComment } = require('../controllers/commentController');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router({ mergeParams: true });

const idValidation = [param('id').isMongoId().withMessage('Invalid ticket ID.')];

const commentValidation = [
  param('id').isMongoId().withMessage('Invalid ticket ID.'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Comment message cannot be empty.')
    .isLength({ max: 2000 })
    .withMessage('Comment cannot exceed 2000 characters.'),
];

router.get('/', idValidation, validateRequest, getComments);
router.post('/', commentValidation, validateRequest, addComment);

module.exports = router;

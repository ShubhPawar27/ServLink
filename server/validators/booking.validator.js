const { body } = require('express-validator');

const createBookingValidator = [
  body('provider')
    .notEmpty()
    .withMessage('Provider is required')
    .isMongoId()
    .withMessage('Invalid provider ID'),
  body('service')
    .notEmpty()
    .withMessage('Service is required')
    .isMongoId()
    .withMessage('Invalid service ID'),
  body('scheduledDate')
    .notEmpty()
    .withMessage('Scheduled date is required')
    .isISO8601()
    .withMessage('Invalid date format'),
  body('scheduledTime')
    .notEmpty()
    .withMessage('Scheduled time is required')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Time must be in HH:MM format'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Problem description is required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),
  body('estimatedHours')
    .notEmpty()
    .withMessage('Estimated hours is required')
    .isFloat({ min: 0.5 })
    .withMessage('Minimum 0.5 hours'),
  body('basePrice')
    .notEmpty()
    .withMessage('Base price is required')
    .isFloat({ min: 0 })
    .withMessage('Minimum base price must be 0'),
];

const acceptBookingValidator = [
  body('estimatedHours')
    .notEmpty()
    .withMessage('Estimated hours is required')
    .isFloat({ min: 0.5 })
    .withMessage('Minimum 0.5 hours'),
];

const cancelBookingValidator = [
  body('cancellationReason')
    .trim()
    .notEmpty()
    .withMessage('Cancellation reason is required')
    .isLength({ min: 5, max: 500 })
    .withMessage('Reason must be between 5 and 500 characters'),
];

module.exports = {
  createBookingValidator,
  acceptBookingValidator,
  cancelBookingValidator,
};

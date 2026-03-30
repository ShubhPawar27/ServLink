const { body, query } = require('express-validator');

const updateProviderValidator = [
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('experience')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Experience must be a positive number'),
  body('hourlyRate')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Hourly rate must be a positive number'),
  body('availability.days')
    .optional()
    .isArray()
    .withMessage('Days must be an array'),
  body('availability.days.*')
    .optional()
    .isIn(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
    .withMessage('Invalid day'),
  body('availability.startTime')
    .optional()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Start time must be in HH:MM format'),
  body('availability.endTime')
    .optional()
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('End time must be in HH:MM format'),
  body('location.city')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('City cannot be empty'),
  body('location.state')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('State cannot be empty'),
  body('services')
    .optional()
    .isArray()
    .withMessage('Services must be an array'),
  body('services.*')
    .optional()
    .isMongoId()
    .withMessage('Invalid service ID'),
];

const getProvidersValidator = [
  query('service')
    .optional()
    .trim()
    .isString()
    .withMessage('Service must be a string')
    .isLength({ max: 50 })
    .withMessage('Service query cannot exceed 50 characters'),
  query('lat').optional().isFloat().withMessage('Latitude must be a valid number'),
  query('lon').optional().isFloat().withMessage('Longitude must be a valid number'),
];

module.exports = { updateProviderValidator, getProvidersValidator };

import { body, query, validationResult } from 'express-validator';
import xss from 'xss';


const sanitizeXSS = value => xss(value);



import { ErrorCodes } from '../utils/errorCodes.js';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errorCode: ErrorCodes.VALIDATION_ERROR,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg
      })),
      requestId: req.requestId
    });
  }
  next();
};


export const registerValidation = [
  body('username')
    .trim()
    .customSanitizer(sanitizeXSS)
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be between 3 and 30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
  body('country')
    .trim()
    .notEmpty()
    .withMessage('Country is required')
];


export const loginValidation = [
  body('username')
    .trim()
    .customSanitizer(sanitizeXSS)
    .notEmpty()
    .withMessage('Username is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];


export const submissionValidation = [
  body('url')
    .trim()
    .notEmpty()
    .withMessage('URL is required')
    .isURL()
    .withMessage('Please provide a valid URL'),
  body('title')
    .trim()
    .customSanitizer(sanitizeXSS)
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('publisher')
    .trim()
    .notEmpty()
    .withMessage('Publisher is required')
    .isLength({ max: 100 })
    .withMessage('Publisher cannot exceed 100 characters'),
  body('country')
    .trim()
    .notEmpty()
    .withMessage('Country is required'),
  body('category')
    .isIn(['primary', 'secondary', 'unreliable'])
    .withMessage('Category must be primary, secondary, or unreliable')
];

// Editing a pending submission: the same rules as creating one, but every field
// is optional because only the fields being changed are sent
export const submissionUpdateValidation = [
  body('title')
    .optional()
    .trim()
    .customSanitizer(sanitizeXSS)
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),
  body('publisher')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Publisher cannot be empty')
    .isLength({ max: 100 })
    .withMessage('Publisher cannot exceed 100 characters'),
  body('category')
    .optional()
    .isIn(['primary', 'secondary', 'unreliable'])
    .withMessage('Category must be primary, secondary, or unreliable'),
  // An empty value or null clears the article link
  body('wikipediaArticle')
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage('Wikipedia article must be a valid URL')
];


// Filters and sort order for the public submissions list
export const submissionListValidation = [
  query('credibility')
    .optional()
    .isIn(['credible', 'unreliable'])
    .withMessage('Credibility must be credible or unreliable'),
  query('fileType')
    .optional()
    .isIn(['url', 'pdf'])
    .withMessage('File type must be url or pdf'),
  query('sort')
    .optional()
    .isIn(['date-desc', 'date-asc', 'title-asc', 'title-desc'])
    .withMessage('Sort must be date-desc, date-asc, title-asc or title-desc')
];

export const verificationValidation = [
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be approved or rejected'),
  body('verifierNotes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters')
];

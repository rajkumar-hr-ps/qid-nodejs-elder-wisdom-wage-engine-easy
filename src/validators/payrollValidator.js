const { SENIOR_MINIMUM_WAGE } = require('../utils/rounding');

const validateWorkerEntry = (entry) => {
  const errors = [];

  if (!entry.worker_name || typeof entry.worker_name !== 'string' || entry.worker_name.trim().length === 0) {
    errors.push({ field: 'worker_name', message: 'Worker name is required and must be a non-empty string' });
  }

  if (entry.hourly_rate === undefined || entry.hourly_rate === null || typeof entry.hourly_rate !== 'number') {
    errors.push({ field: 'hourly_rate', message: 'Hourly rate is required and must be a number' });
  } else if (entry.hourly_rate < SENIOR_MINIMUM_WAGE) {
    errors.push({
      field: 'hourly_rate',
      message: `Hourly rate must be at least $${SENIOR_MINIMUM_WAGE.toFixed(2)} (senior minimum wage)`
    });
  }

  if (entry.hours_worked === undefined || entry.hours_worked === null || typeof entry.hours_worked !== 'number') {
    errors.push({ field: 'hours_worked', message: 'Hours worked is required and must be a number' });
  } else if (entry.hours_worked < 0 || entry.hours_worked > 60) {
    errors.push({ field: 'hours_worked', message: 'Hours worked must be between 0 and 60' });
  }

  return errors;
};

const validateCalculateInput = (req, res, next) => {
  const errors = validateWorkerEntry(req.body);

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: errors
    });
  }

  next();
};

const validateBatchInput = (req, res, next) => {
  const { entries } = req.body;

  if (!entries || !Array.isArray(entries)) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: [{ field: 'entries', message: 'Entries must be a non-empty array of worker data' }]
    });
  }

  if (entries.length === 0) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: [{ field: 'entries', message: 'Entries array must contain at least one worker entry' }]
    });
  }

  const allErrors = [];
  for (let i = 0; i < entries.length; i++) {
    const entryErrors = validateWorkerEntry(entries[i]);
    for (const err of entryErrors) {
      allErrors.push({
        index: i,
        field: err.field,
        message: `Entry ${i}: ${err.message}`
      });
    }
  }

  if (allErrors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: allErrors
    });
  }

  next();
};

const validateWorkerInput = (req, res, next) => {
  const errors = [];
  const { worker_name, hourly_rate } = req.body;

  if (!worker_name || typeof worker_name !== 'string' || worker_name.trim().length === 0) {
    errors.push({ field: 'worker_name', message: 'Worker name is required and must be a non-empty string' });
  }

  if (hourly_rate === undefined || hourly_rate === null || typeof hourly_rate !== 'number') {
    errors.push({ field: 'hourly_rate', message: 'Hourly rate is required and must be a number' });
  } else if (hourly_rate < SENIOR_MINIMUM_WAGE) {
    errors.push({
      field: 'hourly_rate',
      message: `Hourly rate must be at least $${SENIOR_MINIMUM_WAGE.toFixed(2)} (senior minimum wage)`
    });
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation failed',
      errors: errors
    });
  }

  next();
};

module.exports = {
  validateCalculateInput,
  validateBatchInput,
  validateWorkerInput
};

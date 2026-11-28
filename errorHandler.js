// middleware/errorHandler.js - Unknown routes and all errors in one place
function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('Error:', err.message);

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body' });
  }

  // Duplicate key (roll number) caught by MongoDB's unique index
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'record';
    const value = err.keyValue ? err.keyValue[field] : '';
    const label = field === 'rollNumber' ? 'Roll number' : 'Record';
    return res.status(409).json({
      success: false,
      message: `${label} "${value}" already exists`,
    });
  }

  // Invalid ID format reaching Mongoose
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Invalid ID format' });
  }

  // Mongoose schema validation failed
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: Object.values(err.errors).map((e) => e.message),
    });
  }

  const status = err.status || 500;
  const message = status >= 500 ? 'Internal server error. Please try again.' : err.message;
  res.status(status).json({ success: false, message });
}

module.exports = { notFound, errorHandler };
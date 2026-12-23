export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Image file size must be 5 MB or less.',
      });
    }
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists.',
    });
  }

  const status = err.statusCode || err.status || 500;
  if (status >= 500) {
    console.error('[SERVER ERROR]', err);
  }

  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Internal server error. Please try again later.' : err.message,
  });
}

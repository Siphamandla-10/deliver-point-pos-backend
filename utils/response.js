/**
 * Send success response
 * @param {Object} res - Express response object
 * @param {Object|Array} data - Data to send in response
 * @param {String} message - Success message
 * @param {Number} statusCode - HTTP status code (default 200)
 */
exports.sendSuccess = (res, data, message = 'Success', statusCode = 200) => {
  res.status(statusCode).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send error response
 * @param {Object} res - Express response object
 * @param {String} message - Error message
 * @param {Number} statusCode - HTTP status code (default 500)
 * @param {Object} data - Additional error data (optional)
 */
exports.sendError = (res, message = 'Error', statusCode = 500, data = null) => {
  const response = {
    success: false,
    message,
    timestamp: new Date().toISOString()
  };

  // Include additional data if provided
  if (data) {
    response.data = data;
  }

  res.status(statusCode).json(response);
};

/**
 * Send paginated response
 * @param {Object} res - Express response object
 * @param {Array} data - Array of data items
 * @param {Number} page - Current page number
 * @param {Number} limit - Items per page
 * @param {Number} total - Total number of items
 * @param {String} message - Success message
 */
exports.sendPaginatedResponse = (res, data, page, limit, total, message = 'Success') => {
  const totalPages = Math.ceil(total / limit);
  
  res.status(200).json({
    success: true,
    message,
    data,
    pagination: {
      currentPage: page,
      totalPages,
      pageSize: limit,
      totalItems: total,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    },
    timestamp: new Date().toISOString()
  });
};

/**
 * Send validation error response
 * @param {Object} res - Express response object
 * @param {Array|Object} errors - Validation errors
 */
exports.sendValidationError = (res, errors) => {
  res.status(400).json({
    success: false,
    message: 'Validation Error',
    errors: Array.isArray(errors) ? errors : [errors],
    timestamp: new Date().toISOString()
  });
};

/**
 * Send not found response
 * @param {Object} res - Express response object
 * @param {String} resource - Name of resource not found
 */
exports.sendNotFound = (res, resource = 'Resource') => {
  res.status(404).json({
    success: false,
    message: `${resource} not found`,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send unauthorized response
 * @param {Object} res - Express response object
 * @param {String} message - Custom message (optional)
 */
exports.sendUnauthorized = (res, message = 'Not authorized to access this route') => {
  res.status(401).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send forbidden response
 * @param {Object} res - Express response object
 * @param {String} message - Custom message (optional)
 */
exports.sendForbidden = (res, message = 'Access forbidden') => {
  res.status(403).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send created response (for POST requests)
 * @param {Object} res - Express response object
 * @param {Object} data - Created resource data
 * @param {String} message - Success message
 */
exports.sendCreated = (res, data, message = 'Resource created successfully') => {
  res.status(201).json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send no content response (for DELETE requests)
 * @param {Object} res - Express response object
 */
exports.sendNoContent = (res) => {
  res.status(204).send();
};

/**
 * Send bad request response
 * @param {Object} res - Express response object
 * @param {String} message - Error message
 */
exports.sendBadRequest = (res, message = 'Bad request') => {
  res.status(400).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send conflict response
 * @param {Object} res - Express response object
 * @param {String} message - Conflict message
 */
exports.sendConflict = (res, message = 'Resource conflict') => {
  res.status(409).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send too many requests response (rate limiting)
 * @param {Object} res - Express response object
 * @param {String} message - Custom message (optional)
 */
exports.sendTooManyRequests = (res, message = 'Too many requests, please try again later') => {
  res.status(429).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send internal server error response
 * @param {Object} res - Express response object
 * @param {String} message - Error message (optional)
 */
exports.sendInternalError = (res, message = 'Internal server error') => {
  res.status(500).json({
    success: false,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Send custom response
 * @param {Object} res - Express response object
 * @param {Number} statusCode - HTTP status code
 * @param {Boolean} success - Success status
 * @param {String} message - Response message
 * @param {Object} data - Response data (optional)
 */
exports.sendCustomResponse = (res, statusCode, success, message, data = null) => {
  const response = {
    success,
    message,
    timestamp: new Date().toISOString()
  };

  if (data) {
    response.data = data;
  }

  res.status(statusCode).json(response);
};

/**
 * Format error for development environment
 * @param {Error} error - Error object
 * @returns {Object} - Formatted error
 */
exports.formatDevError = (error) => {
  return {
    message: error.message,
    stack: error.stack,
    name: error.name,
    ...(error.code && { code: error.code })
  };
};

/**
 * Format error for production environment
 * @param {Error} error - Error object
 * @returns {Object} - Formatted error
 */
exports.formatProdError = (error) => {
  return {
    message: error.message || 'An error occurred'
  };
};
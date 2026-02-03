import logger from '../config/logger.js';

const errorHandler = (error, req, res, next) => {
  logger.error({
    error: error.message,
    stack: error.stack,
    method: req.method,
    path: req.path,
    ip: req.ip,
  });

  // Validation errors
  if (error.validation) {
    return res.status(400).json({
      error: 'Validation error',
      details: error.validation,
    });
  }

  // Authentication errors
  if (error.name === 'UnauthorizedError' || error.status === 401) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: error.message || 'Token inválido ou expirado',
    });
  }

  // Forbidden errors
  if (error.status === 403) {
    return res.status(403).json({
      error: 'Forbidden',
      message: error.message || 'Você não tem permissão para acessar este recurso',
    });
  }

  // Not found errors
  if (error.status === 404) {
    return res.status(404).json({
      error: 'Not Found',
      message: error.message,
    });
  }

  // Database errors
  if (error.name === 'PostgresError' || error.code?.startsWith('23')) {
    return res.status(409).json({
      error: 'Database error',
      message: 'Erro ao processar dados',
    });
  }

  // Default error
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' 
      ? error.message 
      : 'Erro interno do servidor',
  });
};

export default errorHandler;

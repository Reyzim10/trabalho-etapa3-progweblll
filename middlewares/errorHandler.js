export function errorHandler(error, _req, res, _next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Corpo da requisição JSON malformado.' });
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  const response = {
    error: status === 500 ? 'Erro interno do servidor.' : error.message,
  };

  if (error.details) {
    response.details = error.details;
  }
  if (status === 500) {
    console.error(error);
  }

  return res.status(status).json(response);
}

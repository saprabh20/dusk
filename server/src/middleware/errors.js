export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wraps an async route handler so rejected promises reach the error middleware.
export const asyncHandler = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

// Translate Postgres / PostgREST errors into safe client-facing responses.
const mapDatabaseError = (error) => {
  switch (error?.code) {
    case 'PGRST116':
      return new HttpError(404, 'Not found.');
    case '22P02':
      return new HttpError(400, 'Invalid identifier.');
    case '23503':
      return new HttpError(400, 'A referenced item does not exist.');
    case '23505':
      return new HttpError(409, 'That item already exists.');
    case '23514':
      return new HttpError(400, 'Some of the values are not allowed.');
    case '42501':
      return new HttpError(403, 'You do not have access to that item.');
    default:
      return null;
  }
};

export const notFoundHandler = (_req, res) => {
  res.status(404).json({ message: 'Not found.' });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Malformed JSON body.' });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' });
  }

  const known = error instanceof HttpError ? error : mapDatabaseError(error);
  if (known) {
    return res.status(known.status).json({ message: known.message });
  }

  // Never leak internal error details to the client.
  console.error('[api] Unexpected error:', error);
  return res.status(500).json({ message: 'Something went wrong on our side. Please try again.' });
};

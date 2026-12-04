import { createSupabaseClient } from '../services/supabaseClient.js';

const authClient = createSupabaseClient();

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer ([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/);

  if (!match) {
    return res.status(401).json({ message: 'You need to sign in.' });
  }

  const token = match[1];

  try {
    const { data, error } = await authClient.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
    }

    // Only real (OAuth / email) accounts may use the API, never anonymous guest sessions.
    if (data.user.is_anonymous) {
      return res.status(403).json({ message: 'Guest sessions are not allowed. Please sign in.' });
    }

    req.auth = { token, user: data.user };
    return next();
  } catch (error) {
    console.error('[auth] Could not verify token:', error);
    return res.status(503).json({ message: 'Authentication service is unavailable. Please try again.' });
  }
};

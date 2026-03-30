import { createSupabaseClient } from '../services/supabaseClient.js';

export const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing bearer token' });
  }

  const token = authHeader.replace('Bearer ', '');
  const supabase = createSupabaseClient();
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ message: 'Invalid auth token' });
  }

  req.auth = {
    token,
    user: data.user,
  };

  return next();
};


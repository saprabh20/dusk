import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

export const createSupabaseClient = (token) =>
  createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : undefined,
  });

import { createClient } from '@supabase/supabase-js';
import { env, getEnvError } from '../utils/env';

export const envError = getEnvError();

// PKCE keeps OAuth codes out of the URL fragment and binds them to this browser.
export const supabase = envError
  ? null
  : createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

import 'dotenv/config';

const requiredVars = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];

const missingVars = requiredVars.filter((key) => !process.env[key]);

if (missingVars.length) {
  throw new Error(
    `Missing required server environment variables: ${missingVars.join(', ')}. ` +
      'Create server/.env from server/.env.example and fill in the missing values.',
  );
}

// CLIENT_URL may hold several comma-separated origins (e.g. localhost and 127.0.0.1 in dev).
const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 4000,
  clientOrigins,
  isProduction: process.env.NODE_ENV === 'production',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
};

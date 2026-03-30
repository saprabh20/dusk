import 'dotenv/config';

const requiredVars = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];

const missingVars = requiredVars.filter((key) => !process.env[key]);

if (missingVars.length) {
  throw new Error(
    `Missing required server environment variables: ${missingVars.join(', ')}. ` +
      'Create server/.env from server/.env.example and fill in the missing values.',
  );
}

export const env = {
  port: process.env.PORT || 4000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
};


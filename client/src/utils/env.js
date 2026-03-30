const requiredVars = ['VITE_API_URL', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];

const missingVars = requiredVars.filter((key) => !import.meta.env[key]);

export const env = {
  apiUrl: import.meta.env.VITE_API_URL,
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
};

export const getEnvError = () => {
  if (!missingVars.length) return null;

  return `Missing required client environment variables: ${missingVars.join(', ')}. Create client/.env from client/.env.example and fill in the missing values.`;
};


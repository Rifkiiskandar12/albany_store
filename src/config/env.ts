export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

function getRequiredEnv(key: 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY'): string {
  const value = import.meta.env[key];
  if (!value || typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `Missing required environment variable: ${key}. Please check your .env file against .env.example.`
    );
  }
  return value.trim();
}

export function getEnvConfig(): EnvConfig {
  return {
    supabaseUrl: getRequiredEnv('VITE_SUPABASE_URL'),
    supabaseAnonKey: getRequiredEnv('VITE_SUPABASE_ANON_KEY'),
  };
}

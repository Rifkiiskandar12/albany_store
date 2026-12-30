import { createClient } from '@supabase/supabase-js';
import { getEnvConfig } from '../config/env';

const { supabaseUrl, supabaseAnonKey } = getEnvConfig();

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper function to set the custom token for the current session
export const setSupabaseToken = async (token: string) => {
  if (token) {
    // This allows the Supabase client to use the custom JWT for RLS
    await supabase.auth.setSession({
      access_token: token,
      refresh_token: token,
    });
  }
};

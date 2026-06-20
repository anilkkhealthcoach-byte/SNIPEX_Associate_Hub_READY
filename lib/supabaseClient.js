const { createClient } = require('@supabase/supabase-js');

function createBrowserSafeSupabaseClient() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return null;
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

module.exports = { createBrowserSafeSupabaseClient };

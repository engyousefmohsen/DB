const { createClient } = require('@supabase/supabase-js');

const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;

const missing = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'].filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

// Full access to the database (bypasses RLS). Used for all data queries.
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, opts);

// Used only for sign-up / sign-in calls, so a user's session never touches the admin client.
const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, opts);

module.exports = { supabase, authClient };

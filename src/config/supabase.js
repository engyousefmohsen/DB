const { createClient } = require('@supabase/supabase-js');

// Names as shown by Supabase's "Connect" dialog. The older names are still accepted.
const SUPABASE_URL = process.env.SUPABASE_URL;
const PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const missing = [];
if (!SUPABASE_URL) missing.push('SUPABASE_URL');
if (!PUBLISHABLE_KEY) missing.push('SUPABASE_PUBLISHABLE_KEY');
if (!SECRET_KEY) missing.push('SUPABASE_SECRET_KEY');
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill them in.`);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

// Full access to the database (bypasses RLS). Used for all data queries.
const supabase = createClient(SUPABASE_URL, SECRET_KEY, opts);

// Used only for sign-up / sign-in calls, so a user's session never touches the admin client.
const authClient = createClient(SUPABASE_URL, PUBLISHABLE_KEY, opts);

module.exports = { supabase, authClient };

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

const hasSupabaseConfig =
  Boolean(supabaseUrl) &&
  Boolean(supabaseKey) &&
  !supabaseUrl.includes('your-project-ref');

const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl, supabaseKey)
  : null;

module.exports = { supabase, hasSupabaseConfig };
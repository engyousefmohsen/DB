// The admin controller imports the Supabase client, which needs these variables to exist.
// Dummy values are enough: these tests never contact Supabase.
process.env.SUPABASE_URL ||= 'http://localhost';
process.env.SUPABASE_PUBLISHABLE_KEY ||= 'test';
process.env.SUPABASE_SECRET_KEY ||= 'test';
const { createsLoop, parseProduct } = require('../src/controllers/adminController');
module.exports = { createsLoop, parseProduct };

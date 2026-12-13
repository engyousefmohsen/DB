const { supabase } = require('../config/supabase');

// Reads "Authorization: Bearer <token>", asks Supabase Auth who it belongs to,
// and loads the role from the profiles table. The role can never come from the client.
async function loadUser(req) {
  const header = req.header('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone, role')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email,
    name: profile?.full_name ?? null,
    phone: profile?.phone ?? null,
    role: profile?.role ?? 'customer'
  };
}

async function requireAuth(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  req.user = user;
  next();
}

// Like requireAuth but lets guests through (req.user stays undefined).
async function optionalAuth(req, _res, next) {
  req.user = (await loadUser(req)) || undefined;
  next();
}

async function requireAdmin(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in' });
  if (user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  req.user = user;
  next();
}

module.exports = { requireAuth, optionalAuth, requireAdmin };

const { supabase, authClient } = require('../config/supabase');

function publicUser(user, profile) {
  return { id: user.id, email: user.email, name: profile?.full_name ?? null, phone: profile?.phone ?? null, role: profile?.role ?? 'customer' };
}

async function sessionResponse(res, data) {
  const { data: profile } = await supabase
    .from('profiles').select('full_name, phone, role').eq('id', data.user.id).maybeSingle();
  return res.json({ token: data.session.access_token, user: publicUser(data.user, profile) });
}

// The profile row is created by a database trigger (database/schema.sql).
// "role" is deliberately NOT read from the request: nobody can sign up as admin.
async function signup(req, res) {
  const { name, phone, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: { data: { full_name: name, phone: phone || null } }
  });
  if (error) return res.status(400).json({ error: error.message });

  // Email confirmation ON  -> no session yet, the user must enter the code from the email.
  // Email confirmation OFF -> logged in immediately.
  if (!data.session) return res.status(201).json({ needsVerification: true, email });
  return sessionResponse(res, data);
}

// Second step of signup: the 6-digit code from the confirmation email.
async function verify(req, res) {
  const { email, code } = req.body;
  if (!email || !code) return res.status(400).json({ error: 'email and code are required' });

  const { data, error } = await authClient.auth.verifyOtp({ email, token: String(code), type: 'signup' });
  if (error || !data.session) return res.status(400).json({ error: error?.message || 'Invalid or expired code' });
  return sessionResponse(res, data);
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password are required' });

  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error || !data.session) return res.status(401).json({ error: 'Invalid email or password' });
  return sessionResponse(res, data);
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { signup, verify, login, me };

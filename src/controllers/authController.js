const { supabase, authClient } = require('../config/supabase');
const { checkPassword } = require('../passwordPolicy');

function isUnconfirmed(error) {
  return error && (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message || ''));
}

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
  const weak = checkPassword(password, { email, name });
  if (weak) return res.status(400).json({ error: weak });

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
  if (isUnconfirmed(error)) {
    // Correct password, but the signup email was never confirmed: send them to the code screen.
    return res.status(403).json({ error: 'Please confirm your email first. We sent you a code.', needsVerification: true, email });
  }
  if (error || !data.session) {
    if (error && error.status && error.status >= 500) console.error('Supabase login error:', error.message);
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  return sessionResponse(res, data);
}

// Sends the signup confirmation email again.
async function resendCode(req, res) {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email is required' });
  const { error } = await authClient.auth.resend({ type: 'signup', email });
  if (error) return res.status(400).json({ error: error.message });
  res.json({ sent: true });
}

// Step 1 of "forgot password". The answer is always the same, so nobody can use this
// form to find out which emails have an account.
async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'email is required' });
  const { error } = await authClient.auth.resetPasswordForEmail(email);
  if (error) console.error('Password reset email error:', error.message);   // e.g. Supabase email rate limit
  res.json({ sent: true });
}

// Step 2: the code from the email + the new password.
async function resetPassword(req, res) {
  const { email, code, password } = req.body;
  if (!email || !code || !password) return res.status(400).json({ error: 'email, code and password are required' });

  const weak = checkPassword(password, { email });
  if (weak) return res.status(400).json({ error: weak });

  const { data, error } = await authClient.auth.verifyOtp({ email, token: String(code).trim(), type: 'recovery' });
  if (error || !data.user) return res.status(400).json({ error: 'Invalid or expired code' });

  const { error: updateError } = await supabase.auth.admin.updateUserById(data.user.id, { password });
  if (updateError) return res.status(400).json({ error: updateError.message });
  res.json({ reset: true });
}

function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { signup, verify, login, me, resendCode, forgotPassword, resetPassword };

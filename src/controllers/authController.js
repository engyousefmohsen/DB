const { supabase, hasSupabaseConfig } = require('../config/supabase');
const mockDb = require('../../db/mockData');

async function signup(req, res) {
  const { name, email, password, role = 'customer' } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email, and password are required' });
  }

  if (hasSupabaseConfig) {
    const { data, error } = await supabase
      .from('users')
      .insert([{ name, email, password_hash: password, role }])
      .select('id, name, email, role')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ user: data });
  }

  const newUser = { id: `u-${Date.now()}`, name, email, password, role };
  mockDb.users.push(newUser);
  return res.status(201).json({ user: { id: newUser.id, name, email, role } });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  if (hasSupabaseConfig) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, role, password_hash')
      .eq('email', email)
      .single();
    if (error || !data || data.password_hash !== password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    return res.json({ user: { id: data.id, name: data.name, email: data.email, role: data.role } });
  }

  const user = mockDb.users.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

module.exports = { signup, login };
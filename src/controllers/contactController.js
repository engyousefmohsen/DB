const { supabase } = require('../config/supabase');

// The "Contact us" form. Stored in special_requests so staff can follow it up.
async function createRequest(req, res) {
  const { name, phone, email, subject, message } = req.body;
  const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

  if (!clean(name, 100) || !clean(message, 2000) || !(clean(email, 200) || clean(phone, 50))) {
    return res.status(400).json({ error: 'name, message and an email or phone are required' });
  }

  const { error } = await supabase.from('special_requests').insert({
    user_id: req.user?.id ?? null,
    name: clean(name, 100),
    contact: [clean(email, 200), clean(phone, 50)].filter(Boolean).join(' / '),
    description: (clean(subject, 150) ? `[${clean(subject, 150)}] ` : '') + clean(message, 2000)
  });
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ sent: true });
}

module.exports = { createRequest };

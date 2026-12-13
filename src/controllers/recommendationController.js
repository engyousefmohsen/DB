const { supabase } = require('../config/supabase');
const { getRecommender } = require('../recommendation');
const { toId } = require('../utils');

const HISTORY_USED = 20;     // newest searches that feed the suggestions
const HISTORY_KEPT = 200;    // older rows are deleted so the table cannot grow forever

// GET /api/recommendations/sorted?by=price|rating&order=asc|desc
// Answers with product ids in order (produced by walking the binary search tree).
async function sorted(req, res) {
  const by = req.query.by === 'rating' ? 'rating' : req.query.by === 'price' ? 'price' : null;
  const order = req.query.order === 'desc' ? 'desc' : 'asc';
  if (!by) return res.status(400).json({ error: 'by must be price or rating' });
  const recommender = await getRecommender();
  res.json({ by, order, ids: recommender.sorted(by, order).map(p => p.id) });
}

// GET /api/products/:id/similar
async function similar(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const limit = Math.min(Number(req.query.limit) || 4, 12);
  const recommender = await getRecommender();
  res.json({ products: recommender.similar(id, limit) });
}

// GET /api/recommendations/for-you   (logged in)
async function forYou(req, res) {
  const limit = Math.min(Number(req.query.limit) || 4, 12);
  const { data, error } = await supabase
    .from('search_history').select('query').eq('user_id', req.user.id)
    .order('created_at', { ascending: false }).limit(HISTORY_USED);
  if (error) return res.status(500).json({ error: error.message });

  const searches = data.map(r => r.query);
  const recommender = await getRecommender();
  const personal = recommender.personalized(searches, limit);

  if (personal.length) {
    return res.json({ personalized: true, products: personal.map(({ product, reason }) => ({ ...product, reason })) });
  }
  // No history yet (or nothing matched): show the best rated products instead.
  res.json({ personalized: false, products: recommender.topRated(limit).map(p => ({ ...p, reason: 'Top rated' })) });
}

// POST /api/search-history {query}   (logged in)
async function recordSearch(req, res) {
  const query = typeof req.body.query === 'string' ? req.body.query.trim().slice(0, 100) : '';
  if (query.length < 2) return res.status(400).json({ error: 'query must be at least 2 characters' });

  // Do not store the same search twice in a row.
  const { data: last } = await supabase
    .from('search_history').select('query').eq('user_id', req.user.id)
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (last && last.query.toLowerCase() === query.toLowerCase()) return res.json({ saved: false });

  const { error } = await supabase.from('search_history').insert({ user_id: req.user.id, query });
  if (error) return res.status(400).json({ error: error.message });

  // Keep only the newest HISTORY_KEPT rows for this user.
  const { data: old } = await supabase
    .from('search_history').select('search_id').eq('user_id', req.user.id)
    .order('created_at', { ascending: false }).range(HISTORY_KEPT, HISTORY_KEPT + 500);
  if (old && old.length) await supabase.from('search_history').delete().in('search_id', old.map(r => r.search_id));

  res.status(201).json({ saved: true });
}

// GET /api/search-history   (logged in)
async function getHistory(req, res) {
  const limit = Math.min(Number(req.query.limit) || 15, 50);
  const { data, error } = await supabase
    .from('search_history').select('query').eq('user_id', req.user.id)
    .order('created_at', { ascending: false }).limit(limit);
  if (error) return res.status(500).json({ error: error.message });

  const seen = new Set();
  const history = [];
  for (const row of data) {
    const key = row.query.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      history.push(row.query);
    }
  }
  res.json({ history });
}

// DELETE /api/search-history   (logged in) — lets a customer wipe their history.
async function clearHistory(req, res) {
  const { error } = await supabase.from('search_history').delete().eq('user_id', req.user.id);
  if (error) return res.status(400).json({ error: error.message });
  res.json({ cleared: true });
}

module.exports = { sorted, similar, forYou, recordSearch, getHistory, clearHistory };

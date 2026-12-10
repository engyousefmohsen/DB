const { supabase } = require('../config/supabase');
const { mapProduct, PRODUCT_SELECT } = require('../utils');
const { Recommender } = require('./Recommender');

// The indexes live in memory and are rebuilt from the database at most once per TTL (or when invalidated).
const TTL_MS = 60 * 1000;
let cached = null;      // { recommender, builtAt }
let building = null;    // promise, so concurrent requests share one rebuild

async function build() {
  const [{ data: rows, error }, { data: cats, error: catError }] = await Promise.all([
    supabase.from('products').select(PRODUCT_SELECT).eq('is_active', true).limit(5000),
    supabase.from('categories').select('category_id, parent_id, name_en')
  ]);
  if (error || catError) throw new Error((error || catError).message);
  const categories = cats.map(c => ({ id: c.category_id, parentId: c.parent_id, name: c.name_en }));
  cached = { recommender: new Recommender(rows.map(mapProduct), categories), builtAt: Date.now() };
  return cached.recommender;
}

async function getRecommender() {
  if (cached && Date.now() - cached.builtAt < TTL_MS) return cached.recommender;
  if (!building) building = build().finally(() => { building = null; });
  return building;
}

// Call after products change (admin edits, new review) so the next request sees fresh data.
function invalidate() { cached = null; }

module.exports = { getRecommender, invalidate };

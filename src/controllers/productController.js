const { supabase, hasSupabaseConfig } = require('../config/supabase');
const mockDb = require('../../db/mockData');

async function listProducts(req, res) {
  const { category, search } = req.query;

  if (hasSupabaseConfig) {
    let query = supabase.from('products').select('*').order('created_at', { ascending: true });
    if (category) query = query.eq('category', category);
    if (search) query = query.ilike('name', `%${search}%`);
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ products: data });
  }

  let items = [...mockDb.products];
  if (category) items = items.filter((p) => p.category === category);
  if (search) items = items.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
  return res.json({ products: items });
}

async function getProduct(req, res) {
  const { id } = req.params;

  if (hasSupabaseConfig) {
    const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
    if (error || !data) return res.status(404).json({ error: 'Product not found' });
    return res.json({ product: data });
  }

  const product = mockDb.products.find((p) => p.id === id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  return res.json({ product });
}

module.exports = { listProducts, getProduct };
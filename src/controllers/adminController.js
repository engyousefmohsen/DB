const { supabase, hasSupabaseConfig } = require('../config/supabase');
const mockDb = require('../../db/mockData');

async function createProduct(req, res) {
  const { name, description = '', price, category = 'general', stock = 0, image_url = '' } = req.body;
  if (!name || price === undefined) {
    return res.status(400).json({ error: 'name and price are required' });
  }

  if (hasSupabaseConfig) {
    const { data, error } = await supabase
      .from('products')
      .insert([{ name, description, price: Number(price), category, stock: Number(stock), image_url }])
      .select('*')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ product: data });
  }

  const product = {
    id: `p-${Date.now()}`,
    name,
    description,
    price: Number(price),
    category,
    stock: Number(stock),
    image_url
  };
  mockDb.products.push(product);
  return res.status(201).json({ product });
}

async function updateProduct(req, res) {
  const { id } = req.params;
  const updates = req.body;

  if (hasSupabaseConfig) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ product: data });
  }

  const idx = mockDb.products.findIndex((p) => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  mockDb.products[idx] = { ...mockDb.products[idx], ...updates };
  return res.json({ product: mockDb.products[idx] });
}

async function deleteProduct(req, res) {
  const { id } = req.params;

  if (hasSupabaseConfig) {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ deleted: true, id });
  }

  const before = mockDb.products.length;
  mockDb.products = mockDb.products.filter((p) => p.id !== id);
  if (mockDb.products.length === before) return res.status(404).json({ error: 'Product not found' });
  return res.json({ deleted: true, id });
}

module.exports = { createProduct, updateProduct, deleteProduct };
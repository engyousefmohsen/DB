const { supabase, hasSupabaseConfig } = require('../config/supabase');
const mockDb = require('../../db/mockData');

async function getCart(req, res) {
  const userId = req.user.id;

  if (hasSupabaseConfig) {
    const { data, error } = await supabase
      .from('cart_items')
      .select('id, quantity, products(id, name, price, stock)')
      .eq('user_id', userId);
    if (error) return res.status(500).json({ error: error.message });
    const total = (data || []).reduce(
      (sum, item) => sum + Number(item.products?.price || 0) * item.quantity,
      0
    );
    return res.json({ items: data || [], total });
  }

  const items = mockDb.cartItems
    .filter((c) => c.user_id === userId)
    .map((c) => {
      const product = mockDb.products.find((p) => p.id === c.product_id);
      return { ...c, product };
    });
  const total = items.reduce((sum, item) => sum + Number(item.product?.price || 0) * item.quantity, 0);
  return res.json({ items, total });
}

async function addToCart(req, res) {
  const userId = req.user.id;
  const { productId, quantity = 1 } = req.body;
  if (!productId || quantity <= 0) {
    return res.status(400).json({ error: 'Valid productId and positive quantity are required' });
  }

  if (hasSupabaseConfig) {
    const { data: existing } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', userId)
      .eq('product_id', productId)
      .single();

    if (existing) {
      const { data, error } = await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + Number(quantity) })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (error) return res.status(400).json({ error: error.message });
      return res.status(200).json({ item: data });
    }

    const { data, error } = await supabase
      .from('cart_items')
      .insert([{ user_id: userId, product_id: productId, quantity: Number(quantity) }])
      .select('*')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ item: data });
  }

  const existing = mockDb.cartItems.find((c) => c.user_id === userId && c.product_id === productId);
  if (existing) {
    existing.quantity += Number(quantity);
    return res.json({ item: existing });
  }
  const item = { id: `c-${Date.now()}`, user_id: userId, product_id: productId, quantity: Number(quantity) };
  mockDb.cartItems.push(item);
  return res.status(201).json({ item });
}

module.exports = { getCart, addToCart };
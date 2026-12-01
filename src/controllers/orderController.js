const { supabase, hasSupabaseConfig } = require('../config/supabase');
const mockDb = require('../../db/mockData');

async function placeOrder(req, res) {
  const userId = req.user.id;

  if (hasSupabaseConfig) {
    const { data: cartRows, error: cartErr } = await supabase
      .from('cart_items')
      .select('product_id, quantity, products(price)')
      .eq('user_id', userId);
    if (cartErr) return res.status(500).json({ error: cartErr.message });
    if (!cartRows || cartRows.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    const totalAmount = cartRows.reduce(
      (sum, row) => sum + Number(row.products?.price || 0) * row.quantity,
      0
    );

    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .insert([{ user_id: userId, total_amount: totalAmount, status: 'PLACED_MOCK' }])
      .select('*')
      .single();
    if (orderErr) return res.status(500).json({ error: orderErr.message });

    const orderItems = cartRows.map((row) => ({
      order_id: order.id,
      product_id: row.product_id,
      quantity: row.quantity,
      unit_price: Number(row.products?.price || 0)
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(orderItems);
    if (itemsErr) return res.status(500).json({ error: itemsErr.message });

    await supabase.from('cart_items').delete().eq('user_id', userId);
    return res.status(201).json({ message: 'Mock order placed (no real payment)', order, items: orderItems });
  }

  const userCart = mockDb.cartItems.filter((c) => c.user_id === userId);
  if (userCart.length === 0) return res.status(400).json({ error: 'Cart is empty' });

  const totalAmount = userCart.reduce((sum, item) => {
    const prod = mockDb.products.find((p) => p.id === item.product_id);
    return sum + Number(prod?.price || 0) * item.quantity;
  }, 0);

  const order = {
    id: `o-${Date.now()}`,
    user_id: userId,
    total_amount: totalAmount,
    status: 'PLACED_MOCK',
    items: [...userCart]
  };
  mockDb.orders.push(order);
  mockDb.cartItems = mockDb.cartItems.filter((c) => c.user_id !== userId);
  return res.status(201).json({ message: 'Mock order placed (no real payment)', order });
}

module.exports = { placeOrder };
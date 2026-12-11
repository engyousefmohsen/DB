const { supabase } = require('../config/supabase');
const appConfig = require('../config/app');
const { toId } = require('../utils');

const PAYMENT_METHODS = ['cash_on_delivery', 'wallet', 'card'];

const ORDER_SELECT =
  'order_id, status, subtotal, shipping_fee, total, created_at, ' +
  'address:addresses(governorate, city, street, phone), ' +
  'order_items(product_id, product_name, quantity, unit_price), ' +
  'payments(method, status, amount)';

function mapOrder(o) {
  return {
    id: o.order_id,
    status: o.status,
    subtotal: Number(o.subtotal),
    shippingFee: Number(o.shipping_fee),
    total: Number(o.total),
    createdAt: o.created_at,
    address: o.address,
    items: (o.order_items || []).map((i) => ({
      productId: i.product_id, name: i.product_name, quantity: i.quantity, unitPrice: Number(i.unit_price)
    })),
    payment: o.payments?.[0] || null
  };
}

// POST /api/orders/checkout — turns the logged-in user's server cart into an order.
async function checkout(req, res) {
  const { shippingMethod = 'delivery', paymentMethod = 'cash_on_delivery' } = req.body;
  if (!['delivery', 'pickup'].includes(shippingMethod)) {
    return res.status(400).json({ error: 'shippingMethod must be delivery or pickup' });
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    return res.status(400).json({ error: `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}` });
  }

  let { governorate, city, street, phone } = req.body;
  if (shippingMethod === 'pickup') {
    ({ governorate, city, street } = appConfig.store);
    phone = phone || appConfig.store.phone;
  }
  if (![governorate, city, street, phone].every((v) => typeof v === 'string' && v.trim())) {
    return res.status(400).json({ error: 'governorate, city, street and phone are required' });
  }

  const { data: orderId, error } = await supabase.rpc('place_order', {
    p_user_id: req.user.id,
    p_governorate: governorate.trim(),
    p_city: city.trim(),
    p_street: street.trim(),
    p_phone: phone.trim(),
    p_payment_method: paymentMethod,
    p_shipping_fee: shippingMethod === 'pickup' ? 0 : appConfig.shippingFee
  });

  if (error) {
    // place_order raises "CODE: message" for problems the customer can fix.
    const known = /^(EMPTY_CART|OUT_OF_STOCK|UNAVAILABLE): (.*)$/.exec(error.message || '');
    if (known) return res.status(400).json({ error: known[2] });
    return res.status(500).json({ error: 'Could not place the order' });
  }

  const { data: order } = await supabase.from('orders').select(ORDER_SELECT).eq('order_id', orderId).single();
  res.status(201).json({ order: mapOrder(order) });
}

async function listMyOrders(req, res) {
  const { data, error } = await supabase
    .from('orders').select(ORDER_SELECT).eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ orders: data.map(mapOrder) });
}

async function getOrder(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid order id' });
  let query = supabase.from('orders').select(ORDER_SELECT).eq('order_id', id);
  if (req.user.role !== 'admin') query = query.eq('user_id', req.user.id);
  const { data, error } = await query.maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: mapOrder(data) });
}

module.exports = { checkout, listMyOrders, getOrder, mapOrder, ORDER_SELECT };

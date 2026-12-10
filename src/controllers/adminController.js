const { supabase } = require('../config/supabase');
const { mapProduct, PRODUCT_SELECT, toId } = require('../utils');
const { mapOrder, ORDER_SELECT } = require('./orderController');
const { invalidate } = require('../recommendation');

// Only these columns can be written. Anything else in the request body is ignored.
const PRODUCT_FIELDS = ['category_id', 'brand_id', 'sku', 'name_en', 'name_ar', 'description', 'price', 'stock_qty', 'image_url', 'is_active'];

function pickProductFields(body) {
  const out = {};
  for (const key of PRODUCT_FIELDS) if (body[key] !== undefined) out[key] = body[key];
  if (out.price !== undefined) out.price = Number(out.price);
  if (out.stock_qty !== undefined) out.stock_qty = Number(out.stock_qty);
  return out;
}

async function listProducts(_req, res) {
  const { data, error } = await supabase
    .from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ products: data.map(mapProduct) });
}

async function createProduct(req, res) {
  const fields = pickProductFields(req.body);
  if (!fields.name_en || fields.price === undefined || Number.isNaN(fields.price)) {
    return res.status(400).json({ error: 'name_en and price are required' });
  }
  const { data, error } = await supabase.from('products').insert(fields).select(PRODUCT_SELECT).single();
  if (error) return res.status(400).json({ error: error.message });
  invalidate();
  res.status(201).json({ product: mapProduct(data) });
}

async function updateProduct(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const fields = pickProductFields(req.body);
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' });

  const { data, error } = await supabase
    .from('products').update(fields).eq('product_id', id).select(PRODUCT_SELECT).maybeSingle();
  if (error) return res.status(400).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Product not found' });
  invalidate();
  res.json({ product: mapProduct(data) });
}

// Products that were ever ordered cannot be hard-deleted (order_items points at them),
// so "delete" hides the product from the shop instead.
async function deleteProduct(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const { data, error } = await supabase
    .from('products').update({ is_active: false }).eq('product_id', id).select('product_id').maybeSingle();
  if (error) return res.status(400).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Product not found' });
  invalidate();
  res.json({ hidden: true, id });
}

async function listOrders(_req, res) {
  const { data, error } = await supabase
    .from('orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(500);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ orders: data.map(mapOrder) });
}

const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

async function updateOrderStatus(req, res) {
  const id = toId(req.params.id);
  const { status } = req.body;
  if (!id) return res.status(400).json({ error: 'Invalid order id' });
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  const { data, error } = await supabase
    .from('orders').update({ status }).eq('order_id', id).select('order_id, status').maybeSingle();
  if (error) return res.status(400).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Order not found' });
  res.json({ id: data.order_id, status: data.status });
}

async function listSpecialRequests(_req, res) {
  const { data, error } = await supabase
    .from('special_requests').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ requests: data });
}

async function updateSpecialRequest(req, res) {
  const id = toId(req.params.id);
  const { status } = req.body;
  if (!id || !['new', 'in_progress', 'done'].includes(status)) {
    return res.status(400).json({ error: 'Valid id and status (new, in_progress, done) are required' });
  }
  const { data, error } = await supabase
    .from('special_requests').update({ status }).eq('request_id', id).select('request_id, status').maybeSingle();
  if (error) return res.status(400).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Request not found' });
  res.json(data);
}

module.exports = {
  listProducts, createProduct, updateProduct, deleteProduct,
  listOrders, updateOrderStatus, listSpecialRequests, updateSpecialRequest
};

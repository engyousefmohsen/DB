const { supabase } = require('../config/supabase');
const { mapProduct, PRODUCT_SELECT, toId } = require('../utils');
const { mapOrder, ORDER_SELECT } = require('./orderController');
const { invalidate } = require('../recommendation');

const ADMIN_ORDER_SELECT = `${ORDER_SELECT}, customer:profiles(full_name, phone)`;
const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Turns a database error into a message a person can act on.
function dbFail(res, error) {
  if (error.code === '23505') return res.status(409).json({ error: 'That value already exists (for example a duplicate SKU or name)' });
  if (error.code === '23503') return res.status(409).json({ error: 'The selected category/brand does not exist, or this item is still used by other records' });
  if (error.code === '23514') return res.status(400).json({ error: 'A value is out of its allowed range' });
  return res.status(400).json({ error: error.message });
}

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const idOrNull = (v) => (v === null || v === '' || v === undefined ? null : toId(v));

// ---------------------------------------------------------------- products
// Validates the product form. Returns { fields } or { error }. With partial=true only the sent fields are checked.
function parseProduct(body, partial) {
  const f = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('name_en')) {
    f.name_en = text(body.name_en, 200);
    if (!f.name_en) return { error: 'Product name is required' };
  }
  if (!partial || has('price')) {
    f.price = Number(body.price);
    if (body.price === '' || body.price === null || !Number.isFinite(f.price) || f.price < 0) return { error: 'Price must be a number, 0 or more' };
  }
  if (has('stock_qty') || !partial) {
    f.stock_qty = Number(body.stock_qty ?? 0);
    if (!Number.isInteger(f.stock_qty) || f.stock_qty < 0) return { error: 'Stock must be a whole number, 0 or more' };
  }
  if (has('name_ar')) f.name_ar = text(body.name_ar, 200) || null;
  if (has('sku')) f.sku = text(body.sku, 60) || null;
  if (has('description')) f.description = text(body.description, 4000) || null;
  if (has('is_active')) f.is_active = body.is_active === true || body.is_active === 'true';
  if (has('category_id')) {
    f.category_id = idOrNull(body.category_id);
    if (body.category_id && !f.category_id) return { error: 'Invalid category' };
  }
  if (has('brand_id')) {
    f.brand_id = idOrNull(body.brand_id);
    if (body.brand_id && !f.brand_id) return { error: 'Invalid brand' };
  }
  if (has('image_url')) {
    const url = text(body.image_url, 500);
    if (url && !/^https?:\/\//i.test(url)) return { error: 'Image URL must start with http:// or https://' };
    f.image_url = url || null;
  }
  return { fields: f };
}

async function listProducts(_req, res) {
  const { data, error } = await supabase
    .from('products').select(PRODUCT_SELECT).order('created_at', { ascending: false }).limit(5000);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ products: data.map(mapProduct) });
}

async function createProduct(req, res) {
  const { fields, error: invalid } = parseProduct(req.body, false);
  if (invalid) return res.status(400).json({ error: invalid });
  const { data, error } = await supabase.from('products').insert(fields).select(PRODUCT_SELECT).single();
  if (error) return dbFail(res, error);
  invalidate();
  res.status(201).json({ product: mapProduct(data) });
}

// Changes any product fields, including category and brand, stock, price and visibility.
async function updateProduct(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const { fields, error: invalid } = parseProduct(req.body, true);
  if (invalid) return res.status(400).json({ error: invalid });
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' });

  const { data, error } = await supabase
    .from('products').update(fields).eq('product_id', id).select(PRODUCT_SELECT).maybeSingle();
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'Product not found' });
  invalidate();
  res.json({ product: mapProduct(data) });
}

// Products that were ever ordered cannot be hard-deleted (order_items points at them),
// so "delete" hides the product from the shop instead. Show it again with PUT {is_active:true}.
async function deleteProduct(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const { data, error } = await supabase
    .from('products').update({ is_active: false }).eq('product_id', id).select('product_id').maybeSingle();
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'Product not found' });
  invalidate();
  res.json({ hidden: true, id });
}

// ---------------------------------------------------------------- categories
async function loadCategories() {
  const { data, error } = await supabase.from('categories').select('category_id, parent_id, name_en, name_ar');
  if (error) throw new Error(error.message);
  return data;
}

// True if making `parentId` the parent of `id` would create a loop (a category inside itself).
function createsLoop(categories, id, parentId) {
  const parentOf = new Map(categories.map((c) => [c.category_id, c.parent_id]));
  for (let cur = parentId, hops = 0; cur !== null && cur !== undefined && hops < 1000; cur = parentOf.get(cur), hops++) {
    if (cur === id) return true;
  }
  return false;
}

async function createCategory(req, res) {
  const name = text(req.body.name_en, 150);
  const parentId = idOrNull(req.body.parent_id);
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  if (req.body.parent_id && !parentId) return res.status(400).json({ error: 'Invalid parent category' });
  const { data, error } = await supabase
    .from('categories').insert({ name_en: name, name_ar: text(req.body.name_ar, 150) || null, parent_id: parentId })
    .select('category_id, parent_id, name_en, name_ar').single();
  if (error) return dbFail(res, error);
  res.status(201).json({ category: { id: data.category_id, parentId: data.parent_id, name: data.name_en, nameAr: data.name_ar } });
}

async function updateCategory(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid category id' });
  const fields = {};
  if (req.body.name_en !== undefined) {
    fields.name_en = text(req.body.name_en, 150);
    if (!fields.name_en) return res.status(400).json({ error: 'Category name is required' });
  }
  if (req.body.name_ar !== undefined) fields.name_ar = text(req.body.name_ar, 150) || null;
  if (req.body.parent_id !== undefined) {
    fields.parent_id = idOrNull(req.body.parent_id);
    if (req.body.parent_id && !fields.parent_id) return res.status(400).json({ error: 'Invalid parent category' });
    if (fields.parent_id && createsLoop(await loadCategories(), id, fields.parent_id)) {
      return res.status(400).json({ error: 'A category cannot be placed inside itself or one of its own subcategories' });
    }
  }
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' });

  const { data, error } = await supabase
    .from('categories').update(fields).eq('category_id', id).select('category_id').maybeSingle();
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'Category not found' });
  invalidate();
  res.json({ updated: true });
}

async function deleteCategory(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid category id' });
  const [{ count: products }, { count: children }] = await Promise.all([
    supabase.from('products').select('product_id', { count: 'exact', head: true }).eq('category_id', id),
    supabase.from('categories').select('category_id', { count: 'exact', head: true }).eq('parent_id', id)
  ]);
  if (products) return res.status(409).json({ error: `${products} product(s) use this category. Move them to another category first` });
  if (children) return res.status(409).json({ error: `This category has ${children} subcategor${children === 1 ? 'y' : 'ies'}. Move or delete them first` });
  const { error } = await supabase.from('categories').delete().eq('category_id', id);
  if (error) return dbFail(res, error);
  invalidate();
  res.json({ deleted: true });
}

// ---------------------------------------------------------------- brands
async function createBrand(req, res) {
  const name = text(req.body.name, 100);
  const logo = text(req.body.logo_url, 500);
  if (!name) return res.status(400).json({ error: 'Brand name is required' });
  if (logo && !/^https?:\/\//i.test(logo)) return res.status(400).json({ error: 'Logo URL must start with http:// or https://' });
  const { data, error } = await supabase
    .from('brands').insert({ name, logo_url: logo || null }).select('brand_id, name, logo_url').single();
  if (error) return dbFail(res, error);
  res.status(201).json({ brand: { id: data.brand_id, name: data.name, logoUrl: data.logo_url } });
}

async function updateBrand(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid brand id' });
  const fields = {};
  if (req.body.name !== undefined) {
    fields.name = text(req.body.name, 100);
    if (!fields.name) return res.status(400).json({ error: 'Brand name is required' });
  }
  if (req.body.logo_url !== undefined) {
    const logo = text(req.body.logo_url, 500);
    if (logo && !/^https?:\/\//i.test(logo)) return res.status(400).json({ error: 'Logo URL must start with http:// or https://' });
    fields.logo_url = logo || null;
  }
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'Nothing to update' });
  const { data, error } = await supabase.from('brands').update(fields).eq('brand_id', id).select('brand_id').maybeSingle();
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'Brand not found' });
  invalidate();
  res.json({ updated: true });
}

async function deleteBrand(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid brand id' });
  const { count } = await supabase.from('products').select('product_id', { count: 'exact', head: true }).eq('brand_id', id);
  if (count) return res.status(409).json({ error: `${count} product(s) use this brand. Move them to another brand first` });
  const { error } = await supabase.from('brands').delete().eq('brand_id', id);
  if (error) return dbFail(res, error);
  invalidate();
  res.json({ deleted: true });
}

// ---------------------------------------------------------------- orders
async function listOrders(req, res) {
  let query = supabase.from('orders').select(ADMIN_ORDER_SELECT).order('created_at', { ascending: false }).limit(500);
  if (ORDER_STATUSES.includes(req.query.status)) query = query.eq('status', req.query.status);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ orders: data.map((o) => ({ ...mapOrder(o), customer: o.customer ? { name: o.customer.full_name, phone: o.customer.phone } : null })) });
}

async function updateOrderStatus(req, res) {
  const id = toId(req.params.id);
  const { status } = req.body;
  if (!id) return res.status(400).json({ error: 'Invalid order id' });
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
  }
  const { error } = await supabase.rpc('admin_set_order_status', { p_order_id: id, p_status: status });
  if (error) {
    const known = /^(INVALID|NOT_FOUND): (.*)$/.exec(error.message || '');
    if (known) return res.status(known[1] === 'NOT_FOUND' ? 404 : 400).json({ error: known[2] });
    return res.status(500).json({ error: 'Could not change the order status. Did you run database/admin_functions.sql?' });
  }
  invalidate();   // cancelling puts stock back
  res.json({ id, status });
}

// ---------------------------------------------------------------- contact requests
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
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'Request not found' });
  res.json(data);
}

// ---------------------------------------------------------------- users
async function listUsers(_req, res) {
  const [{ data: profiles, error }, authResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, role, created_at').order('created_at', { ascending: false }).limit(1000),
    supabase.auth.admin.listUsers({ page: 1, perPage: 1000 })
  ]);
  if (error) return res.status(500).json({ error: error.message });
  const emails = new Map((authResult.data?.users || []).map((u) => [u.id, { email: u.email, confirmed: !!u.email_confirmed_at }]));
  res.json({
    users: profiles.map((p) => ({
      id: p.id, name: p.full_name, phone: p.phone, role: p.role, createdAt: p.created_at,
      email: emails.get(p.id)?.email ?? null, confirmed: emails.get(p.id)?.confirmed ?? null
    }))
  });
}

// Promote a customer to admin, or demote an admin. You cannot change your own role,
// so the shop can never end up with no admin.
async function setUserRole(req, res) {
  const { id } = req.params;
  const { role } = req.body;
  if (!UUID.test(id)) return res.status(400).json({ error: 'Invalid user id' });
  if (!['customer', 'admin'].includes(role)) return res.status(400).json({ error: 'role must be customer or admin' });
  if (id === req.user.id) return res.status(400).json({ error: 'You cannot change your own role' });
  const { data, error } = await supabase.from('profiles').update({ role }).eq('id', id).select('id').maybeSingle();
  if (error) return dbFail(res, error);
  if (!data) return res.status(404).json({ error: 'User not found' });
  res.json({ id, role });
}

// ---------------------------------------------------------------- dashboard
async function stats(_req, res) {
  const [orders, products, requests, users, recent] = await Promise.all([
    supabase.from('orders').select('status, total, created_at').limit(20000),
    supabase.from('products').select('product_id, name_en, sku, stock_qty, is_active').limit(5000),
    supabase.from('special_requests').select('status').limit(5000),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('orders').select(ADMIN_ORDER_SELECT).order('created_at', { ascending: false }).limit(5)
  ]);
  const failed = [orders, products, requests, users, recent].find((r) => r.error);
  if (failed) return res.status(500).json({ error: failed.error.message });

  const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  let revenue = 0;
  let revenueToday = 0;
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  for (const o of orders.data) {
    ordersByStatus[o.status]++;
    if (o.status !== 'cancelled') {
      revenue += Number(o.total);
      if (new Date(o.created_at) >= startOfToday) revenueToday += Number(o.total);
    }
  }
  const active = products.data.filter((p) => p.is_active);
  res.json({
    revenue, revenueToday,
    orders: orders.data.length, ordersByStatus,
    products: products.data.length, activeProducts: active.length,
    outOfStock: active.filter((p) => p.stock_qty === 0).length,
    lowStock: active.filter((p) => p.stock_qty <= 5).sort((a, b) => a.stock_qty - b.stock_qty).slice(0, 10)
      .map((p) => ({ id: p.product_id, name: p.name_en, sku: p.sku, stock: p.stock_qty })),
    newRequests: requests.data.filter((r) => r.status === 'new').length,
    users: users.count ?? 0,
    recentOrders: recent.data.map((o) => ({ ...mapOrder(o), customer: o.customer ? { name: o.customer.full_name, phone: o.customer.phone } : null }))
  });
}

// ---------------------------------------------------------------- image upload
const BUCKET = 'product-images';
const IMAGE_TYPES = {
  'image/jpeg': { ext: 'jpg', magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': { ext: 'png', magic: (b) => b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG' },
  'image/gif': { ext: 'gif', magic: (b) => b.toString('latin1', 0, 4) === 'GIF8' },
  'image/webp': { ext: 'webp', magic: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' }
};
let bucketReady = false;

async function ensureBucket() {
  if (bucketReady) return;
  const { error } = await supabase.storage.createBucket(BUCKET, { public: true });
  if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
  bucketReady = true;
}

// POST /api/admin/upload  — body = the raw image file, Content-Type = its type. Returns the public URL.
async function uploadImage(req, res) {
  const type = IMAGE_TYPES[(req.headers['content-type'] || '').split(';')[0]];
  const file = req.body;
  if (!type || !Buffer.isBuffer(file) || file.length < 12) {
    return res.status(400).json({ error: 'Upload a JPG, PNG, WEBP or GIF image (max 5 MB)' });
  }
  if (!type.magic(file)) return res.status(400).json({ error: 'The file is not a valid image of that type' });

  await ensureBucket();
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${type.ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(name, file, { contentType: req.headers['content-type'].split(';')[0], upsert: false });
  if (error) return res.status(500).json({ error: `Upload failed: ${error.message}` });
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(name);
  res.status(201).json({ url: data.publicUrl });
}

module.exports = {
  listProducts, createProduct, updateProduct, deleteProduct,
  createCategory, updateCategory, deleteCategory,
  createBrand, updateBrand, deleteBrand,
  listOrders, updateOrderStatus, listSpecialRequests, updateSpecialRequest,
  listUsers, setUserRole, stats, uploadImage,
  IMAGE_TYPES, createsLoop, parseProduct
};

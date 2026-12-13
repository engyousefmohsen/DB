const { supabase } = require('../config/supabase');
const { mapProduct, PRODUCT_SELECT, toId } = require('../utils');
const { invalidate } = require('../recommendation');

// The storefront loads the whole active catalogue once and filters/sorts in the browser.
// If the catalogue grows past a few thousand products, add server-side filters + paging here.
const MAX_PRODUCTS = 1000;

async function listProducts(_req, res) {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(MAX_PRODUCTS);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ products: data.map(mapProduct) });
}

async function getProduct(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });

  const { data, error } = await supabase
    .from('products').select(PRODUCT_SELECT).eq('product_id', id).eq('is_active', true).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: mapProduct(data) });
}

async function listCategories(_req, res) {
  const { data, error } = await supabase
    .from('categories').select('category_id, parent_id, name_en, name_ar').order('name_en');
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    categories: data.map((c) => ({ id: c.category_id, parentId: c.parent_id, name: c.name_en, nameAr: c.name_ar }))
  });
}

async function listBrands(_req, res) {
  const { data, error } = await supabase.from('brands').select('brand_id, name, logo_url').order('name');
  if (error) return res.status(500).json({ error: error.message });
  res.json({ brands: data.map((b) => ({ id: b.brand_id, name: b.name, logoUrl: b.logo_url })) });
}

async function listReviews(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  const { data, error } = await supabase
    .from('reviews')
    .select('review_id, rating, comment, created_at, author:profiles(full_name)')
    .eq('product_id', id)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    reviews: data.map((r) => ({
      id: r.review_id, rating: r.rating, comment: r.comment, createdAt: r.created_at,
      author: r.author?.full_name || 'Customer'
    }))
  });
}

// A customer may review a product only if one of their orders (not cancelled) contains it.
// To require delivery as well, change .neq('status', 'cancelled') to .eq('status', 'delivered').
async function hasPurchased(userId, productId) {
  const { data: orders, error } = await supabase
    .from('orders').select('order_id').eq('user_id', userId).neq('status', 'cancelled').limit(1000);
  if (error) throw new Error(error.message);
  if (!orders.length) return false;
  const { data: items, error: itemError } = await supabase
    .from('order_items').select('order_item_id').eq('product_id', productId)
    .in('order_id', orders.map((o) => o.order_id)).limit(1);
  if (itemError) throw new Error(itemError.message);
  return items.length > 0;
}

// GET /api/products/:id/review-eligibility  (logged in) — lets the page decide whether to show the review form.
async function reviewEligibility(req, res) {
  const id = toId(req.params.id);
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  res.json({ canReview: await hasPurchased(req.user.id, id) });
}

// One review per user per product: posting again replaces the old one.
async function saveReview(req, res) {
  const id = toId(req.params.id);
  const rating = Number(req.body.rating);
  const comment = typeof req.body.comment === 'string' ? req.body.comment.trim().slice(0, 1000) : null;
  if (!id) return res.status(400).json({ error: 'Invalid product id' });
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'rating must be a whole number from 1 to 5' });
  }

  const { data: product } = await supabase.from('products').select('product_id').eq('product_id', id).maybeSingle();
  if (!product) return res.status(404).json({ error: 'Product not found' });
  if (!(await hasPurchased(req.user.id, id))) {
    return res.status(403).json({ error: 'Only customers who bought this product can review it' });
  }

  const { error } = await supabase
    .from('reviews')
    .upsert({ user_id: req.user.id, product_id: id, rating, comment: comment || null }, { onConflict: 'user_id,product_id' });
  if (error) return res.status(400).json({ error: error.message });
  invalidate();   // the product's average rating changed
  res.status(201).json({ saved: true });
}

module.exports = { listProducts, getProduct, listCategories, listBrands, listReviews, saveReview, reviewEligibility };

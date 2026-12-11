const { supabase } = require('../config/supabase');
const { toId } = require('../utils');

const MAX_QTY = 99;

// Every user has one row in carts (UNIQUE user_id). Create it on first use.
async function ensureCart(userId) {
  const { data, error } = await supabase
    .from('carts').upsert({ user_id: userId }, { onConflict: 'user_id' }).select('cart_id').single();
  if (error) throw new Error(error.message);
  return data.cart_id;
}

async function cartPayload(cartId) {
  const { data, error } = await supabase
    .from('cart_items')
    .select('quantity, product:products(product_id, sku, name_en, price, stock_qty, is_active)')
    .eq('cart_id', cartId)
    .order('cart_item_id');
  if (error) throw new Error(error.message);

  const items = data
    .filter((row) => row.product)
    .map((row) => ({ productId: row.product.product_id, quantity: row.quantity }));
  const subtotal = data.reduce((sum, row) => sum + Number(row.product?.price || 0) * row.quantity, 0);
  return { items, subtotal };
}

async function getCart(req, res) {
  const cartId = await ensureCart(req.user.id);
  res.json(await cartPayload(cartId));
}

// Sets an exact quantity. 0 removes the line.
async function setQuantity(userId, productId, quantity) {
  const cartId = await ensureCart(userId);

  if (quantity === 0) {
    await supabase.from('cart_items').delete().eq('cart_id', cartId).eq('product_id', productId);
    return { cartId };
  }

  const { data: product } = await supabase
    .from('products').select('stock_qty, is_active, name_en').eq('product_id', productId).maybeSingle();
  if (!product || !product.is_active) return { error: 'Product not found', status: 404 };
  if (quantity > product.stock_qty) {
    return { error: `Only ${product.stock_qty} of "${product.name_en}" in stock`, status: 400 };
  }

  const { error } = await supabase
    .from('cart_items')
    .upsert({ cart_id: cartId, product_id: productId, quantity }, { onConflict: 'cart_id,product_id' });
  if (error) return { error: error.message, status: 400 };
  return { cartId };
}

async function respond(res, userId, result) {
  if (result.error) return res.status(result.status).json({ error: result.error });
  await supabase.from('carts').update({ updated_at: new Date().toISOString() }).eq('cart_id', result.cartId);
  res.json(await cartPayload(result.cartId));
}

// POST /api/cart/items {productId, quantity}  -> adds to what is already in the cart
async function addItem(req, res) {
  const productId = toId(req.body.productId);
  const quantity = Number(req.body.quantity ?? 1);
  if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
    return res.status(400).json({ error: `productId and a quantity from 1 to ${MAX_QTY} are required` });
  }
  const cartId = await ensureCart(req.user.id);
  const { data: existing } = await supabase
    .from('cart_items').select('quantity').eq('cart_id', cartId).eq('product_id', productId).maybeSingle();
  const result = await setQuantity(req.user.id, productId, Math.min((existing?.quantity || 0) + quantity, MAX_QTY));
  return respond(res, req.user.id, result);
}

// PATCH /api/cart/items/:productId {quantity}  -> sets an exact quantity (0 removes)
async function updateItem(req, res) {
  const productId = toId(req.params.productId);
  const quantity = Number(req.body.quantity);
  if (!productId || !Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QTY) {
    return res.status(400).json({ error: `quantity must be a whole number from 0 to ${MAX_QTY}` });
  }
  return respond(res, req.user.id, await setQuantity(req.user.id, productId, quantity));
}

async function removeItem(req, res) {
  const productId = toId(req.params.productId);
  if (!productId) return res.status(400).json({ error: 'Invalid product id' });
  return respond(res, req.user.id, await setQuantity(req.user.id, productId, 0));
}

module.exports = { getCart, addItem, updateItem, removeItem };

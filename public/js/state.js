// ---- Data loaded from the backend at startup (see app.js) ----
let PRODUCTS = [];
let CATEGORIES = [];   // flat: { id, parentId, name }
let BRANDS = [];       // { id, name, logoUrl }
let CONFIG = { shippingFee: 60, store: { governorate: 'Alexandria', city: 'Elibrahymia', street: '158 Elhourya St. (store pickup)', phone: '16688' } };

// Pages register code here that must run after they are rendered (e.g. load reviews).
const PAGE_HOOKS = {};

function loadJSON(key, fallback) {
  try { return JSON.parse(storageGet(key)) ?? fallback; } catch { return fallback; }
}

const state = {
  currentPage: 'home',
  selectedProductId: null,
  selectedCategory: 'All',   // category id, or 'All'
  selectedBrand: 'All',      // brand id, or 'All'
  searchQuery: '',
  priceMin: '',
  priceMax: '',
  sortBy: 'newest',
  sortRank: null,            // Map(productId -> position) from the server's binary search tree, for price/rating sorts
  cart: [],                  // [{ productId, qty }] — guests: saved in the browser; logged in: mirrors the server cart
  wishlist: loadJSON('mt_wishlist', []),   // product ids, saved in the browser only
  shippingMethod: 'delivery',
  shippingInfo: { phone: '', governorate: '', city: '', street: '' },
  paymentMethod: 'cash_on_delivery',
  user: null,
  pendingEmail: '',
  afterLogin: null
};

// ---- Helpers ----
function formatEGP(amount) {
  return `EGP ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function findProduct(id) { return PRODUCTS.find(p => p.id === Number(id)); }

// All ids of a category plus its sub-categories.
function categoryWithDescendants(id) {
  const ids = [Number(id)];
  CATEGORIES.filter(c => c.parentId === Number(id)).forEach(c => ids.push(...categoryWithDescendants(c.id)));
  return ids;
}

function categoryName(id) { return CATEGORIES.find(c => c.id === Number(id))?.name || ''; }
function brandName(id) { return BRANDS.find(b => b.id === Number(id))?.name || ''; }

function productCountInCategory(id) {
  const ids = categoryWithDescendants(id);
  return PRODUCTS.filter(p => ids.includes(p.categoryId)).length;
}

function getCartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const prod = findProduct(item.productId);
    return sum + (prod ? prod.price * item.qty : 0);
  }, 0);
}

function getShippingFee() {
  return state.shippingMethod === 'pickup' ? 0 : CONFIG.shippingFee;
}

function syncHeaderCounters() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const badgeEl = document.getElementById('header-cart-badge');
  const totalEl = document.getElementById('header-cart-total');
  const wishEl = document.getElementById('header-wishlist-badge');
  const userDot = document.getElementById('user-logged-dot');

  if (badgeEl) badgeEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = formatEGP(getCartSubtotal());
  if (wishEl) wishEl.textContent = state.wishlist.length;
  if (userDot) userDot.classList.toggle('hidden', !state.user);
  const adminNav = document.getElementById('nav-admin');
  if (adminNav) adminNav.style.display = state.user && state.user.role === 'admin' ? '' : 'none';
}

// ---- Cart ----
// Guests: the cart lives in the browser. Logged in: the cart lives on the server (carts / cart_items tables).
function saveGuestCart() { storageSet('mt_cart', state.user ? null : JSON.stringify(state.cart)); }

function setCartFromServer(items) {
  state.cart = items.map(i => ({ productId: i.productId, qty: i.quantity }));
}

async function loadServerCart() {
  const { items } = await API.fetchCart();
  setCartFromServer(items);
}

// Called right after login: moves what the guest put in the cart into their account cart.
async function mergeGuestCart() {
  const guestItems = loadJSON('mt_cart', []);
  storageSet('mt_cart', null);
  for (const item of guestItems) {
    try { await API.addToCart(item.productId, item.qty); } catch { /* item sold out or removed: skip it */ }
  }
  await loadServerCart();
}

async function addToCart(productId, qty = 1) {
  const prod = findProduct(productId);
  if (!prod) return;
  if (prod.stock <= 0) return showToast('This item is out of stock', 'blue');

  try {
    if (state.user) {
      setCartFromServer((await API.addToCart(prod.id, qty)).items);
    } else {
      const existing = state.cart.find(i => i.productId === prod.id);
      const newQty = (existing ? existing.qty : 0) + qty;
      if (newQty > prod.stock) return showToast(`Only ${prod.stock} in stock`, 'blue');
      if (existing) existing.qty = newQty; else state.cart.push({ productId: prod.id, qty });
      saveGuestCart();
    }
  } catch (err) {
    return showToast(err.message, 'blue');
  }
  syncHeaderCounters();
  showToast(`Added "${prod.sku || prod.name}" to cart`, 'success');
}

async function setCartQty(productId, qty) {
  const prod = findProduct(productId);
  try {
    if (state.user) {
      setCartFromServer((await API.setCartQty(productId, qty)).items);
    } else {
      if (prod && qty > prod.stock) return showToast(`Only ${prod.stock} in stock`, 'blue');
      state.cart = qty <= 0
        ? state.cart.filter(i => i.productId !== Number(productId))
        : state.cart.map(i => i.productId === Number(productId) ? { ...i, qty } : i);
      saveGuestCart();
    }
  } catch (err) {
    return showToast(err.message, 'blue');
  }
  syncHeaderCounters();
  renderCurrentPage();
}

function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.productId === Number(productId));
  if (item) setCartQty(productId, item.qty + delta);
}

function removeFromCart(productId) {
  setCartQty(productId, 0);
  showToast('Item removed from cart', 'blue');
}

// ---- Wishlist (browser only: the database has no wishlist table) ----
function toggleWishlist(productId) {
  const id = Number(productId);
  const prod = findProduct(id);
  const idx = state.wishlist.indexOf(id);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast(`Removed ${prod ? prod.sku : 'item'} from wishlist`, 'blue');
  } else {
    state.wishlist.push(id);
    showToast(`Saved ${prod ? prod.sku : 'item'} to wishlist`, 'success');
  }
  storageSet('mt_wishlist', JSON.stringify(state.wishlist));
  syncHeaderCounters();
  renderCurrentPage();
}

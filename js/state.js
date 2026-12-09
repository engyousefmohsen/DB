const state = {
  currentPage: 'home',
  selectedProductId: 'wylie-wl200',
  selectedCategory: 'All',
  selectedBrand: 'All',
  searchQuery: '',
  onlySale: false,
  priceMin: '',
  priceMax: '',
  sortBy: 'newest',
  cart: [
    { productId: 'wylie-wl200', qty: 1 },
    { productId: 'esp32-c', qty: 2 }
  ],
  wishlist: ['wylie-wl200', 'rpi4-8gb', 'unit-ut803'],
  couponCode: '',
  couponDiscountRate: 0,
  shippingMethod: 'delivery',
  shippingInfo: {
    name: '',
    phone: '',
    email: '',
    address: ''
  },
  paymentMethod: 'cod',
  user: null,
  pendingEmail: ''
};

function formatEGP(amount) {
  return `EGP ${Number(amount || 0).toFixed(2)}`;
}

function getCartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const prod = PRODUCTS.find(p => p.id === item.productId);
    return sum + (prod ? prod.price * item.qty : 0);
  }, 0);
}

function syncHeaderCounters() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = getCartSubtotal();
  const discount = subtotal * state.couponDiscountRate;
  const netTotal = Math.max(0, subtotal - discount);

  const badgeEl = document.getElementById('header-cart-badge');
  const totalEl = document.getElementById('header-cart-total');
  const wishEl = document.getElementById('header-wishlist-badge');
  const userDot = document.getElementById('user-logged-dot');

  if (badgeEl) badgeEl.textContent = totalQty;
  if (totalEl) totalEl.textContent = formatEGP(netTotal);
  if (wishEl) wishEl.textContent = state.wishlist.length;
  if (userDot) userDot.classList.toggle('hidden', !state.user);
}

function addToCart(productId, qty = 1) {
  const prod = PRODUCTS.find(p => p.id === productId);
  if (!prod) return;

  const existing = state.cart.find(i => i.productId === productId);
  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({ productId, qty });
  }
  syncHeaderCounters();
  showToast(`Added "${prod.sku}" to cart`, 'success');
}

function updateCartQty(productId, delta) {
  const item = state.cart.find(i => i.productId === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    state.cart = state.cart.filter(i => i.productId !== productId);
  }
  syncHeaderCounters();
  renderCurrentPage();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter(i => i.productId !== productId);
  syncHeaderCounters();
  renderCurrentPage();
  showToast('Item removed from cart', 'blue');
}

async function applyCouponCode() {
  const input = document.getElementById('coupon-input');
  if (!input) return;
  const code = input.value.trim().toUpperCase();
  state.couponCode = code;

  if (!code) {
    state.couponDiscountRate = 0;
    showToast('Coupon cleared', 'info');
    syncHeaderCounters();
    renderCurrentPage();
    return;
  }

  const res = await API.validateCoupon(code);
  if (res.valid) {
    state.couponDiscountRate = res.discountRate;
    showToast(`Coupon applied: ${Math.round(res.discountRate * 100)}% discount unlocked!`, 'success');
  } else {
    state.couponDiscountRate = 0;
    showToast('Invalid code. Try MAKER10 for 10% off.', 'blue');
  }
  syncHeaderCounters();
  renderCurrentPage();
}

function toggleWishlist(productId) {
  const prod = PRODUCTS.find(p => p.id === productId);
  const idx = state.wishlist.indexOf(productId);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast(`Removed ${prod ? prod.sku : 'item'} from wishlist`, 'blue');
  } else {
    state.wishlist.push(productId);
    showToast(`Saved ${prod ? prod.sku : 'item'} to wishlist`, 'success');
  }
  syncHeaderCounters();
  renderCurrentPage();
}

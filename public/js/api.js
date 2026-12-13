// All communication with the backend (/api/*). The browser never talks to Supabase directly.
function storageGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function storageSet(key, value) { try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* storage blocked */ } }

const API = {
  token: storageGet('mt_token'),

  setToken(token) {
    this.token = token;
    storageSet('mt_token', token);
  },

  async request(path, { method = 'GET', body } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.token) headers['Authorization'] = `Bearer ${this.token}`;

    let res;
    try {
      res = await fetch(`/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    }
    const data = await res.json().catch(() => ({}));

    if (res.status === 401 && this.token) handleSessionExpired();
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.data = data;   // extra fields, e.g. needsVerification
      throw err;
    }
    return data;
  },

  // Catalogue
  fetchProducts: () => API.request('/products').then(d => d.products),
  fetchProduct: (id) => API.request(`/products/${id}`).then(d => d.product),
  fetchCategories: () => API.request('/categories').then(d => d.categories),
  fetchBrands: () => API.request('/brands').then(d => d.brands),
  fetchConfig: () => API.request('/config'),
  fetchReviews: (id) => API.request(`/products/${id}/reviews`).then(d => d.reviews),
  canReview: (id) => API.request(`/products/${id}/review-eligibility`).then(d => d.canReview),
  saveReview: (id, rating, comment) => API.request(`/products/${id}/reviews`, { method: 'POST', body: { rating, comment } }),

  // Recommendations (binary search tree / hash maps on the server)
  fetchSorted: (by, order) => API.request(`/recommendations/sorted?by=${by}&order=${order}`).then(d => d.ids),
  fetchSimilar: (id) => API.request(`/products/${id}/similar?limit=4`).then(d => d.products),
  fetchForYou: () => API.request('/recommendations/for-you?limit=4'),
  fetchSearchHistory: () => API.request('/search-history').then(d => d.history),
  recordSearch: (query) => API.request('/search-history', { method: 'POST', body: { query } }),
  clearSearchHistory: () => API.request('/search-history', { method: 'DELETE' }),

  // Auth
  login: (email, password) => API.request('/auth/login', { method: 'POST', body: { email, password } }),
  signup: (name, phone, email, password) => API.request('/auth/signup', { method: 'POST', body: { name, phone, email, password } }),
  verify: (email, code) => API.request('/auth/verify', { method: 'POST', body: { email, code } }),
  resendCode: (email) => API.request('/auth/resend', { method: 'POST', body: { email } }),
  forgotPassword: (email) => API.request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (email, code, password) => API.request('/auth/reset-password', { method: 'POST', body: { email, code, password } }),
  me: () => API.request('/auth/me').then(d => d.user),

  // Cart (server-side, logged-in users)
  fetchCart: () => API.request('/cart'),
  addToCart: (productId, quantity) => API.request('/cart/items', { method: 'POST', body: { productId, quantity } }),
  setCartQty: (productId, quantity) => API.request(`/cart/items/${productId}`, { method: 'PATCH', body: { quantity } }),

  // Admin: upload a product/brand picture. The file itself is the request body. Returns its public URL.
  async upload(file) {
    let res;
    try {
      res = await fetch('/api/admin/upload', { method: 'POST', headers: { 'Content-Type': file.type, Authorization: `Bearer ${API.token}` }, body: file });
    } catch {
      throw new Error('Cannot reach the server.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
    return data.url;
  },

  // Orders & contact
  checkout: (payload) => API.request('/orders/checkout', { method: 'POST', body: payload }).then(d => d.order),
  fetchOrders: () => API.request('/orders').then(d => d.orders),
  sendContact: (payload) => API.request('/contact', { method: 'POST', body: payload })
};

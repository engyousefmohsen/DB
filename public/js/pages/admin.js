// Admin page. Only shown to users whose role is "admin"; every request below is checked again on the
// server (/api/admin/* requires an admin), so hiding the page here is a convenience, not the security.

const ADMIN_TABS = [
  ['dashboard', 'Dashboard', 'layout-dashboard'], ['products', 'Products', 'package'], ['categories', 'Categories', 'folder-tree'],
  ['brands', 'Brands', 'tag'], ['orders', 'Orders', 'receipt'], ['requests', 'Messages', 'mail'], ['users', 'Users', 'users']
];
const ORDER_STATUS_LIST = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
const LOW_STOCK = 5;

const admin = {
  tab: 'dashboard',
  stats: null, products: [], orders: [], requests: [], users: [],
  productFilter: 'all', productSearch: '', orderFilter: 'all'
};

const A_CARD = 'bg-[#12151E] border border-[#1E2536] rounded-2xl';
const A_INPUT = 'bg-[#090A0F] text-white border border-[#1E2536] rounded-lg px-3 py-2 text-sm focus:border-[#FF1E27] focus:outline-none';
const A_BTN = 'btn-tactile text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer';
const A_BTN_PRIMARY = `${A_BTN} bg-[#FF1E27] hover:bg-[#D90B14] text-white`;
const A_BTN_GHOST = `${A_BTN} bg-[#090A0F] hover:bg-[#1E2536] text-slate-200 border border-[#1E2536]`;
const A_BTN_DANGER = `${A_BTN} bg-[#2D1216] hover:bg-[#FF1E27] text-[#FF1E27] hover:text-white border border-[#FF1E27]/40`;

const adm = (path, method = 'GET', body) => API.request(`/admin${path}`, { method, body });
const fmtDate = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// ------------------------------------------------------------------ shell
function isAdmin() { return !!state.user && state.user.role === 'admin'; }

function renderAdminPage() {
  if (!isAdmin()) {
    return `<div class="max-w-xl mx-auto px-4 py-20 text-center text-slate-400">This page is for shop admins only.
      <button onclick="navigateTo('home')" class="text-[#1E90FF] font-bold hover:underline cursor-pointer">Back to the shop</button></div>`;
  }
  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-8">
      <div class="mb-6">
        <span class="bg-[#10243E] text-[#1E90FF] border border-[#1E90FF]/30 text-xs font-bold px-3 py-1 rounded-full">Admin</span>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white mt-2">Shop management</h1>
      </div>
      <div class="flex flex-wrap gap-2 mb-6">
        ${ADMIN_TABS.map(([id, label, icon]) => `
          <button onclick="setAdminTab('${id}')" class="px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 cursor-pointer transition ${admin.tab === id ? 'bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40' : 'bg-[#12151E] text-slate-300 border border-[#1E2536] hover:text-white'}">
            <i data-lucide="${icon}" class="w-4 h-4"></i>${label}
          </button>`).join('')}
      </div>
      <div id="admin-body"><p class="text-sm text-slate-400">Loading…</p></div>
    </div>`;
}

function setAdminTab(tab) { admin.tab = tab; renderCurrentPage(); }

async function loadAdminTab() {
  if (!isAdmin()) return;
  const body = document.getElementById('admin-body');
  if (!body) return;
  try {
    switch (admin.tab) {
      case 'dashboard': admin.stats = await adm('/stats'); break;
      case 'products': case 'categories': case 'brands': admin.products = (await adm('/products')).products; break;
      case 'orders': admin.orders = (await adm(`/orders${admin.orderFilter !== 'all' ? `?status=${admin.orderFilter}` : ''}`)).orders; break;
      case 'requests': admin.requests = (await adm('/special-requests')).requests; break;
      case 'users': admin.users = (await adm('/users')).users; break;
    }
  } catch (err) {
    if (document.getElementById('admin-body')) document.getElementById('admin-body').innerHTML = `<p class="text-sm text-[#FF1E27]">${esc(err.message)}</p>`;
    return;
  }
  renderAdminBody();
}

function renderAdminBody() {
  const body = document.getElementById('admin-body');
  if (!body) return;
  const renderers = {
    dashboard: adminDashboardHtml, products: adminProductsHtml, categories: adminCategoriesHtml, brands: adminBrandsHtml,
    orders: adminOrdersHtml, requests: adminRequestsHtml, users: adminUsersHtml
  };
  body.innerHTML = renderers[admin.tab]();
  refreshPageEffects();
}
PAGE_HOOKS['admin'] = loadAdminTab;

// After any change: refresh what the shop shows to customers, then this tab.
async function adminChanged() {
  try { await loadCatalog(); } catch { /* the admin tab still reloads below */ }
  await loadAdminTab();
}

// Run an admin call, show success/error as a toast. Returns the result, or null on error.
async function adminAction(fn, successMessage) {
  try {
    const result = await fn();
    if (successMessage) showToast(successMessage, 'success');
    return result ?? true;
  } catch (err) {
    showToast(err.message, 'blue');
    return null;
  }
}

// ------------------------------------------------------------------ small UI helpers
function openModal(title, bodyHtml) {
  closeModal();
  const root = document.createElement('div');
  root.id = 'modal-root';
  root.className = 'fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/70 p-4';
  root.innerHTML = `
    <div class="w-full max-w-lg bg-[#12151E] border border-[#1E2536] rounded-2xl shadow-2xl my-8">
      <div class="flex items-center justify-between px-5 py-4 border-b border-[#1E2536]">
        <h2 class="font-display font-extrabold text-lg text-white">${esc(title)}</h2>
        <button onclick="closeModal()" class="text-slate-400 hover:text-white text-xl leading-none cursor-pointer" aria-label="Close">✕</button>
      </div>
      <div class="p-5">${bodyHtml}</div>
    </div>`;
  root.addEventListener('mousedown', (e) => { if (e.target === root) closeModal(); });
  document.body.appendChild(root);
  refreshPageEffects();
}
function closeModal() { const m = document.getElementById('modal-root'); if (m) m.remove(); }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

function field(label, inputHtml, hint = '') {
  return `<label class="block"><span class="block text-xs font-bold text-slate-200 mb-1">${label}</span>${inputHtml}${hint ? `<span class="block text-[11px] text-slate-500 mt-1">${hint}</span>` : ''}</label>`;
}

function statCard(label, value, sub = '', tone = 'text-white') {
  return `<div class="${A_CARD} p-4"><p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">${label}</p>
    <p class="font-mono font-extrabold text-2xl ${tone} mt-1">${value}</p>${sub ? `<p class="text-xs text-slate-500 mt-0.5">${sub}</p>` : ''}</div>`;
}

function adminTable(headers, rows, emptyText) {
  if (!rows.length) return `<div class="${A_CARD} p-8 text-center text-sm text-slate-400">${emptyText}</div>`;
  return `<div class="${A_CARD} overflow-x-auto"><table class="w-full text-sm text-left">
    <thead><tr class="text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#1E2536]">${headers.map(h => `<th class="px-3 py-3 font-bold whitespace-nowrap">${h}</th>`).join('')}</tr></thead>
    <tbody class="divide-y divide-[#1E2536]">${rows.join('')}</tbody></table></div>`;
}

// <option>s for a category dropdown, children indented under their parent.
function categoryOptions(selectedId, { none = 'No category', excludeId = null } = {}) {
  const skip = excludeId ? new Set(categoryWithDescendants(excludeId)) : new Set();
  const out = [`<option value="">${esc(none)}</option>`];
  const walk = (parentId, depth) => CATEGORIES.filter(c => c.parentId === parentId).forEach(c => {
    if (!skip.has(c.id)) out.push(`<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${'— '.repeat(depth)}${esc(c.name)}</option>`);
    walk(c.id, depth + 1);
  });
  walk(null, 0);
  return out.join('');
}
function brandOptions(selectedId) {
  return `<option value="">No brand</option>` + BRANDS.map(b => `<option value="${b.id}" ${b.id === selectedId ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
}

function thumb(url, name) {
  return url
    ? `<img src="${esc(url)}" alt="${esc(name)}" class="w-10 h-10 rounded-lg object-contain bg-[#090A0F] border border-[#1E2536]">`
    : `<div class="w-10 h-10 rounded-lg bg-[#090A0F] border border-[#1E2536] flex items-center justify-center text-slate-600"><i data-lucide="image" class="w-4 h-4"></i></div>`;
}

// Image field: a URL box plus an upload button that fills the URL box.
function imageField(prefix, url) {
  return `
    <div class="space-y-2">
      <span class="block text-xs font-bold text-slate-200">Image</span>
      <div class="flex items-center gap-3">
        <div id="${prefix}-preview">${thumb(url, 'preview')}</div>
        <input id="${prefix}-image" type="url" value="${esc(url || '')}" placeholder="https://… (or upload a file)" oninput="document.getElementById('${prefix}-preview').innerHTML = thumb(this.value, 'preview'); refreshPageEffects();" class="${A_INPUT} flex-1 min-w-0">
      </div>
      <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onchange="adminUploadImage(this, '${prefix}')" class="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E2536] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white file:cursor-pointer">
      <p id="${prefix}-upload-note" class="text-[11px] text-slate-500">JPG, PNG, WEBP or GIF, up to 5 MB.</p>
    </div>`;
}

async function adminUploadImage(input, prefix) {
  const file = input.files[0];
  if (!file) return;
  const note = document.getElementById(`${prefix}-upload-note`);
  if (file.size > 5 * 1024 * 1024) { note.textContent = 'That file is bigger than 5 MB.'; return; }
  note.textContent = 'Uploading…';
  try {
    const url = await API.upload(file);
    document.getElementById(`${prefix}-image`).value = url;
    document.getElementById(`${prefix}-preview`).innerHTML = thumb(url, 'preview');
    refreshPageEffects();
    note.textContent = 'Uploaded.';
  } catch (err) {
    note.textContent = err.message;
  }
}

// ------------------------------------------------------------------ dashboard
function adminDashboardHtml() {
  const s = admin.stats;
  const o = s.ordersByStatus;
  return `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      ${statCard('Revenue (not cancelled)', formatEGP(s.revenue), `${formatEGP(s.revenueToday)} today`, 'text-emerald-400')}
      ${statCard('Orders', s.orders, `${o.pending} pending · ${o.shipped} shipped`)}
      ${statCard('Products', s.activeProducts, `${s.products - s.activeProducts} hidden · ${s.outOfStock} out of stock`)}
      ${statCard('Customers', s.users, `${s.newRequests} new message${s.newRequests === 1 ? '' : 's'}`)}
    </div>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div>
        <h2 class="font-display font-extrabold text-lg text-white mb-3">Low stock (${LOW_STOCK} or fewer)</h2>
        ${adminTable(['Product', 'Stock', ''], s.lowStock.map(p => `
          <tr><td class="px-3 py-2.5"><span class="text-white">${esc(p.name)}</span><span class="block font-mono text-[11px] text-slate-500">${esc(p.sku || '')}</span></td>
          <td class="px-3 py-2.5 font-mono font-bold ${p.stock === 0 ? 'text-[#FF1E27]' : 'text-amber-400'}">${p.stock}</td>
          <td class="px-3 py-2.5 text-right"><button onclick="adminEditStock(${p.id})" class="${A_BTN_GHOST}">Restock</button></td></tr>`), 'Nothing is running low.')}
      </div>
      <div>
        <h2 class="font-display font-extrabold text-lg text-white mb-3">Latest orders</h2>
        ${adminTable(['#', 'Customer', 'Total', 'Status'], s.recentOrders.map(ord => `
          <tr class="cursor-pointer hover:bg-[#090A0F]" onclick="setAdminTab('orders')"><td class="px-3 py-2.5 font-mono">#${ord.id}</td>
          <td class="px-3 py-2.5 text-white">${esc(ord.customer?.name || '—')}</td>
          <td class="px-3 py-2.5 font-mono">${formatEGP(ord.total)}</td>
          <td class="px-3 py-2.5">${statusBadge(ord.status)}</td></tr>`), 'No orders yet.')}
      </div>
    </div>`;
}

// "Restock" shortcut on the dashboard: open the products tab filtered to that product.
function adminEditStock(productId) {
  const p = admin.stats.lowStock.find(x => x.id === productId);
  admin.productSearch = p ? (p.sku || p.name) : ''; admin.productFilter = 'all';
  setAdminTab('products');
}

function statusBadge(status) {
  const tone = { pending: 'bg-amber-950 text-amber-400', paid: 'bg-[#10243E] text-[#1E90FF]', shipped: 'bg-indigo-950 text-indigo-300', delivered: 'bg-emerald-950 text-emerald-400', cancelled: 'bg-[#2D1216] text-[#FF1E27]' }[status] || 'bg-slate-800 text-slate-300';
  return `<span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${tone}">${esc(status)}</span>`;
}

// ------------------------------------------------------------------ products
function filteredAdminProducts() {
  const q = admin.productSearch.toLowerCase();
  return admin.products.filter(p => {
    if (q && ![p.name, p.sku, p.category, p.brand].some(v => (v || '').toLowerCase().includes(q))) return false;
    switch (admin.productFilter) {
      case 'active': return p.isActive;
      case 'hidden': return !p.isActive;
      case 'low': return p.isActive && p.stock <= LOW_STOCK;
      case 'nocat': return p.categoryId === null || p.brandId === null;
      default: return true;
    }
  });
}

function adminProductsHtml() {
  return `
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <input id="admin-product-search" type="search" value="${esc(admin.productSearch)}" placeholder="Search name, SKU, category, brand…" oninput="admin.productSearch=this.value; renderAdminProductRows()" class="${A_INPUT} flex-1 min-w-[200px]">
      <select onchange="admin.productFilter=this.value; renderAdminProductRows()" class="${A_INPUT}">
        ${[['all', 'All products'], ['active', 'Visible in shop'], ['hidden', 'Hidden'], ['low', 'Low / out of stock'], ['nocat', 'Missing category or brand']]
          .map(([v, l]) => `<option value="${v}" ${admin.productFilter === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <button onclick="openProductForm()" class="${A_BTN_PRIMARY} py-2.5">+ Add product</button>
    </div>
    <div id="admin-products-table">${adminProductRowsHtml()}</div>`;
}

function renderAdminProductRows() {
  const el = document.getElementById('admin-products-table');
  if (el) { el.innerHTML = adminProductRowsHtml(); refreshPageEffects(); }
}

function adminProductRowsHtml() {
  const list = filteredAdminProducts();
  return `<p class="text-xs text-slate-400 mb-2">${list.length} of ${admin.products.length} products</p>` + adminTable(
    ['', 'Product', 'Category', 'Brand', 'Price (EGP)', 'Stock', 'Status', ''],
    list.map(p => `
      <tr class="${p.isActive ? '' : 'opacity-60'}">
        <td class="px-3 py-2">${thumb(p.imageUrl, p.name)}</td>
        <td class="px-3 py-2 min-w-[180px]"><span class="text-white font-semibold">${esc(p.name)}</span><span class="block font-mono text-[11px] text-slate-500">${esc(p.sku || 'no SKU')}</span></td>
        <td class="px-3 py-2"><select onchange="adminQuickUpdate(${p.id}, 'category_id', this.value)" class="${A_INPUT} max-w-[170px]">${categoryOptions(p.categoryId)}</select></td>
        <td class="px-3 py-2"><select onchange="adminQuickUpdate(${p.id}, 'brand_id', this.value)" class="${A_INPUT} max-w-[140px]">${brandOptions(p.brandId)}</select></td>
        <td class="px-3 py-2"><input type="number" min="0" step="0.01" value="${p.price}" onchange="adminQuickUpdate(${p.id}, 'price', this.value)" class="${A_INPUT} w-28 font-mono"></td>
        <td class="px-3 py-2"><input type="number" min="0" step="1" value="${p.stock}" onchange="adminQuickUpdate(${p.id}, 'stock_qty', this.value)" class="${A_INPUT} w-20 font-mono ${p.stock <= LOW_STOCK ? 'border-amber-500/60' : ''}"></td>
        <td class="px-3 py-2">${p.isActive ? '<span class="text-[11px] font-bold text-emerald-400">Visible</span>' : '<span class="text-[11px] font-bold text-slate-400">Hidden</span>'}</td>
        <td class="px-3 py-2 whitespace-nowrap text-right">
          <button onclick="openProductForm(${p.id})" class="${A_BTN_GHOST}">Edit</button>
          <button onclick="adminQuickUpdate(${p.id}, 'is_active', ${!p.isActive})" class="${p.isActive ? A_BTN_DANGER : A_BTN_GHOST}">${p.isActive ? 'Hide' : 'Show'}</button>
        </td>
      </tr>`),
    'No products match.');
}

// Change one field of one product straight from the table (category, brand, price, stock, visibility).
async function adminQuickUpdate(id, field, value) {
  const result = await adminAction(() => adm(`/products/${id}`, 'PUT', { [field]: value }), 'Saved');
  if (result) {
    admin.products = admin.products.map(p => p.id === id ? result.product : p);
    loadCatalog().catch(() => {});      // keep the customer-facing shop in sync
  }
  renderAdminProductRows();             // on error this puts the old value back
}

function openProductForm(id) {
  const p = id ? admin.products.find(x => x.id === id) : null;
  openModal(p ? 'Edit product' : 'Add product', `
    <form onsubmit="submitProductForm(event, ${id || 'null'})" class="space-y-3.5">
      ${field('Name (English) *', `<input id="pf-name" required maxlength="200" value="${esc(p?.name || '')}" class="${A_INPUT} w-full">`)}
      ${field('Name (Arabic)', `<input id="pf-name-ar" maxlength="200" dir="rtl" value="${esc(p?.nameAr || '')}" class="${A_INPUT} w-full">`)}
      <div class="grid grid-cols-2 gap-3">
        ${field('Price (EGP) *', `<input id="pf-price" type="number" min="0" step="0.01" required value="${p ? p.price : ''}" class="${A_INPUT} w-full font-mono">`)}
        ${field('Stock *', `<input id="pf-stock" type="number" min="0" step="1" required value="${p ? p.stock : 0}" class="${A_INPUT} w-full font-mono">`)}
      </div>
      ${field('SKU / part number', `<input id="pf-sku" maxlength="60" value="${esc(p?.sku || '')}" class="${A_INPUT} w-full font-mono">`, 'Must be unique. Leave empty if none.')}
      <div class="grid grid-cols-2 gap-3">
        ${field('Category', `<select id="pf-category" class="${A_INPUT} w-full">${categoryOptions(p?.categoryId)}</select>`)}
        ${field('Brand', `<select id="pf-brand" class="${A_INPUT} w-full">${brandOptions(p?.brandId)}</select>`)}
      </div>
      ${field('Description', `<textarea id="pf-desc" rows="4" maxlength="4000" class="${A_INPUT} w-full">${esc(p?.description || '')}</textarea>`)}
      ${imageField('pf', p?.imageUrl)}
      <label class="flex items-center gap-2 text-sm text-slate-200 cursor-pointer"><input id="pf-active" type="checkbox" ${!p || p.isActive ? 'checked' : ''} class="accent-[#FF1E27] w-4 h-4"> Visible in the shop</label>
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="${A_BTN_GHOST} py-2.5 px-4">Cancel</button>
        <button type="submit" class="${A_BTN_PRIMARY} py-2.5 px-5">${p ? 'Save changes' : 'Add product'}</button>
      </div>
    </form>`);
}

async function submitProductForm(e, id) {
  e.preventDefault();
  const v = (x) => document.getElementById(x).value;
  const body = {
    name_en: v('pf-name'), name_ar: v('pf-name-ar'), price: v('pf-price'), stock_qty: v('pf-stock'), sku: v('pf-sku'),
    category_id: v('pf-category'), brand_id: v('pf-brand'), description: v('pf-desc'), image_url: v('pf-image'),
    is_active: document.getElementById('pf-active').checked
  };
  const result = await adminAction(() => id ? adm(`/products/${id}`, 'PUT', body) : adm('/products', 'POST', body), id ? 'Product saved' : 'Product added');
  if (result) { closeModal(); await adminChanged(); }
}

// ------------------------------------------------------------------ categories
function adminCategoriesHtml() {
  const count = (id) => admin.products.filter(p => p.categoryId === id).length;
  const rows = [];
  const walk = (parentId, depth) => CATEGORIES.filter(c => c.parentId === parentId).forEach(c => {
    rows.push(`
      <tr>
        <td class="px-3 py-2.5 text-white" style="padding-left:${0.75 + depth * 1.4}rem">${depth ? '↳ ' : ''}<span class="font-semibold">${esc(c.name)}</span></td>
        <td class="px-3 py-2.5 text-slate-300" dir="rtl">${esc(c.nameAr || '')}</td>
        <td class="px-3 py-2.5 font-mono">${count(c.id)}</td>
        <td class="px-3 py-2.5 whitespace-nowrap text-right">
          <button onclick="openCategoryForm(${c.id})" class="${A_BTN_GHOST}">Edit</button>
          <button onclick="deleteCategory(${c.id})" class="${A_BTN_DANGER}">Delete</button>
        </td>
      </tr>`);
    walk(c.id, depth + 1);
  });
  walk(null, 0);
  return `
    <div class="flex items-center justify-between mb-4"><p class="text-xs text-slate-400">${CATEGORIES.length} categories. Subcategories are shown under their parent.</p>
      <button onclick="openCategoryForm()" class="${A_BTN_PRIMARY} py-2.5">+ Add category</button></div>
    ${adminTable(['Name', 'Arabic name', 'Products', ''], rows, 'No categories yet.')}`;
}

function openCategoryForm(id) {
  const c = id ? CATEGORIES.find(x => x.id === id) : null;
  openModal(c ? 'Edit category' : 'Add category', `
    <form onsubmit="submitCategoryForm(event, ${id || 'null'})" class="space-y-3.5">
      ${field('Name (English) *', `<input id="cf-name" required maxlength="150" value="${esc(c?.name || '')}" class="${A_INPUT} w-full">`)}
      ${field('Name (Arabic)', `<input id="cf-name-ar" maxlength="150" dir="rtl" value="${esc(c?.nameAr || '')}" class="${A_INPUT} w-full">`)}
      ${field('Parent category', `<select id="cf-parent" class="${A_INPUT} w-full">${categoryOptions(c?.parentId, { none: 'None (top level)', excludeId: id })}</select>`, 'Pick one to make this a subcategory.')}
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="${A_BTN_GHOST} py-2.5 px-4">Cancel</button>
        <button type="submit" class="${A_BTN_PRIMARY} py-2.5 px-5">${c ? 'Save changes' : 'Add category'}</button>
      </div>
    </form>`);
}

async function submitCategoryForm(e, id) {
  e.preventDefault();
  const body = { name_en: document.getElementById('cf-name').value, name_ar: document.getElementById('cf-name-ar').value, parent_id: document.getElementById('cf-parent').value };
  const result = await adminAction(() => id ? adm(`/categories/${id}`, 'PUT', body) : adm('/categories', 'POST', body), id ? 'Category saved' : 'Category added');
  if (result) { closeModal(); await adminChanged(); }
}

async function deleteCategory(id) {
  const c = CATEGORIES.find(x => x.id === id);
  if (!confirm(`Delete the category "${c.name}"?`)) return;
  if (await adminAction(() => adm(`/categories/${id}`, 'DELETE'), 'Category deleted')) await adminChanged();
}

// ------------------------------------------------------------------ brands
function adminBrandsHtml() {
  const count = (id) => admin.products.filter(p => p.brandId === id).length;
  return `
    <div class="flex items-center justify-between mb-4"><p class="text-xs text-slate-400">${BRANDS.length} brands</p>
      <button onclick="openBrandForm()" class="${A_BTN_PRIMARY} py-2.5">+ Add brand</button></div>
    ${adminTable(['', 'Brand', 'Products', ''], BRANDS.map(b => `
      <tr><td class="px-3 py-2">${thumb(b.logoUrl, b.name)}</td>
        <td class="px-3 py-2.5 text-white font-semibold">${esc(b.name)}</td>
        <td class="px-3 py-2.5 font-mono">${count(b.id)}</td>
        <td class="px-3 py-2.5 whitespace-nowrap text-right">
          <button onclick="openBrandForm(${b.id})" class="${A_BTN_GHOST}">Edit</button>
          <button onclick="deleteBrand(${b.id})" class="${A_BTN_DANGER}">Delete</button>
        </td></tr>`), 'No brands yet.')}`;
}

function openBrandForm(id) {
  const b = id ? BRANDS.find(x => x.id === id) : null;
  openModal(b ? 'Edit brand' : 'Add brand', `
    <form onsubmit="submitBrandForm(event, ${id || 'null'})" class="space-y-3.5">
      ${field('Brand name *', `<input id="bf-name" required maxlength="100" value="${esc(b?.name || '')}" class="${A_INPUT} w-full">`)}
      ${imageField('bf', b?.logoUrl)}
      <div class="flex justify-end gap-2 pt-2">
        <button type="button" onclick="closeModal()" class="${A_BTN_GHOST} py-2.5 px-4">Cancel</button>
        <button type="submit" class="${A_BTN_PRIMARY} py-2.5 px-5">${b ? 'Save changes' : 'Add brand'}</button>
      </div>
    </form>`);
}

async function submitBrandForm(e, id) {
  e.preventDefault();
  const body = { name: document.getElementById('bf-name').value, logo_url: document.getElementById('bf-image').value };
  const result = await adminAction(() => id ? adm(`/brands/${id}`, 'PUT', body) : adm('/brands', 'POST', body), id ? 'Brand saved' : 'Brand added');
  if (result) { closeModal(); await adminChanged(); }
}

async function deleteBrand(id) {
  const b = BRANDS.find(x => x.id === id);
  if (!confirm(`Delete the brand "${b.name}"?`)) return;
  if (await adminAction(() => adm(`/brands/${id}`, 'DELETE'), 'Brand deleted')) await adminChanged();
}

// ------------------------------------------------------------------ orders
function adminOrdersHtml() {
  return `
    <div class="flex flex-wrap gap-2 mb-4">
      ${['all', ...ORDER_STATUS_LIST].map(s => `<button onclick="admin.orderFilter='${s}'; loadAdminTab()" class="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${admin.orderFilter === s ? 'bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40' : 'bg-[#12151E] text-slate-300 border border-[#1E2536]'}">${s === 'all' ? 'All' : s}</button>`).join('')}
    </div>
    ${adminTable(['#', 'Date', 'Customer', 'Total', 'Payment', 'Status', ''], admin.orders.map(o => `
      <tr>
        <td class="px-3 py-2.5 font-mono font-bold text-white">#${o.id}</td>
        <td class="px-3 py-2.5 whitespace-nowrap text-slate-300">${fmtDate(o.createdAt)}</td>
        <td class="px-3 py-2.5"><span class="text-white">${esc(o.customer?.name || '—')}</span><span class="block font-mono text-[11px] text-slate-500">${esc(o.customer?.phone || '')}</span></td>
        <td class="px-3 py-2.5 font-mono whitespace-nowrap">${formatEGP(o.total)}</td>
        <td class="px-3 py-2.5 text-xs text-slate-300">${esc((o.payment?.method || '').replace(/_/g, ' '))}<span class="block text-slate-500">${esc(o.payment?.status || '')}</span></td>
        <td class="px-3 py-2.5">${o.status === 'cancelled' ? statusBadge('cancelled') :
          `<select onchange="adminSetOrderStatus(${o.id}, this.value)" class="${A_INPUT}">${ORDER_STATUS_LIST.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>`}</td>
        <td class="px-3 py-2.5 text-right"><button onclick="openOrderDetails(${o.id})" class="${A_BTN_GHOST}">Details</button></td>
      </tr>`), 'No orders.')}`;
}

async function adminSetOrderStatus(id, status) {
  if (status === 'cancelled' && !confirm('Cancel this order? The items go back into stock and this cannot be undone.')) return loadAdminTab();
  await adminAction(() => adm(`/orders/${id}`, 'PATCH', { status }), `Order #${id} is now ${status}`);
  await adminChanged();     // also reloads stock levels for the shop
}

function openOrderDetails(id) {
  const o = admin.orders.find(x => x.id === id);
  openModal(`Order #${o.id}`, `
    <div class="space-y-4 text-sm">
      <div class="flex items-center justify-between">${statusBadge(o.status)}<span class="text-slate-400 text-xs">${fmtDate(o.createdAt)}</span></div>
      <div><p class="text-xs font-bold text-slate-400 mb-1">Customer</p><p class="text-white">${esc(o.customer?.name || '—')} · <span class="font-mono">${esc(o.customer?.phone || '')}</span></p></div>
      <div><p class="text-xs font-bold text-slate-400 mb-1">Ship to</p><p class="text-slate-200">${o.address ? `${esc(o.address.street)}, ${esc(o.address.city)}, ${esc(o.address.governorate)}<br><span class="font-mono text-xs">${esc(o.address.phone)}</span>` : '—'}</p></div>
      <ul class="divide-y divide-[#1E2536] border border-[#1E2536] rounded-xl">
        ${o.items.map(i => `<li class="flex justify-between gap-3 px-3 py-2"><span class="text-slate-200">${i.quantity} × ${esc(i.name)}</span><span class="font-mono">${formatEGP(i.unitPrice * i.quantity)}</span></li>`).join('')}
        <li class="flex justify-between px-3 py-2 text-slate-400"><span>Shipping</span><span class="font-mono">${formatEGP(o.shippingFee)}</span></li>
        <li class="flex justify-between px-3 py-2 font-bold text-white"><span>Total</span><span class="font-mono text-[#FF1E27]">${formatEGP(o.total)}</span></li>
      </ul>
      <p class="text-xs text-slate-400">Payment: ${esc((o.payment?.method || '').replace(/_/g, ' '))} (${esc(o.payment?.status || '')})</p>
    </div>`);
}

// ------------------------------------------------------------------ messages (contact form)
function adminRequestsHtml() {
  if (!admin.requests.length) return `<div class="${A_CARD} p-8 text-center text-sm text-slate-400">No messages yet.</div>`;
  return `<div class="space-y-3">${admin.requests.map(r => `
    <div class="${A_CARD} p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div><span class="text-white font-bold">${esc(r.name)}</span> <span class="text-xs text-slate-400">· ${esc(r.contact)}</span></div>
        <div class="flex items-center gap-3"><span class="text-xs text-slate-500">${fmtDate(r.created_at)}</span>
          <select onchange="adminSetRequestStatus(${r.request_id}, this.value)" class="${A_INPUT}">
            ${[['new', 'New'], ['in_progress', 'In progress'], ['done', 'Done']].map(([v, l]) => `<option value="${v}" ${v === r.status ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
      </div>
      <p class="text-sm text-slate-300 whitespace-pre-wrap">${esc(r.description)}</p>
    </div>`).join('')}</div>`;
}

async function adminSetRequestStatus(id, status) {
  await adminAction(() => adm(`/special-requests/${id}`, 'PATCH', { status }), 'Saved');
  await loadAdminTab();
}

// ------------------------------------------------------------------ users
function adminUsersHtml() {
  return `<p class="text-xs text-slate-400 mb-2">${admin.users.length} accounts. Making someone an admin gives them full access to this page.</p>` +
    adminTable(['Name', 'Email', 'Phone', 'Joined', 'Role'], admin.users.map(u => `
      <tr>
        <td class="px-3 py-2.5 text-white font-semibold">${esc(u.name || '—')}${u.id === state.user.id ? ' <span class="text-[11px] text-slate-500">(you)</span>' : ''}</td>
        <td class="px-3 py-2.5 text-slate-300">${esc(u.email || '—')}${u.confirmed === false ? ' <span class="text-[11px] text-amber-400">unconfirmed</span>' : ''}</td>
        <td class="px-3 py-2.5 font-mono text-xs">${esc(u.phone || '')}</td>
        <td class="px-3 py-2.5 text-xs text-slate-400 whitespace-nowrap">${fmtDate(u.createdAt)}</td>
        <td class="px-3 py-2.5">${u.id === state.user.id ? statusBadge('admin') :
          `<select onchange="adminSetRole('${u.id}', this.value)" class="${A_INPUT}"><option value="customer" ${u.role === 'customer' ? 'selected' : ''}>customer</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin</option></select>`}</td>
      </tr>`), 'No users.');
}

async function adminSetRole(id, role) {
  if (role === 'admin' && !confirm('Make this person an admin? They will be able to change products, orders and other users.')) return loadAdminTab();
  await adminAction(() => adm(`/users/${id}`, 'PATCH', { role }), 'Role updated');
  await loadAdminTab();
}

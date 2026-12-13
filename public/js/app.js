function navigateTo(page, opts = {}) {
  state.currentPage = page;

  if (page === 'products' && !opts.keepFilters) {
    state.selectedCategory = opts.category ?? 'All';
    state.selectedBrand = opts.brand ?? 'All';
    state.searchQuery = '';
    state.priceMin = '';
    state.priceMax = '';
    state.sortBy = 'newest';
    state.sortRank = null;
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) searchInput.value = '';
  }

  document.querySelectorAll('.nav-pill').forEach(btn => {
    const active = btn.dataset.nav === page;
    btn.className = active
      ? 'nav-pill px-4 py-1.5 rounded-lg text-sm font-bold bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/40 transition cursor-pointer'
      : 'nav-pill px-4 py-1.5 rounded-lg text-sm font-semibold text-slate-300 hover:bg-[#12151E] hover:text-[#8b0000] transition cursor-pointer';
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderCurrentPage();
}

function handleGlobalSearch(e) {
  e.preventDefault();
  const input = document.getElementById('global-search-input');
  state.searchQuery = input ? input.value.trim() : '';
  // Remember what the customer searched for: it feeds "Recommended for you" and search history.
  if (state.searchQuery.length >= 2) addToSearchHistory(state.searchQuery);
  hideSearchHistoryDropdown();
  state.selectedCategory = 'All';
  state.selectedBrand = 'All';
  navigateTo('products', { keepFilters: true });
}

function runHistorySearch(encodedTerm) {
  const term = decodeURIComponent(encodedTerm);
  const input = document.getElementById('global-search-input');
  if (input) input.value = term;
  state.searchQuery = term;
  addToSearchHistory(term);
  hideSearchHistoryDropdown();
  state.selectedCategory = 'All';
  state.selectedBrand = 'All';
  navigateTo('products', { keepFilters: true });
}

function renderDropdownProductRow(p) {
  const thumb = p.imageUrl
    ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.name)}" class="w-10 h-10 rounded-lg object-cover bg-[#090A0F] border border-[#1E2536] shrink-0" />`
    : `<div class="w-10 h-10 rounded-lg bg-[#090A0F] border border-[#1E2536] flex items-center justify-center text-slate-500 shrink-0"><i data-lucide="cpu" class="w-4 h-4"></i></div>`;
  return `
    <button type="button" onmousedown="event.preventDefault(); hideSearchHistoryDropdown(); openProductDetail(${p.id});" class="w-full text-left px-4 py-2.5 hover:bg-[#090A0F] flex items-center gap-3 transition cursor-pointer">
      ${thumb}
      <div class="min-w-0 flex-1">
        <p class="text-sm font-semibold text-white truncate">${esc(p.name)}</p>
        <p class="text-[11px] text-slate-400 truncate">${esc(p.category || 'Component')}${p.sku ? ` · ${esc(p.sku)}` : ''}</p>
      </div>
      <div class="text-right shrink-0">
        <p class="font-mono text-xs font-bold text-[#8b0000]">${formatEGP(p.price)}</p>
        <p class="text-[10px] ${p.stock > 0 ? 'text-emerald-400' : 'text-slate-500'}">${p.stock > 0 ? 'In stock' : 'Out of stock'}</p>
      </div>
    </button>
  `;
}

function showSearchHistoryDropdown() {
  const dropdown = document.getElementById('search-history-dropdown');
  const input = document.getElementById('global-search-input');
  if (!dropdown) return;
  const raw = (input ? input.value : '').trim();
  const typed = raw.toLowerCase();
  const historyItems = state.searchHistory.filter(item => !typed || item.toLowerCase().includes(typed)).slice(0, 5);

  const sections = [];

  if (!typed) {
    if (historyItems.length) {
      sections.push(`
        <div class="flex items-center justify-between px-4 py-2 border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-slate-400">
          <span>Recent searches & viewed items</span>
          <button type="button" onmousedown="event.preventDefault(); clearMySearchHistory().then(() => showSearchHistoryDropdown())" class="text-slate-400 hover:text-[#8b0000] cursor-pointer">Clear</button>
        </div>
        <div class="py-1">
          ${historyItems.map(item => `
            <button type="button" onmousedown="event.preventDefault(); runHistorySearch('${encodeURIComponent(item)}')" class="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-[#090A0F] hover:text-white flex items-center gap-2.5 transition cursor-pointer">
              <i data-lucide="history" class="w-3.5 h-3.5 text-slate-400 shrink-0"></i>
              <span class="truncate">${esc(item)}</span>
            </button>
          `).join('')}
        </div>
      `);
    }
    const recs = getRecommendedStoreProducts(4);
    if (recs.length) {
      sections.push(`
        <div class="px-4 py-2 ${sections.length ? 'border-t' : ''} border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-[#1E90FF]">
          Recommended products
        </div>
        <div class="divide-y divide-[#1E2536]/60">
          ${recs.map(renderDropdownProductRow).join('')}
        </div>
      `);
    }
  } else {
    const { exactMatches, closeMatches, recommended } = getSearchRecommendations(raw, 5);
    if (exactMatches.length) {
      sections.push(`
        <div class="px-4 py-2 border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Matching products
        </div>
        <div class="divide-y divide-[#1E2536]/60">
          ${exactMatches.map(renderDropdownProductRow).join('')}
        </div>
      `);
      if (exactMatches.length < 3 && recommended.length) {
        sections.push(`
          <div class="px-4 py-2 border-t border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-[#1E90FF]">
            Recommended for you
          </div>
          <div class="divide-y divide-[#1E2536]/60">
            ${recommended.slice(0, 3).map(renderDropdownProductRow).join('')}
          </div>
        `);
      }
    } else if (closeMatches.length) {
      sections.push(`
        <div class="px-4 py-2 border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-amber-400">
          Did you mean? Recommended matches
        </div>
        <div class="divide-y divide-[#1E2536]/60">
          ${closeMatches.map(renderDropdownProductRow).join('')}
        </div>
      `);
      if (recommended.length) {
        sections.push(`
          <div class="px-4 py-2 border-t border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-[#1E90FF]">
            More recommended products
          </div>
          <div class="divide-y divide-[#1E2536]/60">
            ${recommended.slice(0, 2).map(renderDropdownProductRow).join('')}
          </div>
        `);
      }
    } else if (recommended.length) {
      sections.push(`
        <div class="px-4 py-2 border-b border-[#1E2536] text-[11px] font-bold uppercase tracking-wider text-slate-300">
          Not found for "<span class="text-white">${esc(raw)}</span>" — Recommended from our store
        </div>
        <div class="divide-y divide-[#1E2536]/60">
          ${recommended.map(renderDropdownProductRow).join('')}
        </div>
      `);
    }
  }

  if (!sections.length) {
    dropdown.classList.add('hidden');
    return;
  }

  dropdown.innerHTML = `<div class="max-h-96 overflow-y-auto custom-scroll">${sections.join('')}</div>`;
  dropdown.classList.remove('hidden');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function hideSearchHistoryDropdown() {
  const dropdown = document.getElementById('search-history-dropdown');
  if (dropdown) dropdown.classList.add('hidden');
}

function bindSearchHistoryDropdown() {
  const form = document.getElementById('global-search-form');
  const input = document.getElementById('global-search-input');
  if (!form || !input || input.dataset.historyBound) return;
  input.dataset.historyBound = 'true';
  input.addEventListener('focus', showSearchHistoryDropdown);
  input.addEventListener('input', showSearchHistoryDropdown);
  document.addEventListener('click', (e) => {
    if (!form.contains(e.target)) hideSearchHistoryDropdown();
  });
}

function renderCurrentPage() {
  const viewport = document.getElementById('app-viewport');
  if (!viewport) return;

  switch (state.currentPage) {
    case 'products': viewport.innerHTML = renderProductsPage(); break;
    case 'brands': viewport.innerHTML = renderBrandsPage(); break;
    case 'about': viewport.innerHTML = renderAboutPage(); break;
    case 'contact': viewport.innerHTML = renderContactPage(); break;
    case 'categories': viewport.innerHTML = renderCategoriesDirectoryPage(); break;
    case 'login':
    case 'signup':
    case 'verify':
    case 'forgot':
    case 'reset': viewport.innerHTML = renderAuthPage(state.currentPage); break;
    case 'admin': viewport.innerHTML = renderAdminPage(); break;
    case 'account': viewport.innerHTML = renderAccountPage(); break;
    case 'product-detail': viewport.innerHTML = renderProductDetailPage(); break;
    case 'wishlist': viewport.innerHTML = renderWishlistPage(); break;
    case 'cart': viewport.innerHTML = renderCartPage(); break;
    case 'checkout': viewport.innerHTML = renderCheckoutPage(); break;
    case 'payment': viewport.innerHTML = renderPaymentPage(); break;
    case 'home':
    default: viewport.innerHTML = renderHomePage(); break;
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
  attachMouseTrackingShadows();
  if (PAGE_HOOKS[state.currentPage]) PAGE_HOOKS[state.currentPage]();
}

async function loadCatalog() {
  const [products, categories, brands, config] = await Promise.all([
    API.fetchProducts(), API.fetchCategories(), API.fetchBrands(), API.fetchConfig()
  ]);
  PRODUCTS = products;
  CATEGORIES = categories;
  BRANDS = brands;
  CONFIG = config;
  // forget wishlist entries for products that no longer exist
  state.wishlist = state.wishlist.filter(id => findProduct(id));
}

async function restoreSession() {
  if (!API.token) {
    state.cart = loadJSON('mt_cart', []);
    return;
  }
  try {
    state.user = await API.me();
    await loadServerCart();
    await loadServerSearchHistory();
  } catch {
    API.setToken(null);   // token expired or invalid: continue as a guest
    state.user = null;
    state.cart = loadJSON('mt_cart', []);
  }
}

function renderLoadError(message) {
  document.getElementById('app-viewport').innerHTML = `
    <div class="max-w-xl mx-auto px-4 py-20 text-center">
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-10 space-y-4">
        <h1 class="font-display font-extrabold text-2xl text-white">We couldn't load the store</h1>
        <p class="text-sm text-slate-400">${esc(message)}</p>
        <button onclick="startApp()" class="btn-tactile bg-[#8b0000] text-white font-bold px-6 py-3 rounded-xl text-sm cursor-pointer">Try again</button>
      </div>
    </div>`;
}

async function startApp() {
  try {
    await loadCatalog();
    await restoreSession();
  } catch (err) {
    return renderLoadError(err.message);
  }
  syncHeaderCounters();
  bindSearchHistoryDropdown();
  navigateTo('home');
}

document.addEventListener('DOMContentLoaded', startApp);

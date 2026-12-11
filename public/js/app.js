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
      ? 'nav-pill px-4 py-1.5 rounded-lg text-sm font-bold bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40 transition cursor-pointer'
      : 'nav-pill px-4 py-1.5 rounded-lg text-sm font-semibold text-slate-300 hover:bg-[#12151E] hover:text-[#FF1E27] transition cursor-pointer';
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderCurrentPage();
}

function handleGlobalSearch(e) {
  e.preventDefault();
  const input = document.getElementById('global-search-input');
  state.searchQuery = input ? input.value.trim() : '';
  // Remember what the customer searched for: it feeds "Recommended for you".
  if (state.user && state.searchQuery.length >= 2) API.recordSearch(state.searchQuery).catch(() => {});
  state.selectedCategory = 'All';
  state.selectedBrand = 'All';
  navigateTo('products', { keepFilters: true });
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
        <button onclick="startApp()" class="btn-tactile bg-[#FF1E27] text-white font-bold px-6 py-3 rounded-xl text-sm cursor-pointer">Try again</button>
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
  navigateTo('home');
}

document.addEventListener('DOMContentLoaded', startApp);

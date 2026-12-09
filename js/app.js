function navigateTo(page, opts = {}) {
  state.currentPage = page;

  if (!opts.keepFilters) {
    if (opts.category) state.selectedCategory = opts.category;
    if (opts.brand) state.selectedBrand = opts.brand;
    state.onlySale = opts.filter === 'sale';
  }

  document.querySelectorAll('.nav-pill').forEach(btn => {
    const key = btn.dataset.nav;
    const isDealsActive = page === 'products' && state.onlySale && key === 'deals';
    const isRegularActive = key === page && !(page === 'products' && state.onlySale);

    if (isDealsActive) {
      btn.className = 'nav-pill px-4 py-1.5 rounded-lg text-sm font-bold bg-[#10243E] text-[#1E90FF] border border-[#1E90FF]/40 transition cursor-pointer flex items-center gap-1';
    } else if (isRegularActive) {
      btn.className = 'nav-pill px-4 py-1.5 rounded-lg text-sm font-bold bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40 transition cursor-pointer';
    } else if (key === 'deals') {
      btn.className = 'nav-pill px-4 py-1.5 rounded-lg text-sm font-semibold text-[#1E90FF] hover:bg-[#10243E] transition cursor-pointer flex items-center gap-1';
    } else {
      btn.className = 'nav-pill px-4 py-1.5 rounded-lg text-sm font-semibold text-slate-300 hover:bg-[#12151E] hover:text-[#FF1E27] transition cursor-pointer';
    }
  });

  window.scrollTo({ top: 0, behavior: 'smooth' });
  renderCurrentPage();
}

function handleGlobalSearch(e) {
  e.preventDefault();
  const input = document.getElementById('global-search-input');
  state.searchQuery = input ? input.value.trim() : '';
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
    case 'verify': viewport.innerHTML = renderAuthPage(state.currentPage); break;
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
}

document.addEventListener('DOMContentLoaded', async () => {
  PRODUCTS = await API.fetchProducts();
  syncHeaderCounters();
  navigateTo('home');
});

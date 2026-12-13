function applyPriceFilter() {
  const minEl = document.getElementById('filter-min-price');
  const maxEl = document.getElementById('filter-max-price');
  state.priceMin = minEl ? minEl.value : '';
  state.priceMax = maxEl ? maxEl.value : '';
  renderCurrentPage();
  showToast('Price filter applied', 'success');
}

function resetProductFilters() {
  state.selectedCategory = 'All';
  state.selectedBrand = 'All';
  state.priceMin = '';
  state.priceMax = '';
  state.searchQuery = '';
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) searchInput.value = '';
  renderCurrentPage();
}

function renderProductsPage() {
  let filtered = [...PRODUCTS];   // API order = newest first

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      [p.name, p.nameAr, p.sku, p.category, p.brand, p.description].some(v => (v || '').toLowerCase().includes(q))
    );
  }
  if (state.selectedCategory !== 'All') {
    const ids = categoryWithDescendants(state.selectedCategory);
    filtered = filtered.filter(p => ids.includes(p.categoryId));
  }
  if (state.selectedBrand !== 'All') {
    filtered = filtered.filter(p => p.brandId === state.selectedBrand);
  }
  if (state.priceMin !== '') filtered = filtered.filter(p => p.price >= Number(state.priceMin));
  if (state.priceMax !== '') filtered = filtered.filter(p => p.price <= Number(state.priceMax));

  // Price / rating order comes from the server's binary search tree (see setSort).
  if (state.sortRank) {
    filtered.sort((a, b) => (state.sortRank.get(a.id) ?? Infinity) - (state.sortRank.get(b.id) ?? Infinity));
  }

  const isSearchFallback = Boolean(state.searchQuery) && filtered.length === 0 && PRODUCTS.length > 0;
  let closestMatches = [];
  let fallbackProducts = [];
  if (isSearchFallback) {
    const recs = getSearchRecommendations(state.searchQuery, PRODUCTS.length);
    closestMatches = recs.closeMatches;
    fallbackProducts = recs.recommended;
    if (state.sortRank) {
      closestMatches.sort((a, b) => (state.sortRank.get(a.id) ?? Infinity) - (state.sortRank.get(b.id) ?? Infinity));
      fallbackProducts.sort((a, b) => (state.sortRank.get(a.id) ?? Infinity) - (state.sortRank.get(b.id) ?? Infinity));
    }
  }
  const shownFallbackCount = closestMatches.length + fallbackProducts.length;

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-8">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white">Explore All Products</h1>
          <p class="text-sm text-slate-400 mt-1">${isSearchFallback
            ? `No exact matches for "<strong class="text-white">${esc(state.searchQuery)}</strong>" — showing <strong class="text-white">${shownFallbackCount}</strong> recommended products`
            : `Showing <strong class="text-white">${filtered.length}</strong> components`}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${state.selectedCategory !== 'All' ? `
            <span class="inline-flex items-center gap-1.5 bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/40 text-xs font-bold px-3 py-1.5 rounded-full">
              Category: ${esc(categoryName(state.selectedCategory))}
              <button onclick="state.selectedCategory='All'; renderCurrentPage();" class="hover:text-white cursor-pointer">✕</button>
            </span>` : ''}
          ${state.selectedBrand !== 'All' ? `
            <span class="inline-flex items-center gap-1.5 bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/40 text-xs font-bold px-3 py-1.5 rounded-full">
              Brand: ${esc(brandName(state.selectedBrand))}
              <button onclick="state.selectedBrand='All'; renderCurrentPage();" class="hover:text-white cursor-pointer">✕</button>
            </span>` : ''}
          ${(state.selectedCategory !== 'All' || state.selectedBrand !== 'All' || state.searchQuery || state.priceMin || state.priceMax) ? `
            <button onclick="resetProductFilters()" class="text-xs font-semibold text-slate-400 hover:text-[#8b0000] underline ml-2 cursor-pointer">
              Reset all filters
            </button>` : ''}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside class="lg:col-span-3 space-y-5 bg-[#12151E] p-5 rounded-2xl border border-[#1E2536]">
          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3 flex items-center justify-between">
              <span>Sort By</span><i data-lucide="arrow-up-down" class="w-4 h-4 text-[#8b0000]"></i>
            </h3>
            <div class="space-y-2 text-sm">
              ${[
                { id: 'newest', label: 'Newest' },
                { id: 'price-asc', label: 'Price Low To High' },
                { id: 'price-desc', label: 'Price High To Low' },
                { id: 'rating', label: 'Top Rated' }
              ].map(opt => `
                <label class="flex items-center gap-2.5 cursor-pointer text-slate-400 hover:text-white">
                  <input type="radio" name="sortBy" value="${opt.id}" ${state.sortBy === opt.id ? 'checked' : ''} onchange="setSort('${opt.id}')" class="accent-[#8b0000] w-4 h-4 cursor-pointer">
                  <span class="${state.sortBy === opt.id ? 'font-semibold text-[#8b0000]' : ''}">${opt.label}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <hr class="border-[#1E2536]" />

          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3">Price (EGP)</h3>
            <div class="grid grid-cols-2 gap-2 mb-2.5">
              <input type="number" id="filter-min-price" value="${state.priceMin}" placeholder="Min" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-3 py-2 text-xs font-mono focus:border-[#8b0000] focus:outline-none">
              <input type="number" id="filter-max-price" value="${state.priceMax}" placeholder="Max" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-3 py-2 text-xs font-mono focus:border-[#8b0000] focus:outline-none">
            </div>
            <button onclick="applyPriceFilter()" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer">Apply</button>
          </div>

          <hr class="border-[#1E2536]" />

          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3 flex items-center justify-between">
              <span>Categories</span>
              <span class="text-[11px] font-mono text-[#8b0000] bg-[#2D1216] px-2 py-0.5 rounded-full">${CATEGORIES.length}</span>
            </h3>
            <div class="max-h-80 overflow-y-auto custom-scroll pr-1 space-y-1 text-xs">
              <button onclick="state.selectedCategory='All'; renderCurrentPage();" class="w-full text-left px-2.5 py-1.5 rounded-lg transition cursor-pointer ${state.selectedCategory === 'All' ? 'bg-[#2D1216] text-[#8b0000] font-bold' : 'text-slate-400 hover:bg-[#090A0F] hover:text-white'}">
                All Categories
              </button>
              ${CATEGORIES.filter(c => c.parentId === null).map(cat => renderCategoryFilterRow(cat, 0)).join('')}
            </div>
          </div>
        </aside>

        <div class="lg:col-span-9">
          ${isSearchFallback ? `
            <div class="bg-[#12151E] rounded-2xl p-5 border border-[#1E2536] mb-5 flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center shrink-0"><i data-lucide="search" class="w-5 h-5"></i></div>
                <div>
                  <h3 class="font-display font-bold text-sm text-white">No exact matches for "${esc(state.searchQuery)}"</h3>
                  <p class="text-xs text-slate-400">${closestMatches.length ? 'Showing closest matches and recommended products from our store.' : 'Showing recommended products available in our store.'}</p>
                </div>
              </div>
              <button onclick="resetProductFilters()" class="btn-tactile bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer">Show All Products</button>
            </div>
            ${closestMatches.length ? `
              <h3 class="font-display font-bold text-base text-white mb-3">Closest matches</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">${closestMatches.map(p => renderProductCard(p, 'Closest match')).join('')}</div>
            ` : ''}
            ${fallbackProducts.length ? `
              <h3 class="font-display font-bold text-base text-white mb-3">Recommended products for you</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">${fallbackProducts.map(p => renderProductCard(p, 'Recommended')).join('')}</div>
            ` : ''}
          ` : filtered.length === 0 ? `
            <div class="bg-[#12151E] rounded-2xl p-12 text-center border border-[#1E2536]">
              <div class="w-14 h-14 rounded-2xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center mx-auto mb-4"><i data-lucide="search-x" class="w-7 h-7"></i></div>
              <h3 class="font-display font-bold text-lg text-white">No matching components found</h3>
              <p class="text-sm text-slate-400 mt-1 mb-5">Try clearing your filters or searching another part number.</p>
              <button onclick="resetProductFilters()" class="btn-tactile bg-[#8b0000] text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer">Show All Products</button>
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">${filtered.map(renderProductCard).join('')}</div>
          `}
        </div>
      </div>
    </div>
  `;
}

// One row of the sidebar category tree (parents first, children indented underneath).
function renderCategoryFilterRow(cat, depth) {
  const active = state.selectedCategory === cat.id;
  const row = `
    <button onclick="state.selectedCategory=${cat.id}; renderCurrentPage();" style="padding-left:${0.625 + depth * 0.9}rem" class="w-full text-left pr-2.5 py-1.5 rounded-lg transition cursor-pointer ${active ? 'bg-[#2D1216] text-[#8b0000] font-bold' : 'text-slate-400 hover:bg-[#090A0F] hover:text-white'}">
      ${esc(cat.name)}
    </button>`;
  return row + CATEGORIES.filter(c => c.parentId === cat.id).map(c => renderCategoryFilterRow(c, depth + 1)).join('');
}

const SORT_SPECS = {
  'price-asc': { by: 'price', order: 'asc' },
  'price-desc': { by: 'price', order: 'desc' },
  'rating': { by: 'rating', order: 'desc' }
};

// 'newest' is the order the products already arrive in. Price and rating orders are asked from the
// server, which reads them off a binary search tree.
async function setSort(id) {
  const spec = SORT_SPECS[id];
  state.sortBy = id;
  state.sortRank = null;
  if (spec) {
    try {
      const ids = await API.fetchSorted(spec.by, spec.order);
      state.sortRank = new Map(ids.map((productId, position) => [productId, position]));
    } catch (err) {
      state.sortBy = 'newest';
      showToast(err.message, 'blue');
    }
  }
  renderCurrentPage();
}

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
  state.onlySale = false;
  state.priceMin = '';
  state.priceMax = '';
  state.searchQuery = '';
  const searchInput = document.getElementById('global-search-input');
  if (searchInput) searchInput.value = '';
  renderCurrentPage();
}

function renderProductsPage() {
  let filtered = [...PRODUCTS];

  if (state.searchQuery) {
    const q = state.searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q)
    );
  }
  if (state.selectedCategory !== 'All') {
    filtered = filtered.filter(p => p.category.toLowerCase().includes(state.selectedCategory.toLowerCase()));
  }
  if (state.selectedBrand !== 'All') {
    filtered = filtered.filter(p => p.brand.toLowerCase() === state.selectedBrand.toLowerCase());
  }
  if (state.onlySale) filtered = filtered.filter(p => p.oldPrice !== null);
  if (state.priceMin !== '') filtered = filtered.filter(p => p.price >= Number(state.priceMin));
  if (state.priceMax !== '') filtered = filtered.filter(p => p.price <= Number(state.priceMax));

  if (state.sortBy === 'price-asc') filtered.sort((a, b) => a.price - b.price);
  if (state.sortBy === 'price-desc') filtered.sort((a, b) => b.price - a.price);
  if (state.sortBy === 'rating') filtered.sort((a, b) => b.rating - a.rating);
  if (state.sortBy === 'newest') filtered.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-8">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white">Explore All Products</h1>
          <p class="text-sm text-slate-400 mt-1">Showing <strong class="text-white">${filtered.length}</strong> components in stock</p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${state.selectedCategory !== 'All' ? `
            <span class="inline-flex items-center gap-1.5 bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40 text-xs font-bold px-3 py-1.5 rounded-full">
              Category: ${state.selectedCategory}
              <button onclick="state.selectedCategory='All'; renderCurrentPage();" class="hover:text-white cursor-pointer">✕</button>
            </span>` : ''}
          ${state.selectedBrand !== 'All' ? `
            <span class="inline-flex items-center gap-1.5 bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/40 text-xs font-bold px-3 py-1.5 rounded-full">
              Brand: ${state.selectedBrand}
              <button onclick="state.selectedBrand='All'; renderCurrentPage();" class="hover:text-white cursor-pointer">✕</button>
            </span>` : ''}
          ${state.onlySale ? `
            <span class="inline-flex items-center gap-1.5 bg-[#10243E] text-[#1E90FF] border border-[#1E90FF]/40 text-xs font-bold px-3 py-1.5 rounded-full">
              On Sale Only 🔥
              <button onclick="state.onlySale=false; renderCurrentPage();" class="hover:text-white cursor-pointer">✕</button>
            </span>` : ''}
          ${(state.selectedCategory !== 'All' || state.selectedBrand !== 'All' || state.onlySale || state.searchQuery || state.priceMin || state.priceMax) ? `
            <button onclick="resetProductFilters()" class="text-xs font-semibold text-slate-400 hover:text-[#FF1E27] underline ml-2 cursor-pointer">
              Reset all filters
            </button>` : ''}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <aside class="lg:col-span-3 space-y-5 bg-[#12151E] p-5 rounded-2xl border border-[#1E2536]">
          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3 flex items-center justify-between">
              <span>Sort By</span><i data-lucide="arrow-up-down" class="w-4 h-4 text-[#FF1E27]"></i>
            </h3>
            <div class="space-y-2 text-sm">
              ${[
                { id: 'newest', label: 'Newest' },
                { id: 'price-asc', label: 'Price Low To High' },
                { id: 'price-desc', label: 'Price High To Low' },
                { id: 'rating', label: 'Top Rated' },
                { id: 'popular', label: 'Popular Products' }
              ].map(opt => `
                <label class="flex items-center gap-2.5 cursor-pointer text-slate-400 hover:text-white">
                  <input type="radio" name="sortBy" value="${opt.id}" ${state.sortBy === opt.id ? 'checked' : ''} onchange="state.sortBy='${opt.id}'; renderCurrentPage();" class="accent-[#FF1E27] w-4 h-4 cursor-pointer">
                  <span class="${state.sortBy === opt.id ? 'font-semibold text-[#FF1E27]' : ''}">${opt.label}</span>
                </label>
              `).join('')}
              <label class="flex items-center gap-2.5 cursor-pointer text-[#1E90FF] font-medium pt-1">
                <input type="checkbox" ${state.onlySale ? 'checked' : ''} onchange="state.onlySale=this.checked; renderCurrentPage();" class="accent-[#1E90FF] w-4 h-4 cursor-pointer">
                <span>On Sale Products</span>
              </label>
            </div>
          </div>

          <hr class="border-[#1E2536]" />

          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3">Price (EGP)</h3>
            <div class="grid grid-cols-2 gap-2 mb-2.5">
              <input type="number" id="filter-min-price" value="${state.priceMin}" placeholder="Min" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-3 py-2 text-xs font-mono focus:border-[#FF1E27] focus:outline-none">
              <input type="number" id="filter-max-price" value="${state.priceMax}" placeholder="Max" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-3 py-2 text-xs font-mono focus:border-[#FF1E27] focus:outline-none">
            </div>
            <button onclick="applyPriceFilter()" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer">Apply</button>
          </div>

          <hr class="border-[#1E2536]" />

          <div>
            <h3 class="font-display font-bold text-sm text-white mb-3 flex items-center justify-between">
              <span>Categories</span>
              <span class="text-[11px] font-mono text-[#FF1E27] bg-[#2D1216] px-2 py-0.5 rounded-full">${ALL_CATEGORIES.length}</span>
            </h3>
            <div class="max-h-80 overflow-y-auto custom-scroll pr-1 space-y-1 text-xs">
              <button onclick="state.selectedCategory='All'; renderCurrentPage();" class="w-full text-left px-2.5 py-1.5 rounded-lg transition cursor-pointer ${state.selectedCategory === 'All' ? 'bg-[#2D1216] text-[#FF1E27] font-bold' : 'text-slate-400 hover:bg-[#090A0F] hover:text-white'}">
                All Categories
              </button>
              ${ALL_CATEGORIES.map(cat => `
                <button onclick="state.selectedCategory='${cat}'; renderCurrentPage();" class="w-full text-left px-2.5 py-1.5 rounded-lg transition cursor-pointer ${state.selectedCategory === cat ? 'bg-[#2D1216] text-[#FF1E27] font-bold' : 'text-slate-400 hover:bg-[#090A0F] hover:text-white'}">
                  ${cat}
                </button>
              `).join('')}
            </div>
          </div>
        </aside>

        <div class="lg:col-span-9">
          ${filtered.length === 0 ? `
            <div class="bg-[#12151E] rounded-2xl p-12 text-center border border-[#1E2536]">
              <div class="w-14 h-14 rounded-2xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center mx-auto mb-4"><i data-lucide="search-x" class="w-7 h-7"></i></div>
              <h3 class="font-display font-bold text-lg text-white">No matching components found</h3>
              <p class="text-sm text-slate-400 mt-1 mb-5">Try clearing your filters or searching another part number.</p>
              <button onclick="resetProductFilters()" class="btn-tactile bg-[#FF1E27] text-white font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer">Show All Products</button>
            </div>
          ` : `
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">${filtered.map(renderProductCard).join('')}</div>
          `}
        </div>
      </div>
    </div>
  `;
}

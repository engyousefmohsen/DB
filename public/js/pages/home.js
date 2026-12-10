const CATEGORY_ICONS = ['cpu', 'radio', 'wrench', 'battery-charging', 'bot', 'layers', 'monitor', 'cable'];

function renderHomePage() {
  const newComponents = PRODUCTS.slice(0, 4);   // API returns newest first
  const topRated = PRODUCTS.filter(p => p.rating !== null).sort((a, b) => b.rating - a.rating).slice(0, 4);
  const topCategories = CATEGORIES.filter(c => c.parentId === null);

  return `
    <div class="page-animate">
      <div id="for-you-slot" class="max-w-7xl mx-auto px-4"></div>
      <section class="relative overflow-hidden bg-gradient-to-br from-[#090A0F] via-[#101420] to-[#1A0D12] border-b border-[#1E2536]">
        <div class="max-w-7xl mx-auto px-4 py-12 sm:py-16">
          <div class="hero-motion max-w-4xl space-y-6">
            <div class="inline-flex items-center gap-2 bg-[#2D1216] border border-[#FF1E27]/40 text-[#FF1E27] px-3.5 py-1.5 rounded-full text-xs font-bold transition-transform duration-300 hover:scale-105">
              <span class="w-2 h-2 rounded-full bg-[#1E90FF] animate-pulse"></span>
              In stock & shipping across Egypt
            </div>

            <h1 class="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl text-white leading-tight">
              Everything you build with, <span class="text-[#FF1E27]">delivered</span> <span class="text-[#1E90FF]">fast.</span>
            </h1>

            <p class="text-slate-300 text-base sm:text-xl max-w-3xl leading-relaxed">
              Electronic components, modules and tools for makers, students and engineers across Egypt. Search by part number and check out in under a minute.
            </p>

            <div class="flex flex-wrap items-center gap-3.5 pt-2">
              <button onclick="navigateTo('products')" class="btn-tactile bg-[#FF1E27] hover:bg-[#D90B14] hover:-translate-y-0.5 text-white font-bold px-7 py-3.5 rounded-xl text-sm flex items-center gap-2 cursor-pointer">
                <span>Shop all products</span>
                <i data-lucide="arrow-right" class="w-4 h-4"></i>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 -mt-6 relative z-10">
        <div class="bg-[#12151E] rounded-2xl border border-[#1E2536] shadow-xl shadow-black/60 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center shrink-0"><i data-lucide="truck" class="w-5 h-5"></i></div>
            <div><h4 class="font-bold text-sm text-white">Fast Delivery</h4><p class="text-xs text-slate-400">Across Egypt governorates</p></div>
          </div>
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center shrink-0"><i data-lucide="badge-check" class="w-5 h-5"></i></div>
            <div><h4 class="font-bold text-sm text-white">Quality Guarantee</h4><p class="text-xs text-slate-400">100% genuine tested parts</p></div>
          </div>
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center shrink-0"><i data-lucide="zap" class="w-5 h-5"></i></div>
            <div><h4 class="font-bold text-sm text-white">Why Choose Us?</h4><p class="text-xs text-slate-400">Student & bulk BOM support</p></div>
          </div>
          <div class="flex items-center gap-3.5">
            <div class="w-11 h-11 rounded-xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center shrink-0"><i data-lucide="headphones" class="w-5 h-5"></i></div>
            <div><h4 class="font-bold text-sm text-white">Support 24/7</h4><p class="text-xs text-slate-400">Hotline 16688 & WhatsApp</p></div>
          </div>
        </div>
      </section>

      <section class="max-w-7xl mx-auto px-4 pt-12">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h2 class="font-display font-extrabold text-2xl text-white">Shop by Category</h2>
            <p class="text-sm text-slate-400">${CATEGORIES.length} categories & subcategories for hardware builds</p>
          </div>
          <button onclick="navigateTo('categories')" class="text-sm font-bold text-[#1E90FF] hover:underline flex items-center gap-1 cursor-pointer">
            All categories <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          ${topCategories.map((cat, idx) => `
            <div onclick="navigateTo('products', { category: ${cat.id} })" class="motion-card rounded-2xl p-4 text-center cursor-pointer flex flex-col items-center justify-center">
              <div class="w-11 h-11 rounded-xl ${idx % 2 === 0 ? 'bg-[#2D1216] text-[#FF1E27]' : 'bg-[#10243E] text-[#1E90FF]'} flex items-center justify-center mb-2.5">
                <i data-lucide="${CATEGORY_ICONS[idx % CATEGORY_ICONS.length]}" class="w-5 h-5"></i>
              </div>
              <h3 class="font-bold text-xs text-white line-clamp-2">${esc(cat.name)}</h3>
              <span class="font-mono text-[11px] text-slate-400 mt-1">${productCountInCategory(cat.id)} parts</span>
            </div>
          `).join('')}
        </div>
      </section>

      ${topRated.length ? `
      <section class="max-w-7xl mx-auto px-4 pt-14">
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-2.5"><span class="w-2.5 h-7 rounded-full bg-[#FF1E27]"></span><h2 class="font-display font-extrabold text-2xl text-white">Top Rated</h2></div>
          <button onclick="navigateTo('products')" class="text-sm font-bold text-[#FF1E27] hover:underline flex items-center gap-1 cursor-pointer">Explore catalog <i data-lucide="chevron-right" class="w-4 h-4"></i></button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">${topRated.map(renderProductCard).join('')}</div>
      </section>
      ` : ''}

      <section class="max-w-7xl mx-auto px-4 pt-14">
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-2.5"><span class="w-2.5 h-7 rounded-full bg-[#FF1E27]"></span><h2 class="font-display font-extrabold text-2xl text-white">New Components</h2></div>
          <button onclick="navigateTo('products')" class="text-sm font-bold text-[#FF1E27] hover:underline flex items-center gap-1 cursor-pointer">See latest arrivals <i data-lucide="chevron-right" class="w-4 h-4"></i></button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">${newComponents.map(renderProductCard).join('')}</div>
      </section>

      <section class="max-w-7xl mx-auto px-4 pt-14">
        <div class="bg-[#12151E] rounded-3xl p-6 sm:p-8 border border-[#1E2536]">
          <div class="flex items-center justify-between mb-6">
            <div><h2 class="font-display font-extrabold text-2xl text-white">Trusted Brands</h2><p class="text-sm text-slate-400">Genuine components & measurement instruments</p></div>
            <button onclick="navigateTo('brands')" class="btn-tactile bg-[#FF1E27] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl cursor-pointer">All Brands</button>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            ${BRANDS.slice(0, 4).map(b => `
              <div onclick="navigateTo('products', { brand: ${b.id} })" class="motion-card rounded-2xl p-4 cursor-pointer flex items-center justify-between bg-[#090A0F]">
                <div>
                  <h4 class="font-display font-extrabold text-base text-white">${esc(b.name)}</h4>
                  <p class="text-xs text-slate-400 mt-0.5">Shop ${esc(b.name)} ›</p>
                </div>
                <i data-lucide="cpu" class="w-8 h-8 text-[#FF1E27]/50"></i>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

// "Recommended for you": products matched to the logged-in customer's recent searches.
// Nothing is shown for guests, or when there is no search history yet.
async function loadForYou() {
  if (!state.user) return;
  try {
    const { personalized, products } = await API.fetchForYou();
    const slot = document.getElementById('for-you-slot');
    if (!slot || !personalized || !products.length) return;
    slot.innerHTML = `
      <section class="pt-10">
        <div class="flex items-center justify-between mb-6">
          <div class="flex items-center gap-2.5"><span class="w-2.5 h-7 rounded-full bg-amber-400"></span><h2 class="font-display font-extrabold text-2xl text-white">Recommended for you</h2></div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">${products.map(p => renderProductCard(p, p.reason)).join('')}</div>
      </section>`;
    refreshPageEffects();
  } catch { /* recommendations are optional: ignore errors */ }
}
PAGE_HOOKS['home'] = loadForYou;

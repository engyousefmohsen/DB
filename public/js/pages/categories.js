function renderCategoriesDirectoryPage() {
  const topCategories = CATEGORIES.filter(c => c.parentId === null);
  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-10">
      <div class="mb-8">
        <span class="bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/30 text-xs font-bold px-3 py-1 rounded-full">Categories & Subcategories</span>
        <h1 class="font-display font-extrabold text-3xl text-white mt-2">Browse Hardware Categories</h1>
        <p class="text-sm text-slate-400 mt-1">Select any category or subcategory to filter parts.</p>
      </div>

      ${topCategories.length === 0 ? '<p class="text-sm text-slate-400">No categories yet.</p>' : ''}
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        ${topCategories.map((cat, idx) => {
          const subs = CATEGORIES.filter(c => c.parentId === cat.id);
          return `
          <div class="motion-card rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-4">
                <div class="w-12 h-12 rounded-2xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center"><i data-lucide="${CATEGORY_ICONS[idx % CATEGORY_ICONS.length]}" class="w-6 h-6"></i></div>
                <span class="font-mono text-xs font-bold bg-[#090A0F] text-slate-200 border border-[#1E2536] px-2.5 py-1 rounded-lg">${productCountInCategory(cat.id)} items</span>
              </div>

              <h2 class="font-display font-extrabold text-lg text-white mb-3">${esc(cat.name)}</h2>

              ${subs.length ? `
              <div class="border-t border-[#1E2536] pt-3">
                <p class="text-[11px] font-bold uppercase tracking-wider text-[#1E90FF] mb-2">Subcategories</p>
                <ul class="space-y-1.5">
                  ${subs.map(sub => `
                    <li>
                      <button onclick="navigateTo('products', { category: ${sub.id} })" class="w-full text-left text-xs text-slate-300 hover:text-[#FF1E27] flex items-center justify-between py-1 px-2 rounded-lg hover:bg-[#090A0F] transition cursor-pointer">
                        <span>${esc(sub.name)}</span><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>
                      </button>
                    </li>
                  `).join('')}
                </ul>
              </div>` : ''}
            </div>

            <button onclick="navigateTo('products', { category: ${cat.id} })" class="mt-5 w-full bg-[#090A0F] hover:bg-[#FF1E27] text-white border border-[#1E2536] font-bold text-xs py-2.5 rounded-xl transition cursor-pointer">
              Browse Category
            </button>
          </div>`;
        }).join('')}
      </div>
    </div>
  `;
}

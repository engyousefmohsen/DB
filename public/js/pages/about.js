function renderAboutPage() {
  const categoryList = CATEGORIES.filter(c => c.parentId === null);
  const inStockCount = PRODUCTS.filter(p => p.stock > 0).length;

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-12 space-y-10">
      <!-- Hero Banner -->
      <div class="bg-gradient-to-r from-[#8b0000] via-[#5c0000] to-[#0E3A6D] text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
        <div class="lg:col-span-8 space-y-4">
          <span class="inline-block bg-black/35 text-white text-xs font-bold px-3 py-1 rounded-full">Alexandria Engineering Hub · Egypt</span>
          <h1 class="font-display font-extrabold text-3xl sm:text-4xl">About MEGATRONICS</h1>
          <p class="text-slate-100 text-sm sm:text-base leading-relaxed">
            MEGATRONICS is an online and in-store electronics storefront located at 158 Elhourya St., Elibrahymia, Alexandria, Egypt. We supply genuine electronic components, microcontrollers, sensors, power modules, and measurement tools for makers, students, and engineers across all 27 Egyptian governorates.
          </p>
          <div class="flex flex-wrap gap-3 pt-1">
            <button onclick="navigateTo('products')" class="btn-tactile bg-[#090A0F] hover:bg-[#12151E] text-white font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 cursor-pointer border border-white/15">
              <span>Explore Products</span><i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
            <button onclick="navigateTo('contact')" class="btn-tactile bg-white/15 hover:bg-white/25 text-white font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer">
              Contact Us
            </button>
          </div>
        </div>

        <div class="lg:col-span-4 bg-black/35 backdrop-blur-sm rounded-2xl p-6 border border-white/15 space-y-3">
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Products in Catalogue</span><span class="font-mono font-bold text-xl">${PRODUCTS.length}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">In Stock Now</span><span class="font-mono font-bold text-xl">${inStockCount}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Categories</span><span class="font-mono font-bold text-xl">${CATEGORIES.length}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Authorized Brands</span><span class="font-mono font-bold text-xl">${BRANDS.length}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Governorates Served</span><span class="font-mono font-bold text-xl">27</span></div>
        </div>
      </div>

      <!-- College Project & Supervision Banner -->
      <div class="motion-card rounded-3xl p-7 sm:p-9 border border-[#8b0000]/40 bg-gradient-to-br from-[#12151E] via-[#12151E] to-[#1E1015]">
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div class="space-y-3 max-w-3xl">
            <span class="inline-flex items-center gap-2 bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/40 text-xs font-bold px-3.5 py-1 rounded-full">
              <i data-lucide="graduation-cap" class="w-4 h-4"></i> Academic Project · CSE Department
            </span>
            <h2 class="font-display font-extrabold text-2xl text-white">Built by CSE Students at ZU</h2>
            <p class="text-sm sm:text-base text-slate-200 leading-relaxed">
              We are students at <strong class="text-white">CSE in ZU</strong> (Computer Science &amp; Engineering, Zagazig University), and this platform is one of our projects in our college, supervised by <strong class="text-[#1E90FF]">Hend Gaballah</strong>.
            </p>
          </div>
          <div class="bg-[#090A0F] border border-[#1E2536] rounded-2xl p-5 shrink-0 space-y-2 min-w-[230px]">
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Project Supervision</p>
            <p class="font-display font-extrabold text-lg text-white">Hend Gaballah</p>
            <p class="text-xs text-[#1E90FF] font-semibold">CSE Department · Zagazig University (ZU)</p>
          </div>
        </div>
      </div>

      <!-- What We Offer & Vision -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="motion-card rounded-3xl p-7 space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center"><i data-lucide="cpu" class="w-6 h-6"></i></div>
          <h2 class="font-display font-extrabold text-xl text-white">What We Sell</h2>
          <p class="text-sm text-slate-400 leading-relaxed">
            Microcontrollers, Arduino &amp; ESP32/Raspberry Pi boards, sensors, power modules, soldering pastes, multimeters, motors, and passive/SMD components stocked for fast pickup or shipping.
          </p>
        </div>

        <div class="motion-card rounded-3xl p-7 space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center"><i data-lucide="compass" class="w-6 h-6"></i></div>
          <h2 class="font-display font-extrabold text-xl text-white">Our Vision</h2>
          <p class="text-sm text-slate-400 leading-relaxed">
            Giving students, hobbyists, and engineers instant access to reliable hardware parts with transparent pricing in EGP, smart part-number search, and personalized product recommendations.
          </p>
        </div>

        <div class="motion-card rounded-3xl p-7 space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center"><i data-lucide="truck" class="w-6 h-6"></i></div>
          <h2 class="font-display font-extrabold text-xl text-white">Delivery &amp; Payment</h2>
          <p class="text-sm text-slate-400 leading-relaxed">
            Nationwide delivery across Egypt (${formatEGP(CONFIG.shippingFee)} shipping) or free store pickup in Alexandria. Pay securely via Cash on Delivery or InstaPay / E-Wallet.
          </p>
        </div>
      </div>

      <!-- Store Categories & Contact Info -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-7 bg-[#12151E] border border-[#1E2536] rounded-3xl p-7 space-y-4">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display font-extrabold text-xl text-white">Hardware Categories in Our Store</h3>
            <button onclick="navigateTo('categories')" class="text-xs font-bold text-[#1E90FF] hover:underline cursor-pointer">Browse all ›</button>
          </div>
          ${categoryList.length ? `
            <div class="flex flex-wrap gap-2">
              ${categoryList.map(c => `
                <button onclick="navigateTo('products', { category: ${c.id} })" class="text-xs font-semibold bg-[#090A0F] hover:bg-[#2D1216] text-slate-200 hover:text-white border border-[#1E2536] hover:border-[#8b0000]/50 px-3.5 py-2 rounded-xl transition cursor-pointer">
                  ${esc(c.name)} <span class="font-mono text-slate-400 ml-1">(${productCountInCategory(c.id)})</span>
                </button>
              `).join('')}
            </div>
          ` : '<p class="text-sm text-slate-400">Browse all hardware components in our shop.</p>'}
        </div>

        <div class="lg:col-span-5 bg-[#12151E] border border-[#1E2536] rounded-3xl p-7 space-y-4">
          <h3 class="font-display font-extrabold text-xl text-white">Store Details</h3>
          <div class="space-y-3 text-sm">
            <div class="flex items-start gap-3">
              <span class="w-9 h-9 rounded-xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center shrink-0"><i data-lucide="map-pin" class="w-4 h-4"></i></span>
              <div><p class="text-xs text-slate-400">Address</p><p class="text-slate-200 font-semibold">158 Elhourya St., Elibrahymia, Alexandria, Egypt</p></div>
            </div>
            <div class="flex items-start gap-3">
              <span class="w-9 h-9 rounded-xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center shrink-0"><i data-lucide="phone-call" class="w-4 h-4"></i></span>
              <div><p class="text-xs text-slate-400">Hotline &amp; WhatsApp</p><p class="text-slate-200 font-mono font-bold">${esc(CONFIG.store?.phone || '16688')} · +201555555555</p></div>
            </div>
            <div class="flex items-start gap-3">
              <span class="w-9 h-9 rounded-xl bg-[#2D1216] text-[#8b0000] flex items-center justify-center shrink-0"><i data-lucide="mail" class="w-4 h-4"></i></span>
              <div><p class="text-xs text-slate-400">Email</p><p class="text-slate-200 font-semibold">elctronics@gmail.com</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

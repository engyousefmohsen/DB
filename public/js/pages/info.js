function filterBrandCards(query) {
  const q = (query || '').toLowerCase().trim();
  document.querySelectorAll('#brands-grid > div').forEach(card => {
    const name = card.dataset.brandName || '';
    card.classList.toggle('hidden', q && !name.includes(q));
  });
}

async function handleContactSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const value = id => document.getElementById(id).value.trim();
  try {
    await API.sendContact({
      name: value('contact-name'), phone: value('contact-phone'), email: value('contact-email'),
      subject: value('contact-subject'), message: value('contact-message')
    });
    showToast('Message sent! Our Alexandria engineering team will reply shortly.', 'success');
    form.reset();
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

function renderBrandsPage() {
  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-10">
      <div class="max-w-2xl mx-auto text-center mb-8">
        <span class="inline-block bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/30 text-xs font-bold px-3 py-1 rounded-full mb-2">Authorized Partners</span>
        <h1 class="font-display font-extrabold text-3xl text-white">Explore Our Brands</h1>
        <p class="text-sm text-slate-400 mt-2">Select any manufacturer below to filter components in stock.</p>
        <div class="mt-5 relative">
          <input type="text" id="brand-filter-input" oninput="filterBrandCards(this.value)" placeholder="Search brand name (WYLIE, Arduino, UNI-T, Raspberry Pi)..." class="w-full bg-[#12151E] text-white border border-[#1E2536] rounded-full pl-5 pr-12 py-3 text-sm focus:border-[#FF1E27] focus:outline-none">
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute right-5 top-1/2 -translate-y-1/2"></i>
        </div>
      </div>

      <div id="brands-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        ${BRANDS.length === 0 ? '<p class="text-sm text-slate-400">No brands yet.</p>' : ''}
        ${BRANDS.map(brand => `
          <div data-brand-name="${esc(brand.name.toLowerCase())}" class="motion-card rounded-2xl p-5 flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-[#090A0F] border border-[#1E2536] flex items-center justify-center shrink-0 font-display font-extrabold text-[#FF1E27] text-lg overflow-hidden">
              ${brand.logoUrl ? `<img src="${esc(brand.logoUrl)}" alt="${esc(brand.name)}" class="w-full h-full object-contain p-1">` : esc(brand.name.slice(0, 3).toUpperCase())}
            </div>
            <div class="flex-1 min-w-0">
              <h3 class="font-display font-extrabold text-base text-white truncate">${esc(brand.name)}</h3>
              <p class="font-mono text-xs text-slate-400">${PRODUCTS.filter(p => p.brandId === brand.id).length} products</p>
              <button onclick="navigateTo('products', { brand: ${brand.id} })" class="mt-2.5 inline-flex items-center gap-1 bg-[#2D1216] hover:bg-[#FF1E27] text-[#FF1E27] hover:text-white text-xs font-bold px-3.5 py-1.5 rounded-lg transition cursor-pointer">
                Explore <i data-lucide="arrow-right" class="w-3 h-3"></i>
              </button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderAboutPage() {
  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-12 space-y-12">
      <div class="bg-gradient-to-r from-[#FF1E27] via-[#8F0E16] to-[#0E3A6D] text-white rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-2xl">
        <div class="lg:col-span-8 space-y-4">
          <span class="inline-block bg-black/35 text-white text-xs font-bold px-3 py-1 rounded-full">Alexandria Engineering Hub</span>
          <h1 class="font-display font-extrabold text-3xl sm:text-4xl">Welcome to MEGATRONICS</h1>
          <p class="text-slate-100 text-sm sm:text-base leading-relaxed">
            Located at 158 Elhourya St., Elibrahymia, Alexandria, MEGATRONICS supplies electronic components, development boards, sensors, and lab tools for makers, students, and engineers across Egypt.
          </p>
        </div>
        <div class="lg:col-span-4 bg-black/35 backdrop-blur-sm rounded-2xl p-6 border border-white/15 space-y-3">
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Products in catalogue</span><span class="font-mono font-bold text-xl">${PRODUCTS.length}</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Governorates Served</span><span class="font-mono font-bold text-xl">27</span></div>
          <div class="flex items-center justify-between text-sm"><span class="text-slate-200">Hotline</span><span class="font-mono font-bold text-xl">16688</span></div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="motion-card rounded-3xl p-8 space-y-4">
          <div class="w-12 h-12 rounded-2xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center"><i data-lucide="cpu" class="w-6 h-6"></i></div>
          <h2 class="font-display font-extrabold text-2xl text-white">What We Sell</h2>
          <p class="text-sm text-slate-400 leading-relaxed">Microcontrollers, sensors, power modules, soldering pastes, multimeters, motors, connectors, and passive/SMD components stocked for fast pickup in Alexandria or delivery across Egypt.</p>
        </div>
        <div class="motion-card rounded-3xl p-8 space-y-4">
          <div class="w-12 h-12 rounded-2xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center"><i data-lucide="compass" class="w-6 h-6"></i></div>
          <h2 class="font-display font-extrabold text-2xl text-white">Our Vision</h2>
          <p class="text-sm text-slate-400 leading-relaxed">To give students, hobbyists, and engineers instant access to reliable hardware parts with clear pricing in EGP and responsive technical support.</p>
        </div>
      </div>
    </div>
  `;
}

function renderContactPage() {
  return `
    <div class="page-animate max-w-5xl mx-auto px-4 py-12">
      <div class="text-center max-w-xl mx-auto mb-10">
        <span class="bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/30 text-xs font-bold px-3 py-1 rounded-full">Customer Care</span>
        <h1 class="font-display font-extrabold text-3xl text-white mt-2">Contact Us</h1>
        <p class="text-sm text-slate-400 mt-1.5">Have a question about a part number, stock availability, or order? Send a message below.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onsubmit="handleContactSubmit(event)" class="lg:col-span-7 bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">Name *</label><input type="text" id="contact-name" required placeholder="Your Name" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">Phone *</label><input type="tel" id="contact-phone" required placeholder="+20 155 555 5555" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm font-mono focus:border-[#FF1E27] focus:outline-none"></div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">Email *</label><input type="email" id="contact-email" required placeholder="you@example.com" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">Subject *</label><input type="text" id="contact-subject" required placeholder="Component Inquiry / Order" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
          </div>
          <div><label class="block text-xs font-bold text-slate-200 mb-1.5">Message *</label><textarea id="contact-message" maxlength="2000" rows="4" required placeholder="Write your message here..." class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></textarea></div>
          <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
            <i data-lucide="send" class="w-4 h-4"></i> SEND
          </button>
        </form>

        <div class="lg:col-span-5 space-y-5">
          <div class="motion-card rounded-3xl p-6 space-y-4">
            <h3 class="font-display font-bold text-lg text-white">Direct Contact</h3>
            <div class="space-y-3 text-sm">
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center"><i data-lucide="phone-call" class="w-5 h-5"></i></span>
                <div><p class="text-xs text-slate-400">Hotline</p><p class="font-mono font-bold text-white">16688</p></div>
              </div>
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-xl bg-[#10243E] text-[#1E90FF] flex items-center justify-center"><i data-lucide="message-circle" class="w-5 h-5"></i></span>
                <div><p class="text-xs text-slate-400">WhatsApp</p><p class="font-mono font-bold text-white">+201555555555</p></div>
              </div>
              <div class="flex items-center gap-3">
                <span class="w-10 h-10 rounded-xl bg-[#2D1216] text-[#FF1E27] flex items-center justify-center"><i data-lucide="map-pin" class="w-5 h-5"></i></span>
                <div><p class="text-xs text-slate-400">Address</p><p class="font-semibold text-white">158 Elhourya St. Elibrahymia, Alexandria, Egypt</p></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

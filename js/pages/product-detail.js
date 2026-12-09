function openProductDetail(productId) {
  state.selectedProductId = productId;
  navigateTo('product-detail');
}

function renderProductDetailPage() {
  const product = PRODUCTS.find(p => p.id === state.selectedProductId) || PRODUCTS[0];
  const suggested = PRODUCTS.filter(p => p.id !== product.id).slice(0, 4);
  const isSaved = state.wishlist.includes(product.id);

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-8">
      <div class="flex items-center gap-2 text-xs text-slate-400 mb-6">
        <button onclick="navigateTo('home')" class="hover:text-[#FF1E27] cursor-pointer">Home</button>
        <span>/</span>
        <button onclick="navigateTo('products')" class="hover:text-[#FF1E27] cursor-pointer">${product.category}</button>
        <span>/</span>
        <span class="font-semibold text-white">${product.sku}</span>
      </div>

      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5 space-y-3">
          <div class="bg-[#090A0F] rounded-2xl h-72 sm:h-80 flex items-center justify-center border border-[#1E2536] relative overflow-hidden">
            <div class="scale-150">${getProductSVG(product.iconType, product.imageUrl)}</div>
            <span class="absolute top-3 left-3 bg-[#1E90FF] text-white text-xs font-bold px-3 py-1 rounded-full">${product.badge}</span>
          </div>
          <div class="grid grid-cols-4 gap-2.5">
            ${[1, 2, 3, 4].map(i => `
              <div class="bg-[#090A0F] rounded-xl h-16 flex items-center justify-center border ${i === 1 ? 'border-[#FF1E27]' : 'border-[#1E2536]'}">
                <div class="scale-50">${getProductSVG(product.iconType, product.imageUrl)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="lg:col-span-7 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/30 text-xs font-bold px-3 py-1 rounded-full">${product.brand}</span>
            <span class="font-mono text-xs text-slate-400">SKU: ${product.sku}</span>
          </div>

          <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white leading-snug">${product.name}</h1>

          <div class="flex items-center gap-4">
            <span class="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-3 py-1 rounded-full">
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span> in stock
            </span>
            <span class="text-xs font-mono text-slate-400">★ ${product.rating}</span>
          </div>

          <div class="flex items-baseline gap-3 py-1">
            <span class="font-mono font-extrabold text-3xl text-[#FF1E27]">${formatEGP(product.price)}</span>
            ${product.oldPrice ? `<span class="font-mono text-base text-slate-500 line-through">${formatEGP(product.oldPrice)}</span>` : ''}
          </div>

          <div>
            <h3 class="font-display font-bold text-xs uppercase tracking-wider text-slate-400 mb-1">Description of your product</h3>
            <p class="text-sm text-slate-300 leading-relaxed">${product.shortDesc}</p>
          </div>

          <div class="bg-[#090A0F] rounded-2xl p-4 border border-[#1E2536]">
            <h3 class="font-display font-bold text-xs uppercase tracking-wider text-white mb-2.5">Specifications</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              ${product.specs.map(spec => `
                <div class="flex items-center gap-2 text-slate-200 font-mono">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#1E90FF]"></span><span>${spec}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-2">
            <button onclick="addToCart('${product.id}', 1)" class="btn-tactile flex-1 min-w-[150px] bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3.5 px-6 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
              <i data-lucide="shopping-cart" class="w-4 h-4"></i> add to cart
            </button>
            <button onclick="addToCart('${product.id}', 1); navigateTo('cart');" class="btn-tactile flex-1 min-w-[150px] bg-[#1E90FF] hover:bg-[#0B74E0] text-white font-bold py-3.5 px-6 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
              <i data-lucide="zap" class="w-4 h-4"></i> buy now
            </button>
            <button onclick="toggleWishlist('${product.id}')" class="w-12 h-12 rounded-xl border border-[#1E2536] hover:border-[#1E90FF] flex items-center justify-center transition cursor-pointer ${isSaved ? 'bg-[#10243E] text-[#1E90FF] border-[#1E90FF]' : 'bg-[#090A0F] text-white'}">
              <i data-lucide="bookmark" class="w-5 h-5 ${isSaved ? 'fill-current' : ''}"></i>
            </button>
          </div>
        </div>
      </div>

      <section class="mt-14">
        <h2 class="font-display font-extrabold text-2xl text-white mb-6">you also like:</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">${suggested.map(renderProductCard).join('')}</div>
      </section>
    </div>
  `;
}

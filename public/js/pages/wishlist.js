function renderWishlistPage() {
  const savedProducts = PRODUCTS.filter(p => state.wishlist.includes(p.id));

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-10">
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 class="font-display font-extrabold text-3xl text-white">My wishlist</h1>
          <p class="text-sm text-slate-400 mt-1">
            number of products in wishlist: <span class="font-mono font-bold text-[#1E90FF]">${savedProducts.length}</span>
          </p>
        </div>
        <button onclick="navigateTo('products')" class="btn-tactile bg-[#10243E] text-[#1E90FF] border border-[#1E90FF]/30 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer">
          + Browse Components
        </button>
      </div>

      ${savedProducts.length === 0 ? `
        <div class="bg-[#12151E] rounded-3xl p-12 text-center border border-[#1E2536]">
          <i data-lucide="bookmark" class="w-12 h-12 text-[#1E90FF] mx-auto mb-3"></i>
          <h3 class="font-display font-bold text-lg text-white">Your wishlist is empty</h3>
          <p class="text-sm text-slate-400 mt-1 mb-5">Bookmark components to save them for later.</p>
          <button onclick="navigateTo('products')" class="btn-tactile bg-[#8b0000] text-white font-bold text-sm px-6 py-3 rounded-xl cursor-pointer">Explore Products</button>
        </div>
      ` : `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          ${savedProducts.map(prod => `
            <div class="motion-card rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div class="flex justify-end mb-2">
                  <button onclick="toggleWishlist(${prod.id})" class="text-xs text-slate-400 hover:text-[#8b0000] flex items-center gap-1 cursor-pointer">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i> Remove
                  </button>
                </div>
                <div onclick="openProductDetail(${prod.id})" class="bg-[#090A0F] border border-[#1E2536] rounded-xl h-36 flex items-center justify-center mb-3 cursor-pointer overflow-hidden">
                  ${getProductImage(prod.imageUrl, prod.name)}
                </div>
                <h3 onclick="openProductDetail(${prod.id})" class="font-display font-bold text-sm text-white hover:text-[#8b0000] cursor-pointer line-clamp-2">${esc(prod.name)}</h3>
                <p class="text-xs text-slate-400 mt-1 line-clamp-2">${esc(prod.description)}</p>
              </div>
              <div class="mt-4 pt-3 border-t border-[#1E2536]">
                <p class="font-mono font-bold text-base text-white mb-3">${formatEGP(prod.price)}</p>
                <button onclick="addToCart(${prod.id}, 1)" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer">
                  <i data-lucide="shopping-cart" class="w-4 h-4"></i> add to cart
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

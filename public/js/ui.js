// Escapes text coming from the database before it is put into HTML (prevents script injection).
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const accentBorder = type === 'blue' || type === 'info' ? 'border-l-[#1E90FF]' : 'border-l-[#8b0000]';
  const dotColor = type === 'blue' || type === 'info' ? 'bg-[#1E90FF]' : 'bg-[#8b0000]';

  toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#12151E] text-white border border-[#1E2536] border-l-4 ${accentBorder} shadow-2xl shadow-black/70 text-sm font-medium transition-all duration-300 transform translate-y-2 opacity-0`;
  toast.innerHTML = `
    <span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span>
    <span>${esc(message)}</span>
  `;
  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 280);
  }, 2800);
}

// Product picture: the real image if the product has one, otherwise a generic board icon.
function getProductImage(imageUrl, name = 'Product') {
  if (imageUrl) {
    return `<img src="${esc(imageUrl)}" alt="${esc(name)}" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />`;
  }
  return `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="16" y="20" width="64" height="56" rx="8" fill="#0F2942" stroke="#1E90FF" stroke-width="2.5"/>
      <rect x="34" y="34" width="28" height="28" rx="4" fill="#12151E" stroke="#8b0000" stroke-width="2"/>
      <circle cx="24" cy="28" r="3" fill="#8b0000"/>
      <circle cx="72" cy="28" r="3" fill="#1E90FF"/>
      <circle cx="24" cy="68" r="3" fill="#1E90FF"/>
      <circle cx="72" cy="68" r="3" fill="#8b0000"/>
    </svg>`;
}

function stockLabel(product) {
  if (product.stock <= 0) return { text: 'Out of stock', cls: 'text-[#8b0000]', dot: 'bg-[#8b0000]' };
  if (product.stock <= 5) return { text: `Only ${product.stock} left`, cls: 'text-amber-400', dot: 'bg-amber-400' };
  return { text: 'In stock', cls: 'text-emerald-400', dot: 'bg-emerald-400' };
}

function renderProductCard(product, reason = '') {
  const isSaved = state.wishlist.includes(product.id);
  const stock = stockLabel(product);
  const soldOut = product.stock <= 0;

  return `
    <div class="motion-card rounded-2xl p-4 flex flex-col justify-between group">
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          ${product.isNew
            ? `<span class="bg-[#1E90FF] text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">New</span>`
            : `<span></span>`}
          <button onclick="toggleWishlist(${product.id})" title="Save to Wishlist" class="w-8 h-8 rounded-full bg-[#090A0F] border border-[#1E2536] hover:border-[#1E90FF] flex items-center justify-center transition cursor-pointer ${isSaved ? 'text-[#1E90FF]' : 'text-slate-400'}">
            <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-current' : ''}"></i>
          </button>
        </div>

        <div onclick="openProductDetail(${product.id})" class="bg-[#090A0F] border border-[#1E2536] rounded-xl h-40 flex items-center justify-center mb-3.5 cursor-pointer overflow-hidden relative">
          ${getProductImage(product.imageUrl, product.name)}
          ${product.sku ? `<span class="absolute bottom-2 right-2 z-10 font-mono text-[10px] font-semibold text-slate-300 bg-[#12151E]/95 px-2 py-0.5 rounded border border-[#1E2536]">${esc(product.sku)}</span>` : ''}
        </div>

        <p class="text-[11px] font-semibold uppercase tracking-wider text-[#1E90FF] mb-1">${esc(product.category || 'Uncategorized')}</p>
        ${reason ? `<p class="text-[11px] text-amber-400 mb-1">${esc(reason)}</p>` : ''}
        <h3 onclick="openProductDetail(${product.id})" class="font-display font-bold text-sm text-white hover:text-[#8b0000] transition line-clamp-2 cursor-pointer min-h-[2.5rem]">
          ${esc(product.name)}
        </h3>
      </div>

      <div class="mt-4 pt-3 border-t border-[#1E2536]">
        <div class="flex items-center justify-between text-xs mb-2">
          <span class="inline-flex items-center gap-1 font-semibold ${stock.cls}">
            <span class="w-1.5 h-1.5 rounded-full ${stock.dot}"></span> ${stock.text}
          </span>
          ${product.rating !== null ? `<span class="text-slate-400 font-mono text-[11px]">★ ${product.rating}</span>` : ''}
        </div>

        <div class="flex items-baseline gap-2 mb-3">
          <span class="font-mono font-bold text-base text-white">${formatEGP(product.price)}</span>
        </div>

        <button onclick="addToCart(${product.id}, 1)" ${soldOut ? 'disabled' : ''} class="btn-tactile w-full ${soldOut ? 'bg-slate-700 cursor-not-allowed opacity-60' : 'bg-[#8b0000] hover:bg-[#6e0000] cursor-pointer'} text-white font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2">
          <i data-lucide="shopping-cart" class="w-4 h-4"></i>
          ${soldOut ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>
    </div>
  `;
}

// After filling a part of the page asynchronously (reviews, recommendations).
function refreshPageEffects() {
  if (typeof lucide !== 'undefined') lucide.createIcons();
  attachMouseTrackingShadows();
}

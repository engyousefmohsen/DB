function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const accentBorder = type === 'blue' || type === 'info' ? 'border-l-[#1E90FF]' : 'border-l-[#FF1E27]';
  const dotColor = type === 'blue' || type === 'info' ? 'bg-[#1E90FF]' : 'bg-[#FF1E27]';

  toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-[#12151E] text-white border border-[#1E2536] border-l-4 ${accentBorder} shadow-2xl shadow-black/70 text-sm font-medium transition-all duration-300 transform translate-y-2 opacity-0`;
  toast.innerHTML = `
    <span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span>
    <span>${message}</span>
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

function getProductSVG(type, imageUrl = null) {
  if (imageUrl) {
    return `<img src="${imageUrl}" alt="Component" class="w-28 h-28 object-contain transition-transform duration-300 group-hover:scale-105" />`;
  }
  const svgs = {
    solder: `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="34" y="12" width="28" height="44" rx="6" fill="#1E293B" stroke="#1E90FF" stroke-width="2.5"/>
      <rect x="38" y="22" width="20" height="18" rx="3" fill="#FF1E27"/>
      <path d="M41 56H55L51 74H45L41 56Z" fill="#94A3B8"/>
      <path d="M48 74L44 85H52L48 74Z" fill="#FF1E27"/>
      <text x="48" y="34" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="800" font-family="monospace">183°C</text>
    </svg>`,
    board: `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="16" y="20" width="64" height="56" rx="8" fill="#0F2942" stroke="#1E90FF" stroke-width="2.5"/>
      <rect x="34" y="34" width="28" height="28" rx="4" fill="#12151E" stroke="#FF1E27" stroke-width="2"/>
      <circle cx="24" cy="28" r="3" fill="#FF1E27"/>
      <circle cx="72" cy="28" r="3" fill="#1E90FF"/>
      <circle cx="24" cy="68" r="3" fill="#1E90FF"/>
      <circle cx="72" cy="68" r="3" fill="#FF1E27"/>
    </svg>`,
    power: `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="20" y="24" width="56" height="48" rx="8" fill="#12151E" stroke="#FF1E27" stroke-width="2.5"/>
      <circle cx="38" cy="48" r="9" fill="#2D1216" stroke="#FF1E27" stroke-width="2"/>
      <circle cx="58" cy="48" r="9" fill="#10243E" stroke="#1E90FF" stroke-width="2"/>
      <path d="M48 34V62" stroke="#94A3B8" stroke-width="2" stroke-dasharray="3 3"/>
    </svg>`,
    sensor: `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="14" y="26" width="68" height="44" rx="7" fill="#12151E" stroke="#1E90FF" stroke-width="2.5"/>
      <circle cx="32" cy="48" r="11" fill="#090A0F" stroke="#FF1E27" stroke-width="2.5"/>
      <circle cx="64" cy="48" r="11" fill="#090A0F" stroke="#1E90FF" stroke-width="2.5"/>
      <circle cx="32" cy="48" r="4" fill="#FF1E27"/>
      <circle cx="64" cy="48" r="4" fill="#1E90FF"/>
    </svg>`,
    meter: `<svg class="w-24 h-24" viewBox="0 0 96 96" fill="none">
      <rect x="22" y="14" width="52" height="68" rx="8" fill="#12151E" stroke="#1E90FF" stroke-width="2.5"/>
      <rect x="30" y="22" width="36" height="18" rx="3" fill="#10243E" stroke="#1E90FF" stroke-width="1.5"/>
      <circle cx="48" cy="56" r="11" fill="#090A0F" stroke="#FF1E27" stroke-width="2.5"/>
      <path d="M48 48V56L54 59" stroke="#FF1E27" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`
  };
  return svgs[type] || svgs.board;
}

function renderProductCard(product) {
  const isSaved = state.wishlist.includes(product.id);
  const badgeStyle = product.badgeColor === 'red' ? 'bg-[#FF1E27] text-white' : 'bg-[#1E90FF] text-white';

  return `
    <div class="motion-card rounded-2xl p-4 flex flex-col justify-between group">
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          <span class="${badgeStyle} text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
            ${product.badge}
          </span>
          <button onclick="toggleWishlist('${product.id}')" title="Save to Wishlist" class="w-8 h-8 rounded-full bg-[#090A0F] border border-[#1E2536] hover:border-[#1E90FF] flex items-center justify-center transition cursor-pointer ${isSaved ? 'text-[#1E90FF]' : 'text-slate-400'}">
            <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-current' : ''}"></i>
          </button>
        </div>

        <div onclick="openProductDetail('${product.id}')" class="bg-[#090A0F] border border-[#1E2536] rounded-xl h-40 flex items-center justify-center mb-3.5 cursor-pointer overflow-hidden relative">
          ${getProductSVG(product.iconType, product.imageUrl)}
          <span class="absolute bottom-2 right-2 font-mono text-[10px] font-semibold text-slate-300 bg-[#12151E]/95 px-2 py-0.5 rounded border border-[#1E2536]">
            ${product.sku}
          </span>
        </div>

        <p class="text-[11px] font-semibold uppercase tracking-wider text-[#1E90FF] mb-1">${product.category}</p>
        <h3 onclick="openProductDetail('${product.id}')" class="font-display font-bold text-sm text-white hover:text-[#FF1E27] transition line-clamp-2 cursor-pointer min-h-[2.5rem]">
          ${product.name}
        </h3>
      </div>

      <div class="mt-4 pt-3 border-t border-[#1E2536]">
        <div class="flex items-center justify-between text-xs mb-2">
          <span class="inline-flex items-center gap-1 font-semibold text-emerald-400">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> In stock
          </span>
          <span class="text-slate-400 font-mono text-[11px]">★ ${product.rating}</span>
        </div>

        <div class="flex items-baseline gap-2 mb-3">
          <span class="font-mono font-bold text-base text-white">${formatEGP(product.price)}</span>
          ${product.oldPrice ? `<span class="font-mono text-xs text-slate-500 line-through">${formatEGP(product.oldPrice)}</span>` : ''}
        </div>

        <button onclick="addToCart('${product.id}', 1)" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-semibold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 cursor-pointer">
          <i data-lucide="shopping-cart" class="w-4 h-4"></i>
          Add to cart
        </button>
      </div>
    </div>
  `;
}

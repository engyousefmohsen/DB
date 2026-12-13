function openProductDetail(productId) {
  const id = Number(productId);
  state.selectedProductId = id;
  const product = findProduct(id);
  if (product && product.name) addToSearchHistory(product.name);
  navigateTo('product-detail');
}

function renderProductDetailPage() {
  const product = findProduct(state.selectedProductId);
  if (!product) {
    return `<div class="max-w-xl mx-auto px-4 py-20 text-center text-slate-400">
      Product not found. <button onclick="navigateTo('products')" class="text-[#1E90FF] font-bold hover:underline cursor-pointer">Back to products</button></div>`;
  }
  const related = [
    ...PRODUCTS.filter(p => p.id !== product.id && p.categoryId === product.categoryId),
    ...PRODUCTS.filter(p => p.id !== product.id && p.categoryId !== product.categoryId)
  ].slice(0, 4);
  const isSaved = state.wishlist.includes(product.id);
  const stock = stockLabel(product);
  const soldOut = product.stock <= 0;

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-8">
      <div class="flex items-center gap-2 text-xs text-slate-400 mb-6">
        <button onclick="navigateTo('home')" class="hover:text-[#8b0000] cursor-pointer">Home</button>
        <span>/</span>
        <button onclick="navigateTo('products', { category: ${product.categoryId ?? "'All'"} })" class="hover:text-[#8b0000] cursor-pointer">${esc(product.category || 'Products')}</button>
        ${product.sku ? `<span>/</span><span class="font-semibold text-white">${esc(product.sku)}</span>` : ''}
      </div>

      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5">
          <div class="bg-[#090A0F] rounded-2xl h-72 sm:h-80 flex items-center justify-center border border-[#1E2536] relative overflow-hidden">
            ${getProductImage(product.imageUrl, product.name)}
            ${product.isNew ? '<span class="absolute top-3 left-3 z-10 bg-[#1E90FF] text-white text-xs font-bold px-3 py-1 rounded-full">New</span>' : ''}
          </div>
        </div>

        <div class="lg:col-span-7 space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            ${product.brand ? `<span class="bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/30 text-xs font-bold px-3 py-1 rounded-full">${esc(product.brand)}</span>` : '<span></span>'}
            ${product.sku ? `<span class="font-mono text-xs text-slate-400">SKU: ${esc(product.sku)}</span>` : ''}
          </div>

          <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white leading-snug">${esc(product.name)}</h1>

          <div class="flex items-center gap-4">
            <span class="inline-flex items-center gap-1.5 text-xs font-bold ${stock.cls} bg-black/20 border border-[#1E2536] px-3 py-1 rounded-full">
              <span class="w-2 h-2 rounded-full ${stock.dot}"></span> ${stock.text}
            </span>
            ${product.rating !== null ? `<span class="text-xs font-mono text-slate-400">★ ${product.rating} (${product.reviewCount})</span>` : ''}
          </div>

          <div class="flex items-baseline gap-3 py-1">
            <span class="font-mono font-extrabold text-3xl text-[#8b0000]">${formatEGP(product.price)}</span>
          </div>

          ${product.description ? `
          <div>
            <h3 class="font-display font-bold text-xs uppercase tracking-wider text-slate-400 mb-1">Description</h3>
            <p class="text-sm text-slate-300 leading-relaxed">${esc(product.description)}</p>
          </div>` : ''}

          <div class="flex flex-wrap items-center gap-3 pt-2">
            <button onclick="addToCart(${product.id}, 1)" ${soldOut ? 'disabled' : ''} class="btn-tactile flex-1 min-w-[150px] ${soldOut ? 'bg-slate-700 opacity-60 cursor-not-allowed' : 'bg-[#8b0000] hover:bg-[#6e0000] cursor-pointer'} text-white font-bold py-3.5 px-6 rounded-xl text-sm flex items-center justify-center gap-2">
              <i data-lucide="shopping-cart" class="w-4 h-4"></i> ${soldOut ? 'out of stock' : 'add to cart'}
            </button>
            ${soldOut ? '' : `
            <button onclick="buyNow(${product.id})" class="btn-tactile flex-1 min-w-[150px] bg-[#1E90FF] hover:bg-[#0B74E0] text-white font-bold py-3.5 px-6 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
              <i data-lucide="zap" class="w-4 h-4"></i> buy now
            </button>`}
            <button onclick="toggleWishlist(${product.id})" class="w-12 h-12 rounded-xl border border-[#1E2536] hover:border-[#1E90FF] flex items-center justify-center transition cursor-pointer ${isSaved ? 'bg-[#10243E] text-[#1E90FF] border-[#1E90FF]' : 'bg-[#090A0F] text-white'}">
              <i data-lucide="bookmark" class="w-5 h-5 ${isSaved ? 'fill-current' : ''}"></i>
            </button>
          </div>
        </div>
      </div>

      <section class="mt-10 bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8">
        <h2 class="font-display font-extrabold text-xl text-white mb-4">Customer reviews</h2>
        <div id="reviews-box" class="space-y-3"><p class="text-sm text-slate-400">Loading…</p></div>
        <div id="review-form-slot"></div>
      </section>

      <section class="mt-14">
        <h2 class="font-display font-extrabold text-2xl text-white mb-6">Similar products</h2>
        <div id="similar-box" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">${related.map(p => renderProductCard(p)).join('')}</div>
      </section>
    </div>
  `;
}

async function buyNow(productId) {
  await addToCart(productId, 1);
  navigateTo('cart');
}

async function loadProductReviews() {
  const box = document.getElementById('reviews-box');
  if (!box) return;
  try {
    const reviews = await API.fetchReviews(state.selectedProductId);
    if (!document.getElementById('reviews-box')) return;
    box.innerHTML = reviews.length === 0
      ? '<p class="text-sm text-slate-400">No reviews yet.</p>'
      : reviews.map(r => `
        <div class="bg-[#090A0F] border border-[#1E2536] rounded-xl p-4">
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-bold text-white">${esc(r.author)}</span>
            <span class="text-amber-400 font-mono">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
          </div>
          ${r.comment ? `<p class="text-sm text-slate-300">${esc(r.comment)}</p>` : ''}
        </div>`).join('');
  } catch (err) {
    box.innerHTML = `<p class="text-sm text-[#8b0000]">${esc(err.message)}</p>`;
  }
}

// Replaces the quick client-side guess (same category first) with the server's ranking:
// products found through the category hash map, scored by category, brand, price and rating.
async function loadSimilarProducts() {
  const box = document.getElementById('similar-box');
  if (!box) return;
  try {
    const similar = await API.fetchSimilar(state.selectedProductId);
    if (!document.getElementById('similar-box') || !similar.length) return;
    document.getElementById('similar-box').innerHTML = similar.map(p => renderProductCard(p)).join('');
    refreshPageEffects();
  } catch { /* keep the fallback list */ }
}

// Only customers who bought the product may review it (the server enforces this too).
async function loadReviewForm() {
  const slot = document.getElementById('review-form-slot');
  if (!slot) return;
  if (!state.user) {
    slot.innerHTML = `<p class="mt-5 text-xs text-slate-400"><button onclick="state.afterLogin='product-detail'; navigateTo('login')" class="text-[#1E90FF] font-bold hover:underline cursor-pointer">Log in</button> to review products you have bought.</p>`;
    return;
  }
  let canReview = false;
  try { canReview = await API.canReview(state.selectedProductId); } catch { /* treat as not allowed */ }
  if (!document.getElementById('review-form-slot')) return;
  slot.innerHTML = canReview ? `
    <form onsubmit="handleReviewSubmit(event, ${state.selectedProductId})" class="mt-6 pt-5 border-t border-[#1E2536] space-y-3">
      <h3 class="font-display font-bold text-sm text-white">Write a review</h3>
      <select id="review-rating" class="bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-3 py-2 text-sm focus:border-[#8b0000] focus:outline-none">
        ${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)} (${n})</option>`).join('')}
      </select>
      <textarea id="review-comment" rows="3" maxlength="1000" placeholder="Share your experience (optional)" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#8b0000] focus:outline-none"></textarea>
      <button type="submit" class="btn-tactile bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold text-sm px-6 py-2.5 rounded-xl cursor-pointer">Submit review</button>
    </form>` : `<p class="mt-5 text-xs text-slate-400">Only customers who bought this product can review it.</p>`;
}

PAGE_HOOKS['product-detail'] = () => { loadProductReviews(); loadSimilarProducts(); loadReviewForm(); };

async function handleReviewSubmit(e, productId) {
  e.preventDefault();
  try {
    await API.saveReview(productId, Number(document.getElementById('review-rating').value), document.getElementById('review-comment').value);
    const fresh = await API.fetchProduct(productId);          // new average rating
    PRODUCTS = PRODUCTS.map(p => p.id === fresh.id ? fresh : p);
    showToast('Thanks for your review!', 'success');
    renderCurrentPage();
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

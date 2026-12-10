const EGYPT_GOVERNORATES = [
  'Alexandria', 'Aswan', 'Asyut', 'Beheira', 'Beni Suef', 'Cairo', 'Dakahlia', 'Damietta', 'Faiyum',
  'Gharbia', 'Giza', 'Ismailia', 'Kafr El Sheikh', 'Luxor', 'Matruh', 'Minya', 'Monufia', 'New Valley',
  'North Sinai', 'Port Said', 'Qalyubia', 'Qena', 'Red Sea', 'Sharqia', 'Sohag', 'South Sinai', 'Suez'
];

function goToCheckout() {
  if (state.cart.length === 0) return showToast('Your cart is empty', 'blue');
  if (requireLogin('checkout')) navigateTo('checkout');
}

function handleSaveShipping(e) {
  e.preventDefault();
  state.shippingInfo.phone = document.getElementById('ship-phone').value.trim();
  if (state.shippingMethod === 'delivery') {
    state.shippingInfo.governorate = document.getElementById('ship-governorate').value;
    state.shippingInfo.city = document.getElementById('ship-city').value.trim();
    state.shippingInfo.street = document.getElementById('ship-street').value.trim();
  }
  showToast('Shipping details saved', 'success');
  navigateTo('payment');
}

let placingOrder = false;

async function handleConfirmOrder() {
  if (placingOrder) return;
  placingOrder = true;
  let order;
  try {
    order = await API.checkout({
      shippingMethod: state.shippingMethod,
      paymentMethod: state.paymentMethod,
      ...state.shippingInfo
    });
  } catch (err) {
    placingOrder = false;
    await loadServerCart().catch(() => {});   // stock may have changed: refresh what we show
    syncHeaderCounters();
    return showToast(err.message, 'blue');
  }
  placingOrder = false;

  state.cart = [];
  PRODUCTS = await API.fetchProducts().catch(() => PRODUCTS);   // stock levels changed
  syncHeaderCounters();

  const viewport = document.getElementById('app-viewport');
  viewport.innerHTML = `
    <div class="page-animate max-w-xl mx-auto px-4 py-16 text-center">
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-8 sm:p-10 shadow-2xl space-y-5">
        <div class="w-16 h-16 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-700/50 flex items-center justify-center mx-auto">
          <i data-lucide="check" class="w-8 h-8"></i>
        </div>
        <span class="inline-block bg-[#2D1216] text-[#FF1E27] font-mono text-xs font-bold px-3 py-1 rounded-full">
          Order #${order.id}
        </span>
        <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white">Order Confirmed!</h1>
        <p class="text-sm text-slate-300 leading-relaxed">
          Thank you for ordering from <strong class="text-white">MEGATRONICS</strong>. Total: <strong class="font-mono text-white">${formatEGP(order.total)}</strong>.
          Your components are being prepared from Alexandria, Egypt.
        </p>
        <div class="pt-3 flex flex-wrap justify-center gap-3">
          <button onclick="navigateTo('account')" class="btn-tactile bg-[#10243E] text-[#1E90FF] border border-[#1E90FF]/40 font-bold px-6 py-3.5 rounded-xl text-sm cursor-pointer">My orders</button>
          <button onclick="navigateTo('home')" class="btn-tactile bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold px-8 py-3.5 rounded-xl text-sm cursor-pointer">Back to Storefront</button>
        </div>
      </div>
    </div>
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();
  showToast(`Order #${order.id} confirmed!`, 'success');
}

function renderCheckoutStepper(activeStep) {
  const steps = [
    { num: 1, label: 'Cart', page: 'cart' },
    { num: 2, label: 'checkout', page: 'checkout' },
    { num: 3, label: 'payment', page: 'payment' }
  ];
  const progressWidth = activeStep === 1 ? '0%' : activeStep === 2 ? '50%' : '100%';

  return `
    <div class="max-w-xl mx-auto mb-10">
      <div class="flex items-center justify-between relative">
        <div class="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-[#1E2536] rounded-full"></div>
        <div class="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-[#FF1E27] rounded-full transition-all duration-300" style="width: ${progressWidth}"></div>

        ${steps.map(s => {
          const isCompleted = s.num < activeStep;
          const isCurrent = s.num === activeStep;
          return `
            <button type="button" onclick="navigateTo('${s.page}')" class="relative z-10 flex flex-col items-center gap-1.5 cursor-pointer">
              <div class="w-10 h-10 rounded-full font-mono font-bold text-sm flex items-center justify-center border-2 transition ${
                isCurrent ? 'bg-[#FF1E27] text-white border-[#FF1E27] shadow-lg shadow-[#FF1E27]/40 scale-110' :
                isCompleted ? 'bg-[#2D1216] text-[#FF1E27] border-[#FF1E27]' :
                'bg-[#12151E] text-slate-400 border-[#1E2536]'
              }">
                ${isCompleted ? '✓' : s.num}
              </div>
              <span class="text-xs font-bold ${isCurrent ? 'text-[#FF1E27]' : 'text-slate-400'}">${s.label}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderCartPage() {
  const subtotal = getCartSubtotal();

  return `
    <div class="page-animate max-w-7xl mx-auto px-4 py-10">
      ${renderCheckoutStepper(1)}
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="font-display font-extrabold text-2xl sm:text-3xl text-white">Cart list</h1>
          <p class="text-sm text-slate-400 mt-0.5">Items in cart: <strong class="font-mono text-[#FF1E27]">${state.cart.reduce((s, i) => s + i.qty, 0)}</strong></p>
        </div>
      </div>

      ${state.cart.length === 0 ? `
        <div class="bg-[#12151E] rounded-3xl p-12 text-center border border-[#1E2536]">
          <i data-lucide="shopping-bag" class="w-12 h-12 text-[#FF1E27] mx-auto mb-3"></i>
          <h3 class="font-display font-bold text-lg text-white">Your cart is empty</h3>
          <p class="text-sm text-slate-400 mt-1 mb-5">Add electronic components or modules to start checkout.</p>
          <button onclick="navigateTo('products')" class="btn-tactile bg-[#FF1E27] text-white font-bold text-sm px-6 py-3 rounded-xl cursor-pointer">Explore Products</button>
        </div>
      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-8 space-y-4">
            ${state.cart.map(item => {
              const prod = findProduct(item.productId);
              if (!prod) return '';
              return `
                <div class="motion-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div class="flex items-center gap-4 w-full sm:w-auto">
                    <div class="w-20 h-20 rounded-xl bg-[#090A0F] border border-[#1E2536] flex items-center justify-center shrink-0">
                      <div class="scale-75">${getProductImage(prod.imageUrl, prod.name)}</div>
                    </div>
                    <div class="min-w-0 flex-1">
                      <span class="font-mono text-[11px] font-bold text-[#1E90FF]">${esc(prod.sku)}</span>
                      <h3 onclick="openProductDetail(${prod.id})" class="font-display font-bold text-sm sm:text-base text-white hover:text-[#FF1E27] cursor-pointer">${esc(prod.name)}</h3>
                      <p class="text-xs text-slate-400 line-clamp-1 mt-0.5">${esc(prod.description)}</p>
                      <p class="font-mono font-bold text-sm text-slate-200 mt-1.5">${formatEGP(prod.price)}</p>
                    </div>
                  </div>
                  <div class="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-[#1E2536]">
                    <div class="flex items-center bg-[#090A0F] rounded-xl border border-[#1E2536] p-1">
                      <button onclick="updateCartQty(${prod.id}, -1)" class="w-8 h-8 rounded-lg bg-[#12151E] hover:bg-[#2D1216] text-white font-bold flex items-center justify-center transition cursor-pointer">-</button>
                      <span class="w-10 text-center font-mono font-bold text-sm text-white">${item.qty}</span>
                      <button onclick="updateCartQty(${prod.id}, 1)" class="w-8 h-8 rounded-lg bg-[#12151E] hover:bg-[#2D1216] text-white font-bold flex items-center justify-center transition cursor-pointer">+</button>
                    </div>
                    <div class="text-right min-w-[95px]">
                      <p class="font-mono font-bold text-sm text-[#FF1E27]">${formatEGP(prod.price * item.qty)}</p>
                    </div>
                    <button onclick="removeFromCart(${prod.id})" title="Remove item" class="w-8 h-8 rounded-lg bg-[#10243E] hover:bg-[#1E90FF] text-[#1E90FF] hover:text-white font-bold text-xs flex items-center justify-center transition cursor-pointer">X</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="lg:col-span-4 bg-[#12151E] rounded-3xl p-6 border border-[#1E2536] space-y-5">
            <h2 class="font-display font-extrabold text-lg text-white">Order Summary</h2>
            <div class="space-y-2.5 text-sm border-t border-[#1E2536] pt-4">
              <div class="flex justify-between text-slate-400"><span>Subtotal:</span><span class="font-mono font-bold text-white">${formatEGP(subtotal)}</span></div>
              <div class="flex justify-between text-base font-extrabold text-white border-t border-[#1E2536] pt-3"><span>Total:</span><span class="font-mono text-[#FF1E27]">${formatEGP(subtotal)}</span></div>
              <p class="text-[11px] text-slate-500">Shipping is added at the next step.</p>
            </div>
            <button onclick="goToCheckout()" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer">
              <span>Continue to checkout</span><i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      `}
    </div>
  `;
}

function renderCheckoutPage() {
  return `
    <div class="page-animate max-w-3xl mx-auto px-4 py-10">
      ${renderCheckoutStepper(2)}
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 shadow-xl">
        <h1 class="font-display font-extrabold text-2xl text-white mb-6">Delivery & Pickup</h1>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <button type="button" onclick="state.shippingMethod='delivery'; renderCurrentPage();" class="p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-3 ${state.shippingMethod === 'delivery' ? 'border-[#FF1E27] bg-[#2D1216]/60' : 'border-[#1E2536] bg-[#090A0F]'}">
            <div class="w-10 h-10 rounded-xl bg-[#FF1E27] text-white flex items-center justify-center shrink-0"><i data-lucide="truck" class="w-5 h-5"></i></div>
            <div><p class="font-bold text-sm text-white">Delivery</p><p class="text-xs text-slate-400">Shipping across Egypt</p></div>
          </button>

          <button type="button" onclick="state.shippingMethod='pickup'; renderCurrentPage();" class="p-4 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-3 ${state.shippingMethod === 'pickup' ? 'border-[#1E90FF] bg-[#10243E]/60' : 'border-[#1E2536] bg-[#090A0F]'}">
            <div class="w-10 h-10 rounded-xl bg-[#1E90FF] text-white flex items-center justify-center shrink-0"><i data-lucide="store" class="w-5 h-5"></i></div>
            <div><p class="font-bold text-sm text-white">pick up from store</p><p class="text-xs text-slate-400">158 Elhourya St., Alexandria</p></div>
          </button>
        </div>

        <form onsubmit="handleSaveShipping(event)" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-200 mb-1.5">Phone:</label>
            <input type="tel" id="ship-phone" value="${esc(state.shippingInfo.phone || (state.user && state.user.phone) || '')}" required placeholder="+20 155 555 5555" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm font-mono focus:border-[#FF1E27] focus:outline-none">
          </div>

          ${state.shippingMethod === 'pickup' ? `
          <div class="bg-[#090A0F] border border-[#1E2536] rounded-xl p-4 text-sm text-slate-300">
            Pick up your order at <strong class="text-white">158 Elhourya St. Elibrahymia, Alexandria, Egypt</strong>. No shipping fee.
          </div>` : `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold text-slate-200 mb-1.5">Governorate:</label>
              <select id="ship-governorate" required class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none">
                <option value="" disabled ${state.shippingInfo.governorate ? '' : 'selected'}>Select…</option>
                ${EGYPT_GOVERNORATES.map(g => `<option ${g === state.shippingInfo.governorate ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-200 mb-1.5">City:</label>
              <input type="text" id="ship-city" value="${esc(state.shippingInfo.city)}" required placeholder="City / district" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none">
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-200 mb-1.5">Street / building:</label>
            <input type="text" id="ship-street" value="${esc(state.shippingInfo.street)}" required placeholder="Street, building, apartment" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none">
          </div>`}

          <div class="flex items-center justify-between gap-4 pt-4 border-t border-[#1E2536]">
            <button type="button" onclick="navigateTo('cart')" class="px-5 py-3 rounded-xl border border-[#1E2536] text-slate-200 hover:bg-[#090A0F] font-bold text-sm cursor-pointer">Back to cart</button>
            <button type="submit" class="btn-tactile bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold px-8 py-3 rounded-xl text-sm cursor-pointer">Save</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderPaymentPage() {
  const subtotal = getCartSubtotal();
  const shippingFee = getShippingFee();
  const total = subtotal + shippingFee;

  return `
    <div class="page-animate max-w-4xl mx-auto px-4 py-10">
      ${renderCheckoutStepper(3)}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-7 bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
          <h1 class="font-display font-extrabold text-2xl text-white">Select payment method</h1>
          <div class="space-y-3">
            <label onclick="state.paymentMethod='cash_on_delivery'; renderCurrentPage();" class="flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition ${state.paymentMethod === 'cash_on_delivery' ? 'border-[#FF1E27] bg-[#2D1216]/60' : 'border-[#1E2536] bg-[#090A0F]'}">
              <div class="flex items-center gap-3.5">
                <input type="radio" name="payMethod" ${state.paymentMethod === 'cash_on_delivery' ? 'checked' : ''} class="accent-[#FF1E27] w-4 h-4">
                <div><p class="font-bold text-sm text-white">Cash on delivery</p><p class="text-xs text-slate-400">Pay in EGP upon delivery or pickup</p></div>
              </div>
              <span class="bg-[#2D1216] text-[#FF1E27] text-xs font-bold px-2.5 py-1 rounded-lg">COD</span>
            </label>

            <label onclick="state.paymentMethod='wallet'; renderCurrentPage();" class="flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition ${state.paymentMethod === 'wallet' ? 'border-[#1E90FF] bg-[#10243E]/60' : 'border-[#1E2536] bg-[#090A0F]'}">
              <div class="flex items-center gap-3.5">
                <input type="radio" name="payMethod" ${state.paymentMethod === 'wallet' ? 'checked' : ''} class="accent-[#1E90FF] w-4 h-4">
                <div><p class="font-bold text-sm text-white">InstaPay / E-Wallet</p><p class="text-xs text-slate-400">Instant transfer to +201555555555</p></div>
              </div>
              <span class="bg-[#10243E] text-[#1E90FF] text-xs font-bold px-2.5 py-1 rounded-lg">Instant</span>
            </label>
          </div>

          <div class="flex items-center justify-between gap-4 pt-4 border-t border-[#1E2536]">
            <button type="button" onclick="navigateTo('checkout')" class="px-5 py-3 rounded-xl border border-[#1E2536] text-slate-200 hover:bg-[#090A0F] font-bold text-sm cursor-pointer">Back to checkout</button>
            <button type="button" onclick="handleConfirmOrder()" class="btn-tactile bg-[#1E90FF] hover:bg-[#0B74E0] text-white font-bold px-8 py-3 rounded-xl text-sm flex items-center gap-2 cursor-pointer">
              <i data-lucide="check-circle-2" class="w-4 h-4"></i> Confirm
            </button>
          </div>
        </div>

        <div class="lg:col-span-5 bg-[#12151E] rounded-3xl p-6 border border-[#1E2536] space-y-4">
          <h3 class="font-display font-extrabold text-lg text-white">Summary</h3>
          <div class="space-y-2.5 text-sm">
            <div class="flex justify-between text-slate-400"><span>Subtotal:</span><span class="font-mono font-bold text-white">${formatEGP(subtotal)}</span></div>
            <div class="flex justify-between text-slate-400"><span>Shipping:</span><span class="font-mono font-bold text-white">${formatEGP(shippingFee)}</span></div>
            <div class="flex justify-between text-lg font-extrabold text-white border-t border-[#1E2536] pt-3"><span>Total:</span><span class="font-mono text-[#FF1E27]">${formatEGP(total)}</span></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

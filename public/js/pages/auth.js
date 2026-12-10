function handleSessionExpired() {
  API.setToken(null);
  state.user = null;
  state.cart = [];
  syncHeaderCounters();
  showToast('Your session expired. Please log in again.', 'blue');
  navigateTo('login');
}

// Stores the session returned by the backend and moves the guest cart into the account.
async function startSession(result) {
  API.setToken(result.token);
  state.user = result.user;
  await mergeGuestCart();
  syncHeaderCounters();
  showToast(`Signed in as ${state.user.email}`, 'success');
  const next = state.afterLogin || 'home';
  state.afterLogin = null;
  navigateTo(next);
}

async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  try {
    await startSession(await API.login(email, password));
  } catch (err) {
    showToast(err.message || 'Login failed', 'blue');
  }
}

async function handleSignupSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('signup-name').value.trim();
  const phone = document.getElementById('signup-phone').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirm = document.getElementById('signup-confirm').value;
  if (password !== confirm) return showToast('Passwords do not match', 'blue');
  try {
    const result = await API.signup(name, phone, email, password);
    if (result.needsVerification) {
      state.pendingEmail = email;
      showToast(`Verification code sent to ${email}`, 'blue');
      navigateTo('verify');
    } else {
      await startSession(result);
    }
  } catch (err) {
    showToast(err.message || 'Sign up failed', 'blue');
  }
}

async function handleVerifySubmit(e) {
  e.preventDefault();
  const code = document.getElementById('verify-code').value.trim();
  try {
    await startSession(await API.verify(state.pendingEmail, code));
  } catch (err) {
    showToast(err.message || 'Verification failed', 'blue');
  }
}

function logout() {
  API.setToken(null);
  state.user = null;
  state.cart = [];
  syncHeaderCounters();
  showToast('Signed out', 'blue');
  navigateTo('home');
}

function openAccount() {
  navigateTo(state.user ? 'account' : 'login');
}

function requireLogin(nextPage) {
  if (state.user) return true;
  state.afterLogin = nextPage;
  showToast('Please log in to continue', 'blue');
  navigateTo('login');
  return false;
}

const INPUT_CLS = 'w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none';

function renderAuthPage(mode) {
  return `
    <div class="page-animate max-w-md mx-auto px-4 py-12">
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div class="w-16 h-16 rounded-full bg-[#2D1216] text-[#FF1E27] border border-[#FF1E27]/30 flex items-center justify-center mx-auto mb-4">
          <i data-lucide="${mode === 'verify' ? 'shield-check' : 'user'}" class="w-8 h-8"></i>
        </div>

        ${mode === 'login' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Login</h1>
            <p class="text-xs text-slate-400 mt-1">Sign in to your MEGATRONICS account</p>
          </div>
          <form onsubmit="handleLoginSubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">email:</label><input type="email" id="login-email" required placeholder="engineer@example.com" class="${INPUT_CLS}"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">password:</label><input type="password" id="login-password" required placeholder="••••••••" class="${INPUT_CLS}"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">login</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">New here? <button onclick="navigateTo('signup')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">signup</button></p>
        ` : mode === 'signup' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Sign Up</h1>
            <p class="text-xs text-slate-400 mt-1">Create your MEGATRONICS account</p>
          </div>
          <form onsubmit="handleSignupSubmit(event)" class="space-y-3.5">
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Name:</label><input type="text" id="signup-name" required placeholder="Full Name" class="${INPUT_CLS}"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Phone:</label><input type="tel" id="signup-phone" required placeholder="+20 155 555 5555" class="${INPUT_CLS} font-mono"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">email:</label><input type="email" id="signup-email" required placeholder="you@example.com" class="${INPUT_CLS}"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">password:</label><input type="password" id="signup-password" required minlength="6" placeholder="At least 6 characters" class="${INPUT_CLS}"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Confirm:</label><input type="password" id="signup-confirm" required minlength="6" placeholder="Confirm password" class="${INPUT_CLS}"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer mt-2">signup</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">Already have an account? <button onclick="navigateTo('login')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">login</button></p>
        ` : `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Verification</h1>
            <p class="text-xs text-slate-400 mt-1">Code sent to <strong class="text-white">${esc(state.pendingEmail || 'your email')}</strong></p>
          </div>
          <form onsubmit="handleVerifySubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5 text-center">enter code verification:</label><input type="text" id="verify-code" inputmode="numeric" maxlength="8" required placeholder="123456" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] focus:border-[#FF1E27] focus:outline-none"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">Verify Code</button>
          </form>
        `}
      </div>
    </div>
  `;
}

// ---- Account page: profile + order history ----
function renderAccountPage() {
  const u = state.user;
  if (!u) return renderAuthPage('login');
  return `
    <div class="page-animate max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="font-display font-extrabold text-2xl text-white">${esc(u.name || 'My account')}</h1>
          <p class="text-sm text-slate-400 mt-1">${esc(u.email)}${u.phone ? ` · <span class="font-mono">${esc(u.phone)}</span>` : ''}</p>
          ${u.role === 'admin' ? '<span class="inline-block mt-2 text-[11px] font-bold bg-[#10243E] text-[#1E90FF] px-2.5 py-0.5 rounded-full">Admin</span>' : ''}
        </div>
        <button onclick="logout()" class="btn-tactile bg-[#2D1216] hover:bg-[#FF1E27] text-[#FF1E27] hover:text-white border border-[#FF1E27]/40 font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer">Log out</button>
      </div>
      <div class="bg-[#12151E] border border-[#1E2536] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <p class="text-xs text-slate-400">We use your recent searches to suggest products on the home page.</p>
        <button onclick="clearMySearchHistory()" class="text-xs font-bold text-slate-300 hover:text-[#FF1E27] underline cursor-pointer">Clear my search history</button>
      </div>
      <div>
        <h2 class="font-display font-extrabold text-xl text-white mb-4">My orders</h2>
        <div id="orders-box" class="space-y-4"><p class="text-sm text-slate-400">Loading…</p></div>
      </div>
    </div>
  `;
}

async function loadAccountOrders() {
  const box = document.getElementById('orders-box');
  if (!box) return;
  try {
    const orders = await API.fetchOrders();
    if (!document.getElementById('orders-box')) return;   // user navigated away
    box.innerHTML = orders.length === 0
      ? '<p class="text-sm text-slate-400">You have not placed any orders yet.</p>'
      : orders.map(o => `
        <div class="bg-[#12151E] border border-[#1E2536] rounded-2xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="font-mono font-bold text-sm text-white">Order #${o.id}</span>
            <span class="text-[11px] font-bold uppercase tracking-wider bg-[#10243E] text-[#1E90FF] px-2.5 py-0.5 rounded-full">${esc(o.status)}</span>
          </div>
          <p class="text-xs text-slate-400 mb-3">${new Date(o.createdAt).toLocaleString()}${o.address ? ` · ${esc(o.address.street)}, ${esc(o.address.city)}, ${esc(o.address.governorate)}` : ''}</p>
          <ul class="text-sm text-slate-300 space-y-1 mb-3">
            ${o.items.map(i => `<li class="flex justify-between gap-3"><span>${i.quantity} × ${esc(i.name)}</span><span class="font-mono">${formatEGP(i.unitPrice * i.quantity)}</span></li>`).join('')}
          </ul>
          <div class="flex justify-between border-t border-[#1E2536] pt-3 text-sm font-bold text-white"><span>Total (incl. ${formatEGP(o.shippingFee)} shipping)</span><span class="font-mono text-[#FF1E27]">${formatEGP(o.total)}</span></div>
        </div>`).join('');
  } catch (err) {
    box.innerHTML = `<p class="text-sm text-[#FF1E27]">${esc(err.message)}</p>`;
  }
}
PAGE_HOOKS['account'] = loadAccountOrders;

async function clearMySearchHistory() {
  try {
    await API.clearSearchHistory();
    showToast('Search history cleared', 'success');
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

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
  await loadServerSearchHistory();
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
    if (err.data && err.data.needsVerification) {
      state.pendingEmail = email;
      showToast(err.message, 'blue');
      return navigateTo('verify');
    }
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
  const weak = passwordProblem(password);
  if (weak) return showToast(weak, 'blue');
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

// Quick checks in the browser; the server applies the full rules (common passwords, sequences, name/email).
function passwordProblem(password) {
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    return 'password should be 8 characters containing upper and lower case';
  }
  return null;
}

async function handleForgotSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email').value.trim();
  try {
    await API.forgotPassword(email);
    state.pendingEmail = email;
    showToast('If that email has an account, we sent a code to it', 'blue');
    navigateTo('reset');
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

async function handleResetSubmit(e) {
  e.preventDefault();
  const code = document.getElementById('reset-code').value.trim();
  const password = document.getElementById('reset-password').value;
  const confirm = document.getElementById('reset-confirm').value;
  if (password !== confirm) return showToast('Passwords do not match', 'blue');
  const weak = passwordProblem(password);
  if (weak) return showToast(weak, 'blue');
  try {
    await API.resetPassword(state.pendingEmail, code, password);
    showToast('Password changed. You can log in now.', 'success');
    navigateTo('login');
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

async function handleResendCode() {
  try {
    await API.resendCode(state.pendingEmail);
    showToast(`New code sent to ${state.pendingEmail}`, 'blue');
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

function logout() {
  API.setToken(null);
  state.user = null;
  state.cart = [];
  state.searchHistory = [];
  storageSet('mt_search_history', null);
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

const INPUT_CLS = 'w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#8b0000] focus:outline-none';

function renderAuthPage(mode) {
  return `
    <div class="page-animate max-w-md mx-auto px-4 py-12">
      <div class="bg-[#12151E] border border-[#1E2536] rounded-3xl p-7 sm:p-8 shadow-2xl">
        <div class="w-16 h-16 rounded-full bg-[#2D1216] text-[#8b0000] border border-[#8b0000]/30 flex items-center justify-center mx-auto mb-4">
          <i data-lucide="${mode === 'verify' ? 'shield-check' : mode === 'forgot' || mode === 'reset' ? 'key-round' : 'user'}" class="w-8 h-8"></i>
        </div>

        ${mode === 'login' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Login</h1>
            <p class="text-xs text-slate-400 mt-1">Sign in to your MEGATRONICS account</p>
          </div>
          <form onsubmit="handleLoginSubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">email:</label><input type="email" id="login-email" required placeholder="engineer@example.com" class="${INPUT_CLS}"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">password:</label><input type="password" id="login-password" required placeholder="••••••••" class="${INPUT_CLS}"></div>
            <div class="text-right -mt-1"><button type="button" onclick="navigateTo('forgot')" class="text-xs font-semibold text-[#1E90FF] hover:underline cursor-pointer">Forgot password?</button></div>
            <button type="submit" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">login</button>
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
            <div><label class="block text-xs font-bold text-slate-200 mb-1">password:</label><input type="password" id="signup-password" required placeholder="8+ chars, upper & lower case" class="${INPUT_CLS}"><p class="text-[11px] text-slate-500 mt-1">password should be 8 characters containing upper and lower case</p></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Confirm:</label><input type="password" id="signup-confirm" required placeholder="Confirm password" class="${INPUT_CLS}"></div>
            <button type="submit" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold py-3 rounded-xl text-sm cursor-pointer mt-2">signup</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">Already have an account? <button onclick="navigateTo('login')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">login</button></p>
        ` : mode === 'verify' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Verification</h1>
            <p class="text-xs text-slate-400 mt-1">Code sent to <strong class="text-white">${esc(state.pendingEmail || 'your email')}</strong></p>
          </div>
          <form onsubmit="handleVerifySubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5 text-center">enter code verification:</label><input type="text" id="verify-code" inputmode="numeric" maxlength="8" required placeholder="123456" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] focus:border-[#8b0000] focus:outline-none"></div>
            <button type="submit" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">Verify Code</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">No email? Check spam, or <button onclick="handleResendCode()" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">send the code again</button></p>
        ` : mode === 'forgot' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Forgot password</h1>
            <p class="text-xs text-slate-400 mt-1">Enter your email and we will send you a code</p>
          </div>
          <form onsubmit="handleForgotSubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">email:</label><input type="email" id="forgot-email" required placeholder="engineer@example.com" class="${INPUT_CLS}"></div>
            <button type="submit" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">Send code</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5"><button onclick="navigateTo('login')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">Back to login</button></p>
        ` : `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">New password</h1>
            <p class="text-xs text-slate-400 mt-1">Code sent to <strong class="text-white">${esc(state.pendingEmail || 'your email')}</strong></p>
          </div>
          <form onsubmit="handleResetSubmit(event)" class="space-y-3.5">
            <div><label class="block text-xs font-bold text-slate-200 mb-1">code:</label><input type="text" id="reset-code" inputmode="numeric" maxlength="8" required placeholder="123456" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] focus:border-[#8b0000] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">new password:</label><input type="password" id="reset-password" required placeholder="8+ chars, upper & lower case" class="${INPUT_CLS}"><p class="text-[11px] text-slate-500 mt-1">password should be 8 characters containing upper and lower case</p></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Confirm:</label><input type="password" id="reset-confirm" required placeholder="Confirm password" class="${INPUT_CLS}"></div>
            <button type="submit" class="btn-tactile w-full bg-[#8b0000] hover:bg-[#6e0000] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">Change password</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5"><button onclick="navigateTo('forgot')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">Send a new code</button></p>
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
        <button onclick="logout()" class="btn-tactile bg-[#2D1216] hover:bg-[#8b0000] text-[#8b0000] hover:text-white border border-[#8b0000]/40 font-bold text-sm px-5 py-2.5 rounded-xl cursor-pointer">Log out</button>
      </div>
      <div class="bg-[#12151E] border border-[#1E2536] rounded-2xl p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-slate-400">We use your recent searches and viewed products to suggest items on the home page.</p>
          <button onclick="clearMySearchHistory()" class="text-xs font-bold text-slate-300 hover:text-[#8b0000] underline cursor-pointer">Clear my search history</button>
        </div>
        ${state.searchHistory.length ? `
          <div class="flex flex-wrap gap-2 pt-1">
            ${state.searchHistory.map(q => `
              <button onclick="runHistorySearch('${encodeURIComponent(q)}')" class="text-xs bg-[#090A0F] hover:bg-[#2D1216] text-slate-200 hover:text-white border border-[#1E2536] hover:border-[#8b0000]/50 px-3 py-1 rounded-full transition cursor-pointer">${esc(q)}</button>
            `).join('')}
          </div>
        ` : '<p class="text-xs text-slate-500">No recent searches or viewed items yet.</p>'}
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
          <div class="flex justify-between border-t border-[#1E2536] pt-3 text-sm font-bold text-white"><span>Total (incl. ${formatEGP(o.shippingFee)} shipping)</span><span class="font-mono text-[#8b0000]">${formatEGP(o.total)}</span></div>
        </div>`).join('');
  } catch (err) {
    box.innerHTML = `<p class="text-sm text-[#8b0000]">${esc(err.message)}</p>`;
  }
}
PAGE_HOOKS['account'] = loadAccountOrders;

async function clearMySearchHistory() {
  try {
    if (state.user) await API.clearSearchHistory();
    state.searchHistory = [];
    storageSet('mt_search_history', null);
    showToast('Search history cleared', 'success');
    if (state.currentPage === 'account') renderCurrentPage();
  } catch (err) {
    showToast(err.message, 'blue');
  }
}

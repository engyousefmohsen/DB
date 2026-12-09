async function handleLoginSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = e.target.querySelector('input[type="password"]').value;
  try {
    await API.login(email, password);
    state.user = { email };
    syncHeaderCounters();
    showToast(`Signed in as ${email}`, 'success');
    navigateTo('home');
  } catch (err) {
    showToast(err.message || 'Login failed', 'blue');
  }
}

async function handleSignupSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('signup-name').value.trim();
  const phone = e.target.querySelector('input[type="tel"]').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = e.target.querySelector('input[type="password"]').value;
  try {
    await API.signup(name, phone, email, password);
    state.pendingEmail = email;
    showToast(`Verification code sent to ${email}`, 'blue');
    navigateTo('verify');
  } catch (err) {
    showToast(err.message || 'Sign up failed', 'blue');
  }
}

function handleVerifySubmit(e) {
  e.preventDefault();
  state.user = { email: state.pendingEmail || 'maker@megatronics.eg' };
  syncHeaderCounters();
  showToast('Account verified successfully!', 'success');
  navigateTo('home');
}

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
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">email:</label><input type="email" id="login-email" required placeholder="engineer@example.com" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5">password:</label><input type="password" required placeholder="••••••••" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">login</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">New here? <button onclick="navigateTo('signup')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">signup</button></p>
        ` : mode === 'signup' ? `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Sign Up</h1>
            <p class="text-xs text-slate-400 mt-1">Create your MEGATRONICS account</p>
          </div>
          <form onsubmit="handleSignupSubmit(event)" class="space-y-3.5">
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Name:</label><input type="text" id="signup-name" required placeholder="Full Name" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Phone:</label><input type="tel" required placeholder="+20 155 555 5555" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm font-mono focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">email:</label><input type="email" id="signup-email" required placeholder="you@example.com" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">password:</label><input type="password" required placeholder="Create password" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <div><label class="block text-xs font-bold text-slate-200 mb-1">Confirm:</label><input type="password" required placeholder="Confirm password" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-2.5 text-sm focus:border-[#FF1E27] focus:outline-none"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer mt-2">signup</button>
          </form>
          <p class="text-center text-xs text-slate-400 mt-5">Already have an account? <button onclick="navigateTo('login')" class="font-bold text-[#1E90FF] hover:underline cursor-pointer">login</button></p>
        ` : `
          <div class="text-center mb-6">
            <h1 class="font-display font-extrabold text-2xl text-white">Verification</h1>
            <p class="text-xs text-slate-400 mt-1">Code sent to <strong class="text-white">${state.pendingEmail || 'your email'}</strong></p>
          </div>
          <form onsubmit="handleVerifySubmit(event)" class="space-y-4">
            <div><label class="block text-xs font-bold text-slate-200 mb-1.5 text-center">enter code verification:</label><input type="text" maxlength="6" required placeholder="123456" class="w-full bg-[#090A0F] text-white border border-[#1E2536] rounded-xl px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] focus:border-[#FF1E27] focus:outline-none"></div>
            <button type="submit" class="btn-tactile w-full bg-[#FF1E27] hover:bg-[#D90B14] text-white font-bold py-3 rounded-xl text-sm cursor-pointer">Verify Code</button>
          </form>
        `}
      </div>
    </div>
  `;
}

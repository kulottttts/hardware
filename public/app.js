(() => {
  const API_BASE = `${window.location.origin}/api/v1`;
  const icons = {
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.2 4.2"/></svg>',
    tool: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.7 6.3 3-3 3 3-3 3M13.3 7.7 4 17a2.1 2.1 0 0 0 3 3l9.3-9.3"/><path d="m11 10 3 3"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.7"/><circle cx="17.5" cy="18" r="1.7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m18 6-12 12M6 6l12 12"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5M3 8v9l9 5 9-5V8M12 13v9"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };
  const app = document.querySelector('#app');
  const toastRegion = document.querySelector('#toast-region');
  const state = {
    view: 'store',
    products: [],
    loadingProducts: true,
    query: '',
    category: 'All categories',
    cart: readJson(localStorage.getItem('forge-cart'), []),
    auth: readAuth(),
    savedAddress: '',
    savedAddressLoaded: false,
    loadingSavedAddress: false,
    profile: null,
    profileError: '',
    loadingProfile: false,
    profileEditing: false,
    profileSaving: false,
    profileSaveError: '',
    orders: [],
    loadingOrders: false,
    selectedOrder: null,
    orderItems: [],
    orderPayments: [],
    loadingOrderDetails: false,
    orderDetailsError: '',
  };

  function readJson(value, fallback) {
    try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
  }

  function readAuth() {
    const saved = readJson(localStorage.getItem('forge-auth') || sessionStorage.getItem('forge-auth'), null);
    return saved?.accessToken ? saved : null;
  }

  function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  function money(value) {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(Number(value) || 0);
  }

  function toast(message, kind = 'success') {
    const node = document.createElement('div');
    node.className = `toast ${kind === 'error' ? 'error' : ''}`;
    node.innerHTML = `<span class="toast-mark" aria-hidden="true">${kind === 'error' ? '!' : '✓'}</span><span>${escapeHtml(message)}</span>`;
    toastRegion.append(node);
    window.setTimeout(() => node.remove(), 4200);
  }

  async function request(path, options = {}) {
    const headers = { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(state.auth ? { Authorization: `Bearer ${state.auth.accessToken}` } : {}), ...options.headers };
    let response;
    try {
      response = await fetch(`${API_BASE}${path}`, { ...options, headers });
    } catch {
      throw new Error('Hindi maabot ang API. Tiyaking tumatakbo ang server sa port 3000.');
    }
    if (response.status === 401 && path !== '/auth/login') {
      clearAuth();
      if (state.view !== 'login') render();
    }
    const raw = await response.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
    if (!response.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message || data?.errors?.[0] || 'Hindi natuloy ang request. Subukan muli.';
      throw new Error(message);
    }
    return data;
  }

  function setAuth(auth, remember) {
    clearAuth();
    state.auth = auth;
    (remember ? localStorage : sessionStorage).setItem('forge-auth', JSON.stringify(auth));
  }

  function clearAuth() {
    localStorage.removeItem('forge-auth');
    sessionStorage.removeItem('forge-auth');
    state.auth = null;
    state.profile = null;
    state.savedAddress = '';
    state.savedAddressLoaded = false;
    state.loadingSavedAddress = false;
  }

  function brand(compact = false) {
    return `<a class="brand ${compact ? 'brand-compact' : ''}" href="#home" data-action="home"><span class="brand-mark">${icons.tool}</span><span>Forge <span class="brand-soft">&amp; Field</span></span></a>`;
  }

  function header() {
    const user = state.auth?.user;
    const mobileLinks = user
      ? '<button type="button" class="mobile-menu-link" data-action="shop">Shop</button><button type="button" class="mobile-menu-link" data-action="benefits">Why Forge &amp; Field</button><button type="button" class="mobile-menu-link" data-action="orders">My orders</button><button type="button" class="mobile-menu-link" data-action="profile">My profile</button><button type="button" class="mobile-menu-link mobile-menu-signout" data-action="logout">Sign out</button>'
      : '<button type="button" class="mobile-menu-link" data-action="shop">Shop</button><button type="button" class="mobile-menu-link" data-action="benefits">Why Forge &amp; Field</button><button type="button" class="mobile-menu-link" data-action="login">Log in</button><button type="button" class="mobile-menu-link mobile-menu-primary" data-action="register">Create account</button>';
    return `<header class="topbar"><div class="shell nav">${brand()}<nav class="nav-links" aria-label="Main navigation"><a href="#products" data-action="shop">Shop</a><a href="#benefits" data-action="benefits">Why Forge &amp; Field</a>${user ? '<a href="#orders" data-action="orders">My orders</a><a href="#profile" data-action="profile">My profile</a>' : ''}</nav><div class="nav-actions"><button class="icon-button mobile-menu-toggle" type="button" aria-label="Open navigation menu" aria-controls="mobile-menu" aria-expanded="false" data-action="mobile-menu">${icons.menu}</button><button class="icon-button" type="button" aria-label="Open shopping cart" data-action="cart">${icons.bag}<span class="cart-count">${cartCount()}</span></button>${user ? `<button class="user-chip" type="button" data-action="profile" aria-label="Open profile"><span class="avatar">${initials(user)}</span><span class="user-name">${escapeHtml(user.firstName || 'Account')}</span></button>` : '<button class="button button-light" type="button" data-action="login">Log in</button><button class="button" type="button" data-action="register">Create account</button>'}</div></div><nav class="mobile-menu" id="mobile-menu" aria-label="Mobile navigation" hidden>${mobileLinks}</nav></header>`;
  }

  function toggleMobileMenu() {
    const menu = document.querySelector('#mobile-menu');
    const button = document.querySelector('.mobile-menu-toggle');
    if (!menu || !button) return;
    menu.hidden = !menu.hidden;
    button.setAttribute('aria-expanded', String(!menu.hidden));
    button.setAttribute('aria-label', menu.hidden ? 'Open navigation menu' : 'Close navigation menu');
  }

  function closeMobileMenu() {
    const menu = document.querySelector('#mobile-menu');
    const button = document.querySelector('.mobile-menu-toggle');
    if (!menu || !button) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Open navigation menu');
  }

  function initials(user) {
    return `${user?.firstName?.[0] || 'F'}${user?.lastName?.[0] || ''}`.toUpperCase();
  }

  function productSymbol(category) {
    const key = String(category || '').toLowerCase();
    if (key.includes('paint')) return '🪣';
    if (key.includes('plumb')) return '🔧';
    if (key.includes('elect')) return '💡';
    if (key.includes('lumber') || key.includes('construction')) return '🧱';
    if (key.includes('fastener')) return '🔩';
    if (key.includes('power')) return '🛠️';
    if (key.includes('tool')) return '🔨';
    return '🧰';
  }

  function cartCount() { return state.cart.reduce((sum, item) => sum + item.quantity, 0); }
  function cartTotal() { return state.cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0); }

  function productCard(product, index) {
    const out = Number(product.stockQuantity) <= 0;
    return `<article class="product-card"><div class="product-art tone-${index % 4}" aria-hidden="true"><span>${productSymbol(product.category)}</span></div><div class="product-content"><span class="product-category">${escapeHtml(product.category)}</span><h3><button class="product-title-button" type="button" data-action="details" data-id="${product.productId}">${escapeHtml(product.productName)}</button></h3><p class="product-description">${escapeHtml(product.description || 'Reliable quality for your everyday project.')}</p><div class="product-bottom"><div><div class="price">${money(product.price)}</div><div class="stock ${out ? 'stock-out' : ''}">${out ? 'Out of stock' : `${Number(product.stockQuantity)} in stock`}</div></div><button class="button add-button" type="button" aria-label="Add ${escapeHtml(product.productName)} to cart" data-action="add" data-id="${product.productId}" ${out ? 'disabled' : ''}>${icons.plus}</button></div></div></article>`;
  }

  function visibleProducts() {
    const query = state.query.trim().toLowerCase();
    return state.products.filter(product => {
      const matchesQuery = !query || `${product.productName} ${product.category} ${product.description || ''}`.toLowerCase().includes(query);
      const matchesCategory = state.category === 'All categories' || product.category === state.category;
      return matchesQuery && matchesCategory;
    });
  }

  function storeView() {
    const categories = [...new Set(state.products.map(product => product.category))].sort();
    return `<div class="workspace">${header()}<main id="main" class="shell"><section class="hero" aria-labelledby="hero-title"><div class="hero-copy"><span class="eyebrow"><span class="eyebrow-dot"></span> Built for the work ahead</span><h1 id="hero-title">Make room for your next big idea.</h1><p>Dependable tools, materials, and everyday essentials for projects that make a difference.</p><div class="hero-actions"><a class="button" href="#products" data-action="shop">Explore the shop <span aria-hidden="true">→</span></a><button class="button button-quiet" type="button" data-action="about">Our promise</button></div><div class="trust-note">${icons.check}<span>Quality gear. Fair prices. Made for real life.</span></div></div><div class="hero-art" aria-hidden="true"><div class="hero-blob"></div><span class="hero-tool">🛠️</span><div class="floating-card"><span class="floating-icon">${icons.check}</span><span><strong>Ready when you are</strong><small>Shop reliable essentials</small></span></div></div></section><section id="products" aria-labelledby="products-title"><div class="section-head"><div><span class="eyebrow"><span class="eyebrow-dot"></span> The essentials</span><h2 id="products-title">Find what you need</h2><p>Good tools make good work feel easier.</p></div><div class="product-tools"><label class="search-box">${icons.search}<input type="search" id="product-search" placeholder="Search products" aria-label="Search products" value="${escapeHtml(state.query)}" /></label><label><span class="sr-only">Filter by category</span><select id="category-filter" class="filter-select"><option>All categories</option>${categories.map(category => `<option value="${escapeHtml(category)}" ${state.category === category ? 'selected' : ''}>${escapeHtml(category)}</option>`).join('')}</select></label></div></div><div class="product-grid" id="product-grid">${state.loadingProducts ? '<div class="loading">Loading the shop…</div>' : visibleProducts().length ? visibleProducts().map(productCard).join('') : `<div class="empty-state"><span class="empty-state-icon">${icons.search}</span><h3>Walang nahanap na produkto</h3><p>Subukan ang ibang search o piliin ang lahat ng categories.</p><button class="button button-light" type="button" data-action="clear-filter">I-clear ang filter</button></div>`}</div></section><section class="benefits" id="benefits" aria-label="Our service benefits"><div class="benefit"><span class="benefit-icon">${icons.truck}</span><span><strong>Convenient ordering</strong><small>Place your order in a few clicks</small></span></div><div class="benefit"><span class="benefit-icon">${icons.shield}</span><span><strong>Built on trust</strong><small>Secure accounts and clear order updates</small></span></div><div class="benefit"><span class="benefit-icon">${icons.tool}</span><span><strong>Project ready</strong><small>Everyday supplies for every task</small></span></div></section></main><footer class="footer"><div class="shell footer-inner"><span>${brand(true)}</span><span>Hardware for every project. © ${new Date().getFullYear()} Forge &amp; Field.</span></div></footer>${drawer()}</div>`;
  }

  function aside(copyTitle, copyText) {
    return `<aside class="auth-aside">${brand()}<div class="aside-copy"><span class="eyebrow"><span class="eyebrow-dot"></span> Forge &amp; Field</span><h1>${copyTitle}</h1><p>${copyText}</p><div class="aside-perks"><span>${icons.check} Quality essentials</span><span>${icons.check} Simple ordering</span></div></div><div class="aside-foot">A good project starts with the right tools.</div></aside>`;
  }

  function loginView() {
    return `<main id="main" class="auth-page">${aside('Good to have you back.', 'Sign in to pick up where you left off and keep your next project moving.') }<section class="auth-main"><div class="auth-form-wrap">${brand()}<h2>Welcome back</h2><p class="auth-subtitle">Enter your account details to sign in.</p><form id="login-form" novalidate><div class="form-message" id="login-error" role="alert"></div><label class="field"><span class="field-label">Email address</span><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="100" /></label><label class="field"><span class="field-label">Password</span><span class="password-wrap"><input name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required /><button class="show-password" type="button" data-action="toggle-password">Show</button></span></label><div class="auth-options"><label class="check-line"><input name="remember" type="checkbox" /> Remember me</label><button class="text-button" type="button" data-action="forgot">Forgot password?</button></div><button class="button button-full auth-submit" type="submit">Log in</button></form><p class="auth-switch">New to Forge &amp; Field? <button class="text-button" type="button" data-action="register">Create an account</button></p><div class="auth-note">${icons.shield}<span>Your sign-in is securely handled by your store account.</span></div></div></section></main>`;
  }

  function registerView() {
    return `<main id="main" class="auth-page">${aside('Start something great.', 'Create your customer account to save time at checkout and keep track of your orders.') }<section class="auth-main"><div class="auth-form-wrap">${brand()}<h2>Create your account</h2><p class="auth-subtitle">A few details and you’re ready to get started.</p><form id="register-form" novalidate><div class="form-message" id="register-error" role="alert"></div><label class="field"><span class="field-label">Full name</span><input name="fullName" type="text" autocomplete="name" placeholder="e.g. Alex Santos" required maxlength="101" /></label><label class="field"><span class="field-label">Email address</span><input name="email" type="email" autocomplete="email" placeholder="you@example.com" required maxlength="100" /></label><label class="field"><span class="field-label">Password</span><span class="password-wrap"><input name="password" type="password" autocomplete="new-password" placeholder="Create a strong password" required /><button class="show-password" type="button" data-action="toggle-password">Show</button></span></label><label class="field"><span class="field-label">Confirm password</span><span class="password-wrap"><input name="confirmPassword" type="password" autocomplete="new-password" placeholder="Enter your password again" required /><button class="show-password" type="button" data-action="toggle-password">Show</button></span></label><label class="check-line auth-terms"><input name="terms" type="checkbox" required /><span>I agree to the <button class="text-button" type="button" data-action="terms">Terms and Conditions</button>.</span></label><button class="button button-full auth-submit" type="submit">Create account</button><div class="auth-note">${icons.shield}<span>Use at least 8 characters with uppercase and lowercase letters, a number, and a special character.</span></div></form><p class="auth-switch">Already have an account? <button class="text-button" type="button" data-action="login">Log in</button></p></div></section></main>`;
  }

  function drawer() {
    return `<div class="overlay" data-action="close-cart"></div><aside class="drawer" aria-label="Shopping cart" aria-hidden="true"><div class="drawer-head"><h2>Your cart <span class="cart-count-sub">(${cartCount()})</span></h2><button class="icon-button" type="button" aria-label="Close cart" data-action="close-cart">${icons.close}</button></div><div class="drawer-body">${state.cart.length ? state.cart.map(item => `<div class="cart-item"><span class="cart-thumb tone-${Number(item.id) % 4}">${productSymbol(item.category)}</span><div><strong>${escapeHtml(item.productName)}</strong><small>${money(item.price)} each</small><div class="quantity-controls"><button type="button" aria-label="Decrease quantity" data-action="quantity" data-id="${item.id}" data-delta="-1">−</button><span>${item.quantity}</span><button type="button" aria-label="Increase quantity" data-action="quantity" data-id="${item.id}" data-delta="1">+</button><button type="button" data-action="remove" data-id="${item.id}" aria-label="Remove ${escapeHtml(item.productName)}" class="text-button cart-remove">Remove</button></div></div><span class="cart-price">${money(Number(item.price) * item.quantity)}</span></div>`).join('') : `<div class="drawer-empty"><span class="empty-state-icon">${icons.bag}</span><strong>Wala pang laman ang cart</strong><p>Magdagdag ng produkto para makapagsimula.</p></div>`}</div>${state.cart.length ? `<div class="drawer-foot"><label for="delivery-address" class="field-label">Delivery address</label><input id="delivery-address" class="checkout-address" type="text" value="${escapeHtml(state.savedAddress)}" placeholder="${state.loadingSavedAddress ? 'Loading saved address…' : 'Enter your delivery address'}" minlength="5" maxlength="255" autocomplete="street-address" /><small class="address-hint">${state.savedAddress ? 'Saved address filled in. You can change it for this order.' : 'Use your saved address or enter a delivery address.'}</small><div class="total-row"><span>Estimated total</span><span>${money(cartTotal())}</span></div><button class="button button-full" type="button" data-action="checkout">${state.auth ? 'Review order' : 'Log in to checkout'}</button></div>` : ''}</aside><dialog id="info-dialog"><div class="dialog-content" id="dialog-content"></div></dialog>`;
  }

  function ordersView() {
    return `<div class="workspace">${header()}<main id="main" class="shell orders-page"><button type="button" class="back-link" data-action="home">← Back to shop</button><h1 class="orders-title">My orders</h1><div class="order-list">${state.loadingOrders ? '<div class="loading">Loading your orders…</div>' : state.orders.length ? state.orders.map(order => `<article class="order-row"><span><strong>Order #${escapeHtml(order.orderId)}</strong><small>${formatDate(order.orderDate)}</small></span><span><strong>${money(order.totalAmount)}</strong><small>Total amount</small></span><span><strong>${escapeHtml(order.deliveryAddress || '—')}</strong><small>Delivery address</small></span><span><span class="status-pill">${escapeHtml(order.orderStatus)}</span><small>Current status</small></span><button type="button" class="button button-light order-view-button" data-action="view-order" data-id="${escapeHtml(order.orderId)}">View details</button></article>`).join('') : `<div class="empty-state"><span class="empty-state-icon">${icons.box}</span><h3>Wala ka pang orders</h3><p>Kapag nakapag-place ka na ng order, makikita mo rito ang status at detalye nito.</p><button class="button" type="button" data-action="shop">Browse products</button></div>`}</div></main></div>`;
  }

  function orderDetailsView() {
    const order = state.selectedOrder || {};
    const orderContent = state.orderDetailsError
      ? `<div class="empty-state"><span class="empty-state-icon">${icons.box}</span><h3>Could not load order details</h3><p>${escapeHtml(state.orderDetailsError)}</p><button type="button" class="button" data-action="view-order" data-id="${escapeHtml(order.orderId)}">Try again</button></div>`
      : state.loadingOrderDetails
        ? '<div class="loading">Loading order details…</div>'
        : `<section class="order-detail-section"><div class="order-detail-section-head"><div><h2>Items in this order</h2><p>${state.orderItems.length} ${state.orderItems.length === 1 ? 'item' : 'items'}</p></div></div>${state.orderItems.length ? `<div class="order-lines"><div class="order-line order-line-head"><span>Product</span><span>Unit price</span><span>Qty</span><span>Subtotal</span></div>${state.orderItems.map(item => `<div class="order-line"><span class="order-product-name"><strong>${escapeHtml(item.product?.productName || `Product #${item.productId}`)}</strong><small>${escapeHtml(item.product?.category || `Product ID ${item.productId}`)}</small></span><span>${money(item.unitPrice)}</span><span>${Number(item.quantity)}</span><strong>${money(item.subtotal)}</strong></div>`).join('')}</div>` : '<div class="order-sub-empty">No item details were returned for this order.</div>'}</section>
        <section class="order-detail-section"><div class="order-detail-section-head"><div><h2>Payments</h2><p>Payment method and status for this order</p></div></div>${state.orderPayments.length ? `<div class="payment-list">${state.orderPayments.map(payment => `<article class="payment-row"><span class="payment-symbol">${icons.shield}</span><span class="payment-method"><strong>${escapeHtml(payment.paymentMethod)}</strong><small>${payment.paymentDate ? formatDate(payment.paymentDate) : 'Awaiting verification'}</small></span><span class="status-pill">${escapeHtml(payment.paymentStatus)}</span><strong class="payment-amount">${money(payment.amount)}</strong>${payment.referenceNumber ? `<small class="payment-reference">Ref. ${escapeHtml(payment.referenceNumber)}</small>` : ''}</article>`).join('')}</div>` : '<div class="order-sub-empty">No payments have been recorded for this order.</div>'}</section>`;
    return `<div class="workspace">${header()}<main id="main" class="shell orders-page order-details-page"><button type="button" class="back-link" data-action="orders">← Back to my orders</button><div class="order-detail-heading"><div><span class="eyebrow"><span class="eyebrow-dot"></span> Order details</span><h1 class="orders-title">Order #${escapeHtml(order.orderId || '')}</h1><p class="order-detail-date">Placed ${formatDate(order.orderDate)}</p></div><span class="status-pill order-status-large">${escapeHtml(order.orderStatus || '')}</span></div><section class="order-summary-card"><div><span>Total amount</span><strong>${money(order.totalAmount)}</strong></div><div><span>Delivery address</span><strong>${escapeHtml(order.deliveryAddress || '—')}</strong></div></section>${orderContent}</main></div>`;
  }

  function profileView() {
    const profile = state.profile || {};
    const user = state.auth?.user || {};
    const firstName = profile.firstName || user.firstName || '';
    const lastName = profile.lastName || user.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim() || 'Store account';
    const isAdmin = user.role === 'admin';
    const rows = [
      ['Email address', profile.email || user.email || '—'],
      ['Phone number', profile.phoneNumber || 'Not provided'],
      ['Delivery address', profile.address || 'Not provided'],
      ['Account type', isAdmin ? `Administrator${profile.role ? ` · ${profile.role}` : ''}` : 'Customer'],
    ];
    const details = state.profileEditing && !isAdmin
      ? `<form id="profile-edit-form" class="profile-edit-form" novalidate><div class="form-message ${state.profileSaveError ? 'show' : ''}" id="profile-edit-error" role="alert">${escapeHtml(state.profileSaveError)}</div><label class="field"><span class="field-label">Phone number <small>Optional</small></span><input name="phoneNumber" type="tel" inputmode="tel" autocomplete="tel" maxlength="13" placeholder="09171234567" value="${escapeHtml(profile.phoneNumber || '')}" /><small class="profile-field-hint">Use a Philippine mobile number, such as 09171234567 or +639171234567.</small></label><label class="field"><span class="field-label">Delivery address <small>Optional</small></span><textarea name="address" autocomplete="street-address" maxlength="255" rows="3" placeholder="House number, street, barangay, city">${escapeHtml(profile.address || '')}</textarea><small class="profile-field-hint">This address will be suggested at checkout. You can still change it for an individual order.</small></label><div class="profile-edit-actions"><button type="button" class="button button-light" data-action="cancel-profile-edit">Cancel</button><button type="submit" class="button" ${state.profileSaving ? 'disabled' : ''}>${state.profileSaving ? 'Saving…' : 'Save changes'}</button></div></form>`
      : `<dl class="profile-facts">${rows.map(([label, value]) => `<div class="profile-fact"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>${!isAdmin ? '<div class="profile-card-actions"><button type="button" class="button button-light" data-action="edit-profile">Edit profile</button></div>' : ''}`;
    return `<div class="workspace">${header()}<main id="main" class="shell profile-page"><button type="button" class="back-link" data-action="home">← Back to shop</button><h1 class="orders-title">My profile</h1>${state.loadingProfile ? '<div class="loading profile-loading">Loading your profile…</div>' : state.profileError ? `<div class="empty-state"><span class="empty-state-icon">${icons.shield}</span><h3>Could not load your profile</h3><p>${escapeHtml(state.profileError)}</p><button type="button" class="button" data-action="profile">Try again</button></div>` : `<section class="profile-card" aria-label="Account profile"><div class="profile-summary"><span class="avatar profile-avatar">${initials({ firstName, lastName })}</span><div><span class="eyebrow"><span class="eyebrow-dot"></span> ${isAdmin ? 'Administrator account' : 'Customer account'}</span><h2>${escapeHtml(fullName)}</h2><p>${escapeHtml(profile.email || user.email || '')}</p></div></div>${details}</section><div class="profile-help"><span class="benefit-icon">${icons.shield}</span><p>Your profile details are securely saved to your store account.</p></div>`}</main></div>`;
  }
  function formatDate(date) {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(parsed);
  }

  function render() {
    if (state.view === 'login') app.innerHTML = loginView();
    else if (state.view === 'register') app.innerHTML = registerView();
    else if (state.view === 'orders' && state.auth) app.innerHTML = ordersView();
    else if (state.view === 'order-details' && state.auth) app.innerHTML = orderDetailsView();
    else if (state.view === 'profile' && state.auth) app.innerHTML = profileView();
    else { state.view = 'store'; app.innerHTML = storeView(); }
  }

  function syncProducts() {
    const grid = document.querySelector('#product-grid');
    if (!grid) return;
    grid.innerHTML = visibleProducts().length ? visibleProducts().map(productCard).join('') : `<div class="empty-state"><span class="empty-state-icon">${icons.search}</span><h3>Walang nahanap na produkto</h3><p>Subukan ang ibang search o piliin ang lahat ng categories.</p><button class="button button-light" type="button" data-action="clear-filter">I-clear ang filter</button></div>`;
  }

  async function loadProducts() {
    try {
      const data = await request('/products?page=1&limit=100');
      state.products = Array.isArray(data) ? data : data?.items || [];
    } catch (error) {
      toast(error.message, 'error');
      state.products = [];
    } finally {
      state.loadingProducts = false;
      render();
    }
  }

  function persistCart() { localStorage.setItem('forge-cart', JSON.stringify(state.cart)); }
  function addToCart(id) {
    const product = state.products.find(item => String(item.productId) === String(id));
    if (!product) return;
    const current = state.cart.find(item => String(item.id) === String(id));
    const available = Number(product.stockQuantity);
    if (current && current.quantity >= available) { toast('Hindi na madadagdagan; hanggang dito na lang ang available stock.', 'error'); return; }
    if (current) current.quantity += 1;
    else state.cart.push({ id: product.productId, productName: product.productName, category: product.category, price: Number(product.price), quantity: 1, stockQuantity: available });
    persistCart();
    render();
    toast(`${product.productName} added to cart.`);
  }

  function changeQuantity(id, delta) {
    const item = state.cart.find(entry => String(entry.id) === String(id));
    if (!item) return;
    item.quantity += Number(delta);
    if (item.quantity < 1) state.cart = state.cart.filter(entry => entry !== item);
    else if (item.quantity > item.stockQuantity) { item.quantity = item.stockQuantity; toast('Hanggang sa available stock lang ang quantity.', 'error'); }
    persistCart(); render(); openCart();
  }

  function openCart() {
    const drawerElement = document.querySelector('.drawer');
    const overlay = document.querySelector('.overlay');
    if (!drawerElement || !overlay) return;
    drawerElement.classList.add('open'); drawerElement.setAttribute('aria-hidden', 'false'); overlay.classList.add('open');
    loadSavedAddress();
  }

  async function loadSavedAddress() {
    if (!state.auth || state.savedAddressLoaded || state.loadingSavedAddress) return;
    if (state.profile) {
      state.savedAddress = state.profile.address || '';
      state.savedAddressLoaded = true;
      const field = document.querySelector('#delivery-address');
    if (field && !field.dataset.edited) field.value = state.savedAddress;
      const hint = document.querySelector('.address-hint');
      if (hint) hint.textContent = state.savedAddress ? 'Saved address filled in. You can change it for this order.' : 'No saved address found. Enter a delivery address.';
      return;
    }
    state.loadingSavedAddress = true;
    const field = document.querySelector('#delivery-address');
    const button = document.querySelector('[data-action="checkout"]');
    if (field) field.placeholder = 'Loading saved address…';
    if (button) { button.disabled = true; button.innerHTML = '<span class="spinner" aria-hidden="true"></span> Loading address…'; }
    try {
      const result = await request('/auth/me');
      state.profile = result?.profile || null;
      state.savedAddress = result?.profile?.address || '';
    } catch {
      state.savedAddress = '';
    } finally {
      state.savedAddressLoaded = true;
      state.loadingSavedAddress = false;
      const currentField = document.querySelector('#delivery-address');
      if (currentField) {
        currentField.placeholder = 'Enter your delivery address';
        if (!currentField.dataset.edited && state.savedAddress) currentField.value = state.savedAddress;
      }
      const hint = document.querySelector('.address-hint');
      if (hint) hint.textContent = state.savedAddress ? 'Saved address filled in. You can change it for this order.' : 'No saved address found. Enter a delivery address.';
      const currentButton = document.querySelector('[data-action="checkout"]');
      if (currentButton) { currentButton.disabled = false; currentButton.textContent = 'Review order'; }
    }
  }

  function closeCart() {
    document.querySelector('.drawer')?.classList.remove('open');
    document.querySelector('.drawer')?.setAttribute('aria-hidden', 'true');
    document.querySelector('.overlay')?.classList.remove('open');
  }

  function openInfo(title, body) {
    const dialog = document.querySelector('#info-dialog');
    const content = document.querySelector('#dialog-content');
    if (!dialog || !content) return;
    content.innerHTML = `<h2>${title}</h2>${body}<div class="dialog-actions"><button type="button" class="button" data-action="dismiss-dialog">Got it</button></div>`;
    dialog.showModal();
  }

  async function openProductDetails(id) {
    const dialog = document.querySelector('#info-dialog');
    const content = document.querySelector('#dialog-content');
    if (!dialog || !content) return;
    content.innerHTML = '<div class="loading">Loading product details…</div>';
    dialog.showModal();
    try {
      const product = await request(`/products/${encodeURIComponent(id)}`);
      const inStock = Number(product.stockQuantity) > 0;
      content.innerHTML = `<div class="product-detail-art">${productSymbol(product.category)}</div><span class="product-category">${escapeHtml(product.category)}</span><h2 class="product-detail-title">${escapeHtml(product.productName)}</h2><p>${escapeHtml(product.description || 'No additional description is available for this product.')}</p><dl class="product-detail-facts"><div><dt>Price</dt><dd>${money(product.price)}</dd></div><div><dt>Availability</dt><dd class="${inStock ? '' : 'stock-out'}">${inStock ? `${Number(product.stockQuantity)} in stock` : 'Out of stock'}</dd></div><div><dt>Product ID</dt><dd>#${escapeHtml(product.productId)}</dd></div></dl><div class="dialog-actions dialog-actions-split"><button type="button" class="button button-light" data-action="dismiss-dialog">Close</button><button type="button" class="button" data-action="add-detail" data-id="${escapeHtml(product.productId)}" ${inStock ? '' : 'disabled'}>${inStock ? 'Add to cart' : 'Out of stock'}</button></div>`;
    } catch (error) {
      content.innerHTML = `<h2>Could not load product</h2><p>${escapeHtml(error.message)}</p><div class="dialog-actions"><button type="button" class="button" data-action="dismiss-dialog">Close</button></div>`;
    }
  }

  function showFormError(id, message) {
    const box = document.querySelector(id);
    if (box) { box.textContent = message; box.classList.add('show'); }
  }

  function setLoading(button, loading, label) {
    if (!button) return;
    button.disabled = loading;
    button.innerHTML = loading ? '<span class="spinner" aria-hidden="true"></span> Please wait…' : label;
  }

  async function submitLogin(form) {
    const button = form.querySelector('[type="submit"]');
    const label = 'Log in';
    const values = new FormData(form);
    const email = String(values.get('email') || '').trim();
    const password = String(values.get('password') || '');
    document.querySelector('#login-error')?.classList.remove('show');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showFormError('#login-error', 'Maglagay ng valid na email address.');
    if (!password) return showFormError('#login-error', 'Ilagay ang iyong password.');
    setLoading(button, true, label);
    try {
      const result = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      setAuth(result, values.has('remember'));
      state.view = 'store'; render();
      await loadProducts();
      toast(`Welcome back, ${result.user?.firstName || 'there'}!`);
    } catch (error) {
      showFormError('#login-error', error.message);
      setLoading(button, false, label);
    }
  }

  async function submitRegister(form) {
    const button = form.querySelector('[type="submit"]');
    const label = 'Create account';
    const values = new FormData(form);
    const fullName = String(values.get('fullName') || '').trim();
    const email = String(values.get('email') || '').trim();
    const password = String(values.get('password') || '');
    const confirmPassword = String(values.get('confirmPassword') || '');
    document.querySelector('#register-error')?.classList.remove('show');
    const parts = fullName.split(/\s+/).filter(Boolean);
    if (parts.length < 2) return showFormError('#register-error', 'Ilagay ang first name at last name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showFormError('#register-error', 'Maglagay ng valid na email address.');
    if (password.length < 8 || password.length > 64 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) return showFormError('#register-error', 'Gumamit ng 8–64 characters na may uppercase, lowercase, numero, at special character.');
    if (password !== confirmPassword) return showFormError('#register-error', 'Hindi magkapareho ang passwords.');
    if (!values.has('terms')) return showFormError('#register-error', 'Kailangan mong sumang-ayon sa Terms and Conditions.');
    setLoading(button, true, label);
    try {
      await request('/auth/register', { method: 'POST', body: JSON.stringify({ firstName: parts[0], lastName: parts.slice(1).join(' '), email, password }) });
      toast('Account created. Mag-log in gamit ang iyong email at password.');
      state.view = 'login'; render();
      const emailField = document.querySelector('#login-form [name="email"]');
      if (emailField) emailField.value = email;
    } catch (error) {
      showFormError('#register-error', error.message);
      setLoading(button, false, label);
    }
  }

  function confirmCheckout() {
    if (!state.auth) { closeCart(); state.view = 'login'; render(); toast('Please log in before placing an order.'); return; }
    if (state.loadingSavedAddress) { toast('Please wait while we load your saved address.'); return; }
    const address = document.querySelector('#delivery-address')?.value.trim();
    if (!address) { toast('Enter a delivery address before continuing.', 'error'); document.querySelector('#delivery-address')?.focus(); return; }
    if (address.length < 5) { toast('Delivery address must be at least 5 characters.', 'error'); document.querySelector('#delivery-address')?.focus(); return; }
    const dialog = document.querySelector('#info-dialog');
    const content = document.querySelector('#dialog-content');
    if (!dialog || !content) return;
    const items = state.cart.map(item => `<div class="checkout-review-item"><span>${escapeHtml(item.productName)} <small>× ${item.quantity}</small></span><strong>${money(Number(item.price) * item.quantity)}</strong></div>`).join('');
    content.innerHTML = `<h2>Review your order</h2><p>Check your items and delivery address before placing the order.</p><div class="checkout-review-items">${items}</div><div class="checkout-review-total"><span>Order total</span><strong>${money(cartTotal())}</strong></div><div class="checkout-review-address"><span>Deliver to</span><strong>${escapeHtml(address)}</strong></div><div class="dialog-actions dialog-actions-split"><button type="button" class="button button-light" data-action="dismiss-dialog">Go back</button><button type="button" class="button" data-action="confirm-checkout">Place order</button></div>`;
    dialog.showModal();
  }

  async function checkout() {
    const address = document.querySelector('#delivery-address')?.value.trim();
    if (!address || address.length < 5) { toast('Enter a valid delivery address before placing your order.', 'error'); document.querySelector('#info-dialog')?.close(); document.querySelector('#delivery-address')?.focus(); return; }
    const button = document.querySelector('[data-action="checkout"]');
    setLoading(button, true, 'Review order');
    try {
      const order = await request('/orders', { method: 'POST', body: JSON.stringify({ deliveryAddress: address, items: state.cart.map(item => ({ productId: Number(item.id), quantity: item.quantity })) }) });
      state.cart = []; persistCart(); closeCart();
      toast(`Order #${order?.orderId ?? ''} placed successfully.`);
      await loadProducts();
    } catch (error) { toast(error.message, 'error'); setLoading(button, false, 'Review order'); }
  }

  async function loadOrders() {
    state.view = 'orders'; state.loadingOrders = true; render();
    try {
      const data = await request('/orders?page=1&limit=50');
      state.orders = Array.isArray(data) ? data : data?.items || [];
    } catch (error) { state.orders = []; toast(error.message, 'error'); }
    finally { state.loadingOrders = false; render(); }
  }

  async function loadOrderDetails(id) {
    if (!state.auth) { navigate('login'); return; }
    state.selectedOrder = state.orders.find(order => String(order.orderId) === String(id)) || state.selectedOrder || { orderId: id };
    state.view = 'order-details';
    state.loadingOrderDetails = true;
    state.orderDetailsError = '';
    state.orderItems = [];
    state.orderPayments = [];
    render();
    try {
      const [detailsResult, paymentsResult] = await Promise.all([
        request(`/orders/${encodeURIComponent(id)}/order-details?page=1&limit=100`),
        request(`/orders/${encodeURIComponent(id)}/payments?page=1&limit=100`),
      ]);
      state.orderItems = Array.isArray(detailsResult) ? detailsResult : detailsResult?.items || [];
      state.orderPayments = Array.isArray(paymentsResult) ? paymentsResult : paymentsResult?.items || [];
    } catch (error) {
      state.orderDetailsError = error.message;
    } finally {
      state.loadingOrderDetails = false;
      render();
    }
  }

  async function loadProfile() {
    if (!state.auth) { navigate('login'); return; }
    state.view = 'profile';
    state.loadingProfile = true;
    state.profileError = '';
    state.profileEditing = false;
    state.profileSaveError = '';
    state.profile = null;
    render();
    try {
      const data = await request('/auth/me');
      state.profile = data?.profile || {};
      state.savedAddress = state.profile.address || '';
      state.savedAddressLoaded = true;
    } catch (error) {
      state.profileError = error.message;
    } finally {
      state.loadingProfile = false;
      render();
    }
  }

  async function saveProfile(form) {
    const values = new FormData(form);
    const phoneNumber = String(values.get('phoneNumber') || '').trim();
    const address = String(values.get('address') || '').trim();
    const button = form.querySelector('[type="submit"]');
    const customerId = state.profile?.customerId || state.auth?.user?.id;
    state.profileSaveError = '';
    document.querySelector('#profile-edit-error')?.classList.remove('show');
    if (phoneNumber && !/^(09|\+639)\d{9}$/.test(phoneNumber)) {
      state.profileSaveError = 'Enter a valid Philippine mobile number, such as 09171234567.';
      return showFormError('#profile-edit-error', state.profileSaveError);
    }
    if (address.length > 255) {
      state.profileSaveError = 'The delivery address must be 255 characters or fewer.';
      return showFormError('#profile-edit-error', state.profileSaveError);
    }
    if (!customerId) {
      state.profileSaveError = 'Could not identify this customer account. Please sign in again.';
      return showFormError('#profile-edit-error', state.profileSaveError);
    }
    state.profileSaving = true;
    setLoading(button, true, 'Save changes');
    try {
      const updated = await request(`/customers/${encodeURIComponent(customerId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ phoneNumber: phoneNumber || null, address }),
      });
      state.profile = {
        ...state.profile,
        ...(updated || {}),
        phoneNumber: updated?.phoneNumber ?? (phoneNumber || null),
        address: updated?.address ?? address,
      };
      state.savedAddress = state.profile.address || '';
      state.savedAddressLoaded = true;
      state.profileEditing = false;
      state.profileSaveError = '';
      toast('Profile updated successfully.');
    } catch (error) {
      state.profileSaveError = error.message;
      showFormError('#profile-edit-error', error.message);
      setLoading(button, false, 'Save changes');
    } finally {
      state.profileSaving = false;
      if (!state.profileEditing) render();
    }
  }

  async function logout() {
    try { await request('/auth/logout', { method: 'POST' }); } catch { /* Local session still needs to end if the API is unavailable. */ }
    clearAuth(); state.view = 'store'; render(); toast('Signed out successfully.');
  }

  function navigate(view) {
    state.view = view;
    render();
    if (view === 'store') document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  app.addEventListener('click', async event => {
    const actionElement = event.target.closest('[data-action]');
    if (!actionElement) return;
    const action = actionElement.dataset.action;
    if (action !== 'mobile-menu') closeMobileMenu();
    if (action === 'mobile-menu') { toggleMobileMenu(); return; }
    if (action === 'home' || action === 'shop') { navigate('store'); if (action === 'shop') setTimeout(() => document.querySelector('#products')?.scrollIntoView({ behavior: 'smooth' }), 0); }
    if (action === 'register' || action === 'login') navigate(action);
    if (action === 'orders') await loadOrders();
    if (action === 'view-order') await loadOrderDetails(actionElement.dataset.id);
    if (action === 'profile' || action === 'account') await loadProfile();
    if (action === 'edit-profile') { state.profileEditing = true; state.profileSaveError = ''; render(); }
    if (action === 'cancel-profile-edit') { state.profileEditing = false; state.profileSaveError = ''; render(); }
    if (action === 'cart') openCart();
    if (action === 'close-cart') closeCart();
    if (action === 'add') addToCart(actionElement.dataset.id);
    if (action === 'details') await openProductDetails(actionElement.dataset.id);
    if (action === 'add-detail') { const id = actionElement.dataset.id; document.querySelector('#info-dialog')?.close(); addToCart(id); }
    if (action === 'quantity') changeQuantity(actionElement.dataset.id, actionElement.dataset.delta);
    if (action === 'remove') { state.cart = state.cart.filter(item => String(item.id) !== String(actionElement.dataset.id)); persistCart(); render(); openCart(); }
    if (action === 'checkout') confirmCheckout();
    if (action === 'confirm-checkout') { document.querySelector('#info-dialog')?.close(); await checkout(); }
    if (action === 'toggle-password') { const input = actionElement.parentElement.querySelector('input'); const shown = input.type === 'text'; input.type = shown ? 'password' : 'text'; actionElement.textContent = shown ? 'Show' : 'Hide'; }
    if (action === 'forgot') openInfo('Password reset', '<p>Hindi pa sinusuportahan ng kasalukuyang store API ang password reset. Makipag-ugnayan sa store administrator para matulungan ka.</p>');
    if (action === 'terms') openInfo('Terms and Conditions', '<p>Sa paggawa ng account, sumasang-ayon kang magbigay ng tamang impormasyon at panatilihing ligtas ang iyong password.</p><ul><li>Gamitin ang account para sa sarili mong orders.</li><li>Maaaring gamitin ang contact at delivery details para maproseso ang order.</li><li>Maaaring tumulong ang store administrator sa account at order concerns.</li></ul><p>Para sa opisyal na privacy o legal terms ng iyong negosyo, palitan ang buod na ito ng aprubadong policy bago mag-publish.</p>');
    if (action === 'about') openInfo('Our promise', '<p>Pinapadali ng Forge &amp; Field ang paghanap ng essentials para sa iyong susunod na project. Ipinapakita ng shop ang kasalukuyang produkto at stock mula sa store API.</p>');
    if (action === 'dismiss-dialog') document.querySelector('#info-dialog')?.close();
    if (action === 'clear-filter') { state.query = ''; state.category = 'All categories'; render(); }
    if (action === 'account') openInfo('Your account', `<p>Naka-sign in bilang <strong>${escapeHtml(state.auth?.user?.email || '')}</strong>.</p><div class="dialog-actions account-dialog-actions"><button type="button" class="button button-light" data-action="dismiss-dialog">Close</button><button type="button" class="button" data-action="logout">Log out</button></div>`);
    if (action === 'logout') await logout();
    if (action === 'benefits') document.querySelector('#benefits')?.scrollIntoView({ behavior: 'smooth' });
  });

  app.addEventListener('input', event => {
    if (event.target.id === 'product-search') { state.query = event.target.value; syncProducts(); }
    if (event.target.id === 'delivery-address') event.target.dataset.edited = 'true';
  });
  app.addEventListener('change', event => {
    if (event.target.id === 'category-filter') { state.category = event.target.value; syncProducts(); }
  });
  app.addEventListener('submit', event => {
    if (event.target.id === 'login-form') { event.preventDefault(); submitLogin(event.target); }
    if (event.target.id === 'register-form') { event.preventDefault(); submitRegister(event.target); }
    if (event.target.id === 'profile-edit-form') { event.preventDefault(); saveProfile(event.target); }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeCart(); closeMobileMenu(); }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.topbar')) closeMobileMenu();
  });

  state.view = state.auth ? 'store' : 'store';
  render();
  loadProducts();
})();

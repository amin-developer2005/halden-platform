/* Halden Arc — browser API client.
   One place for CSRF, the guest cart token, the JSON envelope and money
   formatting. Page scripts never talk to fetch() directly. */
(() => {
  'use strict';

  const boot = window.HaldenBootstrap || {};
  let csrfToken = typeof boot.csrf === 'string' ? boot.csrf : '';
  let cartToken = null;
  let products = Array.isArray(boot.products) ? boot.products.slice() : [];

  const paths = Object.assign({
    csrf: '/csrf-token',
    products: '/products',
    cart: '/cart',
    add: '/cart/add',
    prepare: '/checkout/prepare',
    intent: '/checkout/payment-intent',
    confirm: '/checkout',
  }, boot.paths || {});

  /** Finish tab keys stay wood/black; the catalogue supplies the real slugs. */
  function finishKey(product) {
    const slug = String((product && product.slug) || '');
    if (slug.includes('wood') || slug.includes('cream')) return 'wood';
    if (slug.includes('black')) return 'black';
    return slug || 'wood';
  }

  async function refreshCsrf() {
    const response = await fetch(paths.csrf, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    const payload = await response.json();
    if (payload && payload.success && payload.data && payload.data.token) {
      csrfToken = payload.data.token;
    }
  }

  async function request(path, options = {}, retried = false) {
    const method = String(options.method || 'GET').toUpperCase();
    const headers = Object.assign({ Accept: 'application/json' }, options.headers || {});

    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET' && method !== 'HEAD') {
      if (!csrfToken) await refreshCsrf();
      if (csrfToken) headers['X-CSRF-TOKEN'] = csrfToken;
    }
    if (cartToken) headers['X-Cart-Token'] = cartToken;

    const response = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: options.body === undefined
        ? undefined
        : (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)),
    });

    const returnedToken = response.headers.get('X-Cart-Token');
    if (returnedToken) cartToken = returnedToken;

    let payload;
    try {
      payload = await response.json();
    } catch (_) {
      throw new Error('The server returned an unexpected response.');
    }

    /* A rotated session token is safe to fetch once and replay. */
    if (response.status === 419 && !retried) {
      csrfToken = '';
      await refreshCsrf();
      return request(path, options, true);
    }

    if (!response.ok || payload.success === false) {
      const error = new Error(
        (payload.error && payload.error.message) || 'The request could not be completed.',
      );
      error.code = (payload.error && payload.error.code) || 'http_error';
      error.status = response.status;
      error.details = payload.error && payload.error.details;
      throw error;
    }

    return payload.data;
  }

  function formatMoney(money) {
    if (money === null || money === undefined) return '$0';
    if (typeof money === 'number') money = { minor: Math.round(money * 100), currency: 'USD' };
    if (typeof money === 'string') return money;
    const minor = Number(money.minor || 0);
    const currency = money.currency || 'USD';
    const digits = minor % 100 === 0 ? 0 : 2;
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: 2,
      }).format(minor / 100);
    } catch (_) {
      return currency + ' ' + (minor / 100).toFixed(2);
    }
  }

  async function refreshProducts() {
    try {
      products = await request(paths.products);
    } catch (error) {
      /* The server-rendered bootstrap keeps the page usable. */
      console.warn('Halden: catalogue refresh failed; using server-rendered products.', error);
    }
    try {
      window.dispatchEvent(new CustomEvent('halden:products', { detail: products }));
    } catch (_) {}
    return products;
  }

  window.HaldenApi = {
    paths,
    request,
    formatMoney,
    finishKey,
    products: () => products.slice(),
    productBySlug: slug => products.find(p => p.slug === slug) || null,
    productByFinish: key => products.find(p => finishKey(p) === key) || null,
    refreshProducts,
    cart: () => request(paths.cart),
    add: (slug, quantity = 1) => request(paths.add, {
      method: 'POST',
      body: { product_slug: slug, quantity },
    }),
    setQty: (itemId, quantity) => request(paths.cart + '/items/' + encodeURIComponent(itemId), {
      method: 'PATCH',
      body: { quantity },
    }),
    remove: itemId => request(paths.cart + '/items/' + encodeURIComponent(itemId), { method: 'DELETE' }),
    prepare: details => request(paths.prepare, { method: 'POST', body: details }),
    intent: checkoutId => request(paths.intent, { method: 'POST', body: { checkout_id: checkoutId } }),
    confirm: (checkoutId, paymentIntentId) => request(paths.confirm, {
      method: 'POST',
      body: { checkout_id: checkoutId, payment_intent_id: paymentIntentId },
    }),
    order: (number, email) => request('/orders/' + encodeURIComponent(number) + '?email=' + encodeURIComponent(email)),
    cartToken: () => cartToken,
    csrfToken: () => csrfToken,
  };
})();

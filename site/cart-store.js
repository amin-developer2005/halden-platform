/* Halden Arc — tiny shared cart store. No framework, no network, no payment.
   The cart lives in localStorage on this device so the preview can be explored
   across the home page, cart.html and checkout.html. */
(() => {
  'use strict';

  const KEY = 'halden-cart-v1';
  const PRODUCTS = {
    wood: {
      sku: 'arc-wood',
      name: 'Halden Arc',
      finish: 'Wood & Cream',
      price: 249,
      image: 'assets/cart-wood.webp',
      checkoutImage: 'assets/checkout-wood.webp'
    },
    black: {
      sku: 'arc-black',
      name: 'Halden Arc',
      finish: 'All Black',
      price: 249,
      image: 'assets/cart-black.webp',
      checkoutImage: 'assets/checkout-black.webp'
    }
  };

  const money = n => '$' + Number(n).toLocaleString('en-US');

  /* Items are stored by the short key ("wood" / "black"). Accept the display
     SKU too so an edited or older cart still resolves to a real product. */
  function keyFor(sku) {
    if (PRODUCTS[sku]) return sku;
    return Object.keys(PRODUCTS).find(key => PRODUCTS[key].sku === sku) || null;
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map(item => {
          const key = item && keyFor(item.sku);
          return key ? { sku: key, qty: Math.min(99, Math.max(1, Number(item.qty) || 1)) } : null;
        })
        .filter(Boolean);
    } catch (_) {
      return [];
    }
  }

  function emit() {
    const items = read();
    try { window.dispatchEvent(new CustomEvent('halden:cart', { detail: items })); } catch (_) {}
    return items;
  }

  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (_) {}
    return emit();
  }

  function add(sku) {
    const key = keyFor(sku);
    if (!key) return read();
    const items = read();
    const found = items.find(item => item.sku === key);
    if (found) found.qty = Math.min(99, found.qty + 1);
    else items.push({ sku: key, qty: 1 });
    return write(items);
  }

  function setQty(sku, qty) {
    const key = keyFor(sku);
    if (!key) return read();
    const n = Math.min(99, Math.max(0, Number(qty) || 0));
    const items = read();
    const found = items.find(item => item.sku === key);
    if (!found) return read();
    if (n === 0) return remove(key);
    found.qty = n;
    return write(items);
  }

  function remove(sku) {
    const key = keyFor(sku);
    if (!key) return read();
    return write(read().filter(item => item.sku !== key));
  }

  function clear() {
    return write([]);
  }

  function count(items) {
    return (items || read()).reduce((total, item) => total + item.qty, 0);
  }

  function subtotal(items) {
    return (items || read()).reduce((total, item) => {
      const product = PRODUCTS[item.sku];
      return total + (product ? product.price * item.qty : 0);
    }, 0);
  }

  function product(sku) {
    return PRODUCTS[sku];
  }

  function syncCounts() {
    const n = count();
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = String(n); });
  }

  document.addEventListener('DOMContentLoaded', syncCounts);
  window.addEventListener('halden:cart', syncCounts);
  if (document.readyState !== 'loading') syncCounts();

  window.HaldenCart = {
    PRODUCTS: PRODUCTS,
    money: money,
    read: read,
    add: add,
    setQty: setQty,
    remove: remove,
    clear: clear,
    count: count,
    subtotal: subtotal,
    product: product
  };
})();

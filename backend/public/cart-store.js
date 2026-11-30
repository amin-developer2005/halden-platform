/* Halden Arc — database-backed cart store.
   Keeps the small window.HaldenCart surface used by the page scripts, but the
   source of truth is now the Laravel cart API (session + guest token cookie). */
(() => {
  'use strict';

  const api = window.HaldenApi;
  if (!api) return;

  let snapshot = { items: [], item_count: 0, subtotal: { minor: 0, amount: '0.00', currency: 'USD' }, cart_token: null, owner_type: 'guest' };
  let pending = null;

  function money(amount) {
    return api.formatMoney(amount);
  }

  function product(key) {
    return api.productByFinish(key);
  }

  function emit() {
    try { window.dispatchEvent(new CustomEvent('halden:cart', { detail: snapshot })); } catch (_) {}
    return snapshot;
  }

  function apply(next) {
    if (next && Array.isArray(next.items)) snapshot = next;
    return emit();
  }

  function syncCounts() {
    const n = String(snapshot.item_count || 0);
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = n; });
  }

  async function refresh() {
    try {
      return apply(await api.cart());
    } catch (error) {
      console.warn('Halden: cart could not be loaded.', error);
      return emit();
    }
  }

  async function mutate(operation) {
    if (pending) await pending.catch(() => {});
    let resolvePending;
    pending = new Promise(resolve => { resolvePending = resolve; });
    try {
      const next = await operation();
      return apply(next);
    } catch (error) {
      await refresh();
      throw error;
    } finally {
      resolvePending();
      pending = null;
    }
  }

  const store = {
    money,
    product,
    products: () => api.products(),
    read: () => snapshot.items,
    snapshot: () => snapshot,
    count: () => snapshot.item_count || 0,
    subtotal: () => snapshot.subtotal,
    refresh,
    addBySlug: (slug, quantity = 1) => mutate(() => api.add(slug, quantity)),
    setQty: (itemId, quantity) => mutate(() => api.setQty(itemId, quantity)),
    remove: itemId => mutate(() => api.remove(itemId)),
  };

  window.HaldenCart = store;

  document.addEventListener('DOMContentLoaded', syncCounts);
  window.addEventListener('halden:cart', syncCounts);
  if (document.readyState !== 'loading') syncCounts();

  /* Start the session, read the guest token cookie and load the real cart. */
  store.ready = refresh();
})();

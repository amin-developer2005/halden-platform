/* Halden Arc — design-preview checkout. No payment, no order, no network. */
(() => {
  'use strict';
  const cart = window.HaldenCart;
  if (!cart) return;

  const $ = s => document.querySelector(s);
  const form = $('#checkout-form');
  const summary = $('#checkout-summary');
  const empty = $('#checkout-empty');
  const itemsBox = $('#checkout-items');
  const subtotal = $('#checkout-subtotal');
  const state = $('#checkout-state');
  if (!form || !summary || !empty) return;

  function render() {
    const items = cart.read();
    form.hidden = items.length === 0;
    summary.hidden = items.length === 0;
    empty.hidden = items.length !== 0;
    itemsBox.innerHTML = items.map(item => {
      const p = cart.product(item.sku);
      if (!p) return '';
      return `
        <div class="checkout-line">
          <img src="${p.checkoutImage}" width="120" height="140" loading="lazy" decoding="async"
               alt="Halden Arc in ${p.finish}">
          <div class="checkout-line-copy">
            <p class="checkout-line-name">${p.name}</p>
            <p class="checkout-line-finish">${p.finish} · Qty ${item.qty}</p>
            <p class="checkout-line-price">${cart.money(p.price * item.qty)}</p>
          </div>
        </div>`;
    }).join('');
    if (subtotal) subtotal.textContent = cart.money(cart.subtotal(items));
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!form.checkValidity()) {
      if (state) state.textContent = 'Please add your name, a valid email, address, city and postal code.';
      const bad = $('.field :invalid', form);
      if (bad) bad.focus();
      return;
    }
    if (state) state.textContent = 'Preview only — no order was placed, no payment was taken and nothing was sent.';
  });

  window.addEventListener('halden:cart', render);
  render();
})();

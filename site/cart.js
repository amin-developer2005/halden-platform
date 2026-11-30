/* Halden Arc — cart page behaviour. Local preview only, no payment. */
(() => {
  'use strict';
  const cart = window.HaldenCart;
  if (!cart) return;

  const $ = s => document.querySelector(s);
  const list = $('#cart-list');
  const empty = $('#cart-empty');
  const count = $('#cart-items-count');
  const subtotal = $('#cart-subtotal');
  const checkout = $('#cart-checkout');
  const status = $('#cart-status');
  if (!list || !empty) return;

  function render() {
    const items = cart.read();
    list.hidden = items.length === 0;
    empty.hidden = items.length !== 0;
    list.innerHTML = items.map(item => {
      const p = cart.product(item.sku);
      if (!p) return '';
      return `
        <article class="cart-item">
          <img class="cart-thumb" src="${p.image}" width="140" height="160" loading="lazy" decoding="async"
               alt="Halden Arc in ${p.finish}">
          <div class="cart-item-main">
            <div class="cart-item-top">
              <p class="cart-item-name">${p.name}</p>
              <p class="cart-item-price">${cart.money(p.price)} each</p>
            </div>
            <p class="cart-item-finish">${p.finish}</p>
            <p class="cart-item-fact">Cable included · wired works with the power off</p>
            <div class="cart-item-bottom">
              <div class="qty" role="group" aria-label="Quantity for ${p.finish}">
                <button type="button" data-action="dec" data-sku="${item.sku}"
                        aria-label="Decrease quantity of ${p.finish}" ${item.qty === 1 ? 'disabled' : ''}>−</button>
                <span aria-live="polite">${item.qty}</span>
                <button type="button" data-action="inc" data-sku="${item.sku}"
                        aria-label="Increase quantity of ${p.finish}">+</button>
              </div>
              <p class="cart-item-total">${cart.money(p.price * item.qty)}</p>
            </div>
            <button class="cart-remove" type="button" data-action="remove" data-sku="${item.sku}">Remove</button>
          </div>
        </article>`;
    }).join('');

    if (count) count.textContent = String(cart.count(items));
    if (subtotal) subtotal.textContent = cart.money(cart.subtotal(items));
    if (checkout) {
      const disabled = items.length === 0;
      checkout.classList.toggle('is-disabled', disabled);
      checkout.setAttribute('aria-disabled', String(disabled));
      checkout.tabIndex = disabled ? -1 : 0;
    }
  }

  list.addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const sku = btn.dataset.sku;
    const current = cart.read().find(item => item.sku === sku);
    if (!current) return;
    if (btn.dataset.action === 'inc') cart.setQty(sku, current.qty + 1);
    else if (btn.dataset.action === 'dec') cart.setQty(sku, current.qty - 1);
    else if (btn.dataset.action === 'remove') cart.remove(sku);
    if (status) status.textContent = btn.dataset.action === 'remove'
      ? 'Removed from your cart.'
      : 'Cart updated.';
    render();
  });

  if (checkout) checkout.addEventListener('click', e => {
    if (cart.read().length === 0) e.preventDefault();
  });

  window.addEventListener('halden:cart', render);
  render();
})();

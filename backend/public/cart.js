/* Halden Arc — cart page behaviour, backed by the Laravel cart API. */
(() => {
  'use strict';

  const cart = window.HaldenCart;
  const api = window.HaldenApi;
  if (!cart || !api) return;

  const $ = selector => document.querySelector(selector);
  const list = $('#cart-list');
  const empty = $('#cart-empty');
  const count = $('#cart-items-count');
  const subtotal = $('#cart-subtotal');
  const checkout = $('#cart-checkout');
  const status = $('#cart-status');
  if (!list || !empty) return;

  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  })[character]);

  function render() {
    const items = cart.read();
    list.hidden = items.length === 0;
    empty.hidden = items.length !== 0;
    list.innerHTML = items.map(item => {
      const finish = escapeHtml(item.finish);
      const image = escapeHtml(item.image_path || '');
      const lineTotal = api.formatMoney(item.line_total);
      const unitPrice = api.formatMoney(item.unit_price);
      return `
        <article class="cart-item">
          <img class="cart-thumb" src="${image}" width="140" height="160" loading="lazy" decoding="async"
               alt="Halden Arc in ${finish}">
          <div class="cart-item-main">
            <div class="cart-item-top">
              <p class="cart-item-name">${escapeHtml(item.name)}</p>
              <p class="cart-item-price">${unitPrice} each</p>
            </div>
            <p class="cart-item-finish">${finish}</p>
            <p class="cart-item-fact">Cable included · wired works with the power off</p>
            <div class="cart-item-bottom">
              <div class="qty" role="group" aria-label="Quantity for ${finish}">
                <button type="button" data-action="dec" data-id="${item.id}"
                        aria-label="Decrease quantity of ${finish}" ${item.quantity === 1 ? 'disabled' : ''}>−</button>
                <span aria-live="polite">${item.quantity}</span>
                <button type="button" data-action="inc" data-id="${item.id}"
                        aria-label="Increase quantity of ${finish}">+</button>
              </div>
              <p class="cart-item-total">${lineTotal}</p>
            </div>
            ${item.in_stock === false ? '<p class="cart-item-warning">Not enough stock for this quantity.</p>' : ''}
            <button class="cart-remove" type="button" data-action="remove" data-id="${item.id}">Remove</button>
          </div>
        </article>`;
    }).join('');

    const snapshot = cart.snapshot();
    if (count) count.textContent = String(snapshot.item_count || 0);
    if (subtotal) subtotal.textContent = api.formatMoney(snapshot.subtotal);
    if (checkout) {
      const disabled = items.length === 0;
      checkout.classList.toggle('is-disabled', disabled);
      checkout.setAttribute('aria-disabled', String(disabled));
      checkout.tabIndex = disabled ? -1 : 0;
    }
  }

  list.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const itemId = Number(button.dataset.id);
    const item = cart.read().find(entry => entry.id === itemId);
    if (!item) return;

    list.querySelectorAll('button[data-action]').forEach(el => { el.disabled = true; });
    try {
      if (button.dataset.action === 'inc') await cart.setQty(itemId, item.quantity + 1);
      else if (button.dataset.action === 'dec') await cart.setQty(itemId, item.quantity - 1);
      else if (button.dataset.action === 'remove') await cart.remove(itemId);
      if (status) status.textContent = button.dataset.action === 'remove'
        ? 'Removed from your cart.'
        : 'Cart updated.';
    } catch (error) {
      if (status) status.textContent = error.message || 'Your cart could not be updated.';
    } finally {
      render();
    }
  });

  if (checkout) checkout.addEventListener('click', event => {
    if (cart.read().length === 0) {
      event.preventDefault();
      if (status) status.textContent = 'Add a finish to your cart before checking out.';
    }
  });

  window.addEventListener('halden:cart', render);
  render();
})();

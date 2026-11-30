/* Halden Arc — multi-step demo checkout.
   prepare -> payment intent -> confirm. The gateway is simulated; the order,
   stock check and cart clearing are real backend operations. */
(() => {
  'use strict';

  const cart = window.HaldenCart;
  const api = window.HaldenApi;
  if (!cart || !api) return;

  const $ = selector => document.querySelector(selector);
  const form = $('#checkout-form');
  const summary = $('#checkout-summary');
  const empty = $('#checkout-empty');
  const confirmed = $('#checkout-confirmed');
  const itemsBox = $('#checkout-items');
  const subtotal = $('#checkout-subtotal');
  const state = $('#checkout-state');
  const steps = document.querySelectorAll('.checkout-steps span');
  if (!form || !summary || !empty) return;

  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  })[character]);

  function setStep(index) {
    steps.forEach((step, i) => {
      step.classList.toggle('is-done', i < index);
      step.classList.toggle('is-current', i === index);
    });
  }

  function render() {
    const items = cart.read();
    const placed = confirmed && !confirmed.hidden;
    form.hidden = items.length === 0 || placed;
    summary.hidden = items.length === 0 || placed;
    empty.hidden = items.length !== 0 || placed;
    if (confirmed) confirmed.hidden = !placed;

    itemsBox.innerHTML = items.map(item => `
      <div class="checkout-line">
        <img src="${escapeHtml(item.image_path || '')}" width="120" height="140" loading="lazy" decoding="async"
             alt="Halden Arc in ${escapeHtml(item.finish)}">
        <div class="checkout-line-copy">
          <p class="checkout-line-name">${escapeHtml(item.name)}</p>
          <p class="checkout-line-finish">${escapeHtml(item.finish)} · Qty ${item.quantity}</p>
          <p class="checkout-line-price">${api.formatMoney(item.line_total)}</p>
        </div>
      </div>`).join('');

    if (subtotal) subtotal.textContent = api.formatMoney(cart.subtotal());
  }

  function showConfirmation(order) {
    const number = $('#confirm-order-number');
    const total = $('#confirm-order-total');
    const gateway = $('#confirm-payment');
    if (number) number.textContent = order.order_number;
    if (total) total.textContent = api.formatMoney(order.total);
    if (gateway) {
      gateway.textContent = order.payment && order.payment.simulated
        ? 'Simulated payment — no real transaction was made.'
        : 'Payment recorded by ' + (order.payment ? order.payment.gateway : 'gateway') + '.';
    }
    const link = $('#confirm-order-link');
    if (link) {
      link.href = '/order?order=' + encodeURIComponent(order.order_number)
        + '&email=' + encodeURIComponent(form.elements.namedItem('email').value.trim());
    }
    if (confirmed) confirmed.hidden = false;
    setStep(3);
    render();
    confirmed.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.checkValidity()) {
      if (state) state.textContent = 'Please add your name, a valid email, address, city and postal code.';
      const bad = $('.field :invalid', form);
      if (bad) bad.focus();
      return;
    }

    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      if (state) state.textContent = 'Checking stock and preparing your order…';
      const session = await api.prepare({
        name: form.elements.namedItem('name').value.trim(),
        email: form.elements.namedItem('email').value.trim(),
        address_line1: form.elements.namedItem('address').value.trim(),
        city: form.elements.namedItem('city').value.trim(),
        postal_code: form.elements.namedItem('postal').value.trim(),
        payment_method: 'simulated_card',
      });

      if (state) state.textContent = 'Creating the simulated payment intent…';
      const intent = await api.intent(session.id);

      if (state) state.textContent = 'Confirming your order…';
      const order = await api.confirm(session.id, intent.id);
      if (state) state.textContent = 'Order confirmed.';
      await cart.refresh();
      showConfirmation(order);
    } catch (error) {
      if (state) {
        state.textContent = error.code === 'insufficient_stock'
          ? 'Stock changed while you were checking out: ' + error.message
          : (error.message || 'Checkout could not be completed. Please try again.');
      }
      await cart.refresh();
    } finally {
      submit.disabled = false;
      render();
    }
  });

  window.addEventListener('halden:cart', render);
  render();
})();

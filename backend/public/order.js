/* Halden Arc — persistent order lookup using the real order API. */
(() => {
  'use strict';

  const api = window.HaldenApi;
  if (!api) return;

  const $ = selector => document.querySelector(selector);
  const form = $('#order-lookup-form');
  const summary = $('#order-summary');
  const notFound = $('#order-not-found');
  const state = $('#order-state');
  if (!form || !summary || !notFound) return;

  const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  })[character]);

  const params = new URLSearchParams(location.search);
  const orderInput = $('#lookup-order');
  const emailInput = $('#lookup-email');
  if (params.get('order')) orderInput.value = params.get('order');
  if (params.get('email')) emailInput.value = params.get('email');

  async function lookup(orderNumber, email) {
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    summary.hidden = true;
    notFound.hidden = true;
    if (state) state.textContent = 'Looking up your order…';
    try {
      const order = await api.order(orderNumber, email);
      $('#order-summary-label').textContent = 'Order ' + order.order_number;
      $('#order-status').textContent = order.status;
      $('#order-total').textContent = api.formatMoney(order.total);
      $('#order-payment').textContent = order.payment && order.payment.simulated
        ? 'Simulated payment — no real transaction was made.'
        : 'Payment recorded by ' + (order.payment ? order.payment.gateway : 'gateway') + '.';
      $('#order-items').innerHTML = (order.items || []).map(item => `
        <div class="checkout-line">
          <div class="checkout-line-copy">
            <p class="checkout-line-name">${escapeHtml(item.name)}</p>
            <p class="checkout-line-finish">${escapeHtml(item.finish)} · Qty ${item.quantity}</p>
            <p class="checkout-line-price">${api.formatMoney(item.line_total)}</p>
          </div>
        </div>`).join('');
      summary.hidden = false;
      if (state) state.textContent = 'Order found.';
      history.replaceState(null, '', '/order?order=' + encodeURIComponent(orderNumber) + '&email=' + encodeURIComponent(email));
    } catch (error) {
      notFound.hidden = false;
      if (state) {
        state.textContent = error.status === 404
          ? 'No order matched those details.'
          : (error.message || 'The order could not be loaded.');
      }
    } finally {
      submit.disabled = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.checkValidity()) {
      if (state) state.textContent = 'Please enter the order number and the email used at checkout.';
      const invalid = $('.field :invalid', form);
      if (invalid) invalid.focus();
      return;
    }
    lookup(orderInput.value.trim(), emailInput.value.trim());
  });

  if (orderInput.value && emailInput.value) lookup(orderInput.value.trim(), emailInput.value.trim());
})();

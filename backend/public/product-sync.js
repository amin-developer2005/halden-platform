/* Halden Arc — keeps the approved page copy in step with the catalogue API.
   The HTML remains the authored design; only fields owned by the backend
   (finish names, descriptions, images, price, availability) are replaced. */
(() => {
  'use strict';

  const api = window.HaldenApi;
  if (!api) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const config = $('.finish-config');
  const addButton = $('[data-add-finish]');

  function syncAddButton() {
    if (!config || !addButton) return;
    const product = api.productByFinish(config.dataset.finish || 'wood');
    const unavailable = !product || product.in_stock === false;
    addButton.disabled = unavailable;
    if (unavailable && product) addButton.setAttribute('aria-label', product.finish + ' is out of stock');
  }

  function sync() {
    const products = api.products();
    if (!products.length) return;

    products.forEach(product => {
      const key = api.finishKey(product);
      const tab = $('#finish-tab-' + key);
      if (tab) {
        tab.dataset.productSlug = product.slug;
        const name = $('.finish-option-name', tab);
        if (name) name.textContent = product.finish;
        if (product.in_stock === false) {
          tab.disabled = true;
          tab.setAttribute('aria-disabled', 'true');
        }
      }

      const panel = $('#finish-panel-' + key);
      if (panel) {
        const description = $('.finish-desc', panel);
        if (description && product.description) description.textContent = product.description;
      }

      const photo = $('.finish-photo[data-photo="' + key + '"]');
      if (photo && product.image_path) photo.src = product.image_path;
    });

    const first = products[0];
    const price = api.formatMoney(first.price);
    ['.price', '.price-small', '.order-price'].forEach(selector => {
      const element = $(selector);
      if (element) element.textContent = price;
    });
    ['.menu-foot', '.footer-brand p'].forEach(selector => {
      const element = $(selector);
      if (element) element.textContent = element.textContent.replace(/\$[\d,]+(?:\.\d{2})?/, price);
    });

    syncAddButton();
  }

  window.addEventListener('halden:products', sync);
  if (config) {
    new MutationObserver(syncAddButton).observe(config, { attributes: true, attributeFilter: ['data-finish'] });
  }
  sync();
  api.refreshProducts();
})();

/* Laravel-served Halden frontend ↔ backend integration checks.
   Run with: node review/integration.mjs  (base URL can be passed as argv[2]) */
import { chromium } from '../../.10k/tools/node_modules/playwright-core/index.mjs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
let browser;
for (const channel of ['chrome', 'msedge']) {
  try { browser = await chromium.launch({ channel }); break; } catch (_) {}
}
if (!browser) throw new Error('No Chromium browser available for integration checks');

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

try {
  /* ---------- 1. Real pages, real catalogue, no script errors ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    const response = await page.goto(BASE + '/', { waitUntil: 'load' });
    check('home served by Laravel', response.status() === 200, `status ${response.status()}`);
    await page.waitForTimeout(900);

    const boot = await page.evaluate(() => ({
      products: window.HaldenBootstrap?.products?.map(p => p.finish) || [],
      apiProducts: window.HaldenApi?.products().map(p => p.finish) || [],
      firstPrice: window.HaldenApi?.formatMoney(window.HaldenBootstrap.products[0].price),
      tabNames: [...document.querySelectorAll('.finish-option-name')].map(e => e.textContent.trim()),
      heroReady: !!document.querySelector('.k-media-ready'),
    }));
    check('two catalogue products injected from the database',
      boot.products.length === 2 && boot.apiProducts.length === 2, JSON.stringify(boot.products));
    check('finish tabs rendered from API data',
      boot.tabNames.includes('Wood & Cream') && boot.tabNames.includes('All Black'), JSON.stringify(boot.tabNames));
    check('price formatted from integer minor units', boot.firstPrice === '$249', boot.firstPrice);
    check('cinematic hero still initialises', boot.heroReady, String(boot.heroReady));
    check('home page errors', errors.length === 0, errors.join(' | ') || 'none');
    await ctx.close();
  }

  /* ---------- 2. Add to cart, persistence, quantity, removal ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.HaldenCart?.snapshot);
    await page.evaluate(() => document.getElementById('finishes').scrollIntoView());
    await page.waitForTimeout(350);
    await page.click('#finish-tab-black');
    await page.click('[data-add-finish]');
    await page.waitForFunction(() => document.querySelector('.nav-cart [data-cart-count]')?.textContent.trim() === '1');
    const toast = (await page.locator('#cart-toast-text').textContent()).trim();
    check('add-to-cart uses API and names the chosen finish', toast.includes('All Black'), toast);

    await page.goto(BASE + '/cart', { waitUntil: 'load' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('.cart-item-finish'));
    const filled = await page.evaluate(() => ({
      rows: document.querySelectorAll('.cart-item').length,
      finish: document.querySelector('.cart-item-finish').textContent.trim(),
      qty: document.querySelector('.qty span').textContent.trim(),
      subtotal: document.getElementById('cart-subtotal').textContent.trim(),
      count: document.querySelector('.nav-cart [data-cart-count]').textContent.trim(),
    }));
    check('guest cart persists across page loads with API subtotal',
      filled.rows === 1 && filled.finish === 'All Black' && filled.qty === '1' &&
      filled.subtotal === '$249' && filled.count === '1', JSON.stringify(filled));

    await page.click('.qty [data-action="inc"]');
    await page.waitForFunction(() => document.getElementById('cart-subtotal').textContent.trim() === '$498');
    check('quantity increase calls PATCH and recalculates subtotal', true);
    await page.click('.qty [data-action="dec"]');
    await page.waitForFunction(() => document.getElementById('cart-subtotal').textContent.trim() === '$249');
    check('quantity decrease recalculates subtotal', true);
    await page.click('.cart-remove');
    await page.waitForFunction(() => !document.getElementById('cart-empty').hidden);
    check('remove empties the persisted cart',
      (await page.locator('#cart-subtotal').textContent()).trim() === '$0');
    check('cart page errors', errors.length === 0, errors.join(' | ') || 'none');
    await ctx.close();
  }

  /* ---------- 3. Two finishes through the full checkout ---------- */
  let confirmedOrder = null;
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.HaldenCart?.snapshot);
    await page.evaluate(() => document.getElementById('finishes').scrollIntoView());
    await page.waitForTimeout(300);
    await page.click('[data-add-finish]');
    await page.waitForFunction(() => document.querySelector('.nav-cart [data-cart-count]')?.textContent.trim() === '1');
    await page.click('#finish-tab-black');
    await page.click('[data-add-finish]');
    await page.waitForFunction(() => document.querySelector('.nav-cart [data-cart-count]')?.textContent.trim() === '2');

    await page.goto(BASE + '/cart', { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('.cart-item').length === 2);
    await page.click('#cart-checkout');
    await page.waitForFunction(() => document.querySelectorAll('.checkout-line').length === 2);
    const co = await page.evaluate(() => ({
      lines: document.querySelectorAll('.checkout-line').length,
      subtotal: document.getElementById('checkout-subtotal').textContent.trim(),
      finishes: [...document.querySelectorAll('.checkout-line-finish')].map(e => e.textContent.trim()).join(' / '),
      cardInputs: document.querySelectorAll('input[autocomplete^="cc-"], input[type="number"]').length,
    }));
    check('checkout shows both finishes and exact subtotal',
      co.lines === 2 && co.subtotal === '$498' &&
      co.finishes.includes('Wood & Cream') && co.finishes.includes('All Black'), JSON.stringify(co));
    check('no card fields collected in the demo', co.cardInputs === 0, String(co.cardInputs));

    await page.click('#checkout-form button[type="submit"]');
    check('incomplete form is rejected before any API call',
      (await page.locator('#checkout-state').textContent()).includes('Please add'));
    await page.fill('#co-name', 'Ada Lovelace');
    await page.fill('#co-email', 'ada@example.com');
    await page.fill('#co-address', '1 Analytical Engine Way');
    await page.fill('#co-city', 'London');
    await page.fill('#co-postal', 'SW1A 1AA');
    await page.click('#checkout-form button[type="submit"]');
    await page.waitForSelector('#checkout-confirmed:not([hidden])', { timeout: 20000 });

    confirmedOrder = await page.evaluate(() => ({
      number: document.getElementById('confirm-order-number').textContent.trim(),
      total: document.getElementById('confirm-order-total').textContent.trim(),
      payment: document.getElementById('confirm-payment').textContent.trim(),
      steps: [...document.querySelectorAll('.checkout-steps span')].map(e => e.className).join(' '),
      formHidden: document.getElementById('checkout-form').hidden,
    }));
    check('prepare → intent → confirm issues a demo order',
      /^HDN-/.test(confirmedOrder.number) && confirmedOrder.total === '$498' &&
      confirmedOrder.payment.includes('Simulated payment') && confirmedOrder.formHidden,
      JSON.stringify(confirmedOrder));
    check('all three checkout steps complete',
      (confirmedOrder.steps.match(/is-done/g) || []).length === 3, confirmedOrder.steps);

    const lookup = await page.evaluate(async number => {
      const good = await fetch('/orders/' + encodeURIComponent(number) + '?email=ada@example.com');
      const bad = await fetch('/orders/' + encodeURIComponent(number));
      return { good: good.status, bad: bad.status };
    }, confirmedOrder.number);
    check('guest order lookup requires the order email',
      lookup.good === 200 && lookup.bad === 404, JSON.stringify(lookup));

    /* The confirmation links to a persistent order page backed by the same API. */
    const orderHref = await page.locator('#confirm-order-link').getAttribute('href');
    check('confirmation links to the order details page',
      orderHref.includes('/order?order=') && orderHref.includes('email=ada%40example.com'), orderHref);
    await page.click('#confirm-order-link');
    await page.waitForSelector('#order-summary:not([hidden])', { timeout: 15000 });
    const orderPage = await page.evaluate(() => ({
      number: document.getElementById('order-summary-label').textContent.trim(),
      total: document.getElementById('order-total').textContent.trim(),
      lines: document.querySelectorAll('#order-items .checkout-line').length,
      payment: document.getElementById('order-payment').textContent.trim(),
    }));
    check('order page renders the persisted order from the API',
      orderPage.number.includes(confirmedOrder.number) && orderPage.total === '$498' &&
      orderPage.lines === 2 && orderPage.payment.includes('Simulated payment'), JSON.stringify(orderPage));

    await page.goto(BASE + '/order?order=' + encodeURIComponent(confirmedOrder.number) + '&email=wrong@example.com', { waitUntil: 'load' });
    await page.waitForSelector('#order-not-found:not([hidden])', { timeout: 15000 });
    check('order page refuses a different email',
      !(await page.locator('#order-summary').isVisible()), 'not-found panel shown');

    await page.goto(BASE + '/cart', { waitUntil: 'load' });
    await page.waitForFunction(() => !!window.HaldenCart?.snapshot);
    check('cart is emptied after the order', (await page.locator('#cart-subtotal').textContent()).trim() === '$0');
    check('checkout page errors', errors.length === 0, errors.join(' | ') || 'none');
    await ctx.close();
  }

  /* A browser legitimately sends Laravel's XSRF-TOKEN cookie; a tokenless
     non-browser client must still be refused. */
  {
    const csrfResponse = await fetch(BASE + '/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_slug: 'halden-arc-wood-cream', quantity: 1 }),
    });
    const csrfPayload = await csrfResponse.json();
    check('CSRF protection rejects tokenless writes',
      csrfResponse.status === 419 && csrfPayload.error?.code === 'csrf_token_mismatch',
      JSON.stringify({ status: csrfResponse.status, code: csrfPayload.error?.code }));
  }

  /* ---------- 4. Out-of-stock handling ---------- */
  if (confirmedOrder) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    await page.waitForFunction(() => window.HaldenApi?.products().length === 2);
    const notFound = await page.evaluate(async () => {
      try {
        await window.HaldenApi.add('not-a-real-product', 1);
        return 'no error';
      } catch (error) { return error.code + ':' + error.status; }
    });
    check('API errors are surfaced to the page client',
      notFound === 'validation_failed:422', notFound);
    await ctx.close();
  }

  /* ---------- 5. Breakpoints and reduced motion ---------- */
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    for (const path of ['/', '/cart', '/checkout', '/order']) {
      for (const width of [360, 375, 390, 720, 768, 900, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(BASE + path, { waitUntil: 'load' });
        await page.waitForTimeout(160);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        check(`no horizontal overflow ${path} @${width}px`, overflow <= 1, String(overflow));
      }
    }
    await ctx.close();

    const reduced = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const reducedPage = await reduced.newPage();
    await reducedPage.goto(BASE + '/', { waitUntil: 'load' });
    await reducedPage.waitForFunction(() => window.HaldenApi?.products().length === 2);
    await reducedPage.click('#finish-tab-black');
    const state = await reducedPage.evaluate(() => ({
      finish: document.querySelector('.finish-config').dataset.finish,
      panel: document.getElementById('finish-panel-black').hidden,
    }));
    check('finish swap works under reduced motion', state.finish === 'black' && !state.panel, JSON.stringify(state));
    await reduced.close();
  }
} finally {
  await browser.close();
}

const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length) process.exitCode = 1;

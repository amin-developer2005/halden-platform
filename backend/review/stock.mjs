/* Out-of-stock UI check. Requires the Wood & Cream seed stock to be set to 0
   in the running database; restores nothing — the caller does that. */
import { chromium } from '../../.10k/tools/node_modules/playwright-core/index.mjs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForFunction(() => window.HaldenApi?.products().length === 2);

const result = await page.evaluate(async () => {
  const wood = window.HaldenApi.products().find(p => p.slug.includes('wood'));
  let apiError = 'no error';
  try { await window.HaldenApi.add(wood.slug, 1); }
  catch (error) { apiError = error.code + ':' + error.status; }
  return {
    apiError,
    tabDisabled: document.getElementById('finish-tab-wood').disabled,
    addDisabled: document.querySelector('[data-add-finish]').disabled,
  };
});

console.log(JSON.stringify(result, null, 2));
await browser.close();
process.exitCode = result.apiError === 'insufficient_stock:409' && result.tabDisabled && result.addDisabled ? 0 : 1;

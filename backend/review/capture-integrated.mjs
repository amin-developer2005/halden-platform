/* Visual capture of the Laravel-served pages after real API interactions. */
import { chromium } from '../../.10k/tools/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const OUT = 'review/shots';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto(BASE + '/', { waitUntil: 'load' });
try { await page.waitForSelector('.k-media-ready', { timeout: 15000 }); } catch (_) {}
await page.waitForTimeout(900);
await page.evaluate(() => window.scrollTo({ top: document.getElementById('finishes').offsetTop, behavior: 'instant' }));
await page.waitForTimeout(1600);
await page.screenshot({ path: `${OUT}/laravel-home-finishes.png` });

await page.waitForFunction(() => !!window.HaldenCart?.snapshot);
await page.click('[data-add-finish]');
await page.waitForFunction(() => document.querySelector('.nav-cart [data-cart-count]')?.textContent.trim() === '1');
await page.click('#finish-tab-black');
await page.click('[data-add-finish]');
await page.waitForFunction(() => document.querySelector('.nav-cart [data-cart-count]')?.textContent.trim() === '2');

await page.goto(BASE + '/cart', { waitUntil: 'load' });
await page.waitForFunction(() => document.querySelectorAll('.cart-item').length === 2);
await page.screenshot({ path: `${OUT}/laravel-cart.png` });

await page.click('#cart-checkout');
await page.waitForFunction(() => document.querySelectorAll('.checkout-line').length === 2);
await page.fill('#co-name', 'Ada Lovelace');
await page.fill('#co-email', 'ada@example.com');
await page.fill('#co-address', '1 Analytical Engine Way');
await page.fill('#co-city', 'London');
await page.fill('#co-postal', 'SW1A 1AA');
await page.click('#checkout-form button[type="submit"]');
await page.waitForSelector('#checkout-confirmed:not([hidden])', { timeout: 20000 });
await page.screenshot({ path: `${OUT}/laravel-order-confirmed.png` });

await page.click('#confirm-order-link');
await page.waitForSelector('#order-summary:not([hidden])', { timeout: 15000 });
await page.screenshot({ path: `${OUT}/laravel-order-details.png` });

await browser.close();
console.log('Captured:', fs.readdirSync(OUT).filter(f => f.startsWith('laravel-')).join(', '));

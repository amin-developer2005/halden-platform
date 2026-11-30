/* Design parity checks against the Laravel-served homepage:
   film-frame determinism, hero CTA, FAQ and the listen-mode diagram. */
import { chromium } from '../../.10k/tools/node_modules/playwright-core/index.mjs';

const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const results = [];
const check = (name, ok, detail = '') => {
  results.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};

await page.goto(BASE + '/', { waitUntil: 'load' });
try { await page.waitForSelector('.k-media-ready', { timeout: 15000 }); } catch (_) {}
await page.waitForTimeout(800);

const range = 3600;
const read = () => page.evaluate(() => {
  const video = document.querySelector('video[data-k-scrub]');
  const transform = selector => document.querySelector(selector).style.transform;
  return {
    t: +video.currentTime.toFixed(3),
    h1: transform('[data-drive="h1"]'),
    em: transform('[data-drive="em"]'),
    b3: transform('[data-drive="b3"]'),
  };
});
/* Video scrubbing can settle a few milliseconds apart under load; compare at
   display precision (2 decimals), not at floating-point frame precision. */
const normalise = state => ({
  t: Math.round(state.t * 100) / 100,
  h1: state.h1.replace(/-?\d+\.?\d*/g, n => String(Math.round(Number(n) * 100) / 100)),
  em: state.em.replace(/-?\d+\.?\d*/g, n => String(Math.round(Number(n) * 100) / 100)),
  b3: state.b3.replace(/-?\d+\.?\d*/g, n => String(Math.round(Number(n) * 100) / 100)),
});
const sameState = (x, y) => JSON.stringify(normalise(x)) === JSON.stringify(normalise(y));

const go = async fraction => {
  await page.evaluate(y => scrollTo(0, y), Math.round(fraction * range));
  await page.waitForFunction(() => {
    const video = document.querySelector('video[data-k-scrub]');
    const samples = (window.__haldenMotionSamples ||= []);
    samples.push(Number((video?.currentTime ?? 0).toFixed(4)));
    if (samples.length > 4) samples.shift();
    return samples.length === 4 && Math.max(...samples) - Math.min(...samples) < 0.0005;
  }, null, { polling: 80, timeout: 8000 });
  await page.waitForTimeout(100);
};

await go(0.80); const a = await read();
await go(0.15); await go(0.80); const b = await read();
await go(1.0); await go(0.35); await go(0.80); const c = await read();
check('same film frame reproduces the same type after reverse scroll', sameState(a, b), `${a.t} / ${b.t}`);
check('same film frame reproduces the same type after arbitrary seek', sameState(a, c), `${a.t} / ${c.t}`);
await go(0.06); const moving1 = await read();
await go(0.95); await go(0.06); const moving2 = await read();
check('type is deterministic while the shot is moving', sameState(moving1, moving2), `${moving1.t} / ${moving2.t}`);
check('headline transform changes across the film', moving1.h1 !== a.h1);

await go(0.90);
const cta = await page.locator('.hero-cta').evaluate(el => getComputedStyle(el).visibility + '/' + getComputedStyle(el).opacity);
check('hero CTA is visible at the end of the film', cta.includes('visible') && !cta.endsWith('/0'), cta);
await page.click('.hero-cta');
await page.waitForTimeout(500);
check('hero CTA reaches the finish selector', (await page.evaluate(() => location.hash)) === '#finishes');

await page.evaluate(() => document.getElementById('questions').scrollIntoView());
await page.waitForTimeout(600);
await page.click('.faq-item button');
check('FAQ opens', await page.locator('#a1').isVisible());
await page.click('.faq-item:nth-child(2) button');
check('FAQ is single-open', !(await page.locator('#a1').isVisible()) && await page.locator('#a2').isVisible());

await page.evaluate(() => document.getElementById('listen').scrollIntoView());
await page.waitForTimeout(900);
const listenState = () => page.evaluate(() => ({
  key: document.querySelector('.listen-mode').dataset.mode,
  bothReadable: [...document.querySelectorAll('.listen-card-copy')].every(el =>
    el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'),
  wirelessOpacity: +getComputedStyle(document.querySelector('.link-wireless')).opacity,
  wiredOpacity: +getComputedStyle(document.querySelector('.link-wired')).opacity,
  cableOffset: parseFloat(getComputedStyle(document.querySelector('#cable-path')).strokeDashoffset),
}));
const wireless = await listenState();
check('both listening modes are readable at rest', wireless.bothReadable);
check('wireless is the default diagram', wireless.key === 'wireless' && wireless.wirelessOpacity === 1 && wireless.wiredOpacity === 0);
await page.click('#tab-wired');
await page.waitForTimeout(1200);
const wired = await listenState();
check('wired selection draws the cable and hides radio waves',
  wired.key === 'wired' && wired.wiredOpacity === 1 && wired.wirelessOpacity === 0 && wired.cableOffset === 0,
  JSON.stringify(wired));

await ctx.close();
await browser.close();
const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} design checks passed.`);
if (passed !== results.length) process.exitCode = 1;

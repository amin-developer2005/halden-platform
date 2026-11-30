import { chromium } from '../.10k/tools/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const URL = 'http://127.0.0.1:8080/';
let browser;
for (const c of ['chrome', 'msedge']) {
  try { browser = await chromium.launch({ channel: c }); break; } catch {}
}
if (!browser) throw new Error('No Chromium browser available');
fs.mkdirSync('review/shots', { recursive: true });

async function open(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  await pg.goto(URL, { waitUntil: 'load' });
  try { await pg.waitForSelector('.k-media-ready', { timeout: 15000 }); } catch {}
  await pg.waitForTimeout(900);
  return { ctx, pg, errors };
}

/* desktop hero at several points in the film */
{
  const { ctx, pg, errors } = await open({ width: 1440, height: 900 });
  const range = 5 * 900 - 900;
  for (const p of [0.06, 0.20, 0.45, 0.80, 1.0]) {
    await pg.evaluate(y => window.scrollTo(0, y), Math.round(p * range));
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: `review/shots/desk-${String(Math.round(p * 100)).padStart(3, '0')}.png` });
  }
  /* lower sections, settled */
  for (const id of ['arc', 'evening', 'listen', 'finishes', 'details', 'questions', 'order']) {
    await pg.evaluate(sel => {
      const el = document.getElementById(sel);
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100);
    }, id);
    await pg.waitForTimeout(1500);
    await pg.screenshot({ path: `review/shots/section-${id}.png` });
  }
  /* the expanding material picture at three points in its own scroll range */
  const matTop = await pg.evaluate(() => {
    const el = document.getElementById('material');
    return el.getBoundingClientRect().top + window.scrollY;
  });
  for (const p of [0.05, 0.55, 0.95]) {
    await pg.evaluate(y => window.scrollTo(0, y), Math.round(matTop + p * 2 * 900));
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: `review/shots/material-${String(Math.round(p * 100)).padStart(3, '0')}.png` });
  }
  /* finish configurator — both selected states, in context and as a full section */
  for (const key of ['wood', 'black']) {
    await pg.evaluate(k => {
      const el = document.getElementById('finishes');
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 100);
      document.querySelector('.finish-option[data-finish="' + k + '"]').click();
    }, key);
    await pg.waitForTimeout(1000);
    await pg.screenshot({ path: `review/shots/section-finishes-${key}.png` });
    await pg.locator('#finishes').screenshot({ path: `review/shots/finish-full-${key}.png` });
  }
  /* your day. your way. — the three scroll-driven steps, in context and as a frame */
  for (const key of ['wood', 'black', 'detail']) {
    await pg.evaluate(k => {
      const s = document.getElementById('your-day');
      const total = s.offsetHeight - innerHeight;
      const f = { wood: 0.02, black: 0.5, detail: 0.98 }[k];
      window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY + f * total);
    }, key);
    await pg.waitForTimeout(1250);
    await pg.screenshot({ path: `review/shots/section-day-${key}.png` });
    await pg.locator('#your-day .day-sticky').screenshot({ path: `review/shots/day-frame-${key}.png` });
  }
  /* listen comparison — both modes, in context and as a full section */
  for (const key of ['wireless', 'wired']) {
    await pg.evaluate(k => {
      const s = document.getElementById('listen');
      window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 100);
      document.querySelector('#tab-' + k).click();
      const nav = document.querySelector('#nav'); if (nav) nav.style.visibility = 'hidden';
      const skip = document.querySelector('.skip'); if (skip) skip.style.visibility = 'hidden';
    }, key);
    await pg.waitForTimeout(1200);
    await pg.locator('#listen').screenshot({ path: `review/shots/listen-full-${key}.png` });
    await pg.evaluate(() => {
      const nav = document.querySelector('#nav'); if (nav) nav.style.visibility = '';
      const skip = document.querySelector('.skip'); if (skip) skip.style.visibility = '';
    });
    await pg.screenshot({ path: `review/shots/section-listen-${key}.png` });
  }
  /* functional states: wired tab, faq open, form error */
  await pg.evaluate(() => document.getElementById('listen').scrollIntoView());
  await pg.waitForTimeout(600);
  await pg.click('#tab-wired');
  await pg.waitForTimeout(1100);
  await pg.screenshot({ path: 'review/shots/state-wired.png' });
  await pg.evaluate(() => document.getElementById('questions').scrollIntoView());
  await pg.waitForTimeout(600);
  await pg.click('.faq-item button');
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: 'review/shots/state-faq.png' });
  console.log('desktop errors:', errors.length ? errors : 'none');
  await ctx.close();
}

/* phone: hero beats + a settled lower section */
{
  const { ctx, pg, errors } = await open({ width: 390, height: 844 });
  const range = 5 * 844 - 844;
  for (const p of [0.06, 0.42, 0.88, 1.0]) {
    await pg.evaluate(y => window.scrollTo(0, y), Math.round(p * range));
    await pg.waitForTimeout(700);
    await pg.screenshot({ path: `review/shots/phone-${String(Math.round(p * 100)).padStart(3, '0')}.png` });
  }
  await pg.evaluate(() => document.getElementById('details').scrollIntoView());
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: 'review/shots/phone-details.png' });
  for (const key of ['wireless', 'wired']) {
    await pg.evaluate(k => {
      const s = document.getElementById('listen');
      window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY - 76);
      document.querySelector('#tab-' + k).click();
      const nav = document.querySelector('#nav'); if (nav) nav.style.visibility = 'hidden';
      const skip = document.querySelector('.skip'); if (skip) skip.style.visibility = 'hidden';
    }, key);
    await pg.waitForTimeout(1100);
    await pg.locator('#listen').screenshot({ path: `review/shots/phone-listen-full-${key}.png` });
  }
  for (const key of ['wood', 'black']) {
    await pg.evaluate(k => {
      const el = document.getElementById('finishes');
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76);
      document.querySelector('.finish-option[data-finish="' + k + '"]').click();
    }, key);
    await pg.waitForTimeout(1000);
    await pg.locator('#finishes').screenshot({ path: `review/shots/phone-finish-full-${key}.png` });
  }
  for (const key of ['wood', 'black', 'detail']) {
    await pg.evaluate(k => {
      const s = document.getElementById('your-day');
      const total = s.offsetHeight - innerHeight;
      const f = { wood: 0.02, black: 0.5, detail: 0.98 }[k];
      window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY + f * total);
    }, key);
    await pg.waitForTimeout(1250);
    await pg.screenshot({ path: `review/shots/phone-day-${key}.png` });
  }
  console.log('phone errors:', errors.length ? errors : 'none');
  await ctx.close();
}

/* cart + checkout — empty and filled, desktop and phone */
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const { ctx, pg, errors } = await open(vp);
  const tag = vp.width === 1440 ? 'desk' : 'phone';
  await pg.evaluate(() => localStorage.clear());
  await pg.goto(URL + 'cart.html', { waitUntil: 'load' });
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: `review/shots/${tag}-cart-empty.png`, fullPage: true });
  await pg.evaluate(() => {
    localStorage.setItem('halden-cart-v1', JSON.stringify([{ sku: 'wood', qty: 1 }, { sku: 'black', qty: 2 }]));
    window.dispatchEvent(new Event('halden:cart'));
  });
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: `review/shots/${tag}-cart-filled.png`, fullPage: true });
  await pg.goto(URL + 'checkout.html', { waitUntil: 'load' });
  await pg.waitForTimeout(450);
  await pg.screenshot({ path: `review/shots/${tag}-checkout.png`, fullPage: true });
  await pg.evaluate(() => localStorage.clear());
  await pg.goto(URL + 'checkout.html', { waitUntil: 'load' });
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: `review/shots/${tag}-checkout-empty.png`, fullPage: true });
  console.log(`${tag} cart errors:`, errors.length ? errors : 'none');
  await ctx.close();
}

/* reduced motion / static hero composition */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: 'review/shots/static-hero.png' });
  await ctx.close();
}

await browser.close();
console.log('captures done');

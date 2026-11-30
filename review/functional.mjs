import { chromium } from '../.10k/tools/node_modules/playwright-core/index.mjs';

const URL = 'http://127.0.0.1:8080/';
let browser;
for (const c of ['chrome', 'msedge']) { try { browser = await chromium.launch({ channel: c }); break; } catch {} }
if (!browser) throw new Error('No Chromium browser available');
const out = [];
const log = (k, v) => { out.push(`${k}: ${v}`); };

/* ---------- desktop: type determinism against the presented frame ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL, { waitUntil: 'load' });
  try { await pg.waitForSelector('.k-media-ready', { timeout: 15000 }); } catch {}
  await pg.waitForTimeout(800);
  const range = 3600;
  const read = () => pg.evaluate(() => {
    const v = document.querySelector('video[data-k-scrub]');
    const g = s => document.querySelector(s).style.transform;
    return { t: +v.currentTime.toFixed(3), h1: g('[data-drive="h1"]'), em: g('[data-drive="em"]'), b3: g('[data-drive="b3"]') };
  });
  const go = async p => { await pg.evaluate(y => scrollTo(0, y), Math.round(p * range)); await pg.waitForTimeout(650); };

  await go(0.80); const a = await read();
  await go(0.15); await go(0.80); const b = await read();
  await go(1.0); await go(0.35); await go(0.80); const c = await read();
  log('frame time forward / reverse / arbitrary seek', `${a.t} / ${b.t} / ${c.t}`);
  log('same frame -> same type state (forward vs reverse)', JSON.stringify(a) === JSON.stringify(b) ? 'PASS' : 'FAIL');
  log('same frame -> same type state (after arbitrary seek)', JSON.stringify(a) === JSON.stringify(c) ? 'PASS' : 'FAIL');
  log('headline transform at t=' + a.t, a.h1 || '(none)');

  /* the same test while the type is actually moving (shot A / shot B) */
  await go(0.06); const m1 = await read();
  await go(0.95); await go(0.06); const m2 = await read();
  log('moving-frame time', `${m1.t} / ${m2.t}`);
  log('moving-frame type state reproducible', JSON.stringify(m1) === JSON.stringify(m2) ? 'PASS' : 'FAIL');
  log('moving headline transform', m1.h1 || '(none)');
  await go(0.32); const m3 = await read();
  log('italic drift at shot B', m3.em || '(none)');
  log('headline transform differs across film', m1.h1 !== a.h1 ? 'PASS' : 'FAIL');

  /* hero CTA appears at the end and is clickable */
  await go(0.90);
  log('hero CTA visible at p=0.90', await pg.locator('.hero-cta').evaluate(e => getComputedStyle(e).visibility + '/' + getComputedStyle(e).opacity));
  await pg.click('.hero-cta');
  await pg.waitForTimeout(500);
  log('hero CTA opens the finish selector', await pg.evaluate(() => location.hash) === '#finishes' ? 'PASS' : 'FAIL');

  /* FAQ */
  await pg.evaluate(() => document.getElementById('questions').scrollIntoView());
  await pg.waitForTimeout(600);
  await pg.click('.faq-item button');
  log('FAQ opens', await pg.locator('#a1').isVisible() ? 'PASS' : 'FAIL');
  await pg.click('.faq-item:nth-child(2) button');
  log('FAQ is single-open', !(await pg.locator('#a1').isVisible()) && (await pg.locator('#a2').isVisible()) ? 'PASS' : 'FAIL');

  /* contact section and every contact-form reference are gone */
  const contactGone = await pg.evaluate(() => ({
    section: !!document.getElementById('contact'),
    form: !!document.getElementById('enquiry'),
    links: document.querySelectorAll('a[href*="contact"]').length,
    text: /Say hello|Ask us anything|Send enquiry|Questions before you buy|available on request/i.test(document.body.textContent)
  }));
  log('contact section, form, links and copy removed',
    !contactGone.section && !contactGone.form && contactGone.links === 0 && !contactGone.text
      ? 'PASS' : 'FAIL (' + JSON.stringify(contactGone) + ')');

  /* listen: both modes readable at rest; selection drives the diagram */
  await pg.evaluate(() => document.getElementById('listen').scrollIntoView());
  await pg.waitForTimeout(900);
  const lState = () => pg.evaluate(() => ({
    key: document.querySelector('.listen-mode').dataset.mode,
    wChecked: document.querySelector('#tab-wireless').getAttribute('aria-checked'),
    rChecked: document.querySelector('#tab-wired').getAttribute('aria-checked'),
    bothCardsReadable: [...document.querySelectorAll('.listen-card-copy')]
      .every(e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'),
    when: [...document.querySelectorAll('.listen-when')].map(e => e.textContent.trim()).join(' / '),
    index: document.querySelector('#listen-stage-index').textContent.trim(),
    name: document.querySelector('#listen-stage-name').textContent.trim(),
    fact: document.querySelector('#listen-stage-fact').textContent.trim(),
    cableOffset: parseFloat(getComputedStyle(document.querySelector('#cable-path')).strokeDashoffset),
    wirelessOpacity: +getComputedStyle(document.querySelector('.link-wireless')).opacity,
    wiredOpacity: +getComputedStyle(document.querySelector('.link-wired')).opacity
  }));
  const lw = await lState();
  log('both mode explanations readable without interaction',
    lw.bothCardsReadable && lw.when === 'On the move / At the desk' ? 'PASS' : 'FAIL (' + JSON.stringify(lw) + ')');
  log('default = Wireless, caption + diagram aligned',
    lw.key === 'wireless' && lw.wChecked === 'true' && lw.rChecked === 'false' &&
    lw.index === '01 / 02' && lw.name === 'Wireless' && lw.wirelessOpacity === 1 && lw.wiredOpacity === 0
      ? 'PASS' : 'FAIL (' + JSON.stringify(lw) + ')');
  await pg.click('#tab-wired');
  await pg.waitForTimeout(1200);
  const lr = await lState();
  log('Wired updates card, cable, caption and live status',
    lr.key === 'wired' && lr.rChecked === 'true' && lr.wChecked === 'false' &&
    lr.index === '02 / 02' && lr.name === 'Wired' && lr.wiredOpacity === 1 &&
    lr.wirelessOpacity === 0 && lr.cableOffset === 0
      ? 'PASS' : 'FAIL (' + JSON.stringify(lr) + ')');
  log('both explanations stay visible after switching', lr.bothCardsReadable ? 'PASS' : 'FAIL');
  log('exact Wireless copy', (await pg.locator('#panel-wireless').textContent()).trim());
  log('exact Wired copy', (await pg.locator('#panel-wired').textContent()).trim());
  await pg.focus('#tab-wired');
  await pg.keyboard.press('ArrowLeft');
  log('keyboard ArrowLeft returns to Wireless', (await pg.locator('#tab-wireless').getAttribute('aria-checked')) === 'true' ? 'PASS' : 'FAIL');
  await pg.keyboard.press('End');
  log('keyboard End selects Wired', (await pg.locator('#tab-wired').getAttribute('aria-checked')) === 'true' ? 'PASS' : 'FAIL');
  await pg.keyboard.press('Home');
  log('keyboard Home selects Wireless', (await pg.locator('#tab-wireless').getAttribute('aria-checked')) === 'true' ? 'PASS' : 'FAIL');

  /* finish configurator: copy, photograph, caption, a11y and keyboard all move together */
  await pg.evaluate(() => document.getElementById('finishes').scrollIntoView());
  await pg.waitForTimeout(700);
  const fState = () => pg.evaluate(() => {
    const cfg = document.querySelector('.finish-config');
    const on = s => document.querySelector(s);
    return {
      key: cfg.dataset.finish,
      woodPanel: !on('#finish-panel-wood').hidden,
      blackPanel: !on('#finish-panel-black').hidden,
      woodPhoto: on('.finish-photo[data-photo="wood"]').classList.contains('is-on'),
      blackPhoto: on('.finish-photo[data-photo="black"]').classList.contains('is-on'),
      woodHidden: on('.finish-photo[data-photo="wood"]').getAttribute('aria-hidden'),
      blackHidden: on('.finish-photo[data-photo="black"]').getAttribute('aria-hidden'),
      name: on('#finish-caption-name').textContent.trim(),
      index: on('#finish-caption-index').textContent.trim(),
      status: on('#finish-status').textContent.trim(),
      ctaY: Math.round(on('.finish-action .btn').getBoundingClientRect().top),
      loaded: [...document.querySelectorAll('.finish-photo')].every(i => i.naturalWidth > 0)
    };
  });
  const fw = await fState();
  log('finish default = Wood & Cream, photo + copy + caption aligned',
    fw.key === 'wood' && fw.woodPanel && !fw.blackPanel && fw.woodPhoto && !fw.blackPhoto &&
    fw.name === 'Wood & Cream' && fw.index === '01 / 02' && fw.loaded ? 'PASS' : 'FAIL (' + JSON.stringify(fw) + ')');
  await pg.click('#finish-tab-black');
  await pg.waitForTimeout(800);
  const fb = await fState();
  log('All Black swaps copy, photo, caption and aria state',
    fb.key === 'black' && !fb.woodPanel && fb.blackPanel && !fb.woodPhoto && fb.blackPhoto &&
    fb.woodHidden === 'true' && fb.blackHidden === 'false' &&
    fb.name === 'All Black' && fb.index === '02 / 02' && fb.status.includes('All Black') ? 'PASS' : 'FAIL (' + JSON.stringify(fb) + ')');
  log('CTA stays put when the finish copy changes', Math.abs(fb.ctaY - fw.ctaY) <= 2 ? 'PASS' : 'FAIL (' + fw.ctaY + ' -> ' + fb.ctaY + ')');
  log('exact Wood copy', (await pg.locator('#finish-panel-wood .finish-desc').textContent()).trim());
  log('exact All Black copy', (await pg.locator('#finish-panel-black .finish-desc').textContent()).trim());
  await pg.focus('#finish-tab-black');
  await pg.keyboard.press('ArrowLeft');
  log('finish keyboard ArrowLeft -> Wood & Cream', await pg.locator('#finish-tab-wood').getAttribute('aria-selected') === 'true' ? 'PASS' : 'FAIL');
  await pg.keyboard.press('End');
  log('finish keyboard End -> All Black', await pg.locator('#finish-tab-black').getAttribute('aria-selected') === 'true' ? 'PASS' : 'FAIL');
  await pg.evaluate(() => localStorage.removeItem('halden-cart-v1'));
  const wantedFinish = await pg.evaluate(() => document.querySelector('.finish-config').dataset.finish);
  await pg.click('#finishes .finish-action .btn');
  await pg.waitForTimeout(250);
  const added = await pg.evaluate(() => ({
    stored: JSON.parse(localStorage.getItem('halden-cart-v1') || '[]'),
    toast: !document.getElementById('cart-toast').hidden,
    text: document.getElementById('cart-toast-text').textContent.trim(),
    count: document.querySelector('.nav-cart [data-cart-count]').textContent.trim()
  }));
  log('finishes CTA adds the selected finish to the cart',
    added.stored.length === 1 && added.stored[0].sku === wantedFinish && added.stored[0].qty === 1 &&
    added.toast && added.count === '1' ? 'PASS' : 'FAIL (' + JSON.stringify(added) + ')');
  log('desktop page errors', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}

/* ---------- phone: menu + overflow ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.waitForTimeout(700);
  await pg.click('#menu-btn');
  log('phone menu opens', await pg.locator('#menu').isVisible() ? 'PASS' : 'FAIL');
  await pg.keyboard.press('Escape');
  log('phone menu closes on Escape', !(await pg.locator('#menu').isVisible()) ? 'PASS' : 'FAIL');
  const overflow = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  log('horizontal overflow at 390px', overflow <= 0 ? 'none' : overflow + 'px');
  const fit = await pg.evaluate(() => [...document.querySelectorAll('.finish-option-name')]
    .map(e => ({ name: e.textContent.trim(), clipped: e.scrollWidth > e.clientWidth + 1 })));
  log('phone finish labels fit', fit.every(x => !x.clipped) ? 'PASS' : 'FAIL (' + JSON.stringify(fit) + ')');
  await ctx.close();
}

/* ---------- finish configurator across breakpoints ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  for (const w of [360, 375, 390, 720, 768, 900, 1024, 1440]) {
    await pg.setViewportSize({ width: w, height: 900 });
    await pg.waitForTimeout(140);
    const r = await pg.evaluate(() => {
      const names = [...document.querySelectorAll('.finish-option-name')];
      const boxes = [...document.querySelectorAll('.finish-option')];
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: names.some(e => e.scrollWidth > e.clientWidth + 1),
        boxW: Math.round(boxes[0].getBoundingClientRect().width),
        cols: getComputedStyle(document.querySelector('.finish-config')).gridTemplateColumns.split(' ').length,
        stageW: Math.round(document.querySelector('.finish-stage').getBoundingClientRect().width)
      };
    });
    log(`finish @${w}px`, `overflow ${r.overflow} / labels ${r.clipped ? 'CLIPPED' : 'ok'} / box ${r.boxW}px / ${r.cols === 2 ? 'side-by-side' : 'stacked'} / stage ${r.stageW}px`);
  }
  await ctx.close();
}

/* ---------- listen layout across breakpoints: no overflow, no clipped labels ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  for (const w of [360, 375, 390, 720, 768, 900, 1024, 1440]) {
    await pg.setViewportSize({ width: w, height: 900 });
    await pg.waitForTimeout(140);
    const r = await pg.evaluate(() => {
      const s = document.getElementById('listen');
      const labels = [...s.querySelectorAll('.node-label, .listen-fact, .listen-card-index')];
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: labels.some(e => e.scrollWidth > e.clientWidth + 1),
        cols: getComputedStyle(s.querySelector('.listen-cards')).gridTemplateColumns.split(' ').length,
        linkW: Math.round(s.querySelector('.listen-link').getBoundingClientRect().width),
        stageW: Math.round(s.querySelector('.listen-stage').getBoundingClientRect().width)
      };
    });
    log(`listen @${w}px`, `overflow ${r.overflow} / labels ${r.clipped ? 'CLIPPED' : 'ok'} / cards ${r.cols === 2 ? 'side-by-side' : 'stacked'} / link ${r.linkW}px / stage ${r.stageW}px`);
  }
  await ctx.close();
}

/* ---------- owner requirement: the finish CTA is visible in ONE screen with
   the label, section title, selector boxes and the selected description. ---------- */
{
  for (const vp of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    const pg = await ctx.newPage();
    await pg.goto(URL, { waitUntil: 'load' });
    await pg.waitForTimeout(400);
    const r = await pg.evaluate(() => {
      const s = document.getElementById('finishes');
      /* Document coordinates: independent of scroll timing and reveal transforms. */
      const box = sel => { const e = s.querySelector(sel).getBoundingClientRect(); return { top: e.top + scrollY, bottom: e.bottom + scrollY }; };
      const parts = ['.label', '.finish-title', '.finish-eyebrow', '.finish-options',
        '#finish-panel-wood .finish-heading', '#finish-panel-wood .finish-desc', '.finish-action .btn'].map(box);
      const span = parts[parts.length - 1].bottom - parts[0].top;
      return {
        order: parts.every((p, i) => i === 0 || p.top >= parts[i - 1].bottom - 1),
        span: Math.round(span),
        /* 120px reserves the fixed nav + a little air above the section label. */
        fits: 120 + span <= innerHeight - 8,
        vh: innerHeight,
        titleText: s.querySelector('.finish-title').textContent.trim()
      };
    });
    log(`finish CTA in one screen @${vp.width}x${vp.height}`,
      r.order && r.fits ? `PASS (selection + CTA span ${r.span}px fits below nav in ${r.vh}px)` : 'FAIL (' + JSON.stringify(r) + ')');
    if (vp.width === 1440) log('section title', r.titleText);
    await ctx.close();
  }
}

/* ---------- your day. your way. — scroll chooses the step, tabs can jump ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.waitForTimeout(500);
  const geo = await pg.evaluate(() => {
    const s = document.getElementById('your-day');
    return { top: s.getBoundingClientRect().top + scrollY, total: s.offsetHeight - innerHeight };
  });
  const go = async p => {
    await pg.evaluate(y => scrollTo(0, y), Math.round(geo.top + p * geo.total));
    await pg.waitForTimeout(1150);
  };
  const dState = () => pg.evaluate(() => {
    const s = document.getElementById('your-day');
    return {
      selected: [...s.querySelectorAll('.day-tab')].filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.step).join(),
      tabIndexes: [...s.querySelectorAll('.day-tab')].map(t => t.tabIndex).join(','),
      panels: ['wood', 'black', 'detail'].filter(k => !s.querySelector('#day-panel-' + k).hidden).join(),
      photo: [...s.querySelectorAll('.day-photo')].filter(i => i.classList.contains('is-on')).map(i => i.dataset.photo).join(),
      z: [...s.querySelectorAll('.day-photo')].map(i => i.dataset.photo + ':' + i.style.zIndex).join(' '),
      wave: [...s.querySelectorAll('.wave-shape')].filter(g => g.classList.contains('is-on')).map(g => g.dataset.wave).join(),
      caption: document.getElementById('day-caption').textContent.trim(),
      counter: document.getElementById('day-counter-index').textContent.trim(),
      href: document.getElementById('day-view').getAttribute('href'),
      status: document.getElementById('day-status').textContent.trim(),
      loaded: [...s.querySelectorAll('.day-photo')].every(i => i.naturalWidth > 0)
    };
  });
  await go(0.02);
  const d0 = await dState();
  log('day default on entry = Wood', d0.selected === 'wood' && d0.panels === 'wood' && d0.photo === 'wood' &&
    d0.wave === 'wood' && d0.caption === 'Wood & Cream' && d0.counter === '01 / 03' ? 'PASS' : 'FAIL (' + JSON.stringify(d0) + ')');
  log('day opening images all loaded and active photo on top',
    d0.loaded && d0.z.includes('wood:5') ? 'PASS' : 'FAIL (' + JSON.stringify(d0) + ')');

  await go(0.50);
  const d1 = await dState();
  log('day scroll step 2 = Black, image covers the first one',
    d1.selected === 'black' && d1.panels === 'black' && d1.photo === 'black' && d1.wave === 'black' &&
    d1.caption === 'All Black' && d1.counter === '02 / 03' && d1.z.includes('black:5') &&
    d1.href === 'assets/arc-day-black.webp' && d1.status.includes('Black') ? 'PASS' : 'FAIL (' + JSON.stringify(d1) + ')');

  await go(0.98);
  const d2 = await dState();
  log('day scroll step 3 = Detail with its own script and image',
    d2.selected === 'detail' && d2.panels === 'detail' && d2.photo === 'detail' && d2.wave === 'detail' &&
    d2.caption === 'Material detail' && d2.counter === '03 / 03' && d2.z.includes('detail:5') &&
    d2.href === 'assets/arc-wood-detail.webp' ? 'PASS' : 'FAIL (' + JSON.stringify(d2) + ')');
  log('exact Detail script', (await pg.locator('#day-panel-detail .day-copy').textContent()).trim());

  await go(0.02);
  const d3 = await dState();
  log('reverse scroll restores Wood with no stale state',
    d3.selected === 'wood' && d3.panels === 'wood' && d3.photo === 'wood' && d3.wave === 'wood' &&
    d3.counter === '01 / 03' && d3.z.includes('wood:5') ? 'PASS' : 'FAIL (' + JSON.stringify(d3) + ')');

  await pg.click('#day-tab-detail');
  await pg.waitForTimeout(1300);
  const d4 = await dState();
  const scrollAfterClick = await pg.evaluate(() => scrollY);
  log('Detail tab jumps to step 3', d4.selected === 'detail' && d4.photo === 'detail' &&
    scrollAfterClick > geo.top + geo.total * 0.9 ? 'PASS' : 'FAIL (' + JSON.stringify(d4) + ' scroll ' + scrollAfterClick + ')');
  await pg.focus('#day-tab-detail');
  await pg.keyboard.press('Home');
  await pg.waitForTimeout(1200);
  log('day Home key returns to Wood', (await pg.locator('#day-tab-wood').getAttribute('aria-selected')) === 'true' ? 'PASS' : 'FAIL');
  await pg.focus('#day-tab-wood');
  await pg.keyboard.press('ArrowRight');
  await pg.waitForTimeout(1200);
  log('day ArrowRight advances to Black', (await pg.locator('#day-tab-black').getAttribute('aria-selected')) === 'true' ? 'PASS' : 'FAIL');
  await pg.keyboard.press('End');
  await pg.waitForTimeout(1200);
  log('day End key selects Detail', (await pg.locator('#day-tab-detail').getAttribute('aria-selected')) === 'true' ? 'PASS' : 'FAIL');
  log('day page errors', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}

/* ---------- your day layout: no overflow or clipped labels ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  for (const w of [360, 375, 390, 720, 768, 900, 1024, 1440]) {
    await pg.setViewportSize({ width: w, height: 900 });
    await pg.evaluate(() => {
      const s = document.getElementById('your-day');
      scrollTo({ top: s.getBoundingClientRect().top + scrollY, behavior: 'instant' });
    });
    await pg.waitForTimeout(220);
    const r = await pg.evaluate(() => {
      const s = document.getElementById('your-day');
      const tabs = [...s.querySelectorAll('.day-tab')];
      const sticky = s.querySelector('.day-sticky').getBoundingClientRect();
      const stage = s.querySelector('.day-stage').getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        clipped: tabs.some(e => e.scrollWidth > e.clientWidth + 1),
        stageW: Math.round(stage.width),
        stickyH: Math.round(sticky.height),
        stageInFrame: stage.top >= -1 && stage.bottom <= innerHeight + 1
      };
    });
    log(`day @${w}px`, `overflow ${r.overflow} / labels ${r.clipped ? 'CLIPPED' : 'ok'} / stage ${r.stageW}px / sticky ${r.stickyH}px / image ${r.stageInFrame ? 'in frame' : 'OUT OF FRAME'}`);
  }
  await ctx.close();
}

/* ---------- cart + checkout: local cart, no payment, honest preview ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.evaluate(() => localStorage.clear());

  await pg.goto(URL + 'cart.html');
  await pg.waitForTimeout(350);
  const emptyCart = await pg.evaluate(() => ({
    empty: !document.getElementById('cart-empty').hidden,
    listHidden: document.getElementById('cart-list').hidden,
    disabled: document.getElementById('cart-checkout').getAttribute('aria-disabled'),
    subtotal: document.getElementById('cart-subtotal').textContent.trim()
  }));
  log('cart empty state, disabled checkout and $0 subtotal',
    emptyCart.empty && emptyCart.listHidden && emptyCart.disabled === 'true' && emptyCart.subtotal === '$0'
      ? 'PASS' : 'FAIL (' + JSON.stringify(emptyCart) + ')');

  /* Add the same finish twice, then prove it survives a fresh page load. */
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.evaluate(() => document.getElementById('finishes').scrollIntoView());
  await pg.waitForTimeout(400);
  await pg.click('#finish-tab-black');
  await pg.click('[data-add-finish]');
  await pg.click('[data-add-finish]');
  await pg.goto(URL + 'cart.html', { waitUntil: 'load' });
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForTimeout(350);
  const filled = await pg.evaluate(() => ({
    rows: document.querySelectorAll('.cart-item').length,
    finish: document.querySelector('.cart-item-finish').textContent.trim(),
    qty: document.querySelector('.qty span').textContent.trim(),
    subtotal: document.getElementById('cart-subtotal').textContent.trim(),
    count: document.querySelector('.nav-cart [data-cart-count]').textContent.trim(),
    items: document.getElementById('cart-items-count').textContent.trim(),
    contactLinks: document.querySelectorAll('a[href*="contact"]').length
  }));
  log('chosen finish persists across reload with correct quantity and subtotal',
    filled.rows === 1 && filled.finish === 'All Black' && filled.qty === '2' &&
    filled.subtotal === '$498' && filled.count === '2' && filled.items === '2' && filled.contactLinks === 0
      ? 'PASS' : 'FAIL (' + JSON.stringify(filled) + ')');

  await pg.click('.qty [data-action="dec"]');
  await pg.waitForTimeout(150);
  log('quantity decrease updates subtotal', (await pg.locator('#cart-subtotal').textContent()).trim() === '$249' ? 'PASS' : 'FAIL');
  await pg.click('.qty [data-action="inc"]');
  await pg.waitForTimeout(150);
  log('quantity increase updates subtotal', (await pg.locator('#cart-subtotal').textContent()).trim() === '$498' ? 'PASS' : 'FAIL');
  await pg.click('.cart-remove');
  await pg.waitForTimeout(150);
  log('remove restores the empty state', await pg.evaluate(() =>
    !document.getElementById('cart-empty').hidden && document.getElementById('cart-subtotal').textContent.trim() === '$0') ? 'PASS' : 'FAIL');

  /* Two different finishes, then checkout. */
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.evaluate(() => document.getElementById('finishes').scrollIntoView());
  await pg.waitForTimeout(350);
  await pg.click('#finish-tab-wood');
  await pg.click('[data-add-finish]');
  await pg.click('#finish-tab-black');
  await pg.click('[data-add-finish]');
  await pg.goto(URL + 'cart.html', { waitUntil: 'load' });
  await pg.waitForTimeout(250);
  await pg.click('#cart-checkout');
  await pg.waitForTimeout(400);
  const co = await pg.evaluate(() => ({
    url: location.pathname,
    lines: document.querySelectorAll('.checkout-line').length,
    finishes: [...document.querySelectorAll('.checkout-line-finish')].map(e => e.textContent.trim()).join(' / '),
    subtotal: document.getElementById('checkout-subtotal').textContent.trim(),
    removedNotices: !document.querySelector('.checkout-preview-panel') &&
      !document.body.textContent.includes('No card details are collected') &&
      !document.body.textContent.includes('Payments come later'),
    cardInputs: document.querySelectorAll('input[autocomplete^="cc-"], input[type="number"]').length,
    formVisible: !document.getElementById('checkout-form').hidden,
    contactLinks: document.querySelectorAll('a[href*="contact"]').length
  }));
  log('checkout carries both finishes and the exact subtotal',
    co.url.endsWith('checkout.html') && co.lines === 2 && co.subtotal === '$498' &&
    co.finishes.includes('Wood & Cream') && co.finishes.includes('All Black') && co.formVisible && co.contactLinks === 0
      ? 'PASS' : 'FAIL (' + JSON.stringify(co) + ')');
  log('checkout has no payment fields and removed notices stay hidden',
    co.cardInputs === 0 && co.removedNotices ? 'PASS' : 'FAIL (' + JSON.stringify(co) + ')');

  await pg.click('#checkout-form button[type="submit"]');
  log('checkout rejects incomplete details', (await pg.locator('#checkout-state').textContent()).includes('Please add') ? 'PASS' : 'FAIL');
  await pg.fill('#co-name', 'Alex');
  await pg.fill('#co-email', 'alex@example.com');
  await pg.fill('#co-address', '1 Main Street');
  await pg.fill('#co-city', 'Copenhagen');
  await pg.fill('#co-postal', '12345');
  await pg.click('#checkout-form button[type="submit"]');
  const coState = (await pg.locator('#checkout-state').textContent()).trim();
  log('checkout preview never claims an order or payment',
    coState.includes('no order was placed') && coState.includes('no payment was taken') && coState.includes('nothing was sent')
      ? 'PASS' : 'FAIL (' + coState + ')');
  await pg.click('.checkout-summary .btn-text');
  await pg.waitForTimeout(300);
  log('back to cart link works', (await pg.evaluate(() => location.pathname)).endsWith('cart.html') ? 'PASS' : 'FAIL');

  await pg.evaluate(() => { localStorage.clear(); });
  await pg.goto(URL + 'checkout.html', { waitUntil: 'load' });
  await pg.waitForTimeout(300);
  log('empty checkout hides form and shows a real route back',
    await pg.evaluate(() => document.getElementById('checkout-form').hidden &&
      !document.getElementById('checkout-empty').hidden &&
      document.getElementById('checkout-summary').hidden) ? 'PASS' : 'FAIL');
  log('cart page errors', errs.length ? errs.join(' | ') : 'none');
  await ctx.close();
}

/* ---------- cart + checkout across breakpoints ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.goto(URL + 'cart.html', { waitUntil: 'load' });
  await pg.evaluate(() => localStorage.setItem('halden-cart-v1', JSON.stringify([{ sku: 'wood', qty: 1 }, { sku: 'black', qty: 2 }])));
  for (const file of ['cart.html', 'checkout.html']) {
    for (const w of [360, 375, 390, 720, 768, 900, 1024, 1440]) {
      await pg.setViewportSize({ width: w, height: 900 });
      await pg.goto(URL + file, { waitUntil: 'load' });
      await pg.waitForTimeout(180);
      const r = await pg.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        h1: document.querySelectorAll('h1').length,
        rows: document.querySelectorAll('.cart-item, .checkout-line').length
      }));
      log(`${file} @${w}px`, `overflow ${r.overflow} / h1 ${r.h1} / rows ${r.rows}`);
    }
  }
  await ctx.close();
}

/* ---------- reduced motion: finish swap must still work, without animation ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const pg = await ctx.newPage();
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.waitForTimeout(500);
  await pg.click('#finish-tab-black');
  const r = await pg.evaluate(() => ({
    panelAnim: getComputedStyle(document.querySelector('#finish-panel-black')).animationName,
    photoTransition: getComputedStyle(document.querySelector('.finish-photo')).transitionDuration,
    blackPhoto: document.querySelector('.finish-photo[data-photo="black"]').classList.contains('is-on'),
    name: document.querySelector('#finish-caption-name').textContent.trim()
  }));
  log('reduced motion: no copy/photo animation', r.panelAnim === 'none' && parseFloat(r.photoTransition) === 0 ? 'PASS' : 'FAIL (' + JSON.stringify(r) + ')');
  log('reduced motion: finish still switches', r.blackPhoto && r.name === 'All Black' ? 'PASS' : 'FAIL');
  await pg.click('#tab-wired');
  const lm = await pg.evaluate(() => ({
    cableTransition: getComputedStyle(document.querySelector('#cable-path')).transitionDuration,
    groupTransition: getComputedStyle(document.querySelector('.link-wired')).transitionDuration,
    cableOffset: parseFloat(getComputedStyle(document.querySelector('#cable-path')).strokeDashoffset),
    key: document.querySelector('.listen-mode').dataset.mode,
    name: document.querySelector('#listen-stage-name').textContent.trim()
  }));
  log('reduced motion: listen still switches, cable fully drawn, no animation',
    lm.key === 'wired' && lm.name === 'Wired' && lm.cableOffset === 0 &&
    parseFloat(lm.cableTransition) === 0 && parseFloat(lm.groupTransition) === 0
      ? 'PASS' : 'FAIL (' + JSON.stringify(lm) + ')');
  await pg.evaluate(() => {
    const s = document.getElementById('your-day');
    scrollTo(0, s.getBoundingClientRect().top + scrollY + (s.offsetHeight - innerHeight) * 0.98);
  });
  await pg.waitForTimeout(400);
  const dm = await pg.evaluate(() => ({
    photo: document.querySelector('.day-photo.is-on').dataset.photo,
    caption: document.getElementById('day-caption').textContent.trim(),
    photoTransition: getComputedStyle(document.querySelector('.day-photo')).transitionDuration,
    panelAnim: getComputedStyle(document.querySelector('#day-panel-detail')).animationName,
    waveTransition: getComputedStyle(document.querySelector('.wave-shape')).transitionDuration
  }));
  log('reduced motion: day step switches with no animation',
    dm.photo === 'detail' && dm.caption === 'Material detail' && parseFloat(dm.photoTransition) === 0 &&
    dm.panelAnim === 'none' && parseFloat(dm.waveTransition) === 0 ? 'PASS' : 'FAIL (' + JSON.stringify(dm) + ')');
  await ctx.close();
}

/* ---------- media failure: poster must still carry a complete page ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.route('**/assets/hero*.mp4', r => r.abort());
  await pg.goto(URL, { waitUntil: 'load' });
  await pg.waitForTimeout(1200);
  log('media-failure state set', await pg.locator('.hero').evaluate(e => e.classList.contains('k-media-failed')) ? 'PASS' : 'FAIL');
  log('poster background present', await pg.locator('.k-stage').evaluate(e => getComputedStyle(e).backgroundImage.includes('url')) ? 'PASS' : 'FAIL');
  await pg.evaluate(() => scrollTo(0, 3300));
  await pg.waitForTimeout(500);
  log('final caption still visible without film', await pg.locator('.band-3').evaluate(e => +getComputedStyle(e).opacity > .5) ? 'PASS' : 'FAIL');
  await ctx.close();
}

await browser.close();
console.log(out.join('\n'));

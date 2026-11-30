/* Halden Arc — project-owned behaviour. The shipped engines stay untouched.
   The hero type is driven by the video frame actually on screen, never by scroll
   position or elapsed time, so reverse scroll and arbitrary seeks reproduce
   exactly the same state. */

(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const ease = x => x * x * (3 - 2 * x);
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
  const PHONE = matchMedia('(max-width: 720px)');

  /* ---------------------------------------------------------------
     1. Film-cue / type map. Source: site/assets/hero.mp4, 5.0417s,
        24fps. Verified hard cuts at 1.041667s and 2.541667s.
        Shot A 0–1.04s push toward the marble table;
        Shot B 1.04–2.54s hands lifting at the window;
        Shot C 2.54–5.04s subject walking away, city opening.
        All transforms are pure functions of video.currentTime.
     --------------------------------------------------------------- */
  const hero = $('[data-k-hero]');
  const video = hero && $('video[data-k-scrub]', hero);
  const h1 = hero && $('[data-drive="h1"]', hero);
  const em = hero && $('[data-drive="em"]', hero);
  const b2 = hero && $('[data-drive="b2"]', hero);
  const b3 = hero && $('[data-drive="b3"]', hero);
  const driven = [h1, em, b2, b3].filter(Boolean);

  function clearType() {
    driven.forEach(el => { el.style.transform = ''; });
    if (hero) hero.style.setProperty('--film-warm', '0');
  }

  function applyFrame() {
    if (!hero || !video) return;
    const staticHero = REDUCED.matches || hero.classList.contains('k-static') ||
                       hero.classList.contains('k-media-failed') ||
                       !Number.isFinite(video.duration) || video.duration === 0;
    if (staticHero) { clearType(); return; }

    const t = video.currentTime;          /* the frame the visitor sees */
    const f = PHONE.matches ? 0.55 : 1;  /* authored phone amplitudes */

    /* Shot A: the camera pushes toward the table; the headline grows, rises and untwists. */
    const a = ease(ramp(t, 0, 0.85));
    if (h1) h1.style.transform =
      `translate3d(0,${(26 * (1 - a) * f).toFixed(2)}px,0) scale(${(0.94 + 0.06 * a).toFixed(4)}) rotate(${(-1.4 * (1 - a) * f).toFixed(3)}deg)`;

    /* Shot B: her hands lift to the earcups; the italic word drifts and tilts. */
    const e = ease(ramp(t, 1.10, 2.20));
    if (em) em.style.transform =
      `translate3d(${(14 * e * f).toFixed(2)}px,${(PHONE.matches ? 10 * e : 0).toFixed(2)}px,0) rotate(${(1.5 * e * f).toFixed(3)}deg)`;

    /* Shot C: the subject recedes; band 2 recedes with her. */
    const c = ease(ramp(t, 2.54, 3.60));
    if (b2) b2.style.transform =
      `translate3d(0,${(-16 * c * f).toFixed(2)}px,0) scale(${(1 - 0.08 * c).toFixed(4)})`;

    /* Shot C: the street opens; band 3 settles upward into its reading hold. */
    const d = ease(ramp(t, 2.80, 3.80));
    if (b3) b3.style.transform =
      `translate3d(0,${(26 * (1 - d) * f).toFixed(2)}px,0) scale(${(0.97 + 0.03 * d).toFixed(4)})`;

    /* City lamps come up in the last shot. */
    hero.style.setProperty('--film-warm', ease(ramp(t, 2.54, 4.20)).toFixed(3));
  }

  if (video) {
    ['loadeddata', 'loadedmetadata', 'seeked', 'timeupdate', 'seeking', 'error'].forEach(ev =>
      video.addEventListener(ev, applyFrame));
    if (video.requestVideoFrameCallback) {
      const onFrame = () => { applyFrame(); video.requestVideoFrameCallback(onFrame); };
      video.requestVideoFrameCallback(onFrame);
    }
    addEventListener('resize', applyFrame, { passive: true });
    [PHONE, REDUCED].forEach(m => m.addEventListener('change', applyFrame));
    if (hero) new MutationObserver(applyFrame).observe(hero, { attributes: true, attributeFilter: ['class'] });
    applyFrame();
  }

  /* The hero CTA is a stable control, not moving type: it follows the engine's
     published progress and stays visible in the composed static hero. */
  const heroCta = $('.hero-cta');
  if (hero && heroCta) {
    let ctaShown = null;
    const syncCta = () => {
      const p = parseFloat(getComputedStyle(hero).getPropertyValue('--k-p')) || 0;
      const on = hero.classList.contains('k-static') || p >= 0.70;
      if (on !== ctaShown) { ctaShown = on; heroCta.classList.toggle('is-on', on); }
    };
    new MutationObserver(syncCta).observe(hero, { attributes: true, attributeFilter: ['style', 'class'] });
    syncCta();
  }

  /* 2. Navigation state and the phone menu. */
  const nav = $('#nav');
  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('#menu-btn');
  const menu = $('#menu');
  function setMenu(open, returnFocus) {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { const first = $('a', menu); if (first) first.focus(); }
    else if (returnFocus) menuBtn.focus({ preventScroll: true });
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(menu.hidden, !menu.hidden));
    $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false, false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });
    addEventListener('resize', () => { if (!menu.hidden && !PHONE.matches) setMenu(false, false); }, { passive: true });
  }

  /* 3. Add the selected finish to the persistent database-backed cart.
        Success and failure both come from the API; no payment is involved. */
  const cartToast = $('#cart-toast');
  const cartToastText = $('#cart-toast-text');
  const addFinishBtn = $('[data-add-finish]');
  const finishStatus = $('#finish-status');
  let toastTimer = 0;
  function showCartToast(message) {
    if (cartToastText) cartToastText.textContent = message;
    if (cartToast) {
      cartToast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { cartToast.hidden = true; }, 6500);
    }
    if (finishStatus) finishStatus.textContent = message;
  }
  if (addFinishBtn && window.HaldenCart && window.HaldenApi) {
    addFinishBtn.addEventListener('click', async () => {
      const key = $('.finish-config')?.dataset.finish || 'wood';
      const product = window.HaldenApi.productByFinish(key);
      if (!product) return;
      addFinishBtn.disabled = true;
      try {
        await window.HaldenCart.addBySlug(product.slug, 1);
        showCartToast(product.finish + ' added to your cart.');
      } catch (error) {
        showCartToast(error.message || 'We could not add that finish. Please try again.');
      } finally {
        addFinishBtn.disabled = false;
      }
    });
  }

  /* 4. Signature interaction: Wireless / Wired.
     Both cards stay readable at rest — selecting one only changes the
     connection diagram and its caption. No explanation is hidden. */
  const modeRoot = $('.listen-mode');
  const modeCards = modeRoot ? $$('.listen-card', modeRoot) : [];
  const status = $('#mode-status');
  const stageIndex = $('#listen-stage-index');
  const stageName = $('#listen-stage-name');
  const stageFact = $('#listen-stage-fact');
  const MODE = {
    wireless: {
      index: '01 / 02', name: 'Wireless', fact: 'Nothing to plug in.',
      status: 'Wireless selected. Bluetooth connects your device to the Arc with no cable.'
    },
    wired: {
      index: '02 / 02', name: 'Wired', fact: 'Plug in. The music keeps going.',
      status: 'Wired selected. The included cable connects your device to the Arc and works with the headphones switched off.'
    }
  };
  function setMode(key, focusCard) {
    if (!modeRoot) return;
    const wired = key === 'wired';
    const m = MODE[key];
    modeRoot.classList.toggle('is-wired', wired);
    modeRoot.dataset.mode = key;
    modeCards.forEach(card => {
      const on = card.dataset.mode === key;
      card.classList.toggle('is-on', on);
      card.setAttribute('aria-checked', String(on));
      card.tabIndex = on ? 0 : -1;
    });
    if (stageIndex) stageIndex.textContent = m.index;
    if (stageName) stageName.textContent = m.name;
    if (stageFact) stageFact.textContent = m.fact;
    if (status) status.textContent = m.status;
    if (focusCard) $('.listen-card[data-mode="' + key + '"]', modeRoot)?.focus();
  }
  modeCards.forEach((card, i) => {
    card.addEventListener('click', () => setMode(card.dataset.mode, false));
    card.addEventListener('keydown', e => {
      if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
        e.preventDefault();
        setMode(modeCards[(i + 1) % modeCards.length].dataset.mode, true);
      } else if (e.key === 'Home') { e.preventDefault(); setMode('wireless', true); }
      else if (e.key === 'End') { e.preventDefault(); setMode('wired', true); }
    });
  });
  setMode('wireless', false);

  /* 4b. Finish selector — two colour boxes drive copy AND the product photograph.
     Roving tabindex + Arrow/Home/End, matching the Wireless/Wired pattern above. */
  const finishConfig = $('.finish-config');
  if (finishConfig) {
    const fTabs = $$('.finish-option', finishConfig);
    const fPanels = $$('.finish-panel', finishConfig);
    const fPhotos = $$('.finish-photo', finishConfig);
    const fName = $('#finish-caption-name');
    const fIndex = $('#finish-caption-index');
    const fStatus = $('#finish-status');
    const FINISH_NAMES = { wood: 'Wood & Cream', black: 'All Black' };

    function setFinish(key, focusTab) {
      finishConfig.dataset.finish = key;
      fTabs.forEach(tab => {
        const on = tab.dataset.finish === key;
        tab.classList.toggle('is-on', on);
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      fPanels.forEach(p => { p.hidden = p.dataset.panel !== key; });
      fPhotos.forEach(img => {
        const on = img.dataset.photo === key;
        if (on) img.setAttribute('loading', 'eager');
        img.classList.toggle('is-on', on);
        img.setAttribute('aria-hidden', String(!on));
      });
      if (fName) fName.textContent = FINISH_NAMES[key];
      if (fIndex) fIndex.textContent = key === 'wood' ? '01 / 02' : '02 / 02';
      if (fStatus) fStatus.textContent = FINISH_NAMES[key] + ' finish selected.';
      if (focusTab) fTabs.find(t => t.dataset.finish === key).focus();
    }

    fTabs.forEach((tab, i) => {
      tab.addEventListener('click', () => setFinish(tab.dataset.finish, false));
      tab.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = fTabs[(i + (e.key === 'ArrowRight' ? 1 : fTabs.length - 1)) % fTabs.length];
          setFinish(next.dataset.finish, true);
        } else if (e.key === 'Home') { e.preventDefault(); setFinish('wood', true); }
        else if (e.key === 'End') { e.preventDefault(); setFinish('black', true); }
      });
    });
    setFinish('wood', false);
  }

  /* 4c. Your day. Your way. — a pinned, scroll-driven three-step story.
     Scroll position chooses the step; the tabs can also jump to one. Each new
     photograph wipes up over the previous one, in either direction. */
  const daySection = $('#your-day');
  if (daySection) {
    const STEPS = ['wood', 'black', 'detail'];
    const META = {
      wood: {
        label: 'Wood & Cream',
        file: 'assets/arc-day-wood.webp',
        status: 'Wood selected. A warmer kind of statement.'
      },
      black: {
        label: 'All Black',
        file: 'assets/arc-day-black.webp',
        status: 'Black selected. Keep it all black.'
      },
      detail: {
        label: 'Material detail',
        file: 'assets/arc-wood-detail.webp',
        status: 'Detail selected. Wireless when you want it.'
      }
    };
    const tabs = $$('.day-tab', daySection);
    const panels = $$('.day-panel', daySection);
    const photos = $$('.day-photo', daySection);
    const waves = $$('.wave-shape', daySection);
    const caption = $('#day-caption');
    const view = $('#day-view');
    const counter = $('#day-counter-index');
    const bar = $('#day-counter-bar');
    const status = $('#day-status');
    let dayIndex = -1;
    let manualUntil = 0;
    let ticking = false;

    function setDay(key, focusTab) {
      const i = STEPS.indexOf(key);
      if (i < 0) return;
      if (i !== dayIndex) {
        dayIndex = i;
        tabs.forEach((tab, n) => {
          const on = n === i;
          tab.classList.toggle('is-on', on);
          tab.setAttribute('aria-selected', String(on));
          tab.tabIndex = on ? 0 : -1;
        });
        panels.forEach(p => { p.hidden = p.dataset.panel !== key; });
        photos.forEach(img => {
          const on = img.dataset.photo === key;
          img.classList.toggle('is-on', on);
          img.style.zIndex = on ? '5' : '1';
          img.setAttribute('aria-hidden', String(!on));
        });
        waves.forEach(g => g.classList.toggle('is-on', g.dataset.wave === key));
        if (caption) caption.textContent = META[key].label;
        if (view) view.href = META[key].file;
        if (counter) counter.textContent = '0' + (i + 1) + ' / 03';
        if (bar) bar.style.transform = 'translateX(' + (i * 100) + '%)';
        if (status) status.textContent = META[key].status;
      }
      if (focusTab && tabs[i]) tabs[i].focus();
    }

    function progress() {
      const rect = daySection.getBoundingClientRect();
      const total = daySection.offsetHeight - innerHeight;
      if (total <= 0) return 0;
      return clamp(-rect.top / total, 0, 1);
    }
    function stepFromScroll() {
      const p = progress();
      return p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
    }
    const onDayScroll = () => {
      const rect = daySection.getBoundingClientRect();
      /* Only warm the three small pictures once this section is close, so the
         opening screen stays light but a scroll-driven swap never shows a gap. */
      if (rect.top < innerHeight * 1.5 && rect.bottom > -innerHeight) {
        photos.forEach(img => { if (img.loading === 'lazy') img.loading = 'eager'; });
      }
      if (ticking || performance.now() < manualUntil) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        setDay(STEPS[stepFromScroll()], false);
      });
    };
    addEventListener('scroll', onDayScroll, { passive: true });
    addEventListener('resize', onDayScroll, { passive: true });
    addEventListener('scrollend', () => { manualUntil = 0; onDayScroll(); });

    function goToStep(i) {
      if (i < 0 || i >= STEPS.length) return;
      const top = daySection.getBoundingClientRect().top + scrollY;
      const total = daySection.offsetHeight - innerHeight;
      const fraction = [0.02, 0.5, 0.98][i];
      manualUntil = performance.now() + (REDUCED.matches ? 120 : 1000);
      scrollTo({ top: Math.round(top + fraction * total), behavior: REDUCED.matches ? 'auto' : 'smooth' });
      setDay(STEPS[i], false);
    }
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => goToStep(i));
      tab.addEventListener('keydown', e => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % STEPS.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i + STEPS.length - 1) % STEPS.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = STEPS.length - 1;
        if (next !== null) {
          e.preventDefault();
          goToStep(next);
          if (tabs[next]) tabs[next].focus();
        }
      });
    });
    setDay(STEPS[stepFromScroll()], false);
  }

  /* 5. FAQ accordion. */
  $$('.faq-item button').forEach(btn => btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    $$('.faq-item button').forEach(other => {
      other.setAttribute('aria-expanded', 'false');
      const panel = document.getElementById(other.getAttribute('aria-controls'));
      if (panel) panel.hidden = true;
    });
    if (!open) {
      btn.setAttribute('aria-expanded', 'true');
      const panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.hidden = false;
    }
  }));

  /* 6. Premise arc draws once, final state under reduced motion. */
  const premise = $('.premise');
  if (premise) {
    if (REDUCED.matches || !('IntersectionObserver' in window)) premise.classList.add('is-drawn');
    else {
      const io = new IntersectionObserver(es => {
        if (es[0].isIntersecting) { premise.classList.add('is-drawn'); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(premise);
    }
  }
})();

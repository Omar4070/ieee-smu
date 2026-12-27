/* Live Grid: the moving parts of the finishing layer (see README.md in this folder).
   Plain script, no dependencies. If it fails or is removed, the site is simply as before:
   nothing here hides content until it has checked it can show it again. Apart from the
   hero pulses, everything waits until the page has loaded, so the first screen is never slower. */
(() => {
  const d = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = (el, pseudo) => getComputedStyle(el, pseudo);
  const pseudoInUse = (el, which) => !['none', 'normal'].includes(css(el, which).content);
  const afterLoad = (fn) => {
    const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 800 }) : setTimeout(fn, 200));
    if (document.readyState === 'complete') idle();
    else addEventListener('load', idle, { once: true });
  };

  // An element may become a containing block / stacking context only if that changes nothing:
  // no absolutely positioned descendant measured from an outer box, no negative or raised
  // z-index inside it, no blending with what is behind it.
  const safe = (el) => {
    const isStatic = css(el).position === 'static';
    for (const n of el.querySelectorAll('*')) {
      const s = css(n);
      if (s.mixBlendMode !== 'normal') return false;
      if (s.position !== 'static' && s.zIndex !== 'auto' && Number(s.zIndex) !== 0) return false;
      if (isStatic && s.position === 'absolute') {
        let inside = false;
        for (let a = n.parentElement; a && a !== el; a = a.parentElement) {
          const sa = css(a);
          if (sa.position !== 'static' || sa.transform !== 'none') { inside = true; break; }
        }
        if (!inside) return false;
      }
    }
    return true;
  };
  const prepare = (el) => {
    if (css(el).position === 'static') el.classList.add('lg-pos');
    el.classList.add('lg-iso');
  };

  // ---------- 2. Circuit accents ----------
  const accents = () => {
    // A trace leaving the top edge of each section after the first (not on the page header,
    // the home hero or the power story, and only where the section has room above its content).
    // Not along the home page's wire either: it already lights a node at each of those sections.
    const sections = [...document.querySelectorAll('main > section, main > article, main > nav, main > div > section')];
    sections.forEach((el, i) => {
      if (i === 0 || el.matches('.hero, .story, .page-header, .cta, .wire-host > *')) return;
      if (parseFloat(css(el).paddingTop) < 64 || pseudoInUse(el, '::before') || !safe(el)) return;
      prepare(el);
      el.classList.add('lg-edge');
    });

    // A pad on the corner of each card; clickable cards also get the hover highlight.
    const CARDS = '.footer .tile, .deck .card, .mosaic .figure, .upcoming, .news-row, .society-row, .pager-link';
    const CLICKABLE = 'a.tile, .deck .card, .upcoming, .news-row, .pager-link';
    for (const el of document.querySelectorAll(CARDS)) {
      if (pseudoInUse(el, '::after') || !safe(el)) continue;
      prepare(el);
      el.classList.add('lg-card');
      if (!el.matches(CLICKABLE) || !(el.matches('a') || el.querySelector('a'))) continue;
      // Keep the card's own transitions: copy them once it is not mid-entrance.
      const keep = () => {
        el.style.setProperty('--lg-tr', css(el).transition);
        el.classList.add('lg-hover');
      };
      if (el.dataset.reveal !== 'in') keep();
      else {
        const mo = new MutationObserver(() => {
          if (el.dataset.reveal === 'in') return;
          mo.disconnect();
          keep();
        });
        mo.observe(el, { attributes: true, attributeFilter: ['data-reveal'] });
      }
    }
  };

  // ---------- 4. Sections without their own entrance fade in once ----------
  const fades = () => {
    if (reduce || !('IntersectionObserver' in window)) return;
    const quiet = [...document.querySelectorAll('main > section, main > article, main > nav, main > aside, main > div > section, body > footer')]
      .filter((el) =>
        !el.matches('.hero, .story, .page-header') &&
        !el.querySelector('[data-reveal], [data-scroll-reveal], [data-tilt]') &&
        ![...el.querySelectorAll('*')].some((n) => ['fixed', 'sticky'].includes(css(n).position)) &&
        el.getBoundingClientRect().top > innerHeight,
      );
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          io.unobserve(el);
          el.dataset.lgFade = 'in';
          const done = () => el.removeAttribute('data-lg-fade');
          el.addEventListener('transitionend', done, { once: true });
          setTimeout(done, 1200);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    quiet.forEach((el) => {
      el.dataset.lgFade = '';
      io.observe(el);
    });
  };

  // ---------- 5. JetBrains Mono for large standalone numbers ----------
  // Fetched only on pages that show such a number, after the page has loaded; the numbers
  // switch to it once it is ready (they sit below the first screen on every page).
  const mono = () => {
    if (!document.querySelector('.figure-num, .readout-value, .history-year, h3.year') || !document.fonts) return;
    document.fonts
      .load('300 64px "JetBrains Mono"', '0123456789')
      .then((faces) => faces.length && d.classList.add('lg-mono'))
      .catch(() => {});
  };

  afterLoad(() => {
    accents();
    fades();
    mono();
  });

  // ---------- 1. Light pulses along the hero grid ----------
  const hero = document.querySelector('.hero');
  const wave = hero && hero.querySelector('.wave');
  if (!hero || !wave || reduce) return;
  const folders = hero.querySelector('.folders');
  const pauseButton = hero.querySelector('[data-band-pause]');
  let pulses = [];

  // Grid lines as drawn by the CSS mask: every 48px, centred horizontally, from the top.
  const nearestLine = (v, centre) => (centre ? Math.round((v - centre) / 48) * 48 + centre : Math.round((v - 0.5) / 48) * 48 + 0.5);
  const add = (c, vertical, at, from, to, delay, speed) => {
    const p = document.createElement('i');
    p.className = vertical ? 'lg-pulse is-v' : 'lg-pulse';
    p.dataset.lg = '';
    p.dataset.c = c;
    p.setAttribute('aria-hidden', 'true');
    const travel = Math.abs(to - from) / speed; // pixels a second: slow
    p.style.cssText = `--lg-at:${at}px;--lg-a:${from}px;--lg-b:${to}px;--lg-dur:${(travel / 0.7).toFixed(2)}s;--lg-delay:${delay}s`;
    hero.appendChild(p);
    pulses.push(p);
  };
  const layout = () => {
    pulses.forEach((p) => p.remove());
    pulses = [];
    const h = hero.getBoundingClientRect();
    const w = wave.getBoundingClientRect();
    const W = h.width;
    const phone = W < 768;
    const speed = phone ? 70 : 140; // phones: one pulse, at half the pace
    const centreX = W / 2 + 0.5;
    // Horizontal lines inside the wave's strip: there is no text there.
    const top = w.top - h.top;
    const lines = [];
    for (let y = nearestLine(top + 6); y < top + w.height - 6; y += 48) if (y > top + 6) lines.push(y);
    if (lines[0] !== undefined) add('ias', false, lines[0] - 1, -60, W + 16, 1.2, speed);
    if (!phone && lines[1] !== undefined) add('ies', false, lines[1] - 1, W + 16, -60, 4.2, speed);
    // Desktop: one pulse down the right margin beside the folders.
    if (!phone && folders) {
      const f = folders.getBoundingClientRect();
      const margin = h.right - f.right;
      if (margin >= 48) {
        const x = nearestLine(f.right - h.left + margin / 2, centreX);
        if (x > f.right - h.left + 8 && x < W - 8) add('pes', true, x - 1, top - 60, h.height + 16, 2.6, speed);
      }
    }
    sync();
  };

  // Paused while the hero is off screen, and whenever the visitor pauses the hero video.
  let onScreen = true;
  const sync = () => hero.classList.toggle('lg-paused', !onScreen || !!(pauseButton && pauseButton.classList.contains('is-paused')));
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(hero);
  if (pauseButton) new MutationObserver(sync).observe(pauseButton, { attributes: true, attributeFilter: ['class'] });

  let timer = 0;
  let lastW = 0;
  let lastH = 0;
  new ResizeObserver(() => {
    const r = hero.getBoundingClientRect();
    if (Math.round(r.width) === lastW && Math.round(r.height) === lastH) return;
    lastW = Math.round(r.width);
    lastH = Math.round(r.height);
    clearTimeout(timer);
    timer = setTimeout(layout, 150);
  }).observe(hero);
})();

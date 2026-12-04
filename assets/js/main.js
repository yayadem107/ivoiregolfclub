/* =========================================================
   IVOIRE GOLF CLUB — interactions et animations
   GSAP 3.13 · ScrollTrigger · SplitText · Lenis
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  $$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
  $$('.cstep').forEach((el, i) => el.classList.add(i % 2 === 0 ? 'is-odd' : 'is-even'));

  if (typeof gsap === 'undefined') {
    document.body.classList.remove('is-loading');
    const l = $('.loader'); if (l) l.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  /* ---------------------------------------------------------
     Défilement fluide (Lenis) synchronisé avec ScrollTrigger
     --------------------------------------------------------- */
  let lenis = null;
  if (!reduced && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.095, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.4 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  function scrollToTarget(target) {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: el.id === 'top' ? 0 : -70, duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------------
     Menu mobile
     --------------------------------------------------------- */
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  let menuOpen = false;
  const menuOrigin = () => {
    const r = burger ? burger.getBoundingClientRect() : { left: window.innerWidth - 60, top: 20, width: 40, height: 40 };
    return Math.round(r.left + r.width / 2) + 'px ' + Math.round(r.top + r.height / 2) + 'px';
  };
  const menuTl = gsap.timeline({ paused: true })
    .fromTo('.menu__bg', { clipPath: () => 'circle(0% at ' + menuOrigin() + ')' }, { clipPath: () => 'circle(150% at ' + menuOrigin() + ')', duration: 1, ease: 'power3.inOut', immediateRender: false })
    .fromTo('.menu__links a', { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 0.9 }, '-=0.45')
    .fromTo('.menu__foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8 }, '-=0.6');

  function toggleMenu(force) {
    menuOpen = typeof force === 'boolean' ? force : !menuOpen;
    document.documentElement.classList.toggle('menu-open', menuOpen);
    burger.setAttribute('aria-expanded', String(menuOpen));
    burger.setAttribute('aria-label', menuOpen ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.setAttribute('aria-hidden', String(!menuOpen));
    if (menuOpen) { menuTl.invalidate().timeScale(1).play(); lenis && lenis.stop(); }
    else { menuTl.timeScale(1.6).reverse(); lenis && lenis.start(); }
  }
  burger && burger.addEventListener('click', () => toggleMenu());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) toggleMenu(false); });

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      if (menuOpen) { toggleMenu(false); setTimeout(() => scrollToTarget(target), 450); }
      else scrollToTarget(target);
    });
  });

  /* ---------------------------------------------------------
     Curseur personnalisé + boutons magnétiques (souris)
     --------------------------------------------------------- */
  if (finePointer && !reduced) {
    const cursor = $('.cursor');
    const dot = $('.cursor-dot');
    const label = $('.cursor__label');
    gsap.set([cursor, dot], { x: -100, y: -100 });
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.55, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.55, ease: 'power3' });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    let shown = false;
    window.addEventListener('pointermove', (e) => {
      if (!shown) { shown = true; gsap.to([cursor, dot], { opacity: 1, duration: 0.4 }); }
      cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      const lab = t.closest('[data-cursor]');
      const hov = t.closest('a, button, label, [data-magnetic]');
      const light = t.closest('.pool, .footer, .cta, .tees, .scard--night, .menu, .bcard');
      cursor.classList.toggle('is-label', !!lab);
      label.textContent = lab ? lab.dataset.cursor : '';
      cursor.classList.toggle('is-hover', !lab && !!hov);
      cursor.classList.toggle('is-light', !!light);
    });
    document.addEventListener('pointerleave', () => gsap.to([cursor, dot], { opacity: 0, duration: 0.3 }));
    document.addEventListener('pointerenter', () => gsap.to([cursor, dot], { opacity: 1, duration: 0.3 }));

    $$('[data-magnetic]').forEach((el) => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' }));
    });
  }

  /* ---------------------------------------------------------
     Chargement → ouverture
     --------------------------------------------------------- */
  const bar = $('.loader__bar span');
  const counter = { v: 0 };
  const minTime = new Promise((r) => setTimeout(r, reduced ? 200 : 1500));
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  // on attend les images de l'arche avant d'ouvrir le rideau
  const firstImage = Promise.all($$('.arc-card img').map((img) => new Promise((r) => {
    if (img.complete) return r();
    img.addEventListener('load', r, { once: true });
    img.addEventListener('error', r, { once: true });
  })));
  const maxWait = new Promise((r) => setTimeout(r, 6000));
  const assetsReady = Promise.race([Promise.all([fonts, firstImage]), maxWait]);

  gsap.to('.loader__logo', { opacity: 1, scale: 1, duration: 1.2, delay: 0.1 });
  const setBar = () => gsap.set(bar, { scaleX: counter.v / 100 });
  const fake = gsap.to(counter, { v: 80, duration: 2.4, ease: 'power2.out', onUpdate: setBar });

  Promise.all([minTime, assetsReady]).then(() => {
    fake.kill();
    gsap.to(counter, { v: 100, duration: 0.5, ease: 'power2.inOut', onUpdate: setBar, onComplete: exitLoader });
  });

  function exitLoader() {
    const tl = gsap.timeline({
      onComplete: () => {
        document.body.classList.remove('is-loading');
        $('.loader') && $('.loader').remove();
        lenis && lenis.start();
        ScrollTrigger.refresh();
        warmImages();
      }
    });
    tl.to('.loader__inner', { y: -30, opacity: 0, duration: 0.7, ease: 'power3.in' })
      .to('.loader__panel', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.2')
      .to('.loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'expo.inOut' }, '-=0.35')
      .add(() => startWheel(), '-=0.9')
      .add(heroIntro(), '-=0.9');
  }

  // Après l'ouverture, on charge discrètement toutes les images restantes,
  // pour que rien n'apparaisse en retard pendant une présentation.
  function warmImages() {
    const imgs = $$('img[loading="lazy"]');
    let i = 0;
    const next = () => {
      const batch = imgs.slice(i, i + 3);
      i += 3;
      if (!batch.length) { ScrollTrigger.refresh(); return; }
      Promise.all(batch.map((im) => new Promise((done) => {
        if (im.complete && im.naturalWidth) return done();
        im.addEventListener('load', done, { once: true });
        im.addEventListener('error', done, { once: true });
        im.loading = 'eager';
      }))).then(() => (window.requestIdleCallback ? requestIdleCallback(next, { timeout: 400 }) : setTimeout(next, 60)));
    };
    setTimeout(next, 600);
  }

  /* ---------------------------------------------------------
     HERO — arche d'images en rotation continue
     (rotation lente, accélérée par le défilement, ralentie au survol,
     et que l'on peut faire tourner à la main)
     --------------------------------------------------------- */
  const hero = $('[data-hero]');
  const wheel = $('[data-wheel]');
  const wheelWrap = $('[data-wheel-wrap]');
  const arcEl = $('[data-arc]');
  const heroContent = $('[data-hero-content]');
  const arcCards = $$('[data-arc-card]');
  const W = { angle: 0, intro: 0, speed: 1, vel: 0, R: 500, card: 150, cy: 700, n: arcCards.length, visible: true, running: false };
  const BASE_SPEED = 4.2; // degrés par seconde : un tour complet en ~1 min 25

  function layoutWheel() {
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    const nav = $('[data-nav]');
    const navBottom = nav ? nav.offsetTop + nav.offsetHeight : 84;
    const contentTop = h - heroContent.offsetHeight - parseFloat(getComputedStyle(heroContent).bottom || 0);
    const top = navBottom + 22; // bord haut de l'image du sommet
    let R, card, n, cy;
    if (w <= 760) {
      // mobile : une couronne d'images au-dessus du texte
      n = 12;
      R = Math.min(Math.max(w * 0.7, 230), 360);
      card = R * 0.44;
      // la couronne se pose juste au-dessus du texte…
      cy = contentTop - 26 - card * 0.62 + R * Math.cos(40 * Math.PI / 180);
      // …sans remonter sous la barre de navigation
      cy = Math.max(cy, top + card / 2 + R);
      if (cy - R * Math.cos(40 * Math.PI / 180) + card * 0.62 > contentTop - 10) {
        // écran très court : on réduit la couronne
        const room = contentTop - 10 - top;
        card = Math.max(64, room * 0.42);
        R = Math.max(card / 0.44, 150);
        cy = top + card / 2 + R;
      }
    } else {
      // ordinateur et tablette : l'arche entoure le texte.
      // On part d'un rayon idéal et on l'agrandit tant qu'une image touche le texte.
      n = arcCards.length;
      const hr = hero.getBoundingClientRect();
      const range = document.createRange();
      const boxes = ['.hero__badge', '[data-hero-title]', '.hero__lead', '.hero__actions', '.hero__features'].map((sel) => {
        const el = $(sel, heroContent);
        if (!el || !el.offsetWidth) return null;
        const r = el.getBoundingClientRect();
        let width = r.width;
        if (sel === '[data-hero-title]' || sel === '.hero__lead') { range.selectNodeContents(el); width = range.getBoundingClientRect().width; }
        return { y1: r.top - hr.top, y2: r.bottom - hr.top, half: width / 2 };
      }).filter(Boolean);
      const cardFor = (r) => Math.min(Math.max(r * 0.29, 96), 210, h * 0.21);
      const fits = (r) => {
        const c = cardFor(r);
        const cyy = top + c / 2 + r;
        return boxes.every((b) => [b.y1 - c * 0.3, (b.y1 + b.y2) / 2, b.y2 + c * 0.3].every((y) => {
          const dy = cyy - y;
          if (Math.abs(dy) >= r) return true;
          return Math.sqrt(r * r - dy * dy) - c * 0.72 >= b.half + 14;
        }));
      };
      R = Math.min(w * 0.42, h * 0.76, 860);
      const Rmax = Math.min(w * 0.56, 980);
      while (R < Rmax && !fits(R)) R += 8;
      card = cardFor(R);
      cy = top + card / 2 + R;
    }
    Object.assign(W, { R, card, cy, n, fade: w <= 760 ? 62 : 0 });
    if (!W.fade) arcCards.forEach((c) => { c.style.opacity = ''; c.style.visibility = ''; });
    hero.style.setProperty('--R', R.toFixed(1) + 'px');
    hero.style.setProperty('--card', card.toFixed(1) + 'px');
    hero.style.setProperty('--cy', cy.toFixed(1) + 'px');
    arcCards.forEach((c, i) => {
      const on = i < n;
      c.style.display = on ? '' : 'none';
      if (on && !c._introRunning) c.style.setProperty('--a', (i * 360 / n) + 'deg');
    });
  }

  function renderWheel() {
    const rot = W.angle + W.intro;
    wheel.style.transform = `rotate(${rot.toFixed(3)}deg)`;
    // sur mobile, les images s'effacent en passant sur les côtés : seule la couronne au-dessus du texte reste visible
    if (W.fade) {
      for (let i = 0; i < W.n; i++) {
        const c = arcCards[i];
        if (c._introRunning) continue;
        let a = ((i * 360 / W.n + rot) % 360 + 540) % 360 - 180;
        const op = Math.min(1, Math.max(0, (W.fade - Math.abs(a)) / 22));
        c.style.opacity = op.toFixed(3);
        c.style.visibility = op === 0 ? 'hidden' : '';
      }
    }
  }

  // Entrée : les cartes partent toutes du sommet et se déploient en éventail
  function wheelIntro(tl, at) {
    if (reduced) return;
    const cards = arcCards.slice(0, W.n);
    cards.forEach((c, i) => {
      let a = i * 360 / W.n;
      if (a > 180) a -= 360;
      if (W.fade && Math.abs(a) > W.fade + 30) return; // hors champ sur mobile : géré par renderWheel
      c._introRunning = true;
      tl.fromTo(c, { '--a': '0deg' }, {
        '--a': a + 'deg', duration: 2.4, ease: 'expo.inOut',
        onComplete: () => { c._introRunning = false; }
      }, at + Math.abs(a) / 180 * 0.12);
      tl.fromTo(c.firstElementChild, { scale: 0.35, opacity: 0, y: W.R * 0.12 }, { scale: 1, opacity: 1, y: 0, duration: 1.6, ease: 'expo.out' }, at + Math.abs(a) / 180 * 0.35);
    });
    tl.fromTo(W, { intro: -30 }, { intro: 0, duration: 3, ease: 'expo.out' }, at + 0.6);
    tl.from('.hero__orbit', { scale: 0.4, opacity: 0, duration: 2.2, stagger: 0.15, ease: 'expo.out' }, at);
  }

  function startWheel() {
    if (W.running) return;
    W.running = true;
    gsap.ticker.add((time, delta) => {
      if (!W.visible || document.hidden) return;
      const dt = Math.min(delta, 50) / 1000;
      const scrollBoost = lenis ? gsap.utils.clamp(-6, 6, lenis.velocity * 0.12) : 0;
      if (!drag || !drag.moved) {
        W.angle += (reduced ? 0 : BASE_SPEED * W.speed * dt) + W.vel + scrollBoost * 0.25;
        W.vel *= 0.93;
      }
      renderWheel();
    });
  }

  // Faire tourner la roue à la main (souris ou doigt)
  let drag = null;
  let justDragged = false;
  if (wheelWrap) {
    wheelWrap.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, last: e.clientX, id: e.pointerId, moved: false };
    });
    wheelWrap.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        drag.moved = true;
        wheelWrap.classList.add('is-dragging');
        try { wheelWrap.setPointerCapture(drag.id); } catch (err) { /* rien */ }
      }
      if (drag.moved) {
        const r = hero.getBoundingClientRect();
        const sign = (e.clientY - r.top) < W.cy ? 1 : -1;
        const d = ((e.clientX - drag.last) / W.R) * (180 / Math.PI) * sign;
        W.angle += d;
        W.vel = d * 0.9;
        drag.last = e.clientX;
      }
    });
    const endDrag = () => {
      if (drag && drag.moved) { justDragged = true; setTimeout(() => (justDragged = false), 60); }
      drag = null;
      wheelWrap.classList.remove('is-dragging');
    };
    wheelWrap.addEventListener('pointerup', endDrag);
    wheelWrap.addEventListener('pointercancel', endDrag);
    wheelWrap.addEventListener('click', (e) => { if (justDragged) { e.preventDefault(); e.stopPropagation(); } }, true);

    // la roue ralentit quand on survole une image, pour pouvoir cliquer
    if (finePointer) {
      wheelWrap.addEventListener('pointerover', (e) => { if (e.target.closest('.arc-card__face')) gsap.to(W, { speed: 0.12, duration: 0.8, ease: 'power2.out', overwrite: true }); });
      wheelWrap.addEventListener('pointerout', (e) => { if (e.target.closest('.arc-card__face')) gsap.to(W, { speed: 1, duration: 1.4, ease: 'power2.inOut', overwrite: true }); });
    }
  }

  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver((entries) => { W.visible = entries[0].isIntersecting; }).observe(hero);
  }

  let titleSplit = null;
  function heroIntro() {
    const tl = gsap.timeline();
    if (reduced) return tl;
    wheelIntro(tl, 0);
    if (titleSplit) tl.from(titleSplit.lines, { yPercent: 110, duration: 1.5, stagger: 0.12 }, 0.6);
    tl.from('.hero__badge', { opacity: 0, y: 16, scale: 0.94, duration: 1.1 }, 0.55)
      .from('.hero__lead, .hero__actions > *', { opacity: 0, y: 26, stagger: 0.08, duration: 1.2 }, 0.9)
      .from('.hero__features li', { opacity: 0, y: 22, stagger: 0.1, duration: 1.2 }, 1.15)
      .fromTo('[data-nav]', { y: -100, opacity: 0 }, {
        y: 0, opacity: 1, duration: 1.3, clearProps: 'transform,translate,rotate,scale,opacity',
        onStart: () => $('[data-nav]').classList.add('is-intro'),
        onComplete: () => $('[data-nav]').classList.remove('is-intro')
      }, 0.8);
    return tl;
  }

  // Au défilement : l'arche s'agrandit et s'efface, le texte remonte
  function buildHeroScroll() {
    const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 };
    gsap.to(arcEl, { scale: 1.18, yPercent: -6, opacity: 0.25, ease: 'none', scrollTrigger: st });
    gsap.to(heroContent, { y: -90, opacity: 0, ease: 'none', scrollTrigger: { ...st, end: '70% top' } });

    // léger effet de profondeur qui suit la souris
    if (finePointer) {
      const ax = gsap.quickTo(arcEl, 'x', { duration: 1.4, ease: 'power3' });
      const ay = gsap.quickTo(arcEl, 'y', { duration: 1.4, ease: 'power3' });
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        ax(((e.clientX - r.left) / r.width - 0.5) * -24);
        ay(((e.clientY - r.top) / r.height - 0.5) * -14);
      });
      hero.addEventListener('pointerleave', () => { ax(0); ay(0); });
    }
  }

  /* ---------------------------------------------------------
     Animations au défilement — créées dans l'ordre de la page
     (indispensable pour que les sections épinglées décalent
     correctement tout ce qui suit)
     --------------------------------------------------------- */
  function initAll() {
    titleSplit = new SplitText('[data-hero-title]', { type: 'lines', mask: 'lines' });
    layoutWheel();
    renderWheel();

    if (!reduced) {
      buildHeroScroll();
      initTextReveals();
      initManifest();
      initUnivers();
      initGeneric();
      initTees();
      initPool();
      initStack();
      initBento();
      initChrono();
      initCTA();
      initFooter();
    } else {
      $$('[data-count]').forEach((el) => (el.textContent = (+el.dataset.count).toLocaleString('fr-FR')));
      gsap.set('[data-chrono-fill]', { scaleY: 1 });
      $$('.cstep').forEach((s) => s.classList.add('is-active'));
    }
    initMarquees();
    initMenuHover();
    initNav();
    initForm();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }

  function initTextReveals() {
    $$('[data-split-lines]').forEach((el) => {
      SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true,
        onSplit(self) {
          return gsap.from(self.lines, { yPercent: 110, duration: 1.4, stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        }
      });
    });
    $$('.eyebrow').forEach((el) => {
      if (el.closest('.hero')) return;
      gsap.from(el.querySelector('.eyebrow__line'), { scaleX: 0, duration: 1.4, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      gsap.from(el, { opacity: 0, x: -20, duration: 1.2, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });
  }

  function initManifest() {
    const man = $('[data-words]');
    if (man) {
      const s = new SplitText(man, { type: 'words', wordsClass: 'w' });
      gsap.to(s.words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: man, start: 'top 80%', end: 'bottom 50%', scrub: 0.6 } });
    }
    $$('[data-count]').forEach((el) => {
      const o = { v: 0 };
      gsap.to(o, {
        v: +el.dataset.count, duration: 2.2, ease: 'power3.out',
        scrollTrigger: { trigger: el.closest('.stats') || el, start: 'top 92%', once: true },
        onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString('fr-FR'))
      });
    });
  }

  function initGeneric() {
    $$('[data-fade]').forEach((el) => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1.4, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('[data-stagger]').forEach((el) => {
      gsap.from(el.children, { y: 30, opacity: 0, stagger: 0.08, duration: 1.2, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    $$('[data-reveal-clip]').forEach((el) => {
      const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 20;
      const img = el.querySelector('img');
      gsap.fromTo(el, { clipPath: `inset(100% 0% 0% 0% round ${r}px)` },
        { clipPath: `inset(0% 0% 0% 0% round ${r}px)`, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      if (img) gsap.from(img, { scale: 1.3, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('[data-parallax-img]').forEach((img) => {
      gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* --- Univers : défilement horizontal sur ordinateur, glisser sur mobile --- */
  function initUnivers() {
    const section = $('[data-univers]');
    const track = $('[data-univers-track]');
    const barEl = $('[data-univers-bar]');
    if (!section || !track) return;
    gsap.matchMedia().add({ desk: '(min-width: 901px)', mob: '(max-width: 900px)' }, (ctx) => {
      if (ctx.conditions.desk) {
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        const tween = gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: {
            trigger: section, start: 'top top', end: () => '+=' + dist(),
            pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: (self) => gsap.set(barEl, { scaleX: self.progress })
          }
        });
        $$('.ucard__media img', track).forEach((img) => {
          gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
      } else {
        const vp = $('.univers__viewport');
        const onScroll = () => gsap.set(barEl, { scaleX: Math.max(0.08, vp.scrollLeft / Math.max(1, vp.scrollWidth - vp.clientWidth)) });
        vp.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => vp.removeEventListener('scroll', onScroll);
      }
    });
    gsap.from($$('.ucard', track), { y: 80, opacity: 0, stagger: 0.08, duration: 1.4, scrollTrigger: { trigger: section, start: 'top 75%', once: true } });
  }

  /* --- Départs du golf --- */
  function initTees() {
    const box = $('[data-tees]');
    if (!box) return;
    const m = $('[data-tee-m]', box);
    const ball = $('[data-tee-ball]', box);
    const path = $('.tees__track path', box);
    const len = path.getTotalLength();
    const state = { m: 6621, p: 0 };
    const render = () => {
      m.textContent = Math.round(state.m).toLocaleString('fr-FR');
      const pt = path.getPointAtLength(len * state.p);
      ball.setAttribute('cx', pt.x); ball.setAttribute('cy', pt.y);
    };
    render();
    ScrollTrigger.create({ trigger: box, start: 'top 85%', once: true, onEnter: () => gsap.to(state, { p: 1, duration: 2.2, ease: 'power3.inOut', onUpdate: render }) });
    $$('.tee', box).forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.tee', box).forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
        btn.classList.add('is-active'); btn.setAttribute('aria-selected', 'true');
        const meters = +btn.dataset.tee;
        gsap.to(state, { m: meters, p: meters / 6621, duration: 1.2, ease: 'power3.out', onUpdate: render });
      });
    });
  }

  /* --- Piscines : vagues vivantes, galerie flottante, cartes inclinables --- */
  function initPool() {
    const waves = $$('[data-wave]');
    let active = false;
    let t = 0;
    const W = 1440, H = 140;
    function draw() {
      t += 0.012;
      waves.forEach((p, k) => {
        let d = `M0,${H}`;
        for (let i = 0; i <= 24; i++) {
          const x = (i / 24) * W;
          const y = 70 + Math.sin(i * 0.55 + t * 2 + k) * 16 + Math.sin(i * 0.23 - t * 1.4 + k * 2) * 12;
          d += ' L' + x.toFixed(1) + ',' + y.toFixed(1);
        }
        p.setAttribute('d', d + ` L${W},${H} Z`);
      });
    }
    draw();
    const tick = () => { if (active) draw(); };
    ScrollTrigger.create({
      trigger: '.pool', start: 'top bottom', end: 'bottom top',
      onToggle: (self) => { active = self.isActive; active ? gsap.ticker.add(tick) : gsap.ticker.remove(tick); }
    });
    gsap.matchMedia().add('(min-width: 901px)', () => {
      $$('.pool [data-speed]').forEach((el) => {
        const s = parseFloat(el.dataset.speed);
        gsap.fromTo(el, { y: () => -s * 400 }, { y: () => s * 400, ease: 'none', scrollTrigger: { trigger: '.pool__gallery', start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      });
    });
    gsap.from('.pg', { opacity: 0, scale: 0.92, stagger: 0.12, duration: 1.6, scrollTrigger: { trigger: '.pool__gallery', start: 'top 85%', once: true } });
    gsap.from('.pinfo', { y: 60, opacity: 0, stagger: 0.12, duration: 1.4, scrollTrigger: { trigger: '.pool__info', start: 'top 90%', once: true } });

    if (finePointer) {
      $$('[data-tilt]').forEach((el) => {
        const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
        const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
        gsap.set(el, { transformPerspective: 800 });
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 14);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 14);
        });
        el.addEventListener('pointerleave', () => { rx(0); ry(0); });
      });
    }
  }

  /* --- Événements : cartes empilées --- */
  function initStack() {
    const cards = $$('.scard');
    cards.forEach((card, i) => {
      const img = card.querySelector('.scard__media img');
      if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'top top', scrub: true } });
      const next = cards[i + 1];
      if (!next) return;
      gsap.fromTo(card, { scale: 1, filter: 'brightness(1)' }, {
        scale: 0.9 + i * 0.02, filter: 'brightness(0.88)', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 20%', scrub: true }
      });
    });
  }

  /* --- Sports : grille --- */
  function initBento() {
    gsap.from('.bcard', {
      y: 70, opacity: 0, scale: 0.96, stagger: { each: 0.1, from: 'start' }, duration: 1.4,
      scrollTrigger: { trigger: '[data-bento]', start: 'top 85%', once: true }
    });
  }

  /* --- Histoire : chronologie animée --- */
  function initChrono() {
    const chrono = $('[data-chrono]');
    if (!chrono) return;
    const fill = $('[data-chrono-fill]');
    const ball = $('[data-chrono-ball]');
    ScrollTrigger.create({
      trigger: chrono, start: 'top 65%', end: 'bottom 65%', scrub: 0.5,
      onUpdate: (self) => {
        gsap.set(fill, { scaleY: self.progress });
        gsap.set(ball, { y: self.progress * chrono.offsetHeight, rotate: self.progress * 720 });
      }
    });
    $$('.cstep', chrono).forEach((step) => {
      const card = $('.cstep__card', step);
      const year = $('.cstep__year', step);
      const fromLeft = step.classList.contains('is-odd');
      const desk = window.innerWidth > 900;
      ScrollTrigger.create({ trigger: step, start: 'top 65%', end: 'bottom 35%', toggleClass: { targets: step, className: 'is-active' } });
      gsap.from(card, {
        x: desk ? (fromLeft ? -90 : 90) : 40, opacity: 0, rotateY: desk ? (fromLeft ? 12 : -12) : 0, transformPerspective: 1200, duration: 1.5,
        scrollTrigger: { trigger: step, start: 'top 80%', once: true }
      });
      gsap.from($('img', card), { scale: 1.3, duration: 2, scrollTrigger: { trigger: step, start: 'top 80%', once: true } });
      gsap.fromTo(year, { backgroundPosition: '0% 0%' }, { backgroundPosition: '0% 100%', ease: 'none', scrollTrigger: { trigger: step, start: 'top 75%', end: 'center 45%', scrub: true } });
      gsap.fromTo(year, { y: 60 }, { y: -60, ease: 'none', scrollTrigger: { trigger: step, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  function initCTA() {
    gsap.fromTo('.cta__bg', { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.cta__logo', { rotate: -120, scale: 0.4, opacity: 0, duration: 1.6, ease: 'back.out(1.4)', scrollTrigger: { trigger: '.cta', start: 'top 65%', once: true } });
  }

  function initFooter() {
    const mega = $('.footer__mega');
    if (!mega) return;
    const s = new SplitText(mega, { type: 'chars' });
    gsap.from(s.chars, { yPercent: 100, opacity: 0, stagger: 0.03, duration: 1.4, scrollTrigger: { trigger: mega, start: 'top 96%', once: true } });
  }

  /* --- Restaurant : l'image suit la souris --- */
  function initMenuHover() {
    if (!finePointer) return;
    const list = $('[data-menu-list]');
    const reveal = $('.hover-reveal');
    if (!list || !reveal) return;
    const img = $('img', reveal);
    const xTo = gsap.quickTo(reveal, 'x', { duration: 0.7, ease: 'power3' });
    const yTo = gsap.quickTo(reveal, 'y', { duration: 0.7, ease: 'power3' });
    const rTo = gsap.quickTo(reveal, 'rotation', { duration: 0.9, ease: 'power3' });
    let lastX = 0;
    gsap.set(reveal, { xPercent: -50, yPercent: -50, scale: 0.6 });
    list.addEventListener('pointermove', (e) => {
      xTo(e.clientX); yTo(e.clientY);
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6));
      lastX = e.clientX;
    });
    $$('.mitem', list).forEach((item) => {
      item.addEventListener('pointerenter', () => {
        if (img.getAttribute('src') !== item.dataset.img) {
          img.src = item.dataset.img;
          gsap.fromTo(img, { scale: 1.4 }, { scale: 1.1, duration: 1 });
        }
        gsap.to(reveal, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
      });
    });
    list.addEventListener('pointerleave', () => gsap.to(reveal, { opacity: 0, scale: 0.6, duration: 0.5, ease: 'power3.out' }));
    $$('.mitem', list).forEach((i) => { const p = new Image(); p.src = i.dataset.img; });
  }

  /* --- Galeries défilantes : en continu, accélérées par le défilement,
         et que l'on peut faire glisser au doigt ou à la souris --- */
  function initMarquees() {
    const rows = $$('[data-marquee]');
    if (!rows.length) return;
    const items = rows.map((wrap) => {
      const row = $('.marquee__row', wrap);
      const originals = Array.from(row.children);
      originals.forEach((n) => { const c = n.cloneNode(true); if (c.tagName === 'IMG') c.alt = ''; c.setAttribute('aria-hidden', 'true'); row.appendChild(c); });
      const it = { row, wrap, dir: +wrap.dataset.marquee, x: 0, visible: true, drag: null, vx: 0 };

      // glisser
      wrap.addEventListener('pointerdown', (e) => {
        it.drag = { x: e.clientX, y: e.clientY, start: it.x, moved: false, id: e.pointerId };
      });
      wrap.addEventListener('pointermove', (e) => {
        if (!it.drag) return;
        const dx = e.clientX - it.drag.x;
        const dy = e.clientY - it.drag.y;
        if (!it.drag.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
          it.drag.moved = true;
          try { wrap.setPointerCapture(it.drag.id); } catch (err) { /* rien */ }
        }
        if (it.drag.moved) {
          const nx = it.drag.start + dx;
          it.vx = nx - it.x;
          it.x = nx;
        }
      });
      const end = () => { it.drag = null; };
      wrap.addEventListener('pointerup', end);
      wrap.addEventListener('pointercancel', end);
      wrap.addEventListener('pointerleave', () => { if (it.drag && !it.drag.moved) it.drag = null; });
      return it;
    });

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { const it = items.find((i) => i.wrap === en.target); if (it) it.visible = en.isIntersecting; });
      }, { rootMargin: '200px 0px' });
      items.forEach((it) => io.observe(it.wrap));
    }

    let boost = 0;
    gsap.ticker.add((time, delta) => {
      const v = lenis ? Math.abs(lenis.velocity) : 0;
      boost += ((v * 0.5) - boost) * 0.08;
      const k = delta / 16.67;
      items.forEach((it) => {
        if (!it.visible) return;
        const half = it.row.scrollWidth / 2;
        if (!half) return;
        if (!it.drag || !it.drag.moved) {
          it.vx *= 0.92; // inertie après un glissé
          it.x += it.vx * k - (reduced ? 0 : (0.7 + boost) * it.dir * k);
        }
        it.x = gsap.utils.wrap(-half, 0, it.x);
        it.row.style.transform = `translate3d(${it.x}px,0,0)`;
      });
    });
  }

  /* --- Navigation : fond, masquage au défilement, lien actif, bouton d'appel --- */
  function initNav() {
    const nav = $('[data-nav]');
    const call = $('.callbar');
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        const y = self.scroll();
        const vh = window.innerHeight;
        nav.classList.toggle('is-solid', y > 40);
        if (!menuOpen) nav.classList.toggle('is-hidden', self.direction === 1 && y > vh * 0.9);
        if (call) call.classList.toggle('is-visible', y > vh * 0.9);
      }
    });
    $$('[data-link]').forEach((a) => {
      const sec = $(a.getAttribute('href'));
      if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => { a.classList.toggle('is-active', s.isActive); movePill(); } });
    });

    // pastille qui glisse sous le lien survolé, puis revient sur la section en cours
    const links = $('[data-nav-links]');
    const pill = $('[data-nav-pill]');
    let hovering = null;
    let pillOn = false;
    function movePill(target) {
      if (!pill || !links) return;
      const a = target || hovering || $('a.is-active', links);
      if (!a) { pillOn = false; gsap.to(pill, { opacity: 0, scale: 0.9, duration: 0.35, overwrite: 'auto' }); return; }
      if (!pillOn) {
        pillOn = true;
        gsap.set(pill, { x: a.offsetLeft, width: a.offsetWidth });
        gsap.fromTo(pill, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', overwrite: 'auto' });
      } else {
        gsap.to(pill, { x: a.offsetLeft, width: a.offsetWidth, opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out', overwrite: 'auto' });
      }
    }
    if (links) {
      $$('a', links).forEach((a) => a.addEventListener('pointerenter', () => { hovering = a; movePill(a); }));
      links.addEventListener('pointerleave', () => { hovering = null; movePill(); });
    }
  }

  /* --- Formulaire (démonstration) --- */
  function initForm() {
    const form = $('[data-form]');
    if (!form) return;
    const date = $('#f-date', form);
    if (date) date.min = new Date().toISOString().slice(0, 10);
    const ok = $('.cform__ok', form);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      ['name', 'tel'].forEach((n) => {
        const f = form.elements[n];
        const bad = !f.value.trim() || (n === 'tel' && f.value.replace(/\D/g, '').length < 8);
        f.parentElement.classList.toggle('is-error', bad);
        if (bad) valid = false;
      });
      if (!valid) {
        ok.style.color = '#b8433a';
        ok.textContent = "Merci d'indiquer votre nom et un numéro de téléphone valide.";
        gsap.fromTo(form, { x: -8 }, { x: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
        return;
      }
      const name = form.elements.name.value.trim().split(' ')[0];
      ok.style.color = '';
      ok.textContent = `Merci ${name} ! Notre équipe vous rappelle très vite.`;
      gsap.from(ok, { y: 10, opacity: 0, duration: 0.8 });
      form.reset();
      $('[name="objet"][value="golf"]', form).checked = true;
    });
  }

  /* ---------------------------------------------------------
     Démarrage
     --------------------------------------------------------- */
  fonts.then(initAll);
  let resizeT;
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      // sur mobile, la barre d'adresse change la hauteur : on ne recalcule que si la largeur change
      if (window.innerWidth <= 760 && window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      layoutWheel();
      renderWheel();
    }, 150);
  });
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

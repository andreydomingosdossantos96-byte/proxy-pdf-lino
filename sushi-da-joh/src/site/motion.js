// Animações: rolagem suave (Lenis) + GSAP ScrollTrigger/SplitText.
// Tudo respeita "reduzir movimento" do sistema.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let lenis = null;
let velocity = 0;

export function initSmooth() {
  if (reduceMotion) { document.documentElement.classList.add('no-motion'); return null; }
  lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
  lenis.on('scroll', (e) => { velocity = e.velocity || 0; ScrollTrigger.update(); });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function scrollToEl(target, offset = 0) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.4 });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: reduceMotion ? 'auto' : 'smooth' });
}

export function lockScroll(on) {
  if (lenis) { on ? lenis.stop() : lenis.start(); }
  document.documentElement.style.overflow = on ? 'hidden' : '';
}

export const refresh = () => ScrollTrigger.refresh();

/* ---------------- preloader ---------------- */
export function preloader() {
  const el = $('[data-preloader]');
  if (!el) return Promise.resolve();
  const seen = sessionStorage.getItem('sdj:seen');
  if (reduceMotion || seen) { el.classList.add('done'); return Promise.resolve(); }
  sessionStorage.setItem('sdj:seen', '1');

  const count = $('[data-count]', el);
  const logo = $('.preloader__logo', el);
  const counter = { v: 0 };
  const fontsReady = Promise.race([(document.fonts && document.fonts.ready) || Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]);
  const minTime = new Promise((r) => setTimeout(r, 1300));

  gsap.set(logo, { clipPath: 'inset(0 100% 0 0)' });
  const intro = gsap.timeline();
  intro.to(logo, { clipPath: 'inset(0 0% 0 0)', duration: 1.2, ease: 'expo.inOut' })
    .to(counter, { v: 86, duration: 1.2, ease: 'power2.inOut', onUpdate: () => { count.textContent = Math.round(counter.v); } }, 0);

  return Promise.all([fontsReady, minTime]).then(() => new Promise((resolve) => {
    gsap.timeline({ onComplete: () => { el.classList.add('done'); resolve(); } })
      .to(counter, { v: 100, duration: 0.35, ease: 'power1.out', onUpdate: () => { count.textContent = Math.round(counter.v); } })
      .to([logo, count, $('.preloader__jp', el)], { y: -30, opacity: 0, duration: 0.5, ease: 'power3.in', stagger: 0.05 })
      .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 0.9, ease: 'expo.inOut' }, '-=0.15');
    // a página começa a animar enquanto a cortina sobe
    setTimeout(resolve, 1050);
  }));
}

/* ---------------- topo ---------------- */
export function heroIntro() {
  const title = $('[data-hero-title]');
  const fades = $$('[data-hero-fade]');
  const art = $('[data-hero-art]');
  if (reduceMotion) return;

  const split = SplitText.create($$('.l', title), { type: 'words', mask: 'words' });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from(split.words, { yPercent: 115, duration: 1.4, stagger: 0.07 })
    .from(fades, { y: 30, opacity: 0, duration: 1.2, stagger: 0.1 }, 0.35);

  if (art) {
    const svg = $('svg', art);
    const nori = $('.roll-nori', svg);
    const len = 2 * Math.PI * 208;
    gsap.set(nori, { strokeDasharray: len, strokeDashoffset: len });
    tl.from($('.roll-body', svg), { scale: 0.55, rotate: -70, opacity: 0, transformOrigin: '50% 50%', duration: 2, ease: 'expo.out' }, 0.05)
      .from($$('.grain, .grain-in', svg), { opacity: 0, duration: 0.5, stagger: { each: 0.0018, from: 'random' }, ease: 'none' }, 0.1)
      .from($$('.seed', svg), { opacity: 0, scale: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: { each: 0.008, from: 'random' }, ease: 'back.out(3)' }, 0.6)
      .to(nori, { strokeDashoffset: 0, duration: 1.6, ease: 'power3.inOut' }, 0.3)
      .from($$('.roll-filling > g', svg), { scale: 0, opacity: 0, transformOrigin: '50% 50%', duration: 1, stagger: 0.12, ease: 'back.out(1.8)' }, 0.8)
      .from($$('.stick', svg), { x: 260, y: -260, opacity: 0, duration: 1.4, stagger: 0.1, ease: 'expo.out' }, 1.1)
      .from('[data-hero-badge]', { scale: 0, rotate: -120, duration: 1.2, ease: 'back.out(1.6)' }, 1.2);
  }
}

function heroScroll() {
  const hero = $('.hero');
  const art = $('[data-hero-art]');
  if (!hero || !art || reduceMotion) return;
  const svg = $('svg', art);
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.8 } })
    .to($('.roll-body', svg), { rotate: 120, transformOrigin: '50% 50%', ease: 'none' }, 0)
    .to($$('.stick', svg), { x: 120, y: -160, rotate: 6, opacity: 0, ease: 'power1.in', stagger: 0.04 }, 0)
    .to(art, { yPercent: 18, scale: 0.86, ease: 'none' }, 0)
    .to('.hero__copy', { yPercent: -12, opacity: 0.2, ease: 'none' }, 0)
    .to('.hero__ghost', { xPercent: -12, ease: 'none' }, 0);

  if (finePointer) {
    const rx = gsap.quickTo(art, 'rotationY', { duration: 1.2, ease: 'power3' });
    const ry = gsap.quickTo(art, 'rotationX', { duration: 1.2, ease: 'power3' });
    const mx = gsap.quickTo(art, 'x', { duration: 1.4, ease: 'power3' });
    gsap.set(art, { transformPerspective: 1200 });
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      rx(nx * 14); ry(-ny * 14); mx(nx * 30);
    });
  }
}

/* ---------------- faixas em movimento ---------------- */
function bands() {
  $$('[data-band]').forEach((track) => {
    const dir = Number(track.dataset.band) || 1;
    const group = track.firstElementChild;
    if (!group) return;
    let w = group.offsetWidth;
    let x = dir > 0 ? 0 : -w;
    let sign = 1;
    const ro = new ResizeObserver(() => { w = group.offsetWidth; });
    ro.observe(group);
    gsap.ticker.add((_t, dt) => {
      if (reduceMotion) return;
      if (Math.abs(velocity) > 0.5) sign = velocity > 0 ? 1 : -1;
      const speed = (0.06 + Math.min(Math.abs(velocity) * 0.04, 0.9)) * dt * sign * dir;
      x -= speed;
      if (x <= -w) x += w;
      if (x > 0) x -= w;
      track.style.transform = `translate3d(${x}px,0,0)`;
    });
  });
}

/* ---------------- manifesto (palavras acendendo) ---------------- */
function manifesto() {
  const el = $('[data-words]');
  if (!el) return;
  const split = SplitText.create(el, { type: 'words', wordsClass: 'w' });
  if (reduceMotion) return;
  gsap.to(split.words, {
    opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: true },
  });
}

/* ---------------- revelar ao rolar ---------------- */
export function reveals(root = document) {
  const els = $$('[data-reveal]:not(.is-in)', root);
  if (reduceMotion) { els.forEach((e) => e.classList.add('is-in')); return; }
  const titles = els.filter((e) => e.tagName === 'H2');
  const blocks = els.filter((e) => e.tagName !== 'H2');

  titles.forEach((h) => {
    h.classList.add('is-in');
    const split = SplitText.create(h, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: (s) =>
      gsap.from(s.lines, { yPercent: 110, duration: 1.3, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } }) });
    return split;
  });

  gsap.set(blocks, { y: 50, opacity: 0 });
  ScrollTrigger.batch(blocks, {
    start: 'top 90%', once: true,
    onEnter: (batch) => { batch.forEach((b) => b.classList.add('is-in')); gsap.to(batch, { y: 0, opacity: 1, duration: 1.1, stagger: 0.09, ease: 'expo.out', overwrite: true }); },
  });
}

export function revealDishes(root) {
  if (reduceMotion) return;
  const cards = $$('.dish', root);
  gsap.set(cards, { y: 40, opacity: 0 });
  ScrollTrigger.batch(cards, {
    start: 'top 94%', once: true,
    onEnter: (batch) => gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out', overwrite: true }),
  });
}

/* ---------------- destaques em rolagem horizontal ---------------- */
let featuredST = null;
export function featured() {
  if (featuredST) { featuredST.kill(); featuredST = null; }
  const pin = $('[data-featured-pin]');
  const track = $('[data-featured]');
  const bar = $('[data-featured-bar]');
  if (!pin || !track || reduceMotion) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    if (distance() < 40) return;
    const tween = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: pin, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
        onUpdate: (self) => gsap.set(bar, { scaleX: self.progress }),
      },
    });
    featuredST = tween.scrollTrigger;
    $$('.feat img', track).forEach((img) => {
      gsap.fromTo(img, { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
    return () => { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); };
  });
}

/* ---------------- barra do cardápio e categorias ---------------- */
export function menuSpy(onActive) {
  ScrollTrigger.getAll().filter((t) => t.vars.id && String(t.vars.id).startsWith('cat-')).forEach((t) => t.kill());
  $$('[data-cat]').forEach((sec) => {
    ScrollTrigger.create({
      id: `cat-${sec.dataset.cat}`, trigger: sec, start: 'top 45%', end: 'bottom 45%',
      onToggle: (self) => self.isActive && onActive(sec.dataset.cat),
    });
  });
  ScrollTrigger.create({ id: 'cat-none', trigger: '#cardapio', start: 'top 40%', end: 'bottom top', onLeaveBack: () => onActive('') });
}

function menuBar() {
  const bar = $('[data-menu-bar]');
  if (!bar) return;
  ScrollTrigger.create({ trigger: bar, start: 'top top+=1', endTrigger: '#cardapio', end: 'bottom top', toggleClass: { targets: bar, className: 'stuck' } });
}

/* ---------------- encomendas, passos, galeria, rodapé ---------------- */
export function parallaxImages(root = document) {
  if (reduceMotion) return;
  $$('[data-parallax]', root).forEach((wrap) => {
    const img = wrap.querySelector('img, .ph');
    if (!img) return;
    gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function steps() {
  if (reduceMotion) { $$('[data-step]').forEach((li) => li.classList.add('on')); return; }
  $$('[data-step]').forEach((li) => {
    ScrollTrigger.create({ trigger: li, start: 'top 65%', end: 'bottom 35%', toggleClass: 'on' });
  });
  const chat = $('[data-chat]');
  if (chat && !reduceMotion) {
    gsap.from($$('[data-bubble]', chat), {
      y: 30, opacity: 0, scale: 0.92, transformOrigin: '100% 100%', duration: 0.9, stagger: 0.9, ease: 'back.out(1.6)',
      scrollTrigger: { trigger: chat, start: 'top 70%', once: true },
    });
    gsap.from(chat, { y: 80, rotate: 3, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: chat, start: 'top 85%', once: true } });
  }
}

function gallery() {
  const strip = $('[data-gallery]');
  if (!strip || reduceMotion) return;
  gsap.matchMedia().add('(min-width: 901px)', () => {
    gsap.fromTo(strip, { x: () => window.innerWidth * 0.08 }, {
      x: () => -(strip.scrollWidth - window.innerWidth * 0.92), ease: 'none',
      scrollTrigger: { trigger: strip.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true },
    });
    $$('figure', strip).forEach((f, i) => gsap.fromTo(f, { rotate: i % 2 ? 3 : -3 }, { rotate: i % 2 ? -2 : 2, ease: 'none', scrollTrigger: { trigger: strip.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  });
}

function footer() {
  const giant = $('[data-giant]');
  if (!giant || reduceMotion) return;
  gsap.from(giant, { yPercent: 35, opacity: 0, scale: 0.94, ease: 'none', scrollTrigger: { trigger: giant, start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/* ---------------- menu superior: some ao descer, volta ao subir ---------------- */
function nav() {
  const navEl = $('[data-nav]');
  if (!navEl) return;
  document.body.classList.add('nav-visible');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      navEl.classList.toggle('scrolled', y > 40);
      const hide = y > 400 && self.direction === 1;
      navEl.classList.toggle('hide', hide);
      document.body.classList.toggle('nav-visible', !hide);
    },
  });
}

/* ---------------- cursor e botões magnéticos ---------------- */
function cursor() {
  if (!finePointer || reduceMotion) return;
  const c = $('[data-cursor]');
  const label = $('[data-cursor-label]');
  if (!c) return;
  document.documentElement.classList.add('has-cursor');
  const xTo = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
  document.addEventListener('pointerover', (e) => {
    const lab = e.target.closest('[data-cursor-label]');
    const hov = e.target.closest('a, button, input, textarea, label');
    if (lab && !hov) { c.classList.add('label'); c.classList.remove('hover'); label.textContent = lab.dataset.cursorLabel; }
    else if (hov) { c.classList.add('hover'); c.classList.remove('label'); }
    else { c.classList.remove('label', 'hover'); }
  });
  document.addEventListener('pointerleave', () => gsap.to(c, { opacity: 0, duration: 0.2 }));
  document.addEventListener('pointerenter', () => gsap.to(c, { opacity: 1, duration: 0.2 }));
}

export function magnetic(root = document) {
  if (!finePointer || reduceMotion) return;
  $$('[data-magnetic]:not([data-mag-on])', root).forEach((el) => {
    el.dataset.magOn = '1';
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.28);
      yTo((e.clientY - r.top - r.height / 2) * 0.4);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
}

export function initMotion() {
  heroScroll();
  bands();
  manifesto();
  reveals();
  menuBar();
  parallaxImages();
  steps();
  gallery();
  footer();
  nav();
  cursor();
  magnetic();
  // fontes e imagens mudam as alturas: recalcula depois que tudo carregar
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

export function pulse(el) {
  if (!el || reduceMotion) return;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}

export function flyToCart(fromEl) {
  if (!fromEl || reduceMotion) return;
  const target = window.innerWidth <= 900 ? $('[data-cartbar]') : $('[data-open-cart]');
  if (!target) return;
  const a = fromEl.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const dot = document.createElement('div');
  dot.style.cssText = `position:fixed;left:${a.left + a.width / 2 - 9}px;top:${a.top + a.height / 2 - 9}px;width:18px;height:18px;border-radius:50%;background:#DB5143;z-index:460;pointer-events:none;box-shadow:0 0 0 4px rgba(243,236,226,.9)`;
  document.body.appendChild(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  gsap.timeline({ onComplete: () => dot.remove() })
    .to(dot, { x: dx, duration: 0.7, ease: 'power1.inOut' }, 0)
    .to(dot, { y: dy, duration: 0.7, ease: 'back.in(1.6)' }, 0)
    .to(dot, { scale: 0.4, opacity: 0.6, duration: 0.2 }, 0.5);
}

export { gsap, ScrollTrigger };

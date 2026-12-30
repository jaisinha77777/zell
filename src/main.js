import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/geist-mono/index.css';
import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { SplitText } from 'gsap/SplitText';
import { MODELS, STOPS } from './data.js';
import { createScene } from './scene.js';
import { initConsole } from './console.js';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* model slides */
$('#modelstage').innerHTML = MODELS.map((m, i) => `
  <article class="slide" data-stop="${5 + i}">
    <h2>${m.name}</h2><p><b>${m.maker}</b></p><p>${m.line}</p>
    ${m.success ? `<dl class="stats">
      <div><dt>Tasks completed</dt><dd data-count="${m.success}" data-suffix="%">${m.success}%</dd></div>
      <div><dt>On unseen tasks</dt><dd data-count="${m.unseen}" data-suffix="%">${m.unseen}%</dd></div>
      <div><dt>Median response</dt><dd data-count="${m.latency}" data-suffix=" ms">${m.latency} ms</dd></div></dl>` : ''}
  </article>`).join('') + `<div class="pager" role="group" aria-label="Choose a model">${MODELS.map((m, i) => `<button type="button" data-go="${5 + i}">${m.name}</button>`).join('')}</div>`;

/* 3D is an enhancement: the page still works without WebGL */
let world = null;
try { world = createScene($('#gl'), $('#labels')); } catch (e) { console.warn('3D scene unavailable', e); $('#gl').remove(); }

/* scroll position of every stop */
let ys = [];
function measure() {
  const top = (el) => el.getBoundingClientRect().top + scrollY, vh = $('.stage').offsetHeight;
  const seq = (id) => { const el = $(id), t = top(el), span = (el.offsetHeight - vh) / 3; return [0, 1, 2, 3].map((i) => t + i * span); };
  const centre = (id) => { const el = $(id); return top(el) + Math.max(0, (el.offsetHeight - innerHeight) / 2); };
  ys = [0, ...seq('#request'), ...seq('#models'), centre('#deploy'), centre('#console'), document.documentElement.scrollHeight - innerHeight];
}
function position() {
  const y = scrollY; let i = 0; while (i < ys.length - 2 && y >= ys[i + 1]) i++;
  return i + gsap.utils.clamp(0, 1, (y - ys[i]) / Math.max(1, ys[i + 1] - ys[i]));
}

/* slides */
const slides = {};
$$('.slide').forEach((el) => { slides[el.dataset.stop] = el; });
let active = -1, shown = null;
function showSlide(i) {
  const el = slides[i] || null; if (el === shown) return;
  const old = shown, dir = i > active ? 1 : -1; shown = el;
  if (old) { gsap.killTweensOf(old.children); gsap.to(old.children, { autoAlpha: 0, y: -36 * dir, duration: 0.3, stagger: 0.03, ease: 'power2.in', overwrite: true, onComplete: () => { if (old !== shown) gsap.set(old, { visibility: 'hidden' }); } }); }
  if (!el) return;
  gsap.set(el, { visibility: 'visible' });
  gsap.fromTo(el.children, { autoAlpha: 0, y: 70 * dir }, { autoAlpha: 1, y: 0, duration: REDUCE ? 0.01 : 0.9, stagger: 0.07, delay: old ? 0.22 : 0, ease: 'expo.out', overwrite: true });
  el.querySelectorAll('[data-count]').forEach((n) => {
    const end = +n.dataset.count, o = { v: 0 }, d = end % 1 ? 1 : 0;
    gsap.to(o, { v: end, duration: REDUCE ? 0.01 : 1.3, delay: 0.3, ease: 'power3.out', onUpdate: () => { n.textContent = o.v.toFixed(d) + n.dataset.suffix; } });
  });
}
const mark = (el, on) => (on ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'));
function setActive(i) {
  if (i === active) return; showSlide(i); active = i;
  const s = STOPS[i];
  document.body.dataset.theme = s.theme;
  gsap.to(document.body, { backgroundColor: s.bg, duration: REDUCE ? 0 : 0.7, ease: 'power2.out', overwrite: true });
  $('meta[name=theme-color]').content = s.bg;
  if (i >= 5 && i <= 8) world?.setForm(i - 5);
  $$('.pager button').forEach((b) => mark(b, +b.dataset.go === i));
  const sec = i === 0 || i === 11 ? null : i < 5 ? 1 : i < 9 ? 5 : i;
  $$('.nav nav a').forEach((a) => mark(a, +a.dataset.go === sec));
  $('#where').textContent = `${i + 1} of ${STOPS.length}: ${s.name}`;
}
function onScroll() { const p = position(); world?.setTarget(p); setActive(Math.round(p)); }

function go(i, dur) {
  i = gsap.utils.clamp(0, STOPS.length - 1, i); measure();
  const far = Math.abs(i - position());
  gsap.to(window, { scrollTo: { y: ys[i], autoKill: false }, duration: REDUCE ? 0 : dur || Math.min(2.6, 1.1 + far * 0.2), ease: 'power2.inOut', overwrite: true });
  goal = i;
}
let goal = 0;
document.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); go(+a.dataset.go); } });
['wheel', 'touchstart'].forEach((n) => addEventListener(n, () => gsap.killTweensOf(window), { passive: true }));

/* presentation mode */
const presenting = () => document.body.classList.contains('presenting');
function present(on) {
  document.body.classList.toggle('presenting', on); goal = Math.round(position());
  if (on) { document.documentElement.requestFullscreen?.().catch(() => {}); go(goal); $('#next').focus({ preventScroll: true }); }
  else { if (document.fullscreenElement) document.exitFullscreen(); $('#present').focus({ preventScroll: true }); }
}
$('#present').onclick = () => present(true); $('#exit').onclick = () => present(false);
$('#next').onclick = () => go(goal + 1); $('#prev').onclick = () => go(goal - 1);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && presenting()) present(false); });
addEventListener('keydown', (e) => {
  if (!presenting() || e.target.matches('input') || e.target.closest('[role=tablist]')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(goal + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(goal - 1); }
  else if (e.key === 'Escape') present(false);
});

initConsole({ world, onResize: () => { measure(); } });

document.fonts.ready.then(() => {
  history.scrollRestoration = 'manual';
  measure(); onScroll(); world?.jump(position());
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); });
  new ResizeObserver(() => { measure(); onScroll(); }).observe($('main'));
  if (REDUCE) { world?.skipIntro(); return; }

  const h1 = SplitText.create('[data-split]', { type: 'lines,words', mask: 'lines' });
  gsap.set('.hero .copy', { autoAlpha: 1 });
  gsap.timeline().from(h1.words, { yPercent: 115, duration: 1.2, stagger: 0.07, ease: 'expo.out' }, 0.25)
    .from('.rise', { autoAlpha: 0, y: 30, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.8)
    .from('.nav > *', { autoAlpha: 0, y: -18, duration: 0.7, stagger: 0.06, clearProps: 'all' }, 0.6)
    .add(() => h1.revert(), 2.4);
  world?.intro();
  gsap.fromTo('.copy', { y: 0, opacity: 1 }, { y: -90, opacity: 0, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.hero', start: 'top top', end: '45% top', scrub: true } });
  gsap.from('.card', { y: 130, rotateX: 12, rotateY: -14, transformPerspective: 1400, opacity: 0, ease: 'power2.out', scrollTrigger: { trigger: '.deploy', start: 'top 85%', end: 'top 15%', scrub: 0.6 } });
  gsap.from('.panel', { rotateX: 48, y: 120, scale: 0.88, ease: 'none', scrollTrigger: { trigger: '.persp', start: 'top bottom', end: 'top 40%', scrub: 0.6 } });
  gsap.from('.head > *', { y: 60, autoAlpha: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.head', start: 'top 82%' } });
  const end = SplitText.create('[data-end]', { type: 'lines,words', mask: 'lines' });
  gsap.from(end.words, { yPercent: 115, duration: 1.1, stagger: 0.07, ease: 'expo.out', scrollTrigger: { trigger: '.end', start: 'top 45%' }, onComplete: () => end.revert() });
});

'use strict';
/* Essential Barbershop. No dependencies. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IG = 'https://www.instagram.com/essential.barber.shop/';
const safe = v => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch { return null; } };

/* ---------- header shadow line + mobile bar ---------- */
const header = $('.header');
const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
onScroll(); addEventListener('scroll', onScroll, { passive: true });
const mbar = $('#mbar');
const contact = $('#contact');
const booking = $('#booking');
if (mbar && 'IntersectionObserver' in window) {
  const visible = new Set();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
    mbar.classList.toggle('off', visible.size > 0);
  }, { threshold: 0, rootMargin: '-64px 0px -72px 0px' });
  [contact, booking].filter(Boolean).forEach(section => io.observe(section));
}

/* ---------- mobile menu ---------- */
const burger = $('.burger'), drawer = $('#drawer');
let lastFocus = null;
function setMenu(open) {
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.body.style.overflow = open ? 'hidden' : '';
  document.body.classList.toggle('menu-open', open);
  if (open) {
    lastFocus = document.activeElement;
    drawer.hidden = false;
    requestAnimationFrame(() => drawer.classList.add('open'));
    $('a', drawer).focus({ preventScroll: true });
  } else {
    drawer.classList.remove('open');
    setTimeout(() => { if (burger.getAttribute('aria-expanded') === 'false') drawer.hidden = true; }, 200);
    if (lastFocus) burger.focus({ preventScroll: true });
  }
}
burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
drawer.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', e => {
  if (burger.getAttribute('aria-expanded') !== 'true') return;
  if (e.key === 'Escape') { setMenu(false); return; }
  if (e.key === 'Tab') {
    const f = [burger, ...$$('a', drawer)];
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
});
matchMedia('(min-width:961px)').addEventListener('change', e => { if (e.matches && burger.getAttribute('aria-expanded') === 'true') setMenu(false); });

/* ---------- embedded Square booking; optional external fallback ---------- */
// Booking CTAs are ordinary #booking links, so navigation works without JS.
$$('[data-book]').forEach(a => a.addEventListener('click', () => {
  if (booking) requestAnimationFrame(() => $('#booking-title').focus({ preventScroll: true }));
}));
fetch('/api/config', { headers: { Accept: 'application/json' } })
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(({ squareBookingUrl }) => {
    const url = safe(squareBookingUrl), fallback = $('#square-external');
    if (!url || !fallback) return;
    fallback.href = url; fallback.hidden = false;
  }).catch(() => { /* embedded widget and phone fallback remain available */ });

/* ---------- reveal on scroll ---------- */
const rv = $$('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  rv.forEach(el => io.observe(el));
} else rv.forEach(el => el.classList.add('in'));

/* ---------- today's hours (Pacific time) ---------- */
try {
  const wd = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'America/Los_Angeles' }).format(new Date());
  const idx = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[wd];
  const row = $(`.hours tr[data-d="${idx}"]`); if (row) row.classList.add('today');
} catch { }
$('#year').textContent = new Date().getFullYear();

/* ---------- lazy map ---------- */
const mapBtn = $('.map-load');
if (mapBtn) mapBtn.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = mapBtn.dataset.src; f.title = 'Map to Essential Barbershop, Hermosa Beach'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
  mapBtn.replaceWith(f);
});

/* ---------- gallery (reads /gallery.json; empty = Instagram state) ---------- */
const grid = $('#gallery-grid'), empty = $('#gallery-empty');
const items = [];
fetch('/gallery.json', { headers: { Accept: 'application/json' } })
  .then(r => r.ok ? r.json() : [])
  .then(list => {
    if (!Array.isArray(list)) return;
    list.filter(g => g && typeof g.src === 'string' && g.src.startsWith('/')).slice(0, 18).forEach(g => items.push(g));
    if (!items.length) return;
    const frag = document.createDocumentFragment();
    items.forEach((g, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'g-item'; b.dataset.i = i;
      b.setAttribute('aria-label', 'View image: ' + (g.alt || 'Gallery image ' + (i + 1)));
      const img = document.createElement('img'); img.src = g.src; img.alt = g.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
      if (g.w && g.h) { img.width = g.w; img.height = g.h; }
      b.append(img); frag.append(b);
    });
    grid.replaceChildren(frag); grid.hidden = false; empty.hidden = true;
  }).catch(() => { });

const lb = $('#lb'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
let cur = 0, opener = null;
function show(i) {
  cur = (i + items.length) % items.length;
  const g = items[cur]; lbImg.src = g.full || g.src; lbImg.alt = g.alt || ''; lbCap.textContent = g.alt || '';
}
function openLb(i, from) { opener = from; show(i); lb.showModal(); requestAnimationFrame(() => lb.classList.add('show')); document.body.style.overflow = 'hidden'; }
function closeLb() { lb.classList.remove('show'); setTimeout(() => { lb.close(); document.body.style.overflow = ''; if (opener) opener.focus({ preventScroll: true }); }, 170); }
grid.addEventListener('click', e => { const b = e.target.closest('.g-item'); if (b) openLb(+b.dataset.i, b); });
$('.lb-x').addEventListener('click', closeLb);
$('.lb-p').addEventListener('click', () => show(cur - 1));
$('.lb-n').addEventListener('click', () => show(cur + 1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
lb.addEventListener('cancel', e => { e.preventDefault(); closeLb(); });
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
let sx = null;
lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
lb.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); sx = null; }, { passive: true });

/* ---------- RobinReach feed (/api/posts) ---------- */
const feed = $('#feed'); let last = '';
const el = (t, c, txt) => { const n = document.createElement(t); if (c) n.className = c; if (txt) n.textContent = txt; return n; };
function fallback(msg) {
  const box = el('div', 'feed-msg');
  box.append(el('p', '', msg));
  const a = el('a', 'insta insta-dark'); a.href = IG; a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.append(el('span', '', '@essential.barber.shop'), el('i', '', '↗')); a.lastChild.setAttribute('aria-hidden', 'true');
  box.append(a); feed.replaceChildren(box); feed.dataset.state = 'fallback'; feed.removeAttribute('data-count'); feed.setAttribute('aria-busy', 'false');
}
async function loadFeed() {
  try {
    const r = await fetch('/api/posts', { headers: { Accept: 'application/json' } });
    if (!r.ok) throw 0;
    const { posts } = await r.json();
    if (!Array.isArray(posts) || !posts.length) { if (feed.dataset.state !== 'ready') fallback('Fresh cuts and updates land on Instagram first.'); return; }
    const sig = JSON.stringify(posts); if (sig === last) return;
    const list = posts.slice(0, 5), frag = document.createDocumentFragment();
    list.forEach(p => {
      const card = el('article', 'post'), href = safe(p.url), img = safe(p.image), video = safe(p.video);
      if (video) {
        const m = el("div", "post-media");
        const v = el("video"); v.src = video; v.controls = true; v.playsInline = true; v.preload = "none";
        if (img) v.poster = img;
        v.style.width = "100%"; v.style.height = "100%"; v.style.objectFit = "contain";
        m.append(v); card.append(m);
      } else if (img) {
        const m = href ? el('a', 'post-media') : el('div', 'post-media');
        if (href) { m.href = href; m.target = '_blank'; m.rel = 'noopener noreferrer'; m.tabIndex = -1; m.setAttribute('aria-hidden', 'true'); }
        const i = el('img'); i.src = img; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.referrerPolicy = 'no-referrer';
        i.addEventListener('error', () => m.remove(), { once: true });
        m.append(i); card.append(m);
      }
      const body = el('div', 'post-body');
      if (p.date && !isNaN(Date.parse(p.date))) {
        const t = el('time', '', new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' }).format(new Date(p.date)));
        t.dateTime = p.date; body.append(t);
      }
      body.append(el('p', '', p.caption || 'New from Essential Barbershop.'));
      if (href) { const a = el('a', 'link-arrow dark', 'View post '); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; const ar = el('i', '', '↗'); ar.setAttribute('aria-hidden', 'true'); a.append(ar); body.append(a); }
      card.append(body); frag.append(card);
    });
    feed.replaceChildren(frag); feed.dataset.count = Math.min(list.length, 5); feed.dataset.state = 'ready'; feed.setAttribute('aria-busy', 'false'); last = sig;
  } catch { if (feed.dataset.state !== 'ready') fallback('Our latest posts are on Instagram.'); }
}
loadFeed();
setInterval(() => { if (!document.hidden) loadFeed(); }, 180000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadFeed(); });

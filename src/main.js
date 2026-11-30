import { stops, work, person, contact, yearsSince } from './content.js';
import { renderStops, oledCard } from './render.js';

const html = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rmq = matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = () => rmq.matches;
const stopIndex = Object.fromEntries(stops.map((s, i) => [s.id, i]));

/* ---------------------------------------------------------------- build the room overlays */
const track = $('#content-room');
track.innerHTML = renderStops();
const sections = $$('.stop', track);
const dotsList = $('.dots ol');
dotsList.innerHTML = stops
  .map((s, i) => `<li><button type="button" data-dot="${i}" aria-label="Stop ${i + 1} of ${stops.length}: ${s.label}"><span aria-hidden="true"></span></button></li>`)
  .join('');
const dots = $$('[data-dot]');
const navLinks = $$('.nav-list a');

/* ---------------------------------------------------------------- shared widgets (both views) */
$$('[data-years]').forEach((el) => (el.textContent = yearsSince(person.guitarSince)));

// copy email
$$('[data-copy-email]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const email = btn.dataset.copyEmail;
    let ok = false;
    try { await navigator.clipboard.writeText(email); ok = true; } catch {
      const ta = Object.assign(document.createElement('textarea'), { value: email });
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
    }
    const label = $('[data-copy-label]', btn);
    const status = btn.closest('section')?.querySelector('.copy-status');
    label.textContent = ok ? 'Copied' : 'Copy failed';
    btn.classList.toggle('is-copied', ok);
    if (status) status.textContent = ok ? `Email address ${email} copied.` : 'Could not copy. The address is admin@luca-greutert.ch.';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => { label.textContent = 'Copy email'; btn.classList.remove('is-copied'); }, 2000);
  });
});

/* reCAPTCHA v2 (only when contact.recaptchaSiteKey is set). Google's script is loaded lazily,
   when a contact form comes near the viewport or a field gets focus, so the first page load and
   visitors who never reach the form don't contact Google at all. */
const captcha = { state: 'idle', ids: new Map(), waiters: [] };
function loadCaptcha() {
  if (!contact.recaptchaSiteKey || captcha.state !== 'idle') return;
  captcha.state = 'loading';
  window.__onRecaptcha = () => {
    $$('[data-captcha]').forEach((el) => {
      captcha.ids.set(el, window.grecaptcha.render(el, {
        sitekey: contact.recaptchaSiteKey,
        theme: 'dark',
        callback: () => { const n = $('[data-form-note]', el.closest('form')); if (n && n.dataset.captchaHint) { n.hidden = true; delete n.dataset.captchaHint; } },
      }));
    });
    captcha.state = 'ready';
    measure();
  };
  const s = document.createElement('script');
  s.src = 'https://www.google.com/recaptcha/api.js?render=explicit&onload=__onRecaptcha&hl=en';
  s.async = true;
  s.onerror = () => { captcha.state = 'failed'; };
  document.head.append(s);
}
if (contact.recaptchaSiteKey) {
  const forms = $$('[data-contact-form]');
  forms.forEach((f) => f.addEventListener('focusin', loadCaptcha, { once: true }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { loadCaptcha(); io.disconnect(); } }, { rootMargin: '600px 0px' });
    forms.forEach((f) => io.observe(f));
  } else loadCaptcha();
}

// contact form: sends through Formspree when contact.formspreeId is set, otherwise says
// clearly that it can't send yet. Either way there is an email link as a fallback.
$$('[data-contact-form]').forEach((form) => {
  const note = $('[data-form-note]', form);
  const submit = $('button[type="submit"]', form);
  const mailLink = (d) => {
    const subject = encodeURIComponent(`Message from ${d.get('name')}`);
    const body = encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} (${d.get('email')})`);
    return `<a href="mailto:${person.email}?subject=${subject}&amp;body=${body}">Send it by email</a>`;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    note.hidden = false;
    note.classList.remove('is-ok');
    if (!form.checkValidity()) {
      note.textContent = 'Please fill in your name, a valid email address and a message.';
      form.querySelector(':invalid')?.focus();
      return;
    }
    const d = new FormData(form);
    if (!contact.formspreeId) {
      note.innerHTML = `Your message was <strong>not sent</strong>: ${contact.demoNote} ${mailLink(d)}.`;
      return;
    }
    const box = $('[data-captcha]', form);
    if (box) {
      if (captcha.state !== 'ready') {
        loadCaptcha();
        note.innerHTML = captcha.state === 'failed' ? `${contact.captchaFailed} ${mailLink(d)}.` : 'Loading the spam check, one moment…';
        return;
      }
      if (!window.grecaptcha.getResponse(captcha.ids.get(box))) {
        note.textContent = contact.captchaMissing;
        note.dataset.captchaHint = '1';
        box.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
        return;
      }
    }
    submit.disabled = true;
    note.textContent = 'Sending…';
    try {
      const res = await fetch(`https://formspree.io/f/${contact.formspreeId}`, {
        method: 'POST',
        body: d,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        // Formspree explains rejected submissions, e.g. { errors: [{ field: 'email', message: '…' }] }
        const data = await res.json().catch(() => ({}));
        const detail = (data.errors || []).map((x) => x.message).filter(Boolean).join(' ');
        throw Object.assign(new Error(`HTTP ${res.status}`), { detail });
      }
      form.reset();
      note.classList.add('is-ok');
      note.textContent = contact.sentNote;
    } catch (err) {
      console.warn('Contact form failed:', err);
      const why = err.detail ? ` (${err.detail.replace(/[<>&]/g, '')})` : '';
      note.innerHTML = `${contact.errorNote}${why} ${mailLink(d)}.`;
    } finally {
      submit.disabled = false;
      // a reCAPTCHA token is single-use: get a fresh checkbox for the next message
      const box = $('[data-captcha]', form);
      if (box && captcha.state === 'ready') window.grecaptcha.reset(captcha.ids.get(box));
    }
  });
});

/* ---------------------------------------------------------------- skills keyboard */
let engine = null;
const oled = $('[data-oled]');
const keyButtons = $$('.keycap');
function selectKey(btn) {
  keyButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  oled.innerHTML = oledCard(btn.dataset.card);
  oled.classList.remove('is-swapping');
  void oled.offsetWidth;
  oled.classList.add('is-swapping');
  btn.classList.add('is-down');
  setTimeout(() => btn.classList.remove('is-down'), 140);
  engine?.pressKey(btn.dataset.key);
}
keyButtons.forEach((b) => b.addEventListener('click', () => selectKey(b)));

/* ---------------------------------------------------------------- work carousel */
const carousel = $('[data-carousel]');
const slides = $$('[data-slide]', carousel);
let slideIndex = 0;
function showSlide(i, focus = false) {
  slideIndex = (i + slides.length) % slides.length;
  slides.forEach((s, k) => (s.hidden = k !== slideIndex));
  $('[data-count]', carousel).textContent = slideIndex + 1;
  engine?.showProject(work.projects[slideIndex]);
  if (focus) slides[slideIndex].querySelector('summary')?.focus();
}
$('[data-prev]', carousel).addEventListener('click', () => showSlide(slideIndex - 1));
$('[data-next]', carousel).addEventListener('click', () => showSlide(slideIndex + 1));
carousel.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (e.target.matches('input, textarea')) return;
    e.preventDefault();
    e.stopPropagation();
    showSlide(slideIndex + (e.key === 'ArrowRight' ? 1 : -1));
  }
});

/* ---------------------------------------------------------------- scroll → progress */
let metrics = [];
function measure() {
  const vh = innerHeight;
  metrics = sections.map((s) => {
    const top = s.getBoundingClientRect().top + scrollY;
    return { top, end: top + Math.max(0, s.offsetHeight - vh) };
  });
}
function progressFromScroll() {
  const y = scrollY;
  for (let i = 0; i < metrics.length; i++) {
    const m = metrics[i], next = metrics[i + 1];
    if (!next || y < next.top) {
      if (y <= m.end || !next) return i;
      return i + (y - m.end) / Math.max(1, next.top - m.end);
    }
  }
  return 0;
}

let current = -1;
function update() {
  if (!html.classList.contains('mode-room')) return;
  const p = progressFromScroll();
  engine?.setProgress(p);
  const active = Math.round(p);
  sections.forEach((s, i) => {
    s.classList.toggle('is-near', Math.abs(p - i) < 0.5);
    s.classList.toggle('is-active', i === active);
  });
  if (active !== current) {
    current = active;
    dots.forEach((d, i) => (i === active ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
    navLinks.forEach((a) => a.setAttribute('aria-current', String(a.dataset.goto === stops[active].id)));
    if (active === stopIndex.music) engine && setTimeout(() => current === stopIndex.music && engine.shimmer(), 500);
  }
}
addEventListener('scroll', update, { passive: true });
addEventListener('resize', () => { measure(); update(); });

function goTo(i, { focusPanel = false } = {}) {
  i = Math.max(0, Math.min(stops.length - 1, i));
  measure();
  window.scrollTo({ top: metrics[i].top, behavior: reducedMotion() ? 'auto' : 'smooth' });
  if (focusPanel) {
    const target = sections[i].querySelector('h1, h2');
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}

dots.forEach((d) => d.addEventListener('click', () => goTo(+d.dataset.dot)));

// header links + in-panel buttons with data-goto
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-goto]');
  if (!a) return;
  closeMenu();
  if (!html.classList.contains('mode-room')) return; // reading view: plain anchors
  e.preventDefault();
  goTo(stopIndex[a.dataset.goto], { focusPanel: true });
  history.replaceState(null, '', `#${a.dataset.goto}`);
});

// Tab into a stop's content → fly there
track.addEventListener('focusin', (e) => {
  const s = e.target.closest('.stop');
  if (!s) return;
  const i = +s.dataset.stop;
  if (i !== current) goTo(i);
});

// arrow keys move between stops
document.addEventListener('keydown', (e) => {
  if (!html.classList.contains('mode-room') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.target.matches('input, textarea, select')) return;
  const dir = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (!dir) return;
  e.preventDefault();
  const base = Math.round(progressFromScroll());
  goTo(base + dir, { focusPanel: true });
});

/* ---------------------------------------------------------------- hotspots */
const hotspotTarget = {
  sign: 'about', laptop: 'about', keyboard: 'skills', whiteboard: 'maths', notebook: 'work', guitar: 'music', ball: 'handball', phone: 'contact',
};
const tip = Object.assign(document.createElement('div'), { className: 'hotspot-label' });
tip.setAttribute('aria-hidden', 'true');
document.body.append(tip);
const spots = $$('.hotspot', track);

function spotAction(btn) {
  const id = btn.dataset.hotspot;
  const stop = +btn.closest('.stop').dataset.stop;
  if (id === 'strings' || id === 'amp') return engine?.shimmer();
  if (id === 'ball' && stop === stopIndex.handball) return engine?.bounce();
  const dest = hotspotTarget[id];
  if (dest && stopIndex[dest] !== stop) return goTo(stopIndex[dest], { focusPanel: true });
  goTo(stop, { focusPanel: true });
}
function showTip(text, x, y) {
  tip.textContent = text;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
  tip.classList.add('is-shown');
}
function hideTip() { tip.classList.remove('is-shown'); }
function spotHover(btn) {
  const id = btn.dataset.hotspot;
  const stop = +btn.closest('.stop').dataset.stop;
  if (id === 'strings') engine?.shimmer();
  if (id === 'ball' && stop === stopIndex.handball) engine?.bounce();
}
spots.forEach((b) => {
  b.addEventListener('click', () => spotAction(b));
  // keyboard focus: the invisible hotspot shows its focus ring and its label
  b.addEventListener('focus', () => {
    spotHover(b);
    const r = b.getBoundingClientRect();
    showTip(b.getAttribute('aria-label'), r.left + r.width / 2, r.top + r.height / 2);
  });
  b.addEventListener('blur', hideTip);
  b.addEventListener('pointerenter', (e) => { spotHover(b); showTip(b.getAttribute('aria-label'), e.clientX, e.clientY); });
  b.addEventListener('pointermove', (e) => showTip(b.getAttribute('aria-label'), e.clientX, e.clientY));
  b.addEventListener('pointerleave', hideTip);
});

function placeHotspots() {
  const panelTop = innerWidth < 768 ? sections[current]?.querySelector('.panel').getBoundingClientRect().top ?? innerHeight : innerHeight;
  for (const b of spots) {
    const pt = engine.project(b.dataset.hotspot);
    const s = b.closest('.stop');
    const panel = s.querySelector('.panel').getBoundingClientRect();
    const head = 64;
    const on = pt && pt.x > 24 && pt.x < innerWidth - 24 && pt.y > head + 20 && pt.y < Math.min(innerHeight - 20, panelTop - 24)
      && !(pt.x > panel.left - 16 && pt.x < panel.right + 16 && pt.y > panel.top - 16 && pt.y < panel.bottom + 16);
    b.classList.toggle('is-onscreen', !!on);
    if (pt) b.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
  }
}

// pointer on the 3D objects themselves: hovering shows the object's label,
// clicking does what its (invisible) hotspot does
const canvas = $('.room__canvas');
let hoverId = null;
function buttonFor(id) {
  if (!id || current < 0) return null;
  const here = sections[current];
  if (id === 'guitar' && current === stopIndex.music) id = 'strings';
  return here.querySelector(`.hotspot[data-hotspot="${id}"]`)
    || sections[stopIndex.room].querySelector(`.hotspot[data-hotspot="${id}"]`);
}
function onPointer(e, click) {
  if (!engine || !html.classList.contains('mode-room')) return;
  if (e.target.closest('.panel, .hotspot, .site-header, .dots')) { if (!click && hoverId) { hoverId = null; hideTip(); document.body.style.cursor = ''; } return; }
  const id = engine.pick(e.clientX, e.clientY, { keys: current === stopIndex.skills });
  if (id?.startsWith('key:')) {
    document.body.style.cursor = 'pointer';
    if (click) { const btn = keyButtons.find((b) => b.dataset.key === id.slice(4)); btn && selectKey(btn); }
    else showTip(`${id.slice(4) === 'SPACE' ? 'Spacebar' : id.slice(4)}: ${keyButtons.find((b) => b.dataset.key === id.slice(4))?.getAttribute('aria-label').split(': ')[1] ?? ''}`, e.clientX, e.clientY);
    hoverId = id;
    return;
  }
  const btn = buttonFor(id);
  document.body.style.cursor = btn ? 'pointer' : '';
  if (click) { if (btn) spotAction(btn); return; }
  if (btn) showTip(btn.getAttribute('aria-label'), e.clientX, e.clientY); else hideTip();
  if (id !== hoverId) {
    hoverId = id;
    if (btn) spotHover(btn);
  }
}
addEventListener('pointermove', (e) => e.pointerType === 'mouse' && onPointer(e, false), { passive: true });
addEventListener('click', (e) => onPointer(e, true));

/* ---------------------------------------------------------------- view mode */
const toggle = $('[data-view-toggle]');
const toggleLabel = $('[data-view-label]');
const skip = $('.skip-link');
function syncToggle() {
  const reading = html.classList.contains('mode-reading');
  toggle.setAttribute('aria-pressed', String(reading));
  toggleLabel.textContent = reading ? 'Room view' : 'Reading view';
  toggle.setAttribute('aria-label', reading ? 'Switch to the 3D room' : 'Switch to the reading view');
  skip.href = reading ? '#content-reading' : '#content-room';
}

function setMode(mode, { remember = true } = {}) {
  const stop = stops[Math.max(0, current)].id;
  html.classList.toggle('mode-reading', mode === 'reading');
  html.classList.toggle('mode-room', mode === 'room');
  html.style.scrollSnapType = '';
  if (remember) try { localStorage.setItem('view', mode); } catch {}
  syncToggle();
  if (mode === 'reading') {
    document.getElementById(stop)?.scrollIntoView();
  } else {
    startRoom().then(() => { measure(); goTo(stopIndex[stop] ?? 0); update(); });
  }
}
toggle.addEventListener('click', () => setMode(html.classList.contains('mode-reading') ? 'room' : 'reading'));
syncToggle();

/* ---------------------------------------------------------------- mobile menu */
const navToggle = $('.nav-toggle');
const navList = $('#nav-list');
function closeMenu() { navList.classList.remove('is-open'); navToggle.setAttribute('aria-expanded', 'false'); }
navToggle.addEventListener('click', () => {
  const open = navList.classList.toggle('is-open');
  navToggle.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());

/* ---------------------------------------------------------------- start the 3D room */
let starting = null;
function fallback(reason) {
  console.warn('3D room unavailable, switching to reading view:', reason);
  html.classList.add('no-webgl');
  setMode('reading', { remember: false });
  $('[data-loader]')?.classList.add('is-done');
}

function startRoom() {
  if (starting) return starting;
  starting = import('./scene/engine.js')
    .then(({ createEngine }) =>
      createEngine(canvas, {
        reducedMotion,
        onFirstFrame: () => $('[data-loader]').classList.add('is-done'),
        onFrame: () => placeHotspots(),
        onContextLost: () => fallback('context lost'),
      }),
    )
    .then((e) => {
      engine = e;
      engine.showProject(work.projects[slideIndex]);
      engine.pressKey('SPACE');
      window.__room = engine; // for the screenshot script
      measure();
      update();
      engine.invalidate();
    })
    .catch((err) => fallback(err));
  return starting;
}

measure();
if (html.classList.contains('mode-room')) {
  const hash = location.hash.slice(1);
  startRoom().then(() => {
    if (hash && hash in stopIndex) { measure(); window.scrollTo(0, metrics[stopIndex[hash]].top); }
    update();
  });
  update();
}

// Pure string renderers (no DOM), so they run both in the browser and in the Vite build.
import {
  person, stops, room, about, keycaps, skills, maths, work, interests, music, handball, contact, yearsSince,
} from './content.js';

const formAction = contact.formspreeId ? ` action="https://formspree.io/f/${contact.formspreeId}" method="POST"` : '';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const years = () => yearsSince(person.guitarSince);

const chips = (list, tone) =>
  `<ul class="chips chips--${tone}" role="list">${list.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>`;

const facts = () =>
  `<dl class="facts">${about.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

const portrait = (cls = '') =>
  `<img class="portrait ${cls}" src="${about.portrait.src}" alt="${esc(about.portrait.alt)}" width="${about.portrait.w}" height="${about.portrait.h}" loading="lazy" decoding="async">`;

const contactActions = (prefix) => `
  <div class="contact-actions">
    <a class="btn btn--primary" href="mailto:${person.email}">Email ${esc(person.email)}</a>
    <button class="btn" type="button" data-copy-email="${person.email}"><span data-copy-label>Copy email</span></button>
    <a class="btn" href="${person.github}" rel="me noopener" target="_blank">GitHub<span class="sr-only"> (opens in a new tab)</span></a>
  </div>
  <p class="copy-status sr-only" role="status" aria-live="polite" id="${prefix}-copy-status"></p>`;

const contactForm = (prefix) => `
  <form class="contact-form" data-contact-form${formAction} novalidate>
    <div class="field"><label for="${prefix}-name">Name</label>
      <input id="${prefix}-name" name="name" type="text" autocomplete="name" required></div>
    <div class="field"><label for="${prefix}-email">Email</label>
      <input id="${prefix}-email" name="email" type="email" autocomplete="email" required></div>
    <div class="field"><label for="${prefix}-message">Message</label>
      <textarea id="${prefix}-message" name="message" rows="4" required></textarea></div>
    <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">
${contact.recaptchaSiteKey ? '    <div class="captcha" data-captcha></div>\n' : ''}    <button class="btn btn--primary" type="submit">Send message</button>
    <p class="form-note" data-form-note role="status" aria-live="polite" hidden></p>
  </form>`;

const projectBody = (p, i, prefix) => `
  <p class="project__meta"><span class="project__cat">${esc(p.category)}</span><span class="status status--${p.status.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(p.status)}</span></p>
  <h3 class="project__title">${esc(p.title)}</h3>
  <p>${esc(p.text)}</p>
  <ul class="tags" role="list" aria-label="Tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  <details class="how"><summary>How it works</summary><p>${esc(p.how)}</p></details>`;

/* ---------------------------------------------------------------- reading view */

export function renderReading() {
  const skillList = skills.order
    .map((id) => {
      const c = skills.cards[id];
      return `<li><h3>${esc(c.title)}</h3><p class="tools">${esc(c.tools)}</p>${c.text ? `<p>${esc(c.text)}</p>` : ''}</li>`;
    })
    .join('');

  return `
  <section id="room" aria-labelledby="r-room-h">
    <h1 id="r-room-h">${esc(room.title)}</h1>
    <p class="lede">${esc(room.sub)}</p>
  </section>
  <section id="about" aria-labelledby="r-about-h">
    <h2 id="r-about-h">${esc(about.welcome)} ${esc(person.name)}</h2>
    <p class="lede">${esc(about.intro)}</p>
    <div class="reading-about">
      ${portrait()}
      <div>
        <h3>${esc(about.cardTitle)}</h3>
        <p>${esc(about.cardText)}</p>
        ${facts()}
      </div>
    </div>
    <p class="actions"><a class="btn btn--primary" href="#work">View work</a> <a class="btn" href="#contact">Contact me</a></p>
  </section>
  <section id="skills" aria-labelledby="r-skills-h">
    <h2 id="r-skills-h">${esc(skills.title)}</h2>
    <ul class="reading-skills" role="list">${skillList}</ul>
  </section>
  <section id="maths" aria-labelledby="r-maths-h">
    <h2 id="r-maths-h">${esc(maths.title)}</h2>
    ${chips(maths.chips, 'cyan')}
  </section>
  <section id="work" aria-labelledby="r-work-h">
    <h2 id="r-work-h">${esc(work.title)}</h2>
    <p class="lede">${esc(work.sub)}</p>
    <ol class="reading-projects">${work.projects.map((p, i) => `<li class="project">${projectBody(p, i, 'r')}</li>`).join('')}</ol>
  </section>
  <section id="interests" aria-labelledby="r-int-h">
    <h2 id="r-int-h">${esc(interests.title)}</h2>
    <p class="lede">${esc(interests.text)}</p>
  </section>
  <section id="music" aria-labelledby="r-music-h">
    <h2 id="r-music-h">${esc(music.title)}</h2>
    <p>${esc(music.text)}</p>
    ${chips(music.chips, 'pink')}
    <p class="note">That is <span data-years>${years()}</span> years of practice.</p>
  </section>
  <section id="handball" aria-labelledby="r-hb-h">
    <h2 id="r-hb-h">${esc(handball.title)}</h2>
    <p>${esc(handball.text)}</p>
    ${chips(handball.chips, 'pink')}
  </section>
  <section id="contact" aria-labelledby="r-contact-h">
    <h2 id="r-contact-h">${esc(contact.title)}</h2>
    <p class="lede">${esc(contact.text)}</p>
    ${contactForm('r')}
    ${contactActions('r')}
  </section>`;
}

/* ---------------------------------------------------------------- room overlays */

// Each stop is a full-height <section> in the scroll track; its panel scrolls with the page
// while the camera flies. `side` decides where the panel sits on desktop.
export const stopLayout = {
  room: { side: 'center', tone: 'pink' },
  about: { side: 'left', tone: 'cyan' },
  skills: { side: 'left', tone: 'cyan' },
  maths: { side: 'left', tone: 'cyan' },
  work: { side: 'right', tone: 'cyan' },
  interests: { side: 'left', tone: 'pink' },
  music: { side: 'right', tone: 'pink' },
  handball: { side: 'left', tone: 'pink' },
  contact: { side: 'right', tone: 'cyan' },
};

function hotspot(id, label, extra = '') {
  return `<button class="hotspot" type="button" data-hotspot="${id}" ${extra} aria-label="${esc(label)}"><span aria-hidden="true"></span></button>`;
}

const stopBodies = {
  room: () => `
    <h1 class="room-title">${esc(room.title)}</h1>
    <p class="room-sub">${esc(room.sub)}</p>
    <p class="room-hint"><span aria-hidden="true" class="room-hint__line"></span>${esc(room.hint)}</p>`,

  about: () => `
    <h2 class="display">${esc(about.welcome)} <strong>${esc(person.name)}</strong></h2>
    <p class="lede">${esc(about.intro)}</p>
    <div class="about-card">
      ${portrait('portrait--card')}
      <div>
        <h3>${esc(about.cardTitle)}</h3>
        <p>${esc(about.cardText)}</p>
      </div>
    </div>
    ${facts()}
    <p class="actions"><a class="btn btn--primary" href="#work" data-goto="work">View work</a><a class="btn" href="#contact" data-goto="contact">Contact me</a></p>`,

  skills: () => `
    <h2>${esc(skills.title)}</h2>
    <p class="muted">${esc(skills.lead)}</p>
    <div class="oled" aria-live="polite" aria-atomic="true" data-oled>
      ${oledCard('style')}
    </div>
    <div class="keys" role="group" aria-label="Skill keys">
      ${keycaps
        .map(
          (k) =>
            `<button type="button" class="keycap${k.wide ? ' keycap--space' : ''}" data-key="${esc(k.key)}" data-card="${k.card}" aria-pressed="${k.card === 'style' ? 'true' : 'false'}" aria-label="${esc(k.key === 'SPACE' ? 'Spacebar' : k.key)}: ${esc(skills.cards[k.card].title)}">${k.wide ? '<span aria-hidden="true">space</span>' : esc(k.key)}</button>`,
        )
        .join('')}
    </div>`,

  maths: () => `
    <h2 class="display">${esc(maths.title)}</h2>
    ${chips(maths.chips, 'cyan')}`,

  work: () => `
    <h2>${esc(work.title)}</h2>
    <p class="muted">${esc(work.sub)}</p>
    <div class="carousel" data-carousel role="region" aria-roledescription="carousel" aria-label="Projects" tabindex="0">
      <div class="carousel__viewport">
        ${work.projects
          .map(
            (p, i) =>
              `<article class="project slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${work.projects.length}: ${esc(p.title)}" data-slide="${i}" ${i ? 'hidden' : ''}>${projectBody(p, i, 's')}</article>`,
          )
          .join('')}
      </div>
      <div class="carousel__controls">
        <button class="btn btn--icon" type="button" data-prev aria-label="Previous project"><span aria-hidden="true">←</span></button>
        <p class="carousel__count" aria-live="polite"><span data-count>1</span> / ${work.projects.length}</p>
        <button class="btn btn--icon" type="button" data-next aria-label="Next project"><span aria-hidden="true">→</span></button>
      </div>
    </div>`,

  interests: () => `
    <h2 class="display">${esc(interests.title)}</h2>
    <p class="lede">${esc(interests.text)}</p>
    <p class="actions"><a class="btn" href="#music" data-goto="music">Guitar</a><a class="btn" href="#handball" data-goto="handball">Handball</a></p>`,

  music: () => `
    <h2>${esc(music.title)}</h2>
    <p>${esc(music.text)}</p>
    ${chips(music.chips, 'pink')}
    <p class="muted small">That is <span data-years>${years()}</span> years of practice.</p>`,

  handball: () => `
    <h2>${esc(handball.title)}</h2>
    <p>${esc(handball.text)}</p>
    ${chips(handball.chips, 'pink')}`,

  contact: () => `
    <h2>${esc(contact.title)}</h2>
    <p>${esc(contact.text)}</p>
    ${contactForm('s')}
    ${contactActions('s')}
    <p class="footer-line">${esc(contact.footer)}</p>`,
};

// In-scene hotspots per stop: [id, accessible label, extra attributes]
export const hotspots = {
  room: [
    ['sign', 'Neon sign reading LUCA. Go to About'],
    ['laptop', 'Laptop. Go to Home and About'],
    ['keyboard', 'Keyboard. Go to Skills'],
    ['whiteboard', 'Whiteboard with maths. Go to Maths'],
    ['notebook', 'Open notebook. Go to Work'],
    ['guitar', 'Electric guitar. Go to Music'],
    ['ball', 'Handball. Go to Handball'],
    ['phone', 'Phone. Go to Contact'],
  ],
  about: [['laptop', 'Laptop screen with code']],
  skills: [],
  maths: [['whiteboard', 'Whiteboard with maths formulas']],
  work: [['notebook', 'Open notebook with project sketches']],
  interests: [
    ['guitar', 'Electric guitar. Go to Music'],
    ['ball', 'Handball. Go to Handball'],
  ],
  music: [
    ['strings', 'Guitar strings. Press to make them shimmer'],
    ['amp', 'Amplifier with a pink light'],
  ],
  handball: [
    ['ball', 'Handball on the floor. Press to bounce it'],
    ['jersey', 'Jersey on the wall reading PIVOT'],
  ],
  contact: [['phone', 'Phone on the desk']],
};

export function oledCard(id) {
  const c = skills.cards[id];
  return `<p class="oled__title">${esc(c.title)}</p><p class="oled__tools">${esc(c.tools)}</p>${c.text ? `<p class="oled__text">${esc(c.text)}</p>` : ''}`;
}

export function renderStops() {
  return stops
    .map((s, i) => {
      const L = stopLayout[s.id];
      const spots = hotspots[s.id].map(([id, label]) => hotspot(id, label)).join('');
      return `
    <section class="stop stop--${s.id} stop--${L.side}" id="stop-${s.id}" data-stop="${i}" aria-labelledby="stop-${s.id}-h">
      <div class="stop__spots">${spots}</div>
      <div class="panel panel--${L.tone}" data-panel>
        ${stopBodies[s.id]().replace(/<(h[123])([ >])/, `<$1 id="stop-${s.id}-h"$2`)}
      </div>
    </section>`;
    })
    .join('');
}

// Single source of truth for all copy. Rendered into the 3D overlays at runtime
// and into the reading view at build time (see vite.config.js).

export const person = {
  name: 'Luca Greutert',
  email: 'admin@luca-greutert.ch',
  github: 'https://github.com/47y27gc8w8-ops',
  guitarSince: '2017-08',
};

export const stops = [
  { id: 'room', nav: 'Room', label: 'The room' },
  { id: 'about', nav: 'About', label: 'Laptop: Home and About' },
  { id: 'skills', nav: 'Skills', label: 'Keyboard: Skills' },
  { id: 'maths', nav: 'Maths', label: 'Whiteboard: Maths' },
  { id: 'work', nav: 'Work', label: 'Notebook: Work' },
  { id: 'interests', nav: 'Interests', label: 'Interests' },
  { id: 'music', nav: 'Music', label: 'Electric guitar: Music' },
  { id: 'handball', nav: 'Handball', label: 'Handball' },
  { id: 'contact', nav: 'Contact', label: 'Phone: Contact' },
];

export const room = {
  title: 'Luca Greutert',
  sub: 'ICT apprentice and software developer from Switzerland.',
  hint: 'Scroll to explore my room',
};

export const about = {
  welcome: 'Welcome, I’m',
  intro:
    'Apprentice software developer from Switzerland. I like clear interfaces, simple logic, and software that feels calm to use.',
  cardTitle: 'I am learning by building things that actually make sense.',
  cardText:
    'I am at the apprentice stage, so my focus is practical: understand the problem, build a clean solution, test it, and improve it. I enjoy Java, SQL, and small web projects where structure and design both matter.',
  facts: [
    ['Apprenticeship', 'ICT apprentice at BSI Business Systems Integration AG'],
    ['School', 'Berufsfachschule BBB Baden'],
    ['Classes', 'IN25a · BM25f'],
    ['Berufsmaturität', 'BM TALS 1'],
  ],
  portrait: { src: '/img/luca-portrait.webp', alt: 'Portrait of Luca Greutert', w: 720, h: 960 },
};

// Keycaps: label on the cap → card id
export const keycaps = [
  { key: 'JAVA', card: 'programming' },
  { key: 'C#', card: 'programming' },
  { key: 'JS', card: 'programming' },
  { key: 'PS', card: 'programming' },
  { key: 'SQL', card: 'data' },
  { key: 'WEB', card: 'web' },
  { key: 'AI', card: 'ai' },
  { key: 'LINUX', card: 'homelab' },
  { key: 'SPACE', card: 'style', wide: true },
];

export const skills = {
  title: 'Skills',
  lead: 'Press a key to show what I work with.',
  cards: {
    programming: {
      title: 'Programming',
      tools: 'Java, C#, JavaScript, PowerShell',
      text: 'Small tools, readable structure, debugging, and object-oriented basics.',
    },
    data: {
      title: 'Data',
      tools: 'SQL and MySQL',
      text: 'Tables, queries, joins, imports, and keeping information organized.',
    },
    web: {
      title: 'Web',
      tools: 'HTML, CSS, responsive UI',
      text: 'Quiet layouts, useful interactions, and pages that feel smooth on every screen.',
    },
    ai: {
      title: 'AI',
      tools: 'Claude Code, Codex, NVIDIA NIM Nemotron-3-Super-120b-A12B, ChatGPT',
      text: 'I document effective prompts to guide AI behavior and build practical solutions through clear instructions and steady improvement.',
    },
    homelab: {
      title: 'Homelab',
      tools: 'Ubuntu server, SSH, Tailscale',
      text: '',
    },
    style: {
      title: 'Working style',
      tools: 'Calm, curious, careful.',
      text: 'I ask questions, iterate steadily, and try to keep the result easy to understand.',
    },
  },
  order: ['programming', 'data', 'web', 'ai', 'homelab', 'style'],
};

// Fields marked `written: true` were written for this build from the facts given (see README).
export const maths = {
  title: 'I love maths and problem solving.',
  chips: ['Berufsmaturität · BM TALS 1', 'Class BM25f'],
};

export const work = {
  title: 'What I’ve built.',
  sub: 'A small collection of projects, practice work, and ideas that are slowly turning into proof.',
  projects: [
    {
      category: 'Current',
      title: 'Personal Website',
      text: 'This room-based portfolio, built with Three.js.',
      tags: ['Three.js', 'Vite', 'WebGL'],
      how: 'One WebGL canvas renders a low-poly room. Scrolling moves the camera between eight stops, and each stop shows its section as an HTML overlay. A reading view shows the same content as plain HTML.',
      status: 'Preview',
    },
    {
      category: 'Homelab',
      title: 'Markets · Homelab',
      text: 'A self-hosted paper-trading dashboard on my home server: markets, asset detail, portfolio, data health, strategy leaderboard.',
      tags: ['Self-hosted', 'Dashboard', 'Paper trading'],
      how: 'It runs on my home server h0melab. The dashboard has pages for markets, asset detail, the portfolio, data health and a strategy leaderboard. All trades are paper trades.',
      status: 'Running',
    },
    {
      category: 'Homelab',
      title: 'h0melab Server',
      text: 'An Ubuntu laptop turned into a home server with SSH and Tailscale remote access. It hosts my web apps, including this site.',
      tags: ['Ubuntu', 'SSH', 'Tailscale'],
      how: 'An old laptop runs Ubuntu as a server. I log in over SSH, and Tailscale lets me reach it remotely. My web apps, including this site, run on it.',
      status: 'Running',
    },
    {
      category: 'AI',
      title: 'Trading Strategy Optimizer',
      text: 'A Claude skill that backtests trading strategies and tunes buy/sell parameters step by step. Every variant is saved separately, the original stays untouched, and there’s one optimization log per strategy.',
      tags: ['Claude skill', 'Backtesting', 'Parameters'],
      how: 'The skill backtests a strategy, changes one buy or sell parameter, and backtests again. Each variant is saved as its own file, the original is never changed, and every strategy keeps one optimization log.',
      status: 'In progress',
    },
    {
      category: 'Java',
      title: 'Billard',
      text: 'An eight-ball game written in JavaFX 21: play a bot at one of four levels, a second player at the same screen, or a friend online.',
      tags: ['Java 21', 'JavaFX', 'Game physics'],
      how: 'The physics handle rolling, sliding, cushion bounces and cue-ball spin. The bot tries hundreds of shots on a copy of the table with the game’s own physics and rules, then plays the best one. Online matches connect directly by address or through a relay server with a room code.',
      status: 'v1.3.0',
    },
    {
      category: 'Web',
      title: 'Music Website',
      text: 'A simple website to share my own music, with a player and basic controls.',
      tags: ['HTML', 'CSS', 'JavaScript'],
      how: 'Tracks live in a songs folder and play in a music player with basic controls, on a responsive layout. Next on the list: listing tracks automatically, showing track details and adding playlists.',
      status: 'In progress',
    },
    {
      category: 'Java',
      title: 'Calculation Tools',
      text: 'Small programs for practicing formulas, input handling, clean output, and edge cases. Useful for turning theory into working code.',
      tags: ['Java', 'Input handling', 'Edge cases'],
      how: 'Each program reads input, applies a formula and prints clean output. I test edge cases on purpose, such as empty or invalid input.',
      status: 'Ask me',
    },
    {
      category: 'SQL',
      title: 'Database Exercises',
      text: 'Data modelling, joins, imports, permissions, and the habits that make databases easier to understand later.',
      tags: ['SQL', 'MySQL', 'Joins'],
      how: 'Exercises on data modelling, joins, imports and permissions in SQL with MySQL.',
      status: 'Soon',
    },
  ],
};

export const interests = {
  title: 'Handball and guitar keep the balance.',
  text: 'One is fast, loud, and physical. The other is calm, repetitive, and creative.',
};

export const music = {
  title: 'A slower way to practice creativity.',
  text: 'Guitar has the same satisfying loop as programming: learn a pattern, repeat it, clean it up, and slowly turn rough noise into something that feels good. It keeps the creative side active without needing a screen.',
  chips: ['Electric guitar', 'Playing since 2017', 'Pop · Rock · Jazz · Blues'],
};

export const handball = {
  title: 'Fast decisions, trust, and pressure.',
  text: 'Handball teaches me to read a situation quickly, react with control, and still trust the people around me. I like the pace because it forces me to stay awake and make decisions without overthinking everything.',
  chips: ['Handball Bruggl', 'MU17 & MU19', 'Position: Pivot'],
};

export const contact = {
  title: 'Let’s connect.',
  text: 'Send a short message if you have a question, a project idea, or something useful to discuss.',
  // Formspree form ID (the part after formspree.io/f/). Create the form at https://formspree.io
  // with admin@luca-greutert.ch as recipient and paste its ID here. While it is empty, the
  // form says that it can't send yet and offers an email link instead.
  formspreeId: 'mdegrnlp',
  // Google reCAPTCHA v2 ("I'm not a robot" checkbox) site key. The matching secret key goes into
  // Formspree: form Settings → CAPTCHA → Custom reCAPTCHA. While this is empty, no captcha is shown.
  recaptchaSiteKey: '6LcMQjkuAAAAANDNrvHm87HdVI8_4YDMfPepRbsi',
  captchaMissing: 'Please tick “I’m not a robot” first.',
  captchaFailed: 'The spam check could not load, so the form can’t send right now.',
  demoNote: 'This form can’t send messages yet. Please email me directly instead.',
  sentNote: 'Thanks! Your message was sent. I’ll get back to you by email.',
  errorNote: 'Sorry, your message could not be sent. Please try again later or email me directly.',
  footer: '© Luca Greutert · Made in Switzerland',
};

/** Full years since `YYYY-MM`, computed at call time. */
export function yearsSince(ym, now = new Date()) {
  const [y, m] = ym.split('-').map(Number);
  let years = now.getFullYear() - y;
  if (now.getMonth() + 1 < m) years -= 1;
  return years;
}

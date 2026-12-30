# Luca Greutert – Portfolio (3D room)

The personal portfolio of Luca Greutert, ICT apprentice at BSI Business Systems Integration AG.
Visitors explore a small, neon-lit 3D room by scrolling: the camera travels from object to object,
and each object holds one section of the site as an HTML overlay.

| Stop | Object | Section |
| --- | --- | --- |
| 1 | The whole room, "LUCA" neon sign | Intro |
| 2 | Laptop | Home / About |
| 3 | Mechanical keyboard | Skills (press a keycap) |
| 4 | Glass whiteboard with maths | Maths and problem solving |
| 5 | Open notebook | Work (carousel of 8 projects) |
| 6 | Guitar and handball together | Interests |
| 7 | Electric guitar, amp, LED strip | Music |
| 8 | Handball and jersey | Handball |
| 9 | Phone | Contact |

A **reading view** (button in the header) shows the same content as plain, semantic HTML. It is
pre-rendered into `index.html` at build time, so it works without JavaScript, and the site switches
to it automatically when WebGL is unavailable.

## Stack

- [Three.js](https://threejs.org/) for the WebGL scene. The room is modelled in code from low-poly
  primitives, and every texture (screen, notebook, jersey, ball, keycaps) is drawn on a canvas.
  There are no model or image files in the scene.
- [Vite](https://vitejs.dev/) for dev server and build.
- Plain HTML, CSS and JavaScript for the overlays. All copy lives in `src/content.js`.
- Self-hosted fonts: Space Grotesk (headings) and Inter (body), WOFF2, Latin subset.
- Playwright (dev only) for screenshots and checks.

```
index.html              page shell, meta/Open Graph, header, reading-view placeholder
src/content.js          all text: one source for overlays and reading view
src/render.js           string renderers for the overlays and the reading view
src/main.js             scroll → camera progress, nav, dots, keyboard, hotspots, widgets, fallback
src/scene/engine.js     renderer, camera stops (desktop + portrait), bloom, render-on-demand loop
src/scene/room.js       the room and its objects, lights
src/scene/textures.js   canvas-drawn textures
src/styles/main.css     tokens, overlays, bottom sheets (<768 px), reading view, reduced motion
scripts/                asset prep, screenshots, contrast check, load-size measurement
public/                 fonts, portrait, favicon, og-room.jpg
```

## Development

Node 22+ is needed. h0melab has no Node installed, so every command runs in the
`taste-node-chrome` Docker image, which has Node 22 and Chromium:

```bash
# helper: run a command in the Node container, inside the repo
d() { docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD:/app" -w /app \
      --network host --ipc host taste-node-chrome:latest "$@"; }

d npm install          # dependencies (incl. Playwright as dev dependency)
d npm run assets       # copy font subsets to public/fonts, make the portrait WebP
d npm run dev          # dev server on http://localhost:5173
d npm run build        # production build into dist/
```

On a machine with Node installed, drop the `d` prefix.

### Checks

```bash
d npm run build
d node scripts/shoot.mjs screenshots                 # all stops at 1440×900, 375×812 and 402×874 (iPhone 17 Pro),
                                                     # reading view, focus states, reduced motion, no-WebGL fallback,
                                                     # interactions, idle-render check, and a real-backdrop contrast measurement
d node scripts/contrast.mjs                          # WCAG contrast of every text/background pair
d node scripts/measure-load.mjs "http://$(tailscale ip -4):8080" desktop   # first-load bytes on the wire
```

`ONLY=stops,reading` limits `shoot.mjs` to some jobs. `ONLY=og` re-renders `public/og-room.jpg`.

## Contact form (Formspree)

1. Sign in at https://formspree.io, create a form, and set its email to `admin@luca-greutert.ch`.
2. Copy the form ID: the part after `https://formspree.io/f/` in its endpoint.
3. Set it in `src/content.js` (`contact.formspreeId: 'xxxxxxxx'`), then commit and push.
4. Send one test message from the live site and confirm it in the Formspree dashboard. The
   first submission from a new domain may need confirming by email.

### Spam protection (reCAPTCHA v2)

1. Create keys at https://www.google.com/recaptcha/admin/create: type **reCAPTCHA v2 → "I'm not a
   robot" Checkbox**, domains `www.luca-greutert.ch`, `luca-greutert.ch` and `localhost`.
2. Put the **site key** in `src/content.js` (`contact.recaptchaSiteKey`), commit and push.
3. After that deploy is live, paste the **secret key** in Formspree: form **Settings → CAPTCHA →
   Adjust settings → Custom reCAPTCHA**. Do it in this order: once Formspree expects a captcha,
   messages sent without one are rejected.

Google's script is only loaded when a visitor reaches the contact form, so the first page load
makes no requests to Google. With the captcha on, the form needs JavaScript.

The form posts with `fetch` (and as a plain HTML form without JavaScript), uses a hidden
`_gotcha` honeypot field against spam, and falls back to an email link if sending fails.

## Deploy: live site (GitHub Pages)

`.github/workflows/deploy.yml` builds the site and publishes `dist/` to GitHub Pages on every
push to `master`. The custom domain comes from `public/CNAME` (`www.luca-greutert.ch`).
One-time setup: repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Deploy (preview on h0melab)

The preview is the static `dist/` folder, served by `nginx:alpine` through Docker Compose on
**port 8080** (`restart: unless-stopped`, gzip on, long caching for hashed assets).

```bash
cd ~/projects/my-website
d npm run build                 # rebuild
docker compose up -d            # start (or apply changes to docker-compose.yml)
docker compose restart          # restart; a new build is picked up without restart
docker compose down             # stop and remove the container
```

Preview URL: http://h0melab:8080 (only through Tailscale, see `PREVIEW_BIND` in `.env`). This branch (`4-room-redesign`) is a preview only. The live site
and its DNS (`CNAME`) are untouched.

## Accessibility and performance

- Header links, dots on the right, Tab, and the arrow keys (↑/↓, ←/→ outside the carousel) move
  between stops. Every hotspot is a real button with a label and can be triggered with Enter/Space.
  Focus is always visible as a cyan ring.
- `prefers-reduced-motion`: the camera cuts between stops; no bounce, shimmer or entrance motion.
- Phones (<768 px): portrait camera positions, overlays as bottom sheets, no bloom or area-light
  reflections, device pixel ratio capped at 1.5 (2 on desktop), 44 px minimum tap targets.
- The scene renders only when something changes (scroll, resize, an animation). It draws about
  120 draw calls and 20k triangles in the overview. Bloom runs at half resolution, desktop only.
- Desktop extras: reflections from a small environment map of the room's own neon (prefiltered
  once), clear-coat on the guitar, varied floor gloss, and soft lamp shadows computed once and
  only updated while something moves. Phones skip all of these.
- Adaptive quality: if frames during scrolling run slower than about 40 fps, the room switches
  itself to light rendering (no shadows, reflections or bloom, lower resolution).
  Dev switches: `?off=env,shadow,physical,halo,adaptive`.
- The contact form sends through [Formspree](https://formspree.io) once a form ID is set (see
  below). Without one it says that it can't send yet and offers an email link.

## Asset credits

- **3D room, textures, icons:** made in code for this project (no third-party models or images).
- **Space Grotesk** by Florian Karsten, SIL Open Font License 1.1, via
  [Fontsource](https://fontsource.org/fonts/space-grotesk).
- **Inter** by Rasmus Andersson, SIL Open Font License 1.1, via
  [Fontsource](https://fontsource.org/fonts/inter).
- **Portrait** (`public/img/luca-portrait.webp`): Luca's own photo (`assets/IMG_0503.jpeg`),
  resized and converted to WebP.
- **Three.js** (MIT) and **Vite** (MIT).

The large originals in `assets/` (`IMG_0503.*`, `luca-hero-workspace.png`) stay in the repository
as sources and mood reference. They are not part of the build.

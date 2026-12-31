# TODO

As of 2026-12-30. The public site is online.

## To do

- [x] #1 **Remove what is left of the preview container.** It was closed on purpose on 2026-12-30. Still there:
      `docker-compose.yml`, `nginx.conf` and the README part about port 8080. `scripts/measure-load.mjs` is described
      with that address too; `npm run preview` could replace it.

## Could be done

- [ ] #2 Add newer projects to the carousel in `src/content.js`, with a picture and a short story: 3-D Chess, mao (chat
      with a team of AI agents) and docs2md (documents to Markdown). They could replace older ones, such as Calculation
      Tools or Database Exercises.
- [ ] #3 Link the chess game so visitors can play it, once it is online.
- [ ] #4 Test the site on a real phone: speed, scrolling, contact form.
- [ ] #5 Run the existing checks (`scripts/shoot.mjs`, `scripts/contrast.mjs`) automatically before every deployment.

# thestudio.uno

Kristoff's personal site: Astro, static files only, on Cloudflare. `README.md` says where everything lives.

- Work on a branch and open a pull request into `main`. Cloudflare builds a preview for each branch. Merging to `main` puts it live, so leave merging to Kristoff.
- `npm run build` must pass.

## Trip map (`/trips/`)

A phone-first web app for planning a trip and sharing it with friends. It is plain HTML, CSS and JavaScript in `public/trips/`, with no build step and no framework.

Decisions already made. Don't undo them without asking:
- Phone first. Check every change at 390 px wide.
- No accounts, no server, no database, no tracking. Trips stay in the browser's localStorage.
- No Viator or other companies selling tours.
- For backpackers: land, sea and foot count as much as planes.
- Metric by default. American spelling.
- No requests to other sites. Libraries and fonts are in `public/trips/lib/`.

How it fits together:
- `js/*.js` are ordinary scripts that share one scope, loaded in the order listed in `index.html`. `core.js` comes first and `start.js` last. Code that runs while a file loads can only use files above it. A new file must be added to both `index.html` and the list in `sw.js`.
- The map can draw as soon as it exists, so its listeners are attached in `connectMap()`, which `start.js` calls.
- `S` holds the app's state and `trip()` returns the open trip. Change a trip with `edit(t => …)`, which handles undo, redraw and saving.
- Every loaded trip passes through `clean()` and `spot()` in `core.js`. A new field must be added there or it is silently dropped.
- Don't redraw a form while someone is typing in it.
- Share links hold the whole trip after `#t=`. Links already sent must keep working, so only add optional fields.
- The storage key `route-map-trips` must not change, or people lose their trips.
- `sw.js` keeps map data and libraries on the device. After changing any `.json`, `sat/` or `lib/` file, raise `V` there.

Test with `cd trips/test && npm i && npx playwright install chromium && npm test`. It takes a few minutes, mostly drawing a video. It can't stand in for a real iPhone, so say so when a change needs one.

`trips/data/` has the scripts that made the map data, including how to add a missing place.

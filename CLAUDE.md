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
- A stop's `days` (nights) is `null` until someone sets it, and new stops start that way. `0` means passing through. Dates and day numbers after a blank stop are unknown: check `known()` in `core.js` before showing one. A trip with no start date and no nights at all shows no day numbers and no "passing" (`numbered()` in `days.js`, `passing()` in `core.js`).
- Don't redraw a form while someone is typing in it.
- A stop is planned in one place, the Itinerary (`js/days.js`): dates, nights, things to do, notes, hikes and day trips. Its card on the map (`js/card.js`) shows them, things to do included, and links there with "Edit in itinerary": the card is for viewing only (its star is the one thing you can press to change), the Itinerary for editing, moving and removing. On a computer the card stays open beside the Itinerary. Don't add a second place to edit them: Kristoff found two confusing. A shared trip (and the example) has no Route/Itinerary toggle: its Route list shows each stop's things to do under an arrow that unfolds, `unfold()` in `js/route.js`.
- "+ stop" on a leg in the Route list adds a stop in between, through `insert()` in `places.js`. The new stop's leg is a guess ("Not set" or plane), the leg after it keeps its mode, and via points go to the side they fit.
- A `via` point with `quiet: true` ("Hide on map") only bends the route: no dot, no name, and no detour in to the place and back.
- Share links hold the whole trip after `#t=`. Links already sent must keep working, so only add optional fields.
- "Hide my dates" in the Share dialog uses `undated()` in `core.js`, which takes every date out of the link itself. A new field that holds a date must be removed there too. A trip without dates shows "Days 5–10" where dates would be. Days are counted from 0 everywhere, Kristoff's choice.
- With no saved trips the planner opens a blank trip, saved only once it changes. "Show example trip" opens `EX` from `core.js`, which is never saved.
- "View options" on the map holds Whole route, Satellite or Map (Satellite by default), Provinces (on by default) and Scale dots (off by default), and Follow or Stay wide, which only matter while the route plays. A new map setting goes in there, not in the row of buttons, which Kristoff wants kept short. Embeds have no View options and keep Whole route as a button.
- The storage key `route-map-trips` must not change, or people lose their trips.
- `land` is the saved name of the travel mode "Not set", the default. It was "By land" at first, so old trips and links use it. It has no icon: check `ICON[mode]`.
- Bus, car, motorcycle and "Not set" legs follow roads from `roads.json` (Natural Earth, main roads only), and train legs follow `rails.json` (Natural Earth railroads, freight lines included), found on the device by `js/roads.js`. A leg with no route there is drawn straight. A train between two places in one country stays in that country if it can.
- iPhones close the page when it uses too much memory, and making a video comes closest. In `map.js`, satellite tiles are cut one at a time, few sheets stay open, and every picture is closed by hand. Keep it that way, and set a canvas to size 0 when done with it.
- `sw.js` keeps map data and libraries on the device. After changing any `.json`, `sat/` or `lib/` file, raise `V` there.

### Embed mode

`/trips/?embed#t=…` shows one shared route inside another page's iframe. The Share dialog's "Copy embed code" makes that iframe.

- Read-only: the map, stop cards, zoom, Whole route, Play route, "Go to first stop" and "Open full map". A missing or broken link shows a message, never the example.
- "Copy embed code" keeps Provinces and Scale dots as set, by adding `&prov=off` and `&sized=off` to the address. Without them an embed shows both, even though Scale dots is off by default in the planner, so embeds already on a page don't change. The visitor's own settings never count, and "Open full map" doesn't carry them.
- It must not read or write localStorage. The iframe is often on the same site as the visitor's own trips. So check `EMBED` (in `core.js`) before adding anything that saves, creates or changes a trip.
- A new button or panel must be hidden in the embed styles in `index.html`, unless visitors should get it.
- One finger or the plain scroll wheel scrolls the page around it (MapLibre's cooperative gestures).
- One map per page: each one loads the whole app.

Test with `cd trips/test && npm i && npx playwright install chromium && npm test`. It takes a few minutes, mostly drawing a video. It can't stand in for a real iPhone, so say so when a change needs one.

`trips/data/` has the scripts that made the map data, including how to add a missing place.

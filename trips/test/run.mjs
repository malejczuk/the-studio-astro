// Runs the trip map in a phone-size browser and checks the things people rely on.
// npm i && npx playwright install chromium && npm test
// To use a browser you already have: CHROME=/path/to/chrome npm test
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const root = path.join(here, '../../public');
const out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
// A page of ordinary text with the embed code pasted into it, set by the embed tests
let hostPage = '';
const server = http
	.createServer((req, res) => {
		let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
		if (p === '/host.html') return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(hostPage);
		if (p.endsWith('/')) p += 'index.html';
		const file = path.join(root, p);
		if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end();
		res.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' });
		// Slow scripts down a little, so code that wrongly needs a later file is caught
		setTimeout(() => fs.createReadStream(file).pipe(res), p.includes('/js/') ? 60 : 0);
	})
	.listen(0);
const origin = `http://localhost:${server.address().port}`;
const home = origin + '/trips/';

const browser = await chromium.launch({
	executablePath: process.env.CHROME || undefined,
	args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const sample = JSON.parse(fs.readFileSync(path.join(here, 'sample-trip.json')));
let failed = 0;
const check = (name, ok, got) => {
	if (!ok) failed++;
	console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(got));
};
const problems = [];
async function phone() {
	const context = await browser.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
	const page = await context.newPage();
	// Without these the browser would open a share sheet that a test can't press
	await page.addInitScript(() => {
		navigator.share = undefined;
		navigator.canShare = undefined;
		// Map pictures still open, in MB. Phones close the page when this grows too far
		const open = new Map(),
			make = window.createImageBitmap,
			close = ImageBitmap.prototype.close;
		window.openMB = { most: 0, now: () => [...open.values()].reduce((a, b) => a + b, 0) };
		window.createImageBitmap = async (...a) => {
			const b = await make(...a);
			open.set(b, (b.width * b.height * 4) / 1048576);
			window.openMB.most = Math.max(window.openMB.most, window.openMB.now());
			return b;
		};
		ImageBitmap.prototype.close = function () {
			open.delete(this);
			close.call(this);
		};
	});
	page.on('pageerror', (e) => problems.push(e.message));
	page.on('request', (r) => {
		if (/^http/.test(r.url()) && !r.url().startsWith(origin)) problems.push('outside request: ' + r.url());
	});
	return { context, page };
}
const press = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 30000) => {
	for (const end = Date.now() + ms; Date.now() < end; await wait(200)) if (await f()) return true;
	return false;
};
const saved = (page) => page.evaluate(() => Object.values(JSON.parse(localStorage['route-map-trips'] || '{}')));
// The page around an embed: tall enough to scroll, with the frame near the top
const host = (code) =>
	`<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0 7%;font:16px sans-serif"><h1>Travel</h1><p style="height:80px">Text above.</p>${code}<div style="height:1500px">Text below.</div>`;
const framed = async (page) => {
	await page.goto(origin + '/host.html');
	await page.locator('iframe').scrollIntoViewIfNeeded();
	await until(() => page.frames().length > 1);
	const f = page.frames()[1];
	await until(() => f.evaluate(() => S.ready && !!cw && M.loaded()).catch(() => false));
	await wait(1000);
	// The hint only flashes, so note each time the map asks for it
	await f.evaluate(() => {
		window.hints = [];
		M.on('cooperativegestureprevented', (e) => window.hints.push(e.gestureType));
	});
	return f;
};
// Every control a visitor could reach
const controls = (f) =>
	f.evaluate(() =>
		[...document.querySelectorAll('button,input,textarea,select,a[href]')]
			.filter((x) => x.checkVisibility({ visibilityProperty: true }) && !x.closest('.maplibregl-ctrl'))
			.map((x) => x.id || x.textContent.trim()),
	);
const camera = (f) => f.evaluate(() => ({ zoom: M.getZoom(), lng: M.getCenter().lng, lat: M.getCenter().lat }));
const inFrame = (f) =>
	f.evaluate(() =>
		corePts().every((p) => {
			const q = M.project(p);
			return q.x >= 0 && q.y >= 0 && q.x <= cw && q.y <= ch;
		}),
	);
const touch = async (cdp, from, dx, dy) => {
	const at = (k) => from.map((p, id) => ({ id, x: p.x + dx * k, y: p.y + dy * k }));
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
	for (let i = 1; i <= 12; i++) {
		await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / 12) });
		await wait(30);
	}
	await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await wait(800);
};

// The frame's address as the browser reads it from the code
const frameUrl = (code) => (code.match(/src="([^"]*)"/)?.[1] || '').replace(/&#38;|&amp;/g, '&');
async function embedTests(link) {
	const { context, page } = await phone();
	await page.goto(home);
	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	await press(page, 'share');
	await wait(600);
	// Drawing the roads can keep the page busy for a while, so wait for the copy rather than a fixed time
	await page.evaluate(() => navigator.clipboard.writeText('nothing yet'));
	await press(page, 'slink');
	await until(() => page.evaluate(async () => (await navigator.clipboard.readText()) !== 'nothing yet'), 5000);
	const plain = await page.evaluate(() => navigator.clipboard.readText());
	const packed = await page.evaluate(() => pack(trip(), false));
	check('the share link has the same form as before', plain === home + '#t=' + packed, plain);
	const copyCode = async () => {
		await press(page, 'sembed');
		await wait(300);
		return page.evaluate(() => navigator.clipboard.readText());
	};
	const code = await copyCode();
	const src = frameUrl(code);
	check('the embed code is the share link with ?embed, with even dots', src === plain.replace('#t=', '?embed&sized=off#t='), src);
	check('the frame has a title, loads lazily and is full width', /title="Route map: Sample trip"/.test(code) && /loading="lazy"/.test(code) && /width:100%/.test(code), code);
	await press(page, 'pvs');
	const bareLook = frameUrl(await copyCode());
	await press(page, 'sized');
	const scaledLook = frameUrl(await copyCode());
	await press(page, 'pvs');
	await press(page, 'sized');
	check('the embed code keeps Provinces and Scale dots as set', bareLook === plain.replace('#t=', '?embed&prov=off&sized=off#t=') && scaledLook === plain.replace('#t=', '?embed&prov=off#t='), [bareLook, scaledLook]);
	const plainMap = (await phone()).page;
	await plainMap.goto(bareLook);
	await until(() => plainMap.evaluate(() => S.ready && !!cw).catch(() => false));
	check('and the embed opens that way', (await plainMap.evaluate(() => [showProv, sized].join())) === 'false,false');
	await plainMap.goto(plain.replace('#t=', '?embed#t='));
	await until(() => plainMap.evaluate(() => S.ready && !!cw).catch(() => false));
	check('an embed made earlier still shows both', (await plainMap.evaluate(() => [showProv, sized].join())) === 'true,true');
	await plainMap.context().close();
	const notes = (url) => page.evaluate(async (u) => JSON.stringify(await unpack(u.split('#t=')[1])).includes('private note'), url);
	check('the embed code leaves notes out', !(await notes(src)));
	await page.evaluate(() => document.getElementById('snote').click());
	await wait(600);
	check('unless they are asked for', await notes(frameUrl(await copyCode())));

	// Hiding dates takes them out of the link itself, not only off the screen
	const open = (url) => page.evaluate((u) => unpack(u.split('#t=')[1]), url);
	check('dates are shared unless they are hidden', (await open(plain)).start === sample.start);
	await page.evaluate(() => {
		trip().stops[1].trips = [{ ...trip().stops[2], trips: undefined, n: 'Sintra', date: '2030-05-02' }];
		document.getElementById('shide').click();
	});
	await wait(600);
	const hidden = frameUrl(await copyCode());
	const bare = await open(hidden);
	check('hidden dates are not in the embed code', !/2030/.test(JSON.stringify(bare)) && bare.start === '' && bare.stops[1].trips[0].day === 1, bare);
	await page.screenshot({ path: path.join(out, 'share.png') });
	check('the share dialog fits the screen', await page.evaluate(() => document.getElementById('sdlg').scrollWidth <= document.getElementById('sdlg').clientWidth));
	await press(page, 'scopy');
	await wait(300);
	const list = await page.evaluate(() => navigator.clipboard.readText());
	check('nor in the text list, which keeps the day trip on its day', /Day 1: Lisbon\n  Day trip to Sintra/.test(list) && !/May/.test(list), list);
	await press(page, 'sx');
	await press(page, 'share');
	await wait(600);
	check('hiding dates is remembered', await page.evaluate(() => document.getElementById('shide').checked));
	const guest = (await phone()).page;
	await guest.goto(hidden.replace(/\?embed[^#]*/, ''));
	await ready(guest);
	const days = await guest.evaluate(() => {
		document.querySelectorAll('#stops .tk').forEach((x) => (x.open = true));
		S.sel = 1;
		card();
		const x = document.getElementById('side').innerText + document.getElementById('card').innerText;
		S.sel = -1;
		card();
		return x;
	});
	check('a friend sees day numbers and no dates', /Day 0\b/.test(days) && /Day 1\b/.test(days) && days.includes('Sintra') && !/May|2030/.test(days) && !/May|2030/.test(await guest.evaluate(() => document.getElementById('side').innerText)), days);
	const stays = await guest.evaluate(() => [...document.querySelectorAll('#stops .days b')].map((x) => x.textContent).join());
	check('stops show days instead of dates', stays === 'Day 0,Days 0–3,Days 3–5,Days 5–9,Days 9–11,Day 11', stays);
	check('days fit on a phone', (await guest.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await guest.evaluate(() => setSheet('full'));
	await wait(600);
	await guest.screenshot({ path: path.join(out, 'hidden-dates.png') });
	await guest.goto(hidden);
	await until(() => guest.evaluate(() => S.ready && !!cw && M.loaded()).catch(() => false));
	await guest.evaluate(() => select(1));
	await wait(1500);
	const stop = await guest.evaluate(() => document.getElementById('card').innerText);
	check('an embed’s stop card shows days too', stop.includes('Days 0–3 of 11') && stop.includes('Day 1, ') && !/May|2030/.test(stop), stop);
	await guest.screenshot({ path: path.join(out, 'hidden-dates-embed.png') });
	await guest.context().close();
	await press(page, 'shide');
	await page.evaluate(() => delete trip().stops[1].trips);
	await press(page, 'sx');

	// The visitor has their own trips and settings on the same site
	await page.evaluate(() => {
		localStorage['route-map-look'] = 'map';
		localStorage['route-map-unit'] = 'mi';
		document.getElementById('sdlg').close();
	});
	const before = await page.evaluate(() => JSON.stringify({ ...localStorage }));
	await context.addInitScript(() => {
		if (!new URLSearchParams(location.search).has('embed')) return;
		window.touched = [];
		for (const k of ['getItem', 'setItem', 'removeItem', 'clear']) {
			const f = Storage.prototype[k];
			Storage.prototype[k] = function (...a) {
				window.touched.push(k + ' ' + a[0]);
				return f.apply(this, a);
			};
		}
	});
	hostPage = host(code);
	let f = await framed(page);
	const seen = await controls(f);
	check('an embed shows only its buttons and the link', seen.join() === 'play,fit,zi,zo,first,full', seen);
	check('it keeps to the defaults, not the visitor’s settings', (await f.evaluate(() => unit + look)) === 'kmsat');
	check('the whole route is in the frame', await inFrame(f));
	const size = await f.evaluate(() => [cw, innerWidth, ch, innerHeight]);
	check('the map fills the frame', size[0] === size[1] && size[2] === size[3], size);
	check('nothing is wider than a 390 px screen', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	const full = await f.evaluate(() => [document.getElementById('full').href, document.getElementById('full').target]);
	check('“Open full map” opens the share link in a new tab', full[0] === src.replace(/\?embed[^#]*/, '') && full[1] === '_blank', full);
	await page.screenshot({ path: path.join(out, 'embed-phone.png') });

	// The sample starts from home, which is not a stop on the trip
	await f.locator('#first').tap();
	await wait(2500);
	const began = await f.evaluate(() => [S.sel, S.close, document.getElementById('first').checkVisibility(), document.activeElement.id]);
	check('“Go to first stop” opens the first stop and makes way for its card', began.join() === '1,1,false,nx', began);
	const card = await controls(f);
	check('a stop card can be read but not changed', card.includes('nx') && !card.some((x) => ['sr', 'rm', 'cnote', 'tab', 'new', 'mine', 'keepit'].includes(x)) && (await f.locator('#card input, #card textarea, #card select').count()) === 0, card);
	await page.screenshot({ path: path.join(out, 'embed-phone-card.png') });
	await f.evaluate(() => {
		for (const key of ['ArrowRight', 'ArrowLeft', 'Escape', 'n', 'z', 'Enter'])
			for (const mods of [{}, { ctrlKey: true }, { metaKey: true }])
				document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...mods }));
		// Even if a hidden button were pressed
		for (const id of ['new', 'mine', 'keepit', 'undo']) document.getElementById(id).click();
		create();
		edit((t) => t.stops.pop());
		save();
	});
	await wait(1500);
	check('there is no way to make or change a trip', await f.evaluate((n) => S.trips.size === 1 && S.cur === 'shared' && trip().stops.length === n && !document.getElementById('dlg').open, sample.stops.length));
	await press(f, 'play');
	await wait(2500);
	check('the route plays', await f.evaluate(() => !!show));
	await page.screenshot({ path: path.join(out, 'embed-phone-play.png') });
	check('the first-stop button is away while it plays', !(await f.locator('#first').isVisible()));
	await press(f, 'play');
	await wait(1200);
	check('and back with the whole route', await f.locator('#first').isVisible());
	const touched = await f.evaluate(() => window.touched);
	check('an embed never reads or writes storage', !touched.length && (await page.evaluate(() => JSON.stringify({ ...localStorage }))) === before, touched);

	// One finger scrolls the page, two move the map
	await f.evaluate(() => fit(0));
	await page.evaluate(() => scrollTo(0, 0));
	await wait(800);
	const cdp = await context.newCDPSession(page);
	const r = await page.locator('iframe').boundingBox();
	const mid = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
	const at = await camera(f);
	await touch(cdp, [mid], 0, -150);
	const scrolled = await page.evaluate(() => scrollY);
	check('one finger scrolls the page', scrolled > 40 && JSON.stringify(await camera(f)) === JSON.stringify(at), [scrolled, at, await camera(f)]);
	const tip = f.locator('.maplibregl-cooperative-gesture-screen');
	check('and says to use two', (await f.evaluate(() => window.hints.includes('touch_pan'))) && (await tip.locator('.maplibregl-mobile-message').textContent()).includes('two fingers'), await f.evaluate(() => window.hints));
	await page.evaluate(() => scrollTo(0, 0));
	await wait(800);
	await touch(cdp, [{ x: mid.x - 40, y: mid.y }, { x: mid.x + 40, y: mid.y }], 0, 90);
	const moved = await camera(f);
	check('two fingers move the map', Math.abs(moved.lat - at.lat) > 0.5 && (await page.evaluate(() => scrollY)) === 0, [at, moved]);

	// A computer
	const desk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
	const big = await desk.newPage();
	big.on('pageerror', (e) => problems.push(e.message));
	f = await framed(big);
	check('the whole route is in a wide frame', await inFrame(f));
	await big.screenshot({ path: path.join(out, 'embed-computer.png') });
	const box = await big.locator('iframe').boundingBox();
	await big.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	const start = await camera(f);
	await big.mouse.wheel(0, 200);
	await wait(800);
	const y = await big.evaluate(() => scrollY);
	check('the wheel scrolls the page, not the map', y > 0 && (await camera(f)).zoom === start.zoom, [y, start, await camera(f)]);
	const zoomTip = await f.locator('.maplibregl-desktop-message').textContent();
	check('and says to hold Ctrl or Cmd', (await f.evaluate(() => window.hints.includes('wheel_zoom'))) && /Ctrl|⌘/.test(zoomTip), [zoomTip, await f.evaluate(() => window.hints)]);
	await big.keyboard.down('Control');
	await big.mouse.wheel(0, -200);
	await big.keyboard.up('Control');
	await wait(1000);
	check('Ctrl and the wheel zoom', (await camera(f)).zoom > start.zoom + 0.1, [start, await camera(f)]);
	await f.evaluate(() => select(1));
	await wait(2500);
	await big.screenshot({ path: path.join(out, 'embed-computer-card.png') });

	for (const [name, url] of [['a missing link', home + '?embed'], ['a broken link', src.slice(0, src.indexOf('#') + 40)]]) {
		await page.goto(url);
		await wait(2500);
		const got = await page.evaluate(() => ({ text: document.getElementById('bad').checkVisibility() && document.getElementById('bad').textContent, stops: trip().stops.length, body: document.body.innerText }));
		check(name + ' shows a short message and no route', got.text?.includes('missing or incomplete') && got.stops === 0 && !got.body.includes('example') && !(await controls(page)).length, got);
	}
	await desk.close();
}

// New stops have no nights until someone sets them, and nothing after a blank stop claims a date
async function blankTests() {
	const { page, context } = await phone();
	await page.goto(home);
	await ready(page);
	await press(page, 'mine');
	await page.fill('#txt', 'Lima, Peru\nCusco, Peru\nPuno, Peru, 2 nights');
	await press(page, 'dgo');
	await until(() => page.evaluate(() => !document.getElementById('dlg').open));
	await page.fill('#q', 'La Paz, Bolivia');
	await page.locator('#hits li').first().click();
	const nights = async () => (await saved(page))[0].stops.map((s) => s.days);
	await until(async () => (await nights()).length === 4);
	check('new stops start with blank nights', JSON.stringify(await nights()) === '[null,null,2,null]', await nights());
	check('a stop’s card has nothing to fill in', (await page.locator('#card input, #card textarea').count()) === 0);
	await press(page, 'todo');
	check('“Edit in itinerary” opens the stop there, with empty nights', (await page.locator('#days [data-c="3"]').isVisible()) && (await page.inputValue('#ni3')) === '');

	const dated = () => page.evaluate(() => trip().stops.map((_, i) => stay(trip(), i)));
	await page.evaluate(() => {
		const x = document.getElementById('start');
		x.value = '2027-03-10';
		x.dispatchEvent(new Event('change'));
	});
	check('dates stop at the first blank stop', JSON.stringify(await dated()) === '["Mar 10","","",""]', await dated());
	check('the trip has no end date yet', (await page.textContent('#when')) === 'From Mar 10, 2027', await page.textContent('#when'));

	const open = async (i, id, v) => {
		await page.evaluate((i) => showTodo(i), i);
		await page.fill('#' + id + i, v);
		await page.evaluate((id) => document.getElementById(id)?.dispatchEvent(new Event('change', { bubbles: true })), id + i);
		await wait(100);
	};
	// The start date is still being saved, and "Saved" would replace the message looked for here
	await until(async () => (await saved(page))[0].start === '2027-03-10', 5000);
	await wait(200);
	await open(2, 'ar', '2027-03-20');
	check('a date after two blank stops asks for the first', (await page.textContent('#msg')).includes('Lima') && (await page.inputValue('#ar2')) === '', await page.textContent('#msg'));
	await open(1, 'ar', '2027-03-14');
	await until(async () => JSON.stringify(await nights()) === '[4,null,2,null]', 5000);
	check('an arrival date sets the nights before it only', JSON.stringify(await nights()) === '[4,null,2,null]', await nights());

	await page.evaluate(() => document.querySelector('#view [value=days]').click());
	const rows = await page.evaluate(() => dayRows(trip()).map((d) => [d.D, trip().stops[d.i].n]));
	check('every stop is in the day by day list', JSON.stringify(rows) === '[[0,"Lima"],[1,"Lima"],[2,"Lima"],[3,"Lima"],[4,"Lima"],[4,"Cusco"],[null,"Puno"],[null,"Puno"],[null,"Puno"],[null,"La Paz"]]', rows);
	await page.locator('#days').scrollIntoViewIfNeeded();
	await page.screenshot({ path: path.join(out, 'blank-days.png'), fullPage: true });
	check('nothing is wider than the screen with blank nights', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await page.evaluate(() => document.querySelector('#view [value=route]').click());

	await open(1, 'ni', '3');
	await wait(900);
	check('setting the nights fills in the dates', JSON.stringify(await dated()) === '["Mar 10–14","Mar 14–17","Mar 17–19","Mar 19"]', await dated());
	await open(1, 'ni', '');
	await open(0, 'ni', '0');
	await until(async () => JSON.stringify(await nights()) === '[0,null,2,null]', 5000);
	check('nights can be cleared, and 0 stays 0', JSON.stringify(await nights()) === '[0,null,2,null]', await nights());
	await open(0, 'ni', '-');
	await until(async () => JSON.stringify(await nights()) === '[null,null,2,null]', 5000);
	check('a dash clears the nights', JSON.stringify(await nights()) === '[null,null,2,null]' && (await page.inputValue('#ni0')) === '', await nights());
	await open(0, 'ni', 'x');
	await wait(300);
	check('other words change nothing', JSON.stringify(await nights()) === '[null,null,2,null]' && (await page.inputValue('#ni0')) === '', await nights());
	await open(0, 'ni', '0');
	await wait(300);
	await page.locator('#nl0').click();
	check('so does the minus button at 0', JSON.stringify(await nights()) === '[null,null,2,null]' && (await page.locator('#nl0').isDisabled()), await nights());
	await open(0, 'ni', '0');
	await wait(300);
	await page.screenshot({ path: path.join(out, 'blank-card.png') });

	const shown = await page.evaluate(() => {
		const t = undated({ ...trip(), stops: trip().stops.map((s, i) => ({ ...s, days: [4, null, 2, null][i] })) });
		return t.stops.map((_, i) => stay(t, i));
	});
	check('day numbers stop at the first blank stop too', JSON.stringify(shown) === '["Days 0–4","Day 4","",""]', shown);
	// What the card says, with every night set, one blank, none at all, dates, and home at the start
	const says = await page.evaluate(() => {
		const of = (days, start = '', home) => {
			const t = { ...trip(), start, stops: trip().stops.map(({ home: _, ...s }, i) => ({ ...s, days: days[i], ...(home && !i ? { home } : {}) })) };
			return t.stops.map((_, i) => standing(t, i)?.join(' ') ?? '').join(', ');
		};
		return [of([1, 2, 0, 2]), of([4, null, 2, 1]), of([null, null, null, null]), of([1, null, 2, 1], '2030-03-10'), of([0, null, null, null], '', true)];
	});
	check('a card counts days out of the whole trip, or stops when days are unknown', JSON.stringify(says) === JSON.stringify([
		'When Days 0–1 5, When Days 1–3 5, When Day 3 5, When Days 3–5 5',
		'When Days 0–4 0, When Day 4 0, Stop 3 4, Stop 4 4',
		'Stop 1 4, Stop 2 4, Stop 3 4, Stop 4 4',
		'Dates Mar 10–11 0, Dates Mar 11 0, Stop 3 4, Stop 4 4',
		', Stop 1 3, Stop 2 3, Stop 3 3',
	]), says);

	// With no dates and no nights anywhere, the itinerary has no days to name
	const none = await page.evaluate(() => {
		const of = (days, start = '') => {
			const t = { ...trip(), start, stops: trip().stops.map(({ home, ...s }, i) => ({ ...s, days: days[i], todo: [{ t: 'Museum' }, { t: 'Market', d: 0 }] })) };
			return { days: dayRows(t).map((d) => d.D).join(), card: plans(t, 0).html.replace(/<[^>]+>/g, ' ').replace(/ +/g, ' ').trim(), passing: t.stops.map((_, i) => passing(t, i)).join() };
		};
		return [of([0, null, null, null]), of([0, 0, 2, 0]), of([0, null, null, null], '2030-03-10')];
	});
	check('without dates or nights there is no Day 0', none[0].days === ',,,' && none[0].card === 'Museum Market' && none[2].days === '0,0,,', none);
	check('only a stop on the way is passing through', none[0].passing === 'false,false,false,false' && none[1].passing === 'false,true,false,false', none);

	const copy = await page.evaluate(async () => (await unpack(await pack(trip()))).stops.map((s) => s.days));
	check('blank nights survive sharing', JSON.stringify(copy) === '[0,null,2,null]', copy);
	await page.reload(); // right after a change, before it would be saved by itself
	await ready(page);
	check('blank nights survive a reload', JSON.stringify(await page.evaluate(() => trip().stops.map((s) => s.days))) === '[0,null,2,null]');
	await page.evaluate(() => (view = 'days') && days(true));
	await page.locator('#ni1').focus();
	await page.keyboard.type('6');
	await page.reload();
	await ready(page);
	check('so does a number still being typed', JSON.stringify(await nights()) === '[0,6,2,null]', await nights());
	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	await page.evaluate(() => document.getElementById('stops').scrollIntoView());
	await page.screenshot({ path: path.join(out, 'blank-route.png') });
	await context.close();
}
// Everything about a stop is planned in the itinerary
async function planTests() {
	const { page, context } = await phone();
	await page.goto(home);
	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	const lisbon = async () => (await saved(page))[0].stops[1];
	await page.evaluate(() => showTodo(1));
	const more = page.locator('#days [data-more="1"]');
	check('the route list makes way for the itinerary', !(await page.locator('#stops').isVisible()));
	check('notes written on a card before are in the itinerary', (await more.locator('summary').textContent()) === 'Notes' && (await page.inputValue('#no1')) === 'private note');
	await more.locator('summary').click();
	await page.fill('#no1', 'Stay in Alfama');
	await page.fill('#hn1', 'Sintra hills');
	await page.fill('#hd1', '8,5');
	await page.locator('#hd1').press('Enter');
	// Clicking straight from a changed box: the click must not be lost to the redraw
	await page.fill('#ni1', '4');
	await page.locator('#at1').click();
	await page.waitForSelector('#dq');
	await page.fill('#dq', 'Cascais');
	await page.locator('#dhits li b', { hasText: 'Cascais' }).first().click({ timeout: 30000 });
	await page.waitForSelector('#td1-0');
	await page.fill('#td1-0', '2030-05-02');
	await page.fill('#tn1-0', 'Take the coast train');
	await until(async () => (await lisbon()).trips?.[0].note, 5000);
	const s = await lisbon();
	check('nights, notes, hikes and day trips are saved from the itinerary', s.days === 4 && s.note === 'Stay in Alfama' && s.hikes[0].n === 'Sintra hills' && s.hikes[0].km === 8.5 && s.trips[0].n === 'Cascais' && s.trips[0].date === '2030-05-02' && s.trips[0].note === 'Take the coast train' && s.plan && s.todo === undefined, s);
	await page.locator('#tn1-0').blur();
	await page.evaluate(() => days(true));
	check('a day trip is listed on its day', (await page.locator('#days [data-c="1"] .day .tr', { hasText: 'Day trip to Cascais' }).count()) === 1);
	check('the plan fits on a phone', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await page.screenshot({ path: path.join(out, 'plan.png') });
	await page.locator('[data-tx="1,0"]').click();
	check('Undo is in reach after removing something', (await page.locator('#undo').isVisible()) && (await page.textContent('#tip')).includes('Cascais'));
	await page.locator('#undo').click();
	check('and brings it back', (await page.locator('#td1-0').count()) === 1);
	await page.locator('#redo').click();
	check('Redo removes it again, then goes away', (await page.locator('#td1-0').count()) === 0 && !(await page.locator('#redo').isVisible()));
	await page.locator('#undo').click();
	check('Redo is back after another undo', await page.locator('#redo').isVisible());
	await page.screenshot({ path: path.join(out, 'redo.png') });
	await page.fill('#no1', 'Stay in Alfama!');
	check('a new change leaves nothing to redo', !(await page.locator('#redo').isVisible()));
	await page.fill('#no1', 'Stay in Alfama');
	const set = () => page.evaluate(() => [trip().start, trip().stops[1].days, trip().stops[1].trips?.[0].date].join());
	const was = await set();
	await page.locator('[data-clr="td1-0"]').click();
	check('a day trip’s date can be cleared', (await set()) === '2030-05-01,4,', await set());
	await page.locator('#undo').click();
	await page.locator('[data-clr="ar2"]').click();
	check('clearing an arrival empties the nights before it', (await set()).startsWith('2030-05-01,,') && (await page.inputValue('#ar2')) === '' && (await page.inputValue('#ar1')) === '2030-05-01', await set());
	await page.locator('#undo').click();
	await page.locator('[data-clr="lv1"]').click();
	check('and clearing a leaving date empties its nights', (await set()).startsWith('2030-05-01,,') && (await page.inputValue('#lv1')) === '', await set());
	await page.locator('#undo').click();
	// With the keyboard: nothing is cleared until you leave the box
	await page.focus('#ar0');
	for (const key of ['Backspace', 'Tab', 'Backspace', 'Tab', 'Backspace']) await page.keyboard.press(key);
	const during = await set();
	await page.locator('#ar0').blur();
	await wait(200);
	check('clearing the first arrival takes the dates off the trip', during === was && (await set()) === ',4,2030-05-02' && !(await page.locator('#nostart').isVisible()), [during, await set()]);
	await page.locator('#undo').click();
	await page.locator('#nostart').click();
	check('so does Clear beside the trip’s start', (await set()).startsWith(',4'), await set());
	await page.locator('#undo').click();
	check('and undo brings the dates back', (await set()) === was, await set());
	await page.screenshot({ path: path.join(out, 'clear-dates.png') });
	const stops = () => page.evaluate(() => trip().stops.map((s) => s.n).join());
	const first = await stops();
	await page.locator('[data-mv="1,2"]').click();
	check('a stop can be moved from the itinerary', (await stops()).startsWith('Madrid,Évora,Lisbon'), await stops());
	await page.locator('#undo').click();
	await page.locator('[data-rs="2"]').click();
	check('and removed', !(await stops()).includes('Évora'), await stops());
	await page.locator('#undo').click();
	check('undo puts both back', (await stops()) === first, await stops());
	await page.evaluate(() => (edit((t) => (t.stops[2].pin = true)), opened.add(S.cur + 2), days(true)));
	await page.fill('#pn2', 'Our farm');
	await page.fill('#pele2', '310');
	await page.locator('#pele2').blur();
	await wait(200);
	await page.fill('#pn2', 'Our field');
	await page.evaluate(() => {
		// Typing into the next box before the redraw that the first one's change asked for
		const x = document.getElementById('ppop2');
		x.focus();
		document.execCommand('insertText', false, '7');
	});
	await wait(100);
	check('a redraw doesn’t take what was typed in the next box', (await page.inputValue('#ppop2')).includes('7'));
	await page.evaluate(() => {
		document.getElementById('pn2').focus();
		document.getElementById('pn2').select();
	});
	await wait(200);
	await page.keyboard.type('Our farm');
	await page.locator('#pn2').blur();
	await wait(100);
	check('a place of your own is named in the itinerary', await page.evaluate(() => trip().stops[2].n === 'Our farm' && trip().stops[2].ele === 310));
	await page.evaluate(() => select(1));
	await wait(1500);
	const card = await page.evaluate(() => document.getElementById('card').innerText);
	check('the card shows the plan', ['Stay in Alfama', 'Sintra hills', 'Cascais', 'Edit in itinerary'].every((x) => card.includes(x)), card);
	await page.screenshot({ path: path.join(out, 'plan-card.png') });
	await press(page, 'todo');
	check('on a phone the itinerary takes the card’s place', await page.evaluate(() => document.getElementById('card').hidden));
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	await page.evaluate(() => select(1));
	await wait(1500);
	await page.click('#todo');
	await wait(500);
	check('on a computer the card stays open beside the itinerary', (await page.isVisible('#card')) && (await page.textContent('#card h2')) === 'Lisbon' && (await page.locator('#ni1').isVisible()));
	await page.fill('#a1-any', 'Tram 28');
	await page.press('#a1-any', 'Enter');
	await page.fill('#a1-1', 'Fado night');
	await page.press('#a1-1', 'Enter');
	await page.locator('#days .day textarea[data-k="1"]').fill('Fado in Alfama');
	const list = await page.evaluate(() => document.querySelector('#card .do').innerText.split(/\n+/).map((x) => x.trim()));
	check('the card lists the things to do by day, as they are typed', list.join() === 'Things to do,Any day,Tram 28,Thu, May 2,Old free text,Fado in Alfama', list);
	check('the card is for viewing only', (await page.locator('#card input, #card textarea').count()) === 0 && !/Move|Remove/.test(await page.textContent('#card')));
	await page.screenshot({ path: path.join(out, 'plan-computer.png') });
	await context.close();
}
// A stop can go between two others, from the leg that joins them
async function insertTests() {
	const { page, context } = await phone();
	await page.goto(home);
	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	// On the way from Évora to Lagos: one place before the new stop, one after it
	await page.evaluate(() => {
		const at = (n, lat, lon) => ({ ...spot({ n, lat, lon }) });
		edit((t) => ((t.stops[3].mode = 'bus'), (t.stops[3].via = [at('Near Évora', 38.45, -7.9), at('Near Lagos', 37.2, -8.6)])));
	});
	const names = () => page.evaluate(() => trip().stops.map((s) => s.n).join());
	const add = async (i, text) => {
		await page.locator('#p' + i).tap();
		await page.fill('#vq', text);
		await until(() => page.evaluate(() => loaded > 1 && !!document.querySelector('#vhits [aria-selected=true] b')));
	};
	await add(3, 'Beja');
	const fits = await page.evaluate(() => document.documentElement.scrollWidth === 390 && document.getElementById('side').scrollWidth <= 390);
	check('the box for a stop in between fits on a phone', fits);
	await page.screenshot({ path: path.join(out, 'insert-box.png') });
	await page.locator('#vhits li').first().tap();
	check('a stop can be added between two others', (await names()) === 'Madrid,Lisbon,Évora,Beja,Lagos,Tangier,Madrid', await names());
	const got = await page.evaluate(() => trip().stops.slice(3, 5).map((s) => [s.mode, s.days, (s.via || []).map((v) => v.n).join()]));
	check('its nights are blank, the next leg keeps its mode, and via points stay on their side', JSON.stringify(got) === '[["land",null,"Near Évora"],["bus",4,"Near Lagos"]]', got);
	check('its card opens', (await page.textContent('#card h2')) === 'Beja' && (await page.isVisible('#todo')));
	check('and says where to set its nights', (await page.textContent('#tip')).includes('in the itinerary'), await page.textContent('#tip'));
	await wait(1500);
	await page.screenshot({ path: path.join(out, 'insert-added.png') });
	check('and the rest of the trip is as it was', await page.evaluate(() => trip().stops[0].home === true && S.undo.length === 2));
	await press(page, 'undo');
	check('undo takes it out again', (await names()) === sample.stops.map((s) => s.n).join() && (await page.evaluate(() => trip().stops[3].via.length)) === 2, await names());

	await page.evaluate(() => edit((t) => (t.stops[3].via = [toStop(best('Beja', t.stops[2]))])));
	await add(3, 'Beja');
	await page.locator('#vhits li').first().tap();
	check('a via point made a stop is not passed twice', await page.evaluate(() => trip().stops[3].n === 'Beja' && !trip().stops[3].via && !trip().stops[4].via));
	await press(page, 'undo');

	await page.locator('#p3').tap();
	await page.locator('#p3').tap();
	check('a second tap closes the box', (await page.locator('#vq').count()) === 0);
	await page.locator('#w2').tap();
	await page.fill('#vq', 'Setúbal');
	await page.locator('#vhits li').first().tap();
	check('“+ via” still adds a via point', (await names()).split(',').length === 6 && (await page.evaluate(() => trip().stops[2].via[0].n)) === 'Setúbal');

	await page.locator('#p4').tap();
	await page.fill('#vq', 'Quiet beach');
	await page.locator('#vhits [data-h=pin]').tap();
	await page.evaluate(() => dropPin(-6.5, 36.5));
	check('a place dropped on the map goes in between too', (await names()) === 'Madrid,Lisbon,Évora,Lagos,Quiet beach,Tangier,Madrid', await names());
	await until(async () => (await saved(page))[0].stops.length === 7, 5000);
	check('and is saved', (await saved(page))[0].stops[4].n === 'Quiet beach');
	await context.close();
}
const ready = async (page) => {
	await until(() => page.evaluate(() => !document.getElementById('share').hidden));
	await wait(2500);
};

try {
	const { context, page } = await phone();
	await page.goto(home);
	const blank = () => page.evaluate(() => !document.getElementById('showex').hidden && !trip().stops.length && !document.getElementById('q').closest('[hidden]'));
	check('a first visit opens a blank trip', await until(blank), await page.textContent('#side'));
	check('the example button is in view', await page.evaluate(() => document.getElementById('showex').getBoundingClientRect().bottom <= innerHeight));
	await page.click('#showex');
	await ready(page);
	check('the example can be opened and shared', (await page.isVisible('#share')) && (await page.textContent('#h')) === 'Summer Vacation 2026');
	await press(page, 'mine');
	check('“Make my own” goes back to the blank trip', (await blank()) && (await page.evaluate(() => S.trips.size)) === 1);
	check('looking around saves nothing', (await saved(page)).length === 0);
	await page.fill('#name', 'First trip');
	check('a blank trip is saved once it changes', await until(async () => (await saved(page))[0]?.name === 'First trip'));

	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	const totals = (await page.textContent('#stats')) + (await page.textContent('#lands'));
	check('home is left out of the totals', totals.includes('11') && !totals.includes('Spain'), totals);
	await until(() => page.evaluate(() => nets.roads && G.legs[1].onRoad));
	const legs = await page.evaluate(() => G.legs.map((l) => l.onRoad));
	check('car and bus legs follow roads, planes and boats do not', String(legs) === 'false,true,true,false,false', legs);

	const rail = await page.evaluate(async () => {
		await loadRoads('rails');
		const a = { lon: 2.159, lat: 41.3888 },
			b = { lon: -3.7026, lat: 40.4165 };
		return { train: road(a, b, 'train')?.length, apart: String(road(a, b, 'train')) !== String(road(a, b, 'land')) };
	});
	check('trains follow railways, not roads', rail.train > 10 && rail.apart, rail);

	const inCanada = await page.evaluate(() => {
		const w = road({ lon: -64.7965, lat: 46.0945, cc: 'CA' }, { lon: -73.5878, lat: 45.5088, cc: 'CA' }, 'train');
		// Every line through Maine passes south of 46.5 here. The Canadian one goes by Edmundston
		return w && Math.min(...w.filter((p) => p[0] > -70 && p[0] < -68).map((p) => p[1]));
	});
	check('a train within Canada does not cut through the US', inCanada > 46.9, inCanada);

	// The road out of Bansko meets the main road at a crossing the source data leaves out
	const turn = await page.evaluate(() => {
		const w = road({ lon: 23.4885, lat: 41.8383 }, { lon: 23.1167, lat: 42.2667 });
		return Math.round(d3.sum(w.slice(1), (p, i) => kmBetween(w[i], p)));
	});
	check('a route can turn where two roads cross', turn > 60 && turn < 110, turn);
	const quiet = await page.evaluate(() => {
		const at = (n, lon, lat, x) => ({ n, lon, lat, mode: 'car', days: 1, ...x }),
			t = clean({ stops: [at('Tirana', 19.8189, 41.3275), at('Ksamil', 19.9997, 39.7689, { via: [at('Bend', 19.528, 41.311, { quiet: true })] })] });
		// Through Durrës: hidden, the route skips the way in to the city and back
		const d = clean({ stops: [at('Tirana', 19.8189, 41.3275), at('Ksamil', 19.9997, 39.7689, { via: [at('Durrës', 19.4547, 41.3235)] })] }),
			far = legMi(d, 1);
		d.stops[1].via[0].quiet = true;
		return [t.stops[1].via[0].quiet, hop(t, 1), far - legMi(d, 1), ways(d, 1).flat().some((p) => p[0] === 19.4547)];
	});
	check('a hidden via point is kept but not named', quiet[0] === true && !quiet[1].includes('Bend'), quiet);
	check('a hidden via point adds no detour', quiet[2] > 3 && !quiet[3], quiet);
	// The source leaves Berat's road unconnected at both ends
	const berat = await page.evaluate(() => {
		const w = road({ lon: 19.9522, lat: 40.7058 }, { lon: 19.8189, lat: 41.3275 });
		return w && Math.round(d3.sum(w.slice(1), (p, i) => kmBetween(w[i], p)));
	});
	check('a road with loose ends is joined to the rest', berat > 90 && berat < 140, berat);
	const sea = await page.evaluate(() => road({ lon: -123.12, lat: 49.28 }, { lon: -123.37, lat: 48.43 }));
	check('no road is drawn to an island without one', sea === null, sea?.length);

	await page.evaluate(() => document.querySelector('#view [value=days]').click());
	// 11 nights: a travel day has a row in the city you leave and in the one you reach
	check('every city has its days, arriving to leaving', (await page.locator('#days .day').count()) === 17, await page.locator('#days .day').count());
	check('text written earlier is still there', (await page.inputValue('#days textarea.plan')) === 'Old free text');
	// Lisbon is the second stop: one idea by hand, then a pasted list
	await page.locator('#a1-any').fill('Tram 28, día ñ 日本');
	await page.locator('#a1-any').press('Enter');
	await page.locator('#a1-any').fill('- Fado night\n2. Belém tower\n\n');
	await page.locator('#a1-1').fill('Lunch at the market');
	await page.locator('#a1-1').press('Enter');
	await page.locator('#days select[data-k="1"][data-j="1"]').selectOption('2');
	await wait(1200);
	const todo = async () => (await saved(page))[0].stops[1].todo;
	check('ideas and day items are saved', JSON.stringify((await todo())?.map((x) => [x.t, x.d ?? null])) === JSON.stringify([['Tram 28, día ñ 日本', null], ['Fado night', 2], ['Belém tower', null], ['Lunch at the market', 1]]), await todo());
	await page.locator('#days .rmt[data-k="1"][data-j="2"]').click();
	await wait(300);
	await press(page, 'undo');
	await wait(1200);
	check('a removed item comes back with undo', (await todo()).length === 4, await todo());
	await page.locator('#days select[data-k="1"][data-j="1"]').selectOption('3');
	const lisbon = await page.locator('#days [data-c="1"] .day').last().evaluate((x) => [x.innerText.includes('Leaving'), x.querySelector('.td textarea')?.value]);
	check('plans for the day you leave stay with that city', lisbon[0] && lisbon[1] === 'Fado night', lisbon);
	check('nothing is wider than the screen', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await page.screenshot({ path: path.join(out, 'days.png') });

	await press(page, 'share');
	await wait(600);
	await press(page, 'scopy');
	await wait(300);
	const text = await page.evaluate(() => navigator.clipboard.readText());
	check('the text list has the plan', text.includes('Tram 28') && text.includes('Any day in Lisbon') && text.includes('• Fado night') && text.includes('Lisbon to Évora'), text);
	await press(page, 'slink');
	await wait(300);
	const link = await page.evaluate(() => navigator.clipboard.readText());
	check('the share link opens this page', link.startsWith(home + '#t='), link);
	await page.evaluate(() => document.getElementById('sdlg').close());

	const friend = (await phone()).page;
	await friend.goto(link);
	await ready(friend);
	const seen = await friend.evaluate(() => ({ text: document.body.textContent, edit: document.querySelectorAll('#days textarea').length, plan: document.getElementById('stops').textContent, toggle: document.getElementById('view').checkVisibility(), open: document.querySelectorAll('#stops .tk[open]').length }));
	check('a friend sees the plan and cannot edit it', seen.plan.includes('日本') && seen.plan.includes('Old free text') && seen.edit === 0, seen.plan);
	check('with no itinerary to switch to, and the plans folded', !seen.toggle && !seen.open, seen);
	await friend.evaluate(() => setSheet('full'));
	await wait(600);
	await friend.locator('#stops .tk summary').first().click();
	check('pressing the arrow unfolds them', await friend.locator('#stops .tk .do').first().isVisible());
	await friend.screenshot({ path: path.join(out, 'shared-route.png') });
	await friend.evaluate(() => list());
	check('and they stay unfolded', (await friend.locator('#stops .tk[open]').count()) === 1);
	check('notes are left out unless asked for', !seen.text.includes('private note'));
	check('looking saves nothing', (await saved(friend)).length === 0);
	await press(friend, 'keepit');
	await until(async () => (await saved(friend)).length, 5000);
	check('a friend can save a copy', (await saved(friend)).length === 1 && !(await friend.evaluate(() => location.hash)));

	const broken = (await phone()).page;
	await broken.goto(link.slice(0, home.length + 40));
	await wait(2500);
	check('a cut-off link says so', (await broken.textContent('#msg')).includes('incomplete'), await broken.textContent('#msg'));

	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	await planTests();
	const order = () => page.evaluate(() => [...document.querySelectorAll('#stops .nm b')].map((x) => x.textContent).join(' > '));
	check('stops are listed in order', (await order()) === sample.stops.map((s) => s.n).join(' > '), await order());
	await page.evaluate(() => document.querySelector('#stops [data-s="1"] .nm').click());
	await wait(2500);
	check('tapping a stop opens its card', (await page.textContent('#card h2'))?.includes('Lisbon'));
	await press(page, 'nx');
	await wait(2000);
	check('next goes to the next stop', (await page.textContent('#card h2'))?.includes('Évora'));
	await press(page, 'todo');
	await wait(1000);
	check('a card opens the things to do there', await page.locator('#days [data-c="2"]').isVisible());
	await page.screenshot({ path: path.join(out, 'todo.png') });
	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	await press(page, 'fit');
	await wait(1500);

	const sizes = () => page.evaluate(() => [new Set(G.dots.map((d) => rad(d.days))).size, new Set([...document.querySelectorAll('#stops .dot i')].map((x) => x.style.width)).size]);
	const even = await sizes();
	check('dots are all the same size to start with', even.join() === '1,1', even);
	check('View options starts closed', !(await page.locator('#vop').isVisible()));
	await page.click('#vo');
	const opts = await page.evaluate(() => [look, document.querySelector('#look [aria-pressed=true]').value, document.getElementById('pvs').checked, document.getElementById('sized').checked].join());
	check('View options opens on Satellite, with Provinces on and Scale dots off', opts === 'sat,sat,true,false', opts);
	check('Follow and Stay wide are in there, and say when they matter', (await page.locator('#vop #cam').isVisible()) && /after you press Play route/.test(await page.innerText('#camo')));
	const panel = await page.locator('#vop').boundingBox();
	check('the panel fits on a phone', panel.x >= 0 && panel.x + panel.width <= 390, panel);
	await page.screenshot({ path: path.join(out, 'view-options.png') });
	await page.click('label:has(#sized)');
	const scaled = await sizes();
	check('with “Scale dots” on they grow with the nights stayed', scaled.every((n) => n > 1), scaled);
	check('and the choice is kept', (await page.evaluate(() => localStorage['route-map-sized'])) === 'on');
	await page.click('label:has(#sized)');
	check('and nothing covers it', await page.evaluate(() => { const a = document.getElementById('vop').getBoundingClientRect(); return document.getElementById('vop').contains(document.elementFromPoint(a.left + 20, a.bottom - 14)); }));
	await page.evaluate(() => closeUp(1));
	await page.click('#fit');
	check('Whole route is in View options, and closes it', !(await page.locator('#vop').isVisible()) && (await page.evaluate(() => S.close)) === -1);
	await page.click('#vo');
	await page.mouse.click(40, 300);
	check('a tap on the map closes View options', !(await page.locator('#vop').isVisible()));
	await press(page, 'fit');
	await wait(1500);

	// Every tenth of a second of the replay, looking for lines flung far off the screen
	const stray = await page.evaluate(() => {
		const f = film(M, 'follow', 0, FP(cw, ch)),
			draw = ctx.lineTo;
		let n = 0;
		ctx.lineTo = (x, y) => {
			if (Math.abs(x) > 2e4 || Math.abs(y) > 2e4) n++;
		};
		for (let x = 0; x < f.dur; x += 0.1) {
			const q = f.at(x);
			M.jumpTo(q.cam);
			paint(ctx, M, cw, ch, 1, { film: q });
		}
		ctx.lineTo = draw;
		return n;
	});
	check('the replay draws no stray lines', !stray, stray);
	await press(page, 'fit');
	await wait(1500);

	// The first image can take well over a minute on a computer without a graphics card
	const image = page.waitForEvent('download', { timeout: 240000 });
	await press(page, 'share');
	// Pictures and videos write their text on a canvas, so note what is written
	await page.evaluate(() => {
		document.getElementById('shide').click();
		window.drawn = new Set();
		const f = CanvasRenderingContext2D.prototype.fillText;
		CanvasRenderingContext2D.prototype.fillText = function (x, ...a) {
			if (this.canvas !== document.getElementById('over')) window.drawn.add(String(x));
			return f.call(this, x, ...a);
		};
	});
	const undatedText = () => page.evaluate(() => [...window.drawn].some((x) => x.includes('Sample trip')) && ![...window.drawn].some((x) => /2030/.test(x)));
	await press(page, 'spng');
	const png = path.join(out, 'route.png');
	await (await image).saveAs(png);
	check('the image is saved', fs.statSync(png).size > 100000, fs.statSync(png).size);

	check('hidden dates are not in the image', await undatedText(), await page.evaluate(() => [...window.drawn]));
	await page.evaluate(() => window.drawn.clear());

	await press(page, 'sx');
	// As after a reload: dates were hidden earlier, and the share box has not been opened since
	await page.evaluate(() => (document.getElementById('shide').checked = false));
	await press(page, 'video');
	check('Make a video opens the video maker', await page.evaluate(() => document.getElementById('vdlg').open));
	check('and keeps hidden dates hidden', await page.evaluate(() => document.getElementById('shide').checked && document.getElementById('vdate').hidden));
	await press(page, 'vx');
	await press(page, 'share');
	await press(page, 'svideo');
	check('the share box opens the video maker', await page.evaluate(() => !document.getElementById('sdlg').open && document.getElementById('vdlg').open));
	await page.evaluate(() => {
		document.querySelector('#vshape [value=square]').click();
		document.querySelector('#vcam [value=all]').click();
		const n = document.getElementById('vsn');
		n.value = 4;
		n.dispatchEvent(new Event('change'));
		document.getElementById('vgo').click();
	});
	const done = await until(() => page.evaluate(() => !document.getElementById('vout').hidden), 240000);
	check('a video is made', done, await page.textContent('#vm'));
	const memory = await page.evaluate(() => Math.round(window.openMB.most));
	check('map pictures never fill a phone’s memory', memory > 0 && memory < 300, memory);
	check('and are all closed afterwards', await until(() => page.evaluate(() => !window.openMB.now()), 15000), await page.evaluate(() => window.openMB.now()));
	check('nor in the video', await undatedText(), await page.evaluate(() => [...window.drawn]));
	if (done) {
		const film = page.waitForEvent('download');
		await press(page, 'vsave');
		const mp4 = path.join(out, 'route.mp4');
		await (await film).saveAs(mp4);
		check('the video is saved', fs.statSync(mp4).size > 100000, fs.statSync(mp4).size);
		await press(page, 'vx');
	}

	await press(page, 'new');
	await press(page, 'paste');
	await page.fill('#txt', 'Cusco 3 nights\nHuacachina 1 night by bus');
	await press(page, 'dgo');
	await until(() => page.evaluate(() => !document.getElementById('dlg').open));
	check('a pasted list becomes stops', (await order()) === 'Cusco > Huacachina', await order());
	const means = (...a) => page.evaluate((a) => ((p) => p && p.n + ' ' + p.cc)(best(a[0], a[1] && best(a[1]), a[2])), a);
	check('a far city is not taken for a small place nearby', (await means('Montreal', 'Barcelona', true)) === 'Montréal CA' && (await means('Montreal', 'Barcelona')) === 'Montréal CA', await means('Montreal', 'Barcelona', true));
	check('a nearby place with the same name wins over a far city', (await means('Kingston', 'Ottawa')) === 'Kingston CA', await means('Kingston', 'Ottawa'));
	check('a small town and the national park beside it are both listed', (await means('Kouchibouguac')) === 'Kouchibouguac CA' && (await means('Kouchibouguac National Park')) === 'Kouchibouguac National Park CA', await means('Kouchibouguac'));
	check('small Canadian places are listed', (await page.evaluate(() => ['Kemptville', 'Heckston'].map((n) => best(n, best('Ottawa'))).map((p) => p && regions.get(p.cc + '.' + p.a)[0]).join())) === 'Ontario,Ontario');
	check('a flight goes to the well-known city', (await means('London', 'Toronto', true)) === 'London GB', await means('London', 'Toronto', true));
	check('a flight to a nearby city does not go to a big one with a similar name', (await means('Puno', 'Cusco', true)) === 'Puno PE', await means('Puno', 'Cusco', true));
	check('a misspelled place nearby is still found', (await means('Valbone', 'Tirana')) === 'Valbonë AL', await means('Valbone', 'Tirana'));
	const modes = await page.evaluate(() => [parse('Lyon by train').mode, parse('Lyon by bus').mode, parse('Lyon by land').mode, MODES[clean({ stops: [{ mode: 'land' }] }).stops[0].mode], clean({ stops: [{ mode: 'train' }] }).stops[0].mode].join());
	const fresh = await page.evaluate(() => {
		const b = best('Ollantaytambo', trip().stops[0]);
		const way = guess(b);
		edit((t) => t.stops.push({ ...toStop(b, null, way), note: '' }));
		return [way, document.querySelector(`#m${trip().stops.length - 1}`)?.selectedOptions[0].text, icon(way), hop(trip(), trip().stops.length - 1).endsWith('km') || hop(trip(), trip().stops.length - 1).endsWith('mi')].join();
	});
	check('a new stop starts with its way of traveling not set', fresh === 'land,Not set,,true', fresh);
	await page.evaluate(() => edit((t) => t.stops.pop()));
	check('bus and train are separate, and old "by land" trips are not set', modes === 'train,bus,land,Not set,train', modes);
	await wait(1200);

	await blankTests();
	await insertTests();
	await embedTests(link);

	await context.setOffline(true);
	await page.reload();
	await ready(page);
	check('it opens offline', (await page.title()) === 'Route map' && (await saved(page)).length === 2);
	check('no errors and no outside requests', !problems.length, problems);
} finally {
	await browser.close();
	server.close();
}
console.log(failed ? `${failed} failed` : 'All passed');
process.exit(failed ? 1 : 0);

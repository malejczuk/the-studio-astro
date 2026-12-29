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

async function embedTests(link) {
	const { context, page } = await phone();
	await page.goto(home);
	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	await press(page, 'share');
	await wait(600);
	await press(page, 'slink');
	await wait(300);
	const plain = await page.evaluate(() => navigator.clipboard.readText());
	const packed = await page.evaluate(() => pack(trip(), false));
	check('the share link has the same form as before', plain === home + '#t=' + packed, plain);
	const copyCode = async () => {
		await press(page, 'sembed');
		await wait(300);
		return page.evaluate(() => navigator.clipboard.readText());
	};
	const code = await copyCode();
	const src = code.match(/src="([^"]*)"/)?.[1] || '';
	check('the embed code is the share link with ?embed', src === plain.replace('#t=', '?embed#t='), src);
	check('the frame has a title, loads lazily and is full width', /title="Route map: Sample trip"/.test(code) && /loading="lazy"/.test(code) && /width:100%/.test(code), code);
	const notes = (url) => page.evaluate(async (u) => JSON.stringify(await unpack(u.split('#t=')[1])).includes('private note'), url);
	check('the embed code leaves notes out', !(await notes(src)));
	await page.evaluate(() => document.getElementById('snote').click());
	await wait(600);
	check('unless they are asked for', await notes((await copyCode()).match(/src="([^"]*)"/)[1]));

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
	check('an embed shows only its buttons and the link', seen.join() === 'play,fit,zi,zo,full', seen);
	check('it keeps to the defaults, not the visitor’s settings', (await f.evaluate(() => unit + look)) === 'kmsat');
	check('the whole route is in the frame', await inFrame(f));
	const size = await f.evaluate(() => [cw, innerWidth, ch, innerHeight]);
	check('the map fills the frame', size[0] === size[1] && size[2] === size[3], size);
	check('nothing is wider than a 390 px screen', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	const full = await f.evaluate(() => [document.getElementById('full').href, document.getElementById('full').target]);
	check('“Open full map” opens the share link in a new tab', full[0] === src.replace('?embed', '') && full[1] === '_blank', full);
	await page.screenshot({ path: path.join(out, 'embed-phone.png') });

	await f.evaluate(() => select(1));
	await wait(2500);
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
	await press(f, 'play');
	await wait(1200);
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
	await wait(1500);
	const nights = async () => (await saved(page))[0].stops.map((s) => s.days);
	check('new stops start with blank nights', JSON.stringify(await nights()) === '[null,null,2,null]', await nights());
	check('the nights box is empty on a new stop', (await page.inputValue('#cd')) === '');

	const dated = () => page.evaluate(() => trip().stops.map((_, i) => stay(trip(), i)));
	await page.evaluate(() => {
		const x = document.getElementById('start');
		x.value = '2027-03-10';
		x.dispatchEvent(new Event('change'));
	});
	check('dates stop at the first blank stop', JSON.stringify(await dated()) === '["Mar 10","","",""]', await dated());
	check('the trip has no end date yet', (await page.textContent('#when')) === 'From Mar 10, 2027', await page.textContent('#when'));

	const open = async (i, id, v) => {
		await page.evaluate((i) => (select(i), document.querySelector('#tab [value=plan]').click()), i);
		await page.fill('#' + id, v);
		await page.evaluate((id) => document.getElementById(id)?.dispatchEvent(new Event('change')), id);
	};
	await open(2, 'da', '2027-03-20');
	check('a date after two blank stops asks for the first', (await page.textContent('#msg')).includes('Lima') && (await page.inputValue('#da')) === '', await page.textContent('#msg'));
	await open(1, 'da', '2027-03-14');
	await wait(900);
	check('an arrival date sets the nights before it only', JSON.stringify(await nights()) === '[4,null,2,null]', await nights());

	await page.evaluate(() => document.querySelector('#view [value=days]').click());
	const rows = await page.evaluate(() => dayRows(trip()).map((d) => [d.num, trip().stops[d.i].n]));
	check('every stop is in the day by day list', JSON.stringify(rows) === '[[1,"Lima"],[2,"Lima"],[3,"Lima"],[4,"Lima"],[5,"Cusco"],[null,"Puno"],[null,"Puno"],[null,"La Paz"]]', rows);
	await page.locator('#days').scrollIntoViewIfNeeded();
	await page.screenshot({ path: path.join(out, 'blank-days.png'), fullPage: true });
	check('nothing is wider than the screen with blank nights', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await page.evaluate(() => document.querySelector('#view [value=route]').click());

	await open(1, 'cd', '3');
	await wait(900);
	check('setting the nights fills in the dates', JSON.stringify(await dated()) === '["Mar 10–14","Mar 14–17","Mar 17–19","Mar 19"]', await dated());
	await open(1, 'cd', '');
	await open(0, 'cd', '0');
	await wait(900);
	check('nights can be cleared, and 0 stays 0', JSON.stringify(await nights()) === '[0,null,2,null]', await nights());
	await page.screenshot({ path: path.join(out, 'blank-card.png') });

	const copy = await page.evaluate(async () => (await unpack(await pack(trip()))).stops.map((s) => s.days));
	check('blank nights survive sharing', JSON.stringify(copy) === '[0,null,2,null]', copy);
	await page.reload();
	await ready(page);
	check('blank nights survive a reload', JSON.stringify(await page.evaluate(() => trip().stops.map((s) => s.days))) === '[0,null,2,null]');
	await page.evaluate(() => document.getElementById('stops').scrollIntoView());
	await page.screenshot({ path: path.join(out, 'blank-route.png') });
	await context.close();
}
const ready = async (page) => {
	await until(() => page.evaluate(() => !document.getElementById('share').hidden));
	await wait(2500);
};

try {
	const { context, page } = await phone();
	await page.goto(home);
	await ready(page);
	check('the example can be shared', await page.isVisible('#share'));

	await page.evaluate((t) => (localStorage['route-map-trips'] = JSON.stringify({ a: t })), sample);
	await page.reload();
	await ready(page);
	const totals = (await page.textContent('#stats')) + (await page.textContent('#lands'));
	check('home is left out of the totals', totals.includes('11') && !totals.includes('Spain'), totals);

	await page.evaluate(() => document.querySelector('#view [value=days]').click());
	check('one row per date', (await page.locator('#days .day').count()) === 12, await page.locator('#days .day').count());
	await page.locator('#days textarea').nth(1).fill('Tram 28, día ñ 日本\nLunch');
	await wait(1200);
	check('a day plan is saved', (await saved(page))[0].stops[1].plan?.[1]?.includes('日本'), await saved(page));
	check('nothing is wider than the screen', (await page.evaluate(() => document.documentElement.scrollWidth)) === 390);
	await page.screenshot({ path: path.join(out, 'days.png') });

	await press(page, 'share');
	await wait(600);
	await press(page, 'scopy');
	await wait(300);
	const text = await page.evaluate(() => navigator.clipboard.readText());
	check('the text list has the plan', text.includes('Tram 28') && text.includes('Lisbon to Évora'), text);
	await press(page, 'slink');
	await wait(300);
	const link = await page.evaluate(() => navigator.clipboard.readText());
	check('the share link opens this page', link.startsWith(home + '#t='), link);
	await page.evaluate(() => document.getElementById('sdlg').close());

	const friend = (await phone()).page;
	await friend.goto(link);
	await ready(friend);
	const seen = await friend.evaluate(() => ({ text: document.body.textContent, edit: document.querySelectorAll('#days textarea').length, plan: document.querySelector('#days p')?.textContent }));
	check('a friend sees the plan and cannot edit it', seen.plan?.includes('日本') && seen.edit === 0, seen.plan);
	check('notes are left out unless asked for', !seen.text.includes('private note'));
	check('looking saves nothing', (await saved(friend)).length === 0);
	await press(friend, 'keepit');
	await wait(1200);
	check('a friend can save a copy', (await saved(friend)).length === 1 && !(await friend.evaluate(() => location.hash)));

	const broken = (await phone()).page;
	await broken.goto(link.slice(0, home.length + 40));
	await wait(2500);
	check('a cut-off link says so', (await broken.textContent('#msg')).includes('incomplete'), await broken.textContent('#msg'));

	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	const order = () => page.evaluate(() => [...document.querySelectorAll('#stops .nm b')].map((x) => x.textContent).join(' > '));
	check('stops are listed in order', (await order()) === sample.stops.map((s) => s.n).join(' > '), await order());
	await page.evaluate(() => document.querySelector('#stops [data-s="1"] .nm').click());
	await wait(2500);
	check('tapping a stop opens its card', (await page.textContent('#card h2'))?.includes('Lisbon'));
	await press(page, 'nx');
	await wait(2000);
	check('next goes to the next stop', (await page.textContent('#card h2'))?.includes('Évora'));
	await press(page, 'fit');
	await wait(1500);

	const image = page.waitForEvent('download', { timeout: 90000 });
	await press(page, 'png');
	const png = path.join(out, 'route.png');
	await (await image).saveAs(png);
	check('the image is saved', fs.statSync(png).size > 100000, fs.statSync(png).size);

	await press(page, 'video');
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
	await wait(1200);

	await blankTests();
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

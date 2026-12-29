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
const server = http
	.createServer((req, res) => {
		let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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
	const seen = await friend.evaluate(() => ({ text: document.body.textContent, edit: document.querySelectorAll('#days textarea').length, plan: document.getElementById('days').textContent }));
	check('a friend sees the plan and cannot edit it', seen.plan.includes('日本') && seen.plan.includes('Old free text') && seen.edit === 0, seen.plan);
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
	await press(page, 'todo');
	await wait(1000);
	check('a card opens the things to do there', await page.locator('#days [data-c="2"]').isVisible());
	await page.screenshot({ path: path.join(out, 'todo.png') });
	await page.evaluate(() => document.querySelector('#view [value=route]').click());
	await press(page, 'fit');
	await wait(1500);

	const image = page.waitForEvent('download', { timeout: 90000 });
	await press(page, 'png');
	const png = path.join(out, 'route.png');
	await (await image).saveAs(png);
	check('the image is saved', fs.statSync(png).size > 100000, fs.statSync(png).size);

	await press(page, 'share');
	const shared = page.waitForEvent('download', { timeout: 90000 });
	await press(page, 'spng');
	check('the share box exports an image', (await shared).suggestedFilename().endsWith('.png'));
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

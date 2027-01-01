// Camera moves, the sliding phone sheet and the close-up of one place.

// Camera
$('grab').hidden = false;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches,
	phone = () => matchMedia('(max-width:640px)').matches;
const box = (P) => {
	const [a, b] = d3.extent(P, (p) => p[0]),
		[c, d] = d3.extent(P, (p) => p[1]);
	return [
		[a, c],
		[b, d],
	];
};
const allPts = () => [...G.at, ...G.legs.flatMap((l) => l.pts)],
	corePts = () => {
		const t = trip(),
			P = [
				...G.at.filter((_, i) => !isHome(t, i)),
				...G.legs.filter((_, i) => counted(t, i + 1)).flatMap((l) => l.pts),
			];
		return P.length ? P : allPts();
	};
function whole(m, pad, P = corePts(), max = 7.5) {
	if (!P.length) return { center: [15, 25], zoom: 1.3, pitch: 0, bearing: 0 };
	const b = box(P);
	if (b[1][0] - b[0][0] > 150)
		return {
			center: [(b[0][0] + b[1][0]) / 2, Math.max(-35, Math.min(35, (b[0][1] + b[1][1]) / 2))],
			zoom: Math.max(
				0.5,
				Math.log2((Math.min(m.getContainer().clientWidth, m.getContainer().clientHeight) / 512) * 2.6),
			),
			pitch: 0,
			bearing: 0,
		};
	m.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
	// A very small frame can have less room than the padding asks for
	const c =
		m.cameraForBounds(b, { padding: pad, maxZoom: max, bearing: 0 }) ||
		m.cameraForBounds(b, { maxZoom: max, bearing: 0 });
	return { center: [c.center.lng, c.center.lat], zoom: c.zoom, pitch: 0, bearing: 0 };
}
const PAD = () =>
	EMBED // no panel to leave room for, only the buttons on top and the link underneath
		? { top: 76, right: 40, bottom: 52, left: 40 }
		: phone()
		? { top: 112, right: 46, bottom: Math.min(sheetH, ch * 0.55) + 30, left: 46 }
		: { top: 84, right: 84, bottom: 46, left: 70 };
const go = (c, ms = 900) => {
	if (!M) return;
	calm() || !ms ? M.jumpTo(c) : M.easeTo({ ...c, duration: ms });
};
// On a phone the trip panel is a sheet: pull it up to fill the screen, or down until only the map is left
const PEEK = 34;
let sheet_ = 'half',
	sheetH = 0,
	fitted = true,
	before = null;
const snapH = (k) => {
	const H = innerHeight;
	return k === 'full' ? H : k === 'half' ? Math.round(H * 0.46) : PEEK;
};
function setSheet(k, quiet) {
	sheet_ = k;
	const on = phone() && !EMBED;
	sheetH = on ? snapH(k) : 0;
	document.body.style.setProperty('--sh', sheetH + 'px');
	document.body.dataset.sheet = on ? k : '';
	$('grab').setAttribute(
		'aria-label',
		k === 'down'
			? 'Show the trip panel'
			: k === 'half'
				? 'Fill the screen with the trip panel'
				: 'Show the map',
	);
	if (on && !quiet && fitted && S.close < 0 && !show && k !== 'full') fit(350);
}
{
	const g = $('grab');
	let y0 = 0,
		h0 = 0,
		t0 = 0,
		on = false,
		moved = false;
	g.addEventListener('pointerdown', (e) => {
		if (!phone()) return;
		on = true;
		moved = false;
		y0 = e.clientY;
		h0 = $('side').offsetHeight;
		t0 = e.timeStamp;
		g.setPointerCapture(e.pointerId);
		document.body.classList.add('pull');
	});
	g.addEventListener('pointermove', (e) => {
		if (!on) return;
		if (Math.abs(e.clientY - y0) > 4) moved = true;
		document.body.style.setProperty(
			'--sh',
			Math.max(PEEK, Math.min(innerHeight, h0 + y0 - e.clientY)) + 'px',
		);
	});
	const end = (e) => {
		if (!on) return;
		on = false;
		document.body.classList.remove('pull');
		if (!moved) {
			setSheet(sheet_);
			return;
		}
		const h = h0 + y0 - e.clientY,
			v = (y0 - e.clientY) / Math.max(1, e.timeStamp - t0),
			K = ['down', 'half', 'full'];
		let k;
		if (Math.abs(v) > 0.5) {
			const at = K.findIndex((x) => snapH(x) >= h);
			k = v > 0 ? K[at < 0 ? 2 : at] : K[Math.max(0, (at < 0 ? 3 : at) - 1)];
		} else k = K.reduce((a, b) => (Math.abs(snapH(b) - h) < Math.abs(snapH(a) - h) ? b : a));
		before = null;
		setSheet(k);
	};
	g.addEventListener('pointerup', end);
	g.addEventListener('pointercancel', end);
	g.addEventListener('click', () => {
		if (moved) {
			moved = false;
			return;
		}
		before = null;
		setSheet(sheet_ === 'down' ? 'half' : sheet_ === 'half' ? 'full' : 'half');
	});
}
const tuck = () => {
		if (phone() && !EMBED && sheet_ !== 'down') {
			before = sheet_ === 'full' ? 'half' : sheet_;
			setSheet('down', true);
		}
	},
	untuck = () => {
		if (phone() && before) {
			setSheet(before, true);
			before = null;
		}
	};
$('wide').onclick = () => {
	const w = document.body.classList.toggle('wide');
	$('wide').textContent = w ? 'Show list' : 'Hide list';
};
addEventListener('resize', () => setSheet(sheet_, true));
const near1 = () => $('map').classList.toggle('near', S.close >= 0);
const fit = (ms) => {
	if (!M) return;
	if (S.close >= 0) {
		S.close = -1;
		S.day = -1;
		card();
	}
	near1();
	if (!show) untuck();
	fitted = true;
	M.keyboard.enable();
	go(whole(M, PAD()), ms);
};
const nearTowns = () => (can() ? loadPlaces() : Promise.resolve());
function closeUp(i) {
	S.close = i;
	S.day = -1;
	near1();
	tuck();
	card();
	const P = closePts();
	if (M) {
		M.keyboard.disable();
		const c = whole(
			M,
			phone()
				? {
						top: 64,
						right: 56,
						bottom: Math.min(ch * 0.62, $('card').hidden ? 90 : $('card').offsetHeight + PEEK + 34),
						left: 56,
					}
				: { top: 90, right: cw > 560 ? 380 : 80, bottom: 50, left: 60 },
			P,
			P.length < 2 ? 8.3 : 9.4,
		);
		S.ck = c.zoom;
		calm() ? M.jumpTo(c) : M.flyTo({ ...c, duration: 1500, essential: true });
	}
	getFine();
	card();
	list();
	nearTowns()
		.then(redraw)
		.catch(() => {});
}
// Called by start.js, once every file has loaded: the map can draw at any moment after this
function connectMap() {
	if (!M) return;
	let first = true;
	const size = () => {
		const r = $('gl').getBoundingClientRect();
		if (!r.width) return;
		cw = r.width;
		ch = r.height;
		const d = devicePixelRatio || 1;
		if (cv.width !== Math.round(cw * d) || cv.height !== Math.round(ch * d)) {
			cv.width = Math.round(cw * d);
			cv.height = Math.round(ch * d);
			M.resize();
			redraw();
			setTimeout(redraw, 60);
			// An embed keeps the whole route in view when the page resizes its frame
			if (EMBED && !first && fitted && S.close < 0 && !show) fit(0);
		}
		if (first) {
			first = false;
			fit(0);
		}
	};
	const ro = new ResizeObserver(size);
	ro.observe($('gl'));
	size();
	M.on('render', () => {
		if (!cw) return;
		tint();
		if (show) show();
		else {
			paint(ctx, M, cw, ch, devicePixelRatio || 1, { sel: S.sel, day: S.day });
			place();
		}
	});
	M.on('zoom', (e) => {
		if (M.getZoom() > 5.2) getFine();
		if (e.originalEvent) fitted = false;
		if (!show && S.close >= 0 && e.originalEvent && M.getZoom() < S.ck - 2.3) {
			S.close = -1;
			S.day = -1;
			near1();
			M.keyboard.enable();
			card();
		}
	});
	M.on('movestart', (e) => {
		if (e.originalEvent) fitted = false;
	});
	M.on('error', (e) => console.warn('map', e.error?.message));
	M.on('mousemove', (e) => {
		if (pin === null && !show) M.getCanvas().style.cursor = hit(e.point) ? 'pointer' : '';
	});
	M.on('click', (e) => {
		if (show) {
			stopFilm();
			return;
		}
		if (pin !== null) {
			dropPin(e.lngLat.lng, e.lngLat.lat);
			return;
		}
		const d = hit(e.point);
		if (d?.base) {
			S.sel = d.i;
			S.day = d.j;
			card();
			list();
			redraw();
		} else if (d) select(d.ids.includes(S.sel) ? S.sel : d.ids[0]);
		else select(-1);
	});
	M.getCanvas().setAttribute('aria-label', 'Map of the route. Every stop is also in the list.');
}
new MutationObserver(() => restyle()).observe(document.documentElement, {
	attributes: true,
	attributeFilter: ['data-theme'],
});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => restyle());
document.fonts?.ready.then(redraw);
const hit = (q) => {
	let b = null,
		bd = 1e9;
	const go = (d, r) => {
		const s = M.project(d.p),
			x = Math.hypot(s.x - q.x, s.y - q.y) - r;
		if (x < 11 && x < bd) {
			bd = x;
			b = d;
		}
	};
	for (const d of dayDots()) go(d, 7);
	for (const d of G.dots) go(d, rad(d.days));
	return b;
};
let pin = null;
function select(i) {
	S.sel = i;
	S.day = -1;
	if (i >= 0 && M && (S.close < 0 || !same(S.close)?.ids.includes(i))) closeUp(i);
	else {
		if (i >= 0) S.close = i;
		card();
		list();
		redraw();
	}
	if (i >= 0) {
		const x = document.querySelector('.stop.on'),
			b = x?.getBoundingClientRect(),
			p = $('side').getBoundingClientRect();
		if (b && (b.top < p.top || b.bottom > p.bottom)) x.scrollIntoView({ block: 'nearest' });
		// The itinerary follows along, unless part of this stop is already in view
		const y = document.querySelector(`#days [data-c="${i}"]`),
			a = y?.getBoundingClientRect();
		if (a?.height && (a.bottom < p.top + 100 || a.top > p.bottom - 40)) y.scrollIntoView({ block: 'start' });
	}
}

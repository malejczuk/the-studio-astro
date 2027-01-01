// The base map: satellite tiles, borders, colors and provinces.

// Base map: satellite pictures packed with the page, borders on top
let countries = new Map(),
	labels = [],
	geo = null,
	fineAsked = false;
const sheets = new Map();
const sheet = (u) => {
	if (sheets.has(u)) {
		const v = sheets.get(u);
		sheets.delete(u);
		sheets.set(u, v);
		return v;
	}
	const p = fetch(u)
		.then((r) => {
			if (!r.ok) throw Error(u);
			return r.blob();
		})
		.then((b) => createImageBitmap(b));
	sheets.set(u, p);
	p.catch(() => sheets.delete(u));
	for (const k of sheets.keys()) {
		if (sheets.size <= 7) break;
		if (k === 'sat/base.webp' || k === u) continue;
		sheets.delete(k);
	}
	return p;
};
// Each sheet carries 4 extra pixels around its edge, so neighboring tiles blend without a visible line
async function satTile({ url }) {
	const [z, x, y] = url.replace('sat://', '').split('/').map(Number);
	let im, s, X, Y, o;
	if (z <= 3) {
		im = await sheet('sat/base.webp');
		s = 4096 >> z;
		X = x * s;
		Y = y * s;
		o = Math.min(1024, Math.max(512, s));
	} else {
		const k = z - 3;
		im = await sheet(`sat/${x >> k}-${y >> k}.webp`);
		s = 3072 >> k;
		X = (x & ((1 << k) - 1)) * s + 4;
		Y = (y & ((1 << k) - 1)) * s + 4;
		o = 1024;
	}
	const c = document.createElement('canvas');
	c.width = c.height = o;
	const g = c.getContext('2d', { alpha: false }),
		f = o / s,
		p = z <= 3 ? 0 : 3;
	g.imageSmoothingQuality = 'high';
	g.drawImage(im, X - p, Y - p, s + 2 * p, s + 2 * p, -p * f, -p * f, o + 2 * p * f, o + 2 * p * f);
	return { data: await createImageBitmap(c) };
}
const cut = (a, b) => Math.abs(Math.abs(a[0]) - 180) < 0.1 && Math.abs(Math.abs(b[0]) - 180) < 0.1;
const mesh = (m) => {
	const o = [];
	for (const l of m.coordinates) {
		let c = [l[0]];
		for (let i = 1; i < l.length; i++) {
			if (cut(l[i], l[i - 1]) || Math.abs(l[i][0] - l[i - 1][0]) > 180) {
				if (c.length > 1) o.push(c);
				c = [];
			}
			c.push(l[i]);
		}
		if (c.length > 1) o.push(c);
	}
	return { type: 'MultiLineString', coordinates: o };
};
function build(topo) {
	const o = topo.objects.countries,
		f = topojson.feature(topo, o);
	labels = [];
	for (const g of f.features) {
		g.properties = {
			iso: String(g.id ?? '').padStart(3, '0'),
			name: g.properties.name === 'Macedonia' ? 'North Macedonia' : g.properties.name,
		};
		if (!g.geometry || g.properties.name === 'Antarctica') continue;
		const fix = (P) =>
			P.map((R) => {
				let q = null;
				return R.map((c) => [(q = q === null ? c[0] : near(c[0], q)), c[1]]);
			});
		g.geometry =
			g.geometry.type === 'Polygon'
				? { type: 'Polygon', coordinates: fix(g.geometry.coordinates) }
				: { type: 'MultiPolygon', coordinates: g.geometry.coordinates.map(fix) };
		let best = null,
			ba = 0;
		for (const P of g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates) {
			const a = Math.abs(d3.polygonArea(P[0]));
			if (a > ba) {
				ba = a;
				best = P[0];
			}
		}
		if (best) {
			const e = d3.extent(best, (c) => c[0]);
			labels.push({ n: g.properties.name, p: d3.polygonCentroid(best), w: e[1] - e[0], a: ba });
		}
	}
	labels.sort((a, b) => b.a - a.a);
	return {
		land: f,
		inner: mesh(topojson.mesh(topo, o, (a, b) => a !== b)),
		coast: mesh(topojson.mesh(topo, o, (a, b) => a === b)),
	};
}
const L = {
	sea: '#bfe3ee',
	land: '#fbfbf2',
	seen: '#ffe39a',
	coast: '#5b9db4',
	border: '#b9b49a',
	ink: '#13242e',
	mut: '#6d6c5c',
	red: '#d3202c',
	provOn: '#ffd873',
	provOff: '#d3d6d2',
	provLine: '#fff',
	edge: '#fff',
	halo: '#fffffff0',
	later: '#7f8c93',
};
const D = {
	sea: '#0d1c24',
	land: '#22373f',
	seen: '#4d5033',
	coast: '#4c7485',
	border: '#4b626b',
	ink: '#f3f6f0',
	mut: '#92a6ab',
	red: '#ff5a55',
	provOn: '#6f6a35',
	provOff: '#2c3539',
	provLine: '#0d1c24',
	edge: '#0d1c24',
	halo: '#0d1c24ee',
	later: '#93a3aa',
};
const V = {
	sea: '#0a2340',
	land: '#3d4a2c',
	seen: '#ffffff',
	coast: '#cfe6f2',
	border: '#e6ebe0',
	ink: '#ffffff',
	mut: '#e4ebe6',
	red: '#ff3a30',
	provOn: '#ffe08a',
	provOff: '#4a5055',
	provLine: '#ffffff',
	edge: '#ffffff',
	halo: '#08131dd0',
	later: '#d5dde0',
};
const dark = () => {
	const t = document.documentElement.dataset.theme;
	return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const pref = (k, d) => {
		// An embed takes its look from its own address, never from the visitor's settings
		if (EMBED) return ['prov', 'sized'].includes(k) && new URLSearchParams(location.search).get(k) === 'off' ? 'off' : d;
		try {
			return localStorage.getItem('route-map-' + k) || d;
		} catch {
			return d;
		}
	},
	keep = (k, v) => {
		if (EMBED) return;
		try {
			localStorage.setItem('route-map-' + k, v);
		} catch {}
	};
let look = pref('look', 'sat'),
	// Off unless someone turns it on. Embeds made before that have no &sized in their address and keep scaled dots
	sized = pref('sized', EMBED ? 'on' : 'off') === 'on';
const pal = () => (look === 'sat' ? V : dark() ? D : L);
const none = { type: 'FeatureCollection', features: [] };
function style() {
	const C = pal(),
		sat = look === 'sat',
		g = (d, o = {}) => ({ type: 'geojson', data: d, ...o }),
		seen = ['in', ['get', 'iso'], ['literal', seenIso()]];
	return {
		version: 8,
		projection: { type: 'globe' },
		sky: {
			'sky-color': '#0a1626',
			'horizon-color': '#7db7e8',
			'fog-color': '#9cc7ea',
			'sky-horizon-blend': 0.6,
			'horizon-fog-blend': 0.6,
			'fog-ground-blend': 0.95,
			'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 5, 0.7, 7, 0],
		},
		sources: {
			sat: { type: 'raster', tiles: ['sat://{z}/{x}/{y}'], tileSize: 512, maxzoom: 6 },
			low: { type: 'raster', tiles: ['sat://{z}/{x}/{y}'], tileSize: 512, maxzoom: 2 },
			land: g(geo?.land || none, { tolerance: 0.2 }),
			inner: g(geo?.inner || none, { tolerance: 0.2 }),
			coast: g(geo?.coast || none, { tolerance: 0.2 }),
			rivers: g(riv || none),
			prov: g(provData(), { tolerance: 0.2 }),
		},
		layers: [
			{ id: 'bg', type: 'background', paint: { 'background-color': C.sea } },
			{
				id: 'low',
				type: 'raster',
				source: 'low',
				layout: { visibility: sat ? 'visible' : 'none' },
				paint: { 'raster-fade-duration': 0 },
			},
			{
				id: 'sat',
				type: 'raster',
				source: 'sat',
				layout: { visibility: sat ? 'visible' : 'none' },
				paint: { 'raster-fade-duration': 0 },
			},
			{
				id: 'land',
				type: 'fill',
				source: 'land',
				layout: { visibility: sat ? 'none' : 'visible' },
				paint: { 'fill-color': C.land, 'fill-antialias': false },
			},
			{
				id: 'seen',
				type: 'fill',
				source: 'land',
				filter: seen,
				paint: { 'fill-color': C.seen, 'fill-opacity': sat ? 0.13 : 1, 'fill-antialias': false },
			},
			{
				id: 'provfill',
				type: 'fill',
				source: 'prov',
				paint: {
					'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], C.provOn, C.provOff],
					'fill-opacity': sat ? ['case', ['boolean', ['feature-state', 'on'], false], 0.2, 0.66] : 1,
					'fill-antialias': false,
				},
			},
			{
				id: 'provline',
				type: 'line',
				source: 'prov',
				paint: {
					'line-color': C.provLine,
					'line-opacity': sat ? 0.6 : 1,
					'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.4, 8, 1.3],
				},
			},
			{
				id: 'rivers',
				type: 'line',
				source: 'rivers',
				minzoom: 4.5,
				paint: {
					'line-color': sat ? '#5f9cc4' : C.coast,
					'line-opacity': ['interpolate', ['linear'], ['zoom'], 4.5, 0, 6.5, 0.75],
					'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 9, 2],
				},
			},
			{
				id: 'inner',
				type: 'line',
				source: 'inner',
				paint: {
					'line-color': C.border,
					'line-opacity': sat ? 0.55 : 1,
					'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 7, 1.3],
				},
			},
			{
				id: 'coast',
				type: 'line',
				source: 'coast',
				paint: {
					'line-color': C.coast,
					'line-opacity': sat ? ['interpolate', ['linear'], ['zoom'], 3, 0.15, 7, 0.6] : 1,
					'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.4, 7, 1.2],
				},
			},
			{
				id: 'seenline',
				type: 'line',
				source: 'land',
				filter: seen,
				paint: { 'line-color': C.edge, 'line-opacity': sat ? 0.85 : 0, 'line-width': 1.2 },
			},
		],
	};
}
let riv = null,
	provs = null,
	showProv = pref('prov', 'on') === 'on';
const provOf = (s) => {
	const l = provs?.get(s.cc);
	if (!l) return null;
	return l.find((f) => f.properties.n === s.r) || l.find((f) => d3.geoContains(f, [s.lon, s.lat])) || null;
};
const provData = () => ({
	type: 'FeatureCollection',
	features: showProv && provs ? lands(trip()).flatMap((l) => provs.get(l.cc) || []) : [],
});
// Light up the provinces slept in; during a replay, only those reached so far
function applyProv(m, reach) {
	const src = m?.getSource('prov');
	if (!src) return;
	const t = trip(),
		ds = dates(t),
		now = new Date(),
		k =
			lands(t)
				.map((l) => l.cc)
				.join() +
			showProv +
			!!provs,
		on =
			showProv && provs
				? [
						...new Set(
							t.stops
								.filter(
									(s, i) =>
										(s.days !== 0 || !timed(t)) &&
										!isHome(t, i) &&
										(reach !== undefined ? i <= reach : !ds || ds[i][0] <= now),
								)
								.map((s) => provOf(s)?.id)
								.filter((x) => x !== undefined),
						),
					]
				: [],
		q = k + '|' + on.join();
	if (m._pd !== k) {
		m._pd = k;
		src.setData(provData());
	}
	if (m._ps !== q) {
		m._ps = q;
		m.removeFeatureState({ source: 'prov' });
		for (const id of on) m.setFeatureState({ source: 'prov', id }, { on: true });
	}
}
const seenIso = () => [
	...new Set(
		core(trip())
			.map((s) => countries.get(s.cc)?.[1])
			.filter(Boolean),
	),
];

const cv = $('c'),
	ctx = cv.getContext('2d');
let M = null,
	cw = 0,
	ch = 0,
	show = null,
	seenKey = '';
maplibregl.addProtocol('sat', satTile);
const makeMap = (el, o) =>
	new maplibregl.Map({
		container: el,
		style: style(),
		attributionControl: false,
		maxPitch: 65,
		minZoom: 0.4,
		maxZoom: 14,
		fadeDuration: 0,
		renderWorldCopies: false,
		...o,
	});
try {
	// In an embed, one finger or the plain scroll wheel moves the page around it, not the map
	M = makeMap($('gl'), { center: [15, 25], zoom: 1.3, dragRotate: true, cooperativeGestures: EMBED });
} catch (e) {
	$('load').textContent = 'This browser can’t draw the 3D map. Try a recent Chrome, Safari, Edge or Firefox.';
}
const redraw = () => M?.triggerRepaint();
const restyle = () => {
	if (!M) return;
	M._pd = M._ps = '';
	M.setStyle(style(), { diff: true });
	redraw();
};
const feed = (m) => {
	for (const k of ['land', 'inner', 'coast']) m.getSource(k)?.setData(geo[k]);
	if (riv) m.getSource('rivers')?.setData(riv);
	m._pd = '';
};
function tint() {
	applyProv(M, show ? S.fi : undefined);
	const k = seenIso().join();
	if (k === seenKey || !M?.isStyleLoaded?.()) return;
	seenKey = k;
	for (const l of ['seen', 'seenline'])
		if (M.getLayer(l)) M.setFilter(l, ['in', ['get', 'iso'], ['literal', seenIso()]]);
}
function getFine() {
	if (fineAsked) return;
	fineAsked = true;
	Promise.all([d3.json('world-10m.json'), d3.json('rivers.json')])
		.then(([t, r]) => {
			geo = build(t);
			riv = {
				type: 'FeatureCollection',
				features: r.map((x) => ({
					type: 'Feature',
					properties: {},
					geometry: { type: 'LineString', coordinates: x[1] },
				})),
			};
			if (M) feed(M);
			redraw();
		})
		.catch(() => {
			fineAsked = false;
		});
}

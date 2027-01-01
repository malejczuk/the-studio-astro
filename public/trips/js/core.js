// Shared helpers, the example trip, app state, dates and trip totals.

const $ = (i) => document.getElementById(i),
	esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const num = (n) => Math.round(n).toLocaleString('en-US'),
	pl = (n, w) => num(n) + ' ' + w + (n === 1 ? '' : 's');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// "land" is the saved name for not set: it was "By land" at first, and trips and links already out there use it
const MODES = {
	land: 'Not set',
	bus: 'By bus',
	train: 'By train',
	car: 'By car',
	moto: 'By motorcycle',
	foot: 'On foot',
	air: 'By plane',
	sea: 'By boat',
};
const ICON = {
	hike: 'M14 6l-3.750 5 2.850 3.800L11.500 16C9.810 13.750 7 10 7 10l-6 8h22z',
	car: 'M18.920 6.010C18.720 5.420 18.160 5 17.500 5h-11c-.66 0-1.210.42-1.420 1.010L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8zM6.500 16a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm11 0a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zM5 11l1.500-4.500h11L19 11z',
	moto: 'M19.440 9.030L15.410 5H11v2h3.590l2 2H5c-2.800 0-5 2.200-5 5s2.200 5 5 5c2.460 0 4.450-1.690 4.900-4h1.650l2.770-2.770c-.21.54-.32 1.140-.32 1.770 0 2.800 2.200 5 5 5s5-2.200 5-5c0-2.650-1.970-4.770-4.560-4.970zM7.820 15C7.400 16.150 6.280 17 5 17c-1.630 0-3-1.370-3-3s1.370-3 3-3c1.280 0 2.400.85 2.820 2H5v2zM19 17c-1.660 0-3-1.340-3-3s1.340-3 3-3 3 1.340 3 3-1.340 3-3 3z',
	foot: 'M13.500 5.500c1.100 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.800 8.900L7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3C14.800 12 16.800 13 19 13v-2c-1.900 0-3.500-1-4.300-2.400l-1-1.600c-.4-.6-1-1-1.700-1-.3 0-.5.1-.8.1L6 8.300V13h2V9.600z',
	bus: 'M4 16V6c0-3 3-3.5 8-3.5S20 3 20 6v10c0 .9-.4 1.6-1 2.200V20a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1.800C4.400 17.600 4 16.900 4 16zm3.500 1a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm9 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM6 11h12V6H6z',
	train: 'M12 2C8 2 4 2.500 4 6v9.500C4 17.430 5.570 19 7.500 19L6 20.500v.5h2.230l2-2H14l2 2h2v-.5L16.500 19c1.930 0 3.500-1.570 3.500-3.500V6c0-3.500-3.580-4-8-4zM7.500 17a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3zm3.500-7H6V6h5zm2 0V6h5v4zm3.500 7a1.500 1.500 0 1 1 0-3 1.500 1.500 0 0 1 0 3z',
	air: 'M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z',
	sea: 'M4 15l-1.500-4L6 10V5h4V2h4v3h4v5l3.500 1L20 15c-1 0-2-.6-2.700-1.300C15.800 15 13.700 15 12 13.700 10.300 15 8.200 15 6.700 13.700 6 14.400 5 15 4 15zM8 7v2.400L12 8l4 1.400V7zM2 17c1.700 0 3-.5 4.700-1.600 1.700 1.300 3.600 1.300 5.300 0 1.700 1.300 3.600 1.300 5.300 0C19 16.500 20.300 17 22 17v2c-1.700 0-3.200-.4-4.700-1.200-1.700.9-3.600.9-5.300 0-1.700.9-3.600.9-5.300 0C5.200 18.600 3.700 19 2 19z',
};
// Empty when the way of traveling isn't set
const icon = (m) => (ICON[m] ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[m]}"/></svg>` : '');
const DASH = { land: '', bus: '', train: '', car: '', moto: '', foot: '4 4', air: '7 5', sea: '0.1 6' },
	WID = { land: 4, bus: 4, train: 4, car: 4, moto: 4, foot: 4, air: 2.5, sea: 4 },
	BUTT = { air: 1, foot: 1 };
const line = (m, v) =>
	v
		? `<svg class="ln" viewBox="0 0 4 44" aria-hidden="true"><path d="M2 2V42" stroke="var(--red)" stroke-width="${WID[m]}" stroke-dasharray="${DASH[m]}" stroke-linecap="${BUTT[m] ? 'butt' : 'round'}"/></svg>`
		: `<svg viewBox="0 0 46 10" aria-hidden="true"><path d="M3 5H43" stroke="var(--red)" stroke-width="${WID[m]}" stroke-dasharray="${DASH[m]}" stroke-linecap="${BUTT[m] ? 'butt' : 'round'}"/></svg>`;

// ?embed shows one shared route inside another page: read-only, and nothing is read from or saved on the device
const EMBED = new URLSearchParams(location.search).has('embed');
document.body.classList.toggle('embed', EMBED);

// Example shown only when someone asks for it. The planner itself opens blank
// The route matches the Albania page's map, plus the flights. No start date: exact dates stay private
const EX = {
	name: 'Summer Vacation 2026',
	start: '',
	stops: [
		{ n: 'Barcelona', r: 'Catalonia', cc: 'ES', c: 'Spain', lat: 41.3888, lon: 2.159, pop: 1620343, ele: 15, days: 0, mode: 'land', note: '', home: true },
		{ n: 'Tirana', r: 'Tirana', cc: 'AL', c: 'Albania', lat: 41.3275, lon: 19.8189, pop: 418495, ele: 113, days: 1, mode: 'air', note: '' },
		{ n: 'Ksamil', r: 'Vlorë County', cc: 'AL', c: 'Albania', lat: 39.7689, lon: 19.9997, pop: 2994, ele: 16, days: 3, mode: 'car', via: [{ n: 'Durrës', r: 'Durrës County', cc: 'AL', c: 'Albania', lat: 41.3235, lon: 19.4547, pop: 122034, ele: 0, quiet: true }], note: '' },
		{ n: 'Dhërmi', r: 'Vlorë County', cc: 'AL', c: 'Albania', lat: 40.1514, lon: 19.6389, pop: 1800, ele: 185, days: 5, mode: 'car', note: '' },
		{ n: 'Berat', r: 'Berat County', cc: 'AL', c: 'Albania', lat: 40.7058, lon: 19.9522, pop: 46866, ele: 66, days: 2, mode: 'car', note: '' },
		{ n: 'Tirana', r: 'Tirana', cc: 'AL', c: 'Albania', lat: 41.3275, lon: 19.8189, pop: 418495, ele: 113, days: 1, mode: 'car', via: [{ n: 'Durrës', r: 'Durrës County', cc: 'AL', c: 'Albania', lat: 41.3235, lon: 19.4547, pop: 122034, ele: 0, quiet: true }], note: '' },
		{ n: 'Shkodër', r: 'Shkodër County', cc: 'AL', c: 'Albania', lat: 42.0683, lon: 19.5126, pop: 88245, ele: 12, days: 1, mode: 'bus', note: '' },
		{ n: 'Valbona', r: 'Kukës County', cc: 'AL', c: 'Albania', lat: 42.451, lon: 19.892, ele: 932, est: true, days: 3, mode: 'sea', trips: [{ n: 'Mount Rosni', r: 'Kukës County', cc: 'AL', c: 'Albania', lat: 42.47931, lon: 19.85074, pin: true }], note: '' },
		{ n: 'Theth', r: 'Shkodër County', cc: 'AL', c: 'Albania', lat: 42.395, lon: 19.774, ele: 750, est: true, days: 3, mode: 'foot', note: '' },
		{ n: 'Tirana', r: 'Tirana', cc: 'AL', c: 'Albania', lat: 41.3275, lon: 19.8189, pop: 418495, ele: 113, days: 1, mode: 'bus', via: [{ n: 'Shkodër', r: 'Shkodër County', cc: 'AL', c: 'Albania', lat: 42.0683, lon: 19.5126, pop: 88245, ele: 12 }], note: '' },
		{ n: 'Barcelona', r: 'Catalonia', cc: 'ES', c: 'Spain', lat: 41.3888, lon: 2.159, pop: 1620343, ele: 15, days: 0, mode: 'air', note: '', home: true },
	],
};

const S = {
	trips: new Map(),
	cur: null,
	via: -1, // the leg whose search box is open, by the stop it leads to
	ins: false, // that box adds a stop, not a via point
	sel: -1,
	day: -1,
	close: -1,
	ck: 0,
	edit: false,
	ready: false,
	backend: null,
	undo: [],
	redo: [],
};
const fin = (v, d) => (v !== null && v !== '' && Number.isFinite(+v) ? +v : d);
const spot = (s) => ({
	n: String(s?.n ?? ''),
	r: String(s?.r ?? ''),
	cc: String(s?.cc ?? ''),
	c: String(s?.c ?? ''),
	lat: fin(s?.lat, 0),
	lon: fin(s?.lon, 0),
	pop: fin(s?.pop, null),
	ele: fin(s?.ele, null),
	note: String(s?.note ?? ''),
	...(s?.pin ? { pin: true } : {}),
	...(s?.star ? { star: true } : {}),
	...(s?.est ? { est: true } : {}),
});
const DAY = /^\d{4}-\d\d-\d\d$/;
const clean = (t) => ({
	name: String(t?.name ?? ''),
	start: /^\d{4}-\d\d-\d\d$/.test(t?.start) ? t.start : '',
	made: fin(t?.made, 0),
	stops: (Array.isArray(t?.stops) ? t.stops : []).map((s) => ({
		...spot(s),
		// null: nights not set yet. 0: passing through. Missing: 1, as in old links
		days: s.days === null ? null : Math.max(0, fin(s.days, 1)),
		mode: MODES[s.mode] ? s.mode : 'land',
		...(s.home ? { home: true } : {}),
		...(Array.isArray(s.plan) && s.plan.some((x) => x)
			? { plan: Array.from(s.plan, (x) => String(x ?? '')) }
			: {}),
		...(Array.isArray(s.todo) && s.todo.some((x) => String(x?.t ?? '').trim())
			? {
					todo: s.todo
						.filter((x) => String(x?.t ?? '').trim())
						.map((x) => ({
							t: String(x.t),
							...(Number.isInteger(x.d) && x.d >= 0 ? { d: x.d } : {}),
						})),
				}
			: {}),
		...(Array.isArray(s.hikes) && s.hikes.length
			? { hikes: s.hikes.map((x) => ({ n: String(x?.n ?? ''), km: Math.max(0, fin(x?.km, 0)) })) }
			: {}),
		...(Array.isArray(s.via) && s.via.length
			? {
					via: s.via
						.map((v) => {
							const { note, ...q } = spot(v);
							// Quiet: it only bends the route, with no dot or name
							return v?.quiet ? { ...q, quiet: true } : q;
						})
						.filter((v, i, a) => !i || v.n !== a[i - 1].n || v.lat !== a[i - 1].lat),
				}
			: {}),
		...(Array.isArray(s.trips) && s.trips.length
			? { trips: s.trips.map((d) => ({ ...spot(d), ...(DAY.test(d?.date) ? { date: d.date } : Number.isInteger(d?.day) && d.day >= 0 ? { day: d.day } : {}) })) }
			: {}),
	})),
});
// An embed never shows the example: until its link opens, it has no stops
const BLANK = { name: '', start: '', stops: [] };
const trip = () => S.trips.get(S.cur) || (EMBED ? BLANK : EX),
	isEx = () => !S.trips.has(S.cur),
	shared = () => S.cur === 'shared' && S.trips.has('shared'),
	can = () => S.edit && S.ready && !isEx() && !shared();

// Dates
const pd = (s) => {
		const [a, b, c] = s.split('-').map(Number);
		return new Date(a, b - 1, c);
	},
	plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmt = (d, y) =>
	d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(y ? { year: 'numeric' } : {}) });
const iso = (d) =>
		[d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'),
	gap = (a, b) =>
		Math.round(
			(Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
				Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
				864e5,
		);
const span = (a, b) =>
	gap(a, b) < 1
		? fmt(a)
		: a.getMonth() === b.getMonth()
			? fmt(a) + '–' + b.getDate()
			: fmt(a) + ' – ' + fmt(b);
// A copy with no dates in it. A day trip's date becomes a count of days since arriving at its stop (0),
// so it keeps its place in the day-by-day plan
function undated(t) {
	const o = JSON.parse(JSON.stringify(t)),
		ds = dates(t);
	o.start = '';
	o.stops.forEach((s, i) => {
		for (const q of s.trips || []) {
			const n = ds && known(t, i) && q.date ? gap(ds[i][0], pd(q.date)) : -1;
			if (q.date) delete q.day;
			delete q.date;
			if (n >= 0 && (blank(t, i) || n <= s.days)) q.day = n;
		}
	});
	return o;
}
function dates(t) {
	if (!t.start) return null;
	let n = 0;
	return t.stops.map((s) => {
		const a = plus(pd(t.start), n);
		n += s.days;
		return [a, plus(pd(t.start), n)];
	});
}
// When you are at a stop: its dates, or "Days 5–10" in a trip without dates. The day you set off is day 0, so a
// day's number is the nights slept so far, and day 10 is the day you leave. Empty when the trip has no nights to count,
// or when an earlier stop's nights aren't set
function stay(t, i) {
	if (!known(t, i)) return '';
	const ds = dates(t);
	if (ds) return span(...ds[i]);
	if (!d3.sum(t.stops, (s) => s.days)) return '';
	const a = dayNo(t, i),
		n = t.stops[i].days;
	return n < 1 ? 'Day ' + a : `Days ${a}–${a + n}`;
}
const dayNo = (t, i) => d3.sum(t.stops.slice(0, i), (s) => s.days),
	// A day trip's date, or its day number once dates are hidden
	tripDay = (t, i, q, y) =>
		q.date ? fmt(pd(q.date), y) : q.day === undefined || !known(t, i) ? '' : 'Day ' + (dayNo(t, i) + q.day);

// A first or last stop can be left out of the totals: home, usually
const isHome = (t, i) => !!t.stops[i]?.home && (i === 0 || i === t.stops.length - 1),
	counted = (t, i) => !isHome(t, i) && !isHome(t, i - 1),
	core = (t) => t.stops.filter((s, i) => !isHome(t, i));
// With no nights on any stop, the length of the stays is unknown: nights and days are left out, not shown as 0
const timed = (t) => t.stops.some((s) => s.days > 0);
// No nights on the way is passing through. Where a trip starts or ends isn't on the way
const passing = (t, i) => timed(t) && t.stops[i].days === 0 && i > 0 && i < t.stops.length - 1;
// A stop whose nights aren't set yet. Every date and day number after it is unknown, so known(t, i) asks
// whether the arrival at stop i can be worked out
const blank = (t, i) => t.stops[i].days === null && !isHome(t, i),
	known = (t, i) => !t.stops.slice(0, i).some((s, k) => blank(t, k));
// What a stop card says about when you are there, as [label, value, "of" total]: dates, or "Days 0–1 of 5", or
// "Stop 1 of 4" when neither can be worked out. A blank stop anywhere leaves the days without a total, and home
// isn't one of the stops
function standing(t, i) {
	const at = stay(t, i),
		n = t.stops.length;
	if (at && t.start) return ['Dates', at, 0];
	if (at) return ['When', at, known(t, n) ? dayNo(t, n) : 0];
	const all = core(t).length;
	return isHome(t, i) || all < 2 ? null : ['Stop', i + 1 - isHome(t, 0), all];
}
const lands = (t) => {
	const m = new Map();
	for (const s of core(t))
		if (s.cc) {
			if (!m.has(s.cc)) m.set(s.cc, { cc: s.cc, c: s.c, nights: 0, stops: [] });
			const l = m.get(s.cc);
			l.nights += s.days;
			l.stops.push(s);
		}
	return [...m.values()];
};
const byMode = (t) => {
	const by = Object.fromEntries(Object.keys(MODES).map((m) => [m, 0])),
		hikes = core(t).flatMap((s) => s.hikes || []);
	let away = 0;
	t.stops.forEach((s, i) => {
		if (i) counted(t, i) ? (by[s.mode] += legMi(t, i)) : (away += legMi(t, i));
	});
	return { by, away, hikes: hikes.length, hikeKm: d3.sum(hikes, (x) => x.km) };
};
const flags = new Map(),
	flagSrc = new Map(),
	flag = (cc) =>
		flagSrc.has(cc) ? `<img class="fl" src="${flagSrc.get(cc)}" alt="">` : '<i class="fl"></i>';

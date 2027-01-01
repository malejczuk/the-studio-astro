// Finds the way by road or railway between two places, for legs by bus, train, car and motorcycle,
// and for those whose way of traveling isn't set.
// Below, "road" means either one: both kinds of map work the same way.

const ROAD_MODES = { land: 'roads', bus: 'roads', car: 'roads', moto: 'roads', train: 'rails' };
const SNAP = 60; // km: a place farther than this from any road is drawn with a straight line
const EXTRA = 15; // km: how much farther than its nearest road a place may be matched, so not to one across the water
const nets = {}, // the maps loaded so far, by name: roads, rails
	netLoading = {};
const found = new Map();
const kmBetween = (a, b) => d3.geoDistance(a, b) * 6371;

// Loads one of the maps once, then redraws with it. Always settles, so callers can simply wait.
function loadRoads(kind) {
	netLoading[kind] ||= d3
		.json(kind + '.json')
		.then((rows) => {
			nets[kind] = buildNet(rows);
			refreshRoads();
		})
		.catch(() => {
			netLoading[kind] = null;
		});
	return netLoading[kind];
}
const roadsReady = () =>
	Promise.all([...new Set(trip().stops.slice(1).map((s) => ROAD_MODES[s.mode]))].filter(Boolean).map(loadRoads));
// Never redraws a form that someone is typing in
function refreshRoads() {
	const typing = (id) => $(id).contains(document.activeElement) && document.activeElement.matches('input,textarea');
	geom();
	panel();
	if (!typing('stops')) list();
	days();
	if (!typing('card')) card();
	redraw();
}

function buildNet(rows) {
	const ids = new Map(),
		at = [],
		out = [],
		edges = [],
		cells = new Map();
	const node = (p) => {
		const k = p[0] + ',' + p[1];
		let n = ids.get(k);
		if (n === undefined) {
			ids.set(k, (n = at.length));
			at.push(p);
			out.push([]);
		}
		return n;
	};
	rows.forEach((r, e) => {
		// Railways start with the country they are in
		const cc = typeof r[0] === 'string' ? r[0] : '';
		if (typeof r[0] === 'string') r = r.slice(1);
		let x = r[0],
			y = r[1];
		const pts = [[x / 1000, y / 1000]],
			cum = [0];
		for (let i = 2; i < r.length; i += 2) {
			const p = [(x += r[i]) / 1000, (y += r[i + 1]) / 1000];
			cum.push(cum.at(-1) + kmBetween(pts.at(-1), p));
			pts.push(p);
		}
		const a = node(pts[0]),
			b = node(pts.at(-1));
		edges.push({ a, b, pts, cum, cc });
		out[a].push(e);
		out[b].push(e);
		pts.forEach((p, i) => {
			const k = Math.floor(p[0]) + ',' + Math.floor(p[1]);
			cells.has(k) ? cells.get(k).push([e, i]) : cells.set(k, [[e, i]]);
		});
	});
	// Which roads connect to which, so that an island is never searched for a way off it
	const part = new Int32Array(at.length).fill(-1);
	for (let s = 0; s < at.length; s++) {
		if (part[s] >= 0) continue;
		const todo = [s];
		part[s] = s;
		while (todo.length) {
			const n = todo.pop();
			for (const e of out[n])
				for (const m of [edges[e].a, edges[e].b])
					if (part[m] < 0) {
						part[m] = s;
						todo.push(m);
					}
		}
	}
	return { at, out, edges, cells, part };
}

// With a home country given, railways in any other are left out
const abroad = (E, home) => home && E.cc && E.cc !== home;

// The roads near a place, closest first, for each separate network within reach.
// More than one, because the closest may be a side road that only leads the long way round.
function snapRoad(net, p, home) {
	const best = new Map(),
		dy = Math.ceil(SNAP / 111),
		dx = Math.ceil(SNAP / (111 * Math.max(0.1, Math.cos((p[1] * Math.PI) / 180))));
	for (let x = -dx; x <= dx; x++)
		for (let y = -dy; y <= dy; y++) {
			const lon = ((((Math.floor(p[0]) + x + 180) % 360) + 360) % 360) - 180;
			for (const [e, i] of net.cells.get(lon + ',' + (Math.floor(p[1]) + y)) || []) {
				if (abroad(net.edges[e], home)) continue;
				const d = kmBetween(p, net.edges[e].pts[i]),
					k = net.part[net.edges[e].a];
				if (d > SNAP) continue;
				if (!best.has(k)) best.set(k, new Map());
				const near = best.get(k);
				if (!(near.get(e)?.d <= d)) near.set(e, { e, i, d });
			}
		}
	for (const [k, near] of best) {
		const l = [...near.values()].sort((a, b) => a.d - b.d);
		best.set(k, l.filter((s) => s.d <= l[0].d + 10).slice(0, 8));
	}
	const least = Math.min(...[...best.values()].map((l) => l[0].d));
	for (const [k, l] of best) if (l[0].d > least + EXTRA) best.delete(k);
	return best;
}

// Shortest way between two places (A*), as a list of points, given the roads near each.
// Getting to a road counts OFF times its length, so a much farther road is only used if it saves a lot
const OFF = 3;
function search(net, starts, ends, goal, home) {
	const cost = new Map(),
		came = new Map(),
		heap = [];
	const push = (f, g, n) => {
		let i = heap.push([f, g, n]) - 1;
		for (let up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
	};
	const pop = () => {
		const top = heap[0],
			last = heap.pop();
		if (heap.length) {
			heap[0] = last;
			for (let i = 0; ; ) {
				let k = 2 * i + 1;
				if (k >= heap.length) break;
				if (heap[k + 1]?.[0] < heap[k][0]) k++;
				if (heap[k][0] >= heap[i][0]) break;
				[heap[i], heap[k]] = [heap[k], heap[i]];
				i = k;
			}
		}
		return top;
	};
	const reach = (n, g, how) => {
		if (cost.get(n) <= g) return;
		cost.set(n, g);
		came.set(n, how);
		push(g + (n === 'end' ? 0 : kmBetween(net.at[n], goal)), g, n);
	};
	// A stretch of one road between two of its points, in either direction
	const piece = (E, i, j) => (i <= j ? E.pts.slice(i, j + 1) : E.pts.slice(j, i + 1).reverse());
	const span = (E, i, j) => Math.abs(E.cum[j] - E.cum[i]);
	const leave = new Map(); // junction -> the ends reached from it
	for (const to of ends) {
		const E = net.edges[to.e];
		for (const [n, i] of [
			[E.a, 0],
			[E.b, E.pts.length - 1],
		])
			leave.set(n, [...(leave.get(n) || []), { g: span(E, i, to.i) + OFF * to.d, pts: () => piece(E, i, to.i) }]);
	}
	for (const from of starts) {
		const E = net.edges[from.e],
			last = E.pts.length - 1,
			g = OFF * from.d;
		reach(E.a, g + span(E, from.i, 0), { pts: piece(E, from.i, 0) });
		reach(E.b, g + span(E, from.i, last), { pts: piece(E, from.i, last) });
		for (const to of ends)
			if (from.e === to.e) reach('end', g + span(E, from.i, to.i) + OFF * to.d, { pts: piece(E, from.i, to.i) });
	}
	while (heap.length) {
		const [, g, n] = pop();
		if (n === 'end') {
			const parts = [];
			for (let h = came.get('end'); h; h = came.get(h.n)) parts.push(h.pts);
			return parts.reverse().flatMap((p, i) => (i ? p.slice(1) : p));
		}
		if (g > cost.get(n)) continue;
		for (const x of leave.get(n) || []) if (!(cost.get('end') <= g + x.g)) reach('end', g + x.g, { n, pts: x.pts() });
		for (const e of net.out[n]) {
			if (abroad(net.edges[e], home)) continue;
			const E = net.edges[e],
				fwd = E.a === n;
			reach(fwd ? E.b : E.a, g + E.cum.at(-1), {
				n,
				pts: fwd ? E.pts : E.pts.slice().reverse(),
			});
		}
	}
	return null;
}

// The road (or railway, for a train) from a to b as [lon, lat] points, or null to draw a straight line
function road(a, b, mode = 'car') {
	const p = [a.lon, a.lat],
		q = [b.lon, b.lat],
		kind = ROAD_MODES[mode],
		net = nets[kind],
		key = kind + p + ';' + q + (a.cc === b.cc ? a.cc : '');
	if (found.has(key)) return found.get(key);
	if (!net) {
		loadRoads(kind);
		return null;
	}
	const find = (home) => {
		const P = snapRoad(net, p, home),
			Q = snapRoad(net, q, home);
		let from, to;
		for (const [k, s] of P)
			if (Q.has(k) && (!from || s[0].d + Q.get(k)[0].d < from[0].d + to[0].d)) {
				from = s;
				to = Q.get(k);
			}
		const r = from && search(net, from, to, q, home),
			way = r ? [p, ...r, q] : null;
		// A way many times longer than the straight line means a road is missing from the data
		return way && d3.sum(way.slice(1), (x, i) => kmBetween(way[i], x)) > 4 * kmBetween(p, q) + 100 ? null : way;
	};
	// A train between two places in one country stays in it if it can: Moncton to Montréal is shorter through the US
	const way = (kind === 'rails' && a.cc && a.cc === b.cc && find(a.cc)) || find();
	found.set(key, way);
	return way;
}

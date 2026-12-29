// Finds the way by road between two places, for legs by land, car and motorcycle.

const ROAD_MODES = { land: 1, car: 1, moto: 1 };
const SNAP = 60; // km: a place farther than this from any road is drawn with a straight line
let net = null,
	netLoading = null;
const found = new Map();
const kmBetween = (a, b) => d3.geoDistance(a, b) * 6371;

// Loads the roads once, then redraws with them. Always settles, so callers can simply wait.
function loadRoads() {
	netLoading ||= d3
		.json('roads.json')
		.then((rows) => {
			net = buildNet(rows);
			refreshRoads();
		})
		.catch(() => {
			netLoading = null;
		});
	return netLoading;
}
const needsRoads = (t) => t.stops.some((s, i) => i && ROAD_MODES[s.mode]);
const roadsReady = () => (needsRoads(trip()) ? loadRoads() : Promise.resolve());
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
		edges.push({ a, b, pts, cum });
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

// The closest road point to a place, for each separate network within reach
function snapRoad(p) {
	const best = new Map(),
		dy = Math.ceil(SNAP / 111),
		dx = Math.ceil(SNAP / (111 * Math.max(0.1, Math.cos((p[1] * Math.PI) / 180))));
	for (let x = -dx; x <= dx; x++)
		for (let y = -dy; y <= dy; y++) {
			const lon = ((((Math.floor(p[0]) + x + 180) % 360) + 360) % 360) - 180;
			for (const [e, i] of net.cells.get(lon + ',' + (Math.floor(p[1]) + y)) || []) {
				const d = kmBetween(p, net.edges[e].pts[i]),
					k = net.part[net.edges[e].a];
				if (d <= SNAP && !(best.get(k)?.d <= d)) best.set(k, { e, i, d });
			}
		}
	return best;
}

// Shortest way from one road point to another (A*), as a list of points
function search(from, to) {
	const A = net.edges[from.e],
		B = net.edges[to.e],
		goal = B.pts[to.i],
		cost = new Map(),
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
	const last = A.pts.length - 1;
	reach(A.a, span(A, from.i, 0), { pts: piece(A, from.i, 0) });
	reach(A.b, span(A, from.i, last), { pts: piece(A, from.i, last) });
	if (from.e === to.e) reach('end', span(A, from.i, to.i), { pts: piece(A, from.i, to.i) });
	while (heap.length) {
		const [, g, n] = pop();
		if (n === 'end') {
			const parts = [];
			for (let h = came.get('end'); h; h = came.get(h.n)) parts.push(h.pts);
			return { km: g, pts: parts.reverse().flatMap((p, i) => (i ? p.slice(1) : p)) };
		}
		if (g > cost.get(n)) continue;
		if (n === B.a) reach('end', g + span(B, 0, to.i), { n, pts: piece(B, 0, to.i) });
		if (n === B.b) reach('end', g + span(B, B.pts.length - 1, to.i), { n, pts: piece(B, B.pts.length - 1, to.i) });
		for (const e of net.out[n]) {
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

// The road from a to b as [lon, lat] points, or null to draw a straight line
function road(a, b) {
	const p = [a.lon, a.lat],
		q = [b.lon, b.lat],
		key = p + ';' + q;
	if (found.has(key)) return found.get(key);
	if (!net) {
		loadRoads();
		return null;
	}
	const P = snapRoad(p),
		Q = snapRoad(q);
	let from, to;
	for (const [k, s] of P)
		if (Q.has(k) && (!from || s.d + Q.get(k).d < from.d + to.d)) {
			from = s;
			to = Q.get(k);
		}
	let r = from && search(from, to);
	// A way many times longer than the straight line means a road is missing from the data
	if (r && r.km > 4 * kmBetween(p, q) + 100) r = null;
	const way = r ? [p, ...r.pts, q] : null;
	found.set(key, way);
	return way;
}

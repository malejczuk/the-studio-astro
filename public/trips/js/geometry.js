// Turns the current trip into lines and dots on the globe.

// Geometry, in longitude and latitude
const near = (l, ref) => l + 360 * Math.round((ref - l) / 360);
const MI = 3958.8,
	dist = (a, b) => d3.geoDistance([a.lon, a.lat], [b.lon, b.lat]) * MI;
const my = (la) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-84, Math.min(84, la)) * Math.PI) / 360)),
	unmy = (y) => ((2 * Math.atan(Math.exp(y)) - Math.PI / 2) * 180) / Math.PI;
// Dots grow almost in step with nights, and long trips are scaled so the longest stay is never huge
// With "Scale dots" off, every dot is the same size
const rad = (d) => {
	if (!sized) return 7;
	if (d <= 0) return 3.5;
	const m = Math.max(1, G.maxd || 1),
		R = Math.min(34, 2.4 + 3.9 * m ** 0.88);
	return 4 + (R - 4) * Math.min(1, d / m) ** 0.88;
};
// The places passed through that are shown, without the quiet points that only bend the route
const loud = (s) => (s.via || []).filter((v) => !v.quiet);
// The road for each part of a leg, from one via point to the next (null: no road).
// At a quiet point the route doesn't go in to the place and back out by the same road
const ways = (t, i) => {
	const s = t.stops[i],
		at = [t.stops[i - 1], ...(s.via || []), s],
		W = at.slice(1).map((b, k) => (ROAD_MODES[s.mode] && road(at[k], b, s.mode)?.slice()) || null),
		meet = (p, q) => p[0] === q[0] && p[1] === q[1];
	for (let k = 0; k < W.length - 1; k++) {
		const a = W[k],
			b = W[k + 1];
		if (!at[k + 1].quiet || !a || !b || a.length < 3 || b.length < 3) continue;
		if (!meet(a.at(-2), b[1])) {
			a.pop();
			b[0] = a.at(-1);
		}
		while (a.length > 2 && b.length > 2 && meet(a.at(-2), b[1])) {
			a.pop();
			b.shift();
		}
	}
	return W;
};
const legMi = (t, i) => {
	let m = 0,
		a = t.stops[i - 1];
	const s = t.stops[i],
		W = ways(t, i);
	for (const [j, b] of [...(s.via || []), s].entries()) {
		const way = W[j];
		m += way ? d3.sum(way.slice(1), (p, k) => d3.geoDistance(way[k], p) * MI) : dist(a, b);
		a = b;
	}
	return m;
};
let G = { legs: [], dots: [], at: [], vias: [] };
function geom() {
	const t = trip(),
		ds = dates(t),
		now = new Date();
	let ref = 0;
	const at = [],
		legs = [],
		vias = [],
		m = new Map();
	t.stops.forEach((s, i) => {
		const fut = !!ds && ds[i][0] > now;
		let p = [i ? near(s.lon, ref) : s.lon, s.lat];
		if (i) {
			let a = at[i - 1],
				o = t.stops[i - 1],
				pts = [a],
				onRoad = false;
			const W = ways(t, i);
			for (const [j, w] of [...(s.via || []), s].entries()) {
				let b = [near(w.lon, a[0]), w.lat],
					way;
				if (s.mode === 'air') {
					const f = d3.geoInterpolate([o.lon, o.lat], [w.lon, w.lat]);
					let r = a[0];
					for (let k = 1; k <= 48; k++) {
						const q = f(k / 48);
						r = near(q[0], r);
						pts.push([r, q[1]]);
					}
					b = pts.at(-1);
				} else if ((way = W[j])) {
					onRoad = true;
					let r = a[0];
					for (const q of way.slice(1)) pts.push([(r = near(q[0], r)), q[1]]);
					b = pts.at(-1);
				} else {
					const y0 = my(a[1]) * 57.3,
						y1 = my(b[1]) * 57.3,
						dx = b[0] - a[0],
						dy = y1 - y0,
						bow = s.mode === 'sea' && !s.via?.length ? 0.16 : 0,
						cx = (a[0] + b[0]) / 2 - dy * bow,
						cy = (y0 + y1) / 2 + dx * bow;
					for (let k = 1; k <= 24; k++) {
						const u = k / 24;
						pts.push([
							(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * cx + u * u * b[0],
							unmy(((1 - u) ** 2 * y0 + 2 * u * (1 - u) * cy + u * u * y1) / 57.3),
						]);
					}
				}
				if (w !== s && !w.quiet) vias.push({ p: b, n: w.n, leg: i - 1, fut });
				a = b;
				o = w;
			}
			p = a;
			const cum = [0];
			for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + d3.geoDistance(pts[k - 1], pts[k]) * MI);
			legs.push({ mode: s.mode, pts, cum, fut, onRoad });
		}
		ref = p[0];
		at.push(p);
		const k = s.lat.toFixed(3) + ',' + ref.toFixed(3);
		if (!m.has(k)) m.set(k, { p, days: 0, ids: [], n: s.n, fut: true });
		const d = m.get(k);
		d.days += s.days;
		d.ids.push(i);
		d.fut = d.fut && fut;
	});
	const dots = [...m.values()];
	for (const d of dots) d.star = d.ids.some((i) => t.stops[i].star);
	G = { legs, at, vias, dots, maxd: d3.max(dots, (d) => d.days) };
}
// Point a fraction of the way along a leg, by distance
function along(l, f) {
	const T = l.cum.at(-1) * f;
	let k = 1;
	while (k < l.cum.length - 1 && l.cum[k] < T) k++;
	const r = (T - l.cum[k - 1]) / Math.max(1e-9, l.cum[k] - l.cum[k - 1]),
		a = l.pts[k - 1],
		b = l.pts[k];
	return { k: k - 1 + Math.min(1, Math.max(0, r)), p: [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r] };
}

// Close view: one destination with its day trips
const same = (i) => G.dots.find((d) => d.ids.includes(i));
const dayDots = () => {
	const d = S.close >= 0 && same(S.close);
	if (!d) return [];
	return d.ids.flatMap((i) =>
		(trip().stops[i].trips || []).map((q, j) => ({
			i,
			j,
			n: q.n,
			star: q.star,
			p: [near(q.lon, d.p[0]), q.lat],
			base: d.p,
		})),
	);
};
const closePts = () => {
	const d = same(S.close);
	return d ? [d.p, ...dayDots().map((q) => q.p)] : [];
};

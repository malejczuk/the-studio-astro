// Draws the route, dots and names on top of the map.

// Everything on top of the map: route, dots, names
function paint(g, m, w, h, dpr, o) {
	const C = pal(),
		u = o.u || 1,
		z = m.getZoom();
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	if (!o.keep) g.clearRect(0, 0, w, h);
	const used = [...(o.block || [])],
		clash = (x, y, a, b) => used.some((r) => x < r[2] && x + a > r[0] && y < r[3] && y + b > r[1]);
	const sc = (p) => {
			const q = m.project(p);
			return [q.x, q.y];
		},
		mid = m.getCenter(),
		hid = (p) => {
			if (d3.geoDistance([mid.lng, mid.lat], p) > (z > 5 ? 0.7 : 1.5)) return true;
			// Behind a tilted camera, or barely in front of it, a point lands millions of pixels away
			// and drags stray lines with it
			if (z > 5) {
				const at = new maplibregl.LngLat(near(p[0], mid.lng), p[1]),
					q = m.project(at);
				return m.transform.lngLatToCameraDepth(at, 0) > 1 || Math.abs(q.x) > 1e4 || Math.abs(q.y) > 1e4;
			}
			try {
				return m.transform.isLocationOccluded(new maplibregl.LngLat(near(p[0], m.getCenter().lng), p[1]));
			} catch {
				return false;
			}
		};
	// A line's points on screen. Where it goes out of view, it is cut at the edge rather than a whole step short
	const path = (pts) => {
		const gone = pts.map(hid);
		return pts.map((p, k) => {
			if (!gone[k]) return sc(p);
			let a = pts[k - 1] && !gone[k - 1] ? pts[k - 1] : pts[k + 1] && !gone[k + 1] ? pts[k + 1] : null,
				b = p;
			if (!a) return null;
			for (let n = 0; n < 8; n++) {
				const q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
				hid(q) ? (b = q) : (a = q);
			}
			return sc(a);
		});
	};
	const F = o.film,
		pr = F ? F.prog : Infinity;
	let head = null;
	const marks = [];
	const stroke = (pts, mode, c, wd, al) => {
		g.beginPath();
		let on = false;
		for (const p of pts) {
			if (!p) {
				on = false;
				continue;
			}
			on ? g.lineTo(...p) : g.moveTo(...p);
			on = true;
		}
		g.lineJoin = g.lineCap = 'round';
		g.setLineDash([]);
		if (mode !== 'air' && mode !== 'sea' && mode !== 'foot') {
			g.strokeStyle = C.edge;
			g.globalAlpha = al * 0.9;
			g.lineWidth = (wd + 2.6) * u;
			g.stroke();
		}
		if (mode === 'air') {
			g.setLineDash([10 * u, 6 * u]);
			g.lineCap = 'butt';
		}
		if (mode === 'sea') g.setLineDash([0.1, 8 * u]);
		if (mode === 'foot') {
			g.setLineDash([5 * u, 5 * u]);
			g.lineCap = 'butt';
		}
		if (mode === 'air' || mode === 'sea' || mode === 'foot') {
			g.strokeStyle = C.halo;
			g.globalAlpha = al * 0.55;
			g.lineWidth = (wd + 2.4) * u;
			g.stroke();
		}
		g.globalAlpha = al;
		g.strokeStyle = c;
		g.lineWidth = wd * u;
		g.stroke();
		g.setLineDash([]);
		g.globalAlpha = 1;
	};
	const wide = { air: 2.6, sea: 4.4, foot: 3.6 };
	for (const pass of [0, 1])
		G.legs.forEach((l, i) => {
			const wait = F ? pr <= i : l.fut;
			if (wait === !!pass) return;
			const n = l.pts.length - 1,
				s = path(l.pts),
				a = s[0],
				b = s[n],
				len = a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
			if (l.mode === 'air' && len)
				s.forEach((p, k) => {
					if (p) p[1] -= Math.sin((k / n) * Math.PI) * Math.min(len * 0.14, h * 0.12);
				});
			const W = wide[l.mode] || 3.8,
				later = wait;
			if (later) {
				stroke(s, l.mode, C.later, W * 0.8, F ? 0.5 : 0.85);
			} else if (pr >= i + 1) stroke(s, l.mode, C.red, W, 1);
			else {
				const q = along(l, pr - i),
					k = Math.floor(q.k),
					r = q.k - k,
					x = s[k],
					y = s[Math.min(n, k + 1)],
					tip = x && y ? [x[0] + (y[0] - x[0]) * r, x[1] + (y[1] - x[1]) * r] : null;
				stroke([tip, ...s.slice(k + 1)], l.mode, C.later, W * 0.8, 0.5);
				stroke([...s.slice(0, k + 1), tip], l.mode, C.red, W, 1);
				if (tip) {
					const c = s[l.onRoad ? Math.round(along(l, Math.max(0, pr - i - 0.03)).k) : Math.max(0, k - 1)] || x,
						e = s[l.onRoad ? Math.round(along(l, Math.min(1, pr - i + 0.03)).k) : Math.min(n, k + 2)] || y;
					head = { p: tip, mode: l.mode, an: Math.atan2(e[1] - c[1], e[0] - c[0]) };
				}
			}
			if (!F && len > 56 * u) {
				const k = l.onRoad ? Math.max(1, Math.round(along(l, 0.5).k)) : Math.round(n / 2),
					p = s[k],
					v = s[l.onRoad ? Math.round(along(l, 0.45).k) : k - 1];
				if (p && v && ICON[l.mode]) marks.push([p, l.mode, Math.atan2(p[1] - v[1], p[0] - v[0]), later]);
			}
		});
	// places passed through
	const mini = [];
	for (const v of G.vias) {
		if (hid(v.p) || pr < v.leg) continue;
		const s = sc(v.p);
		if (G.dots.some((d) => Math.abs(d.p[0] - v.p[0]) + Math.abs(d.p[1] - v.p[1]) < 0.02)) continue;
		g.beginPath();
		g.arc(...s, 3.6 * u, 0, 7);
		g.fillStyle = '#fff';
		g.fill();
		g.strokeStyle = !F && v.fut ? C.later : C.red;
		g.lineWidth = 2.2 * u;
		g.stroke();
		mini.push({ n: v.n, s, r: 4 * u, ids: [], small: 1 });
	}
	// dots, big first
	const n = trip().stops,
		done = (d) =>
			F ? d3.sum(d.ids, (i) => (i < F.i ? n[i].days : i === F.i ? n[i].days * F.stay : 0)) : d.days;
	const vis = G.dots
		.filter((d) => !hid(d.p))
		.map((d) => ({
			...d,
			s: sc(d.p),
			later: F ? d.ids[0] > F.i : d.fut,
			r: rad(F && d.ids[0] > F.i ? 0 : done(d)) * u * (o.ds || 1),
		}))
		.sort((a, b) => b.r - a.r);
	const dot = (d) => {
		g.beginPath();
		g.arc(...d.s, d.r, 0, 7);
		if (d.later) {
			g.fillStyle = C.halo;
			g.fill();
			g.strokeStyle = C.later;
			g.lineWidth = 2.6 * u;
			g.stroke();
		} else {
			g.fillStyle = C.red;
			g.fill();
			g.strokeStyle = C.edge;
			g.lineWidth = 2.4 * u;
			g.stroke();
		}
	};
	for (const [p, mode, an, later] of marks) {
		if (
			vis.some((d) => Math.hypot(d.s[0] - p[0], d.s[1] - p[1]) < d.r + 13 * u) ||
			used.some((q) => Math.hypot((q[0] + q[2]) / 2 - p[0], (q[1] + q[3]) / 2 - p[1]) < 24 * u)
		)
			continue;
		badge(g, p, mode, an, 12 * u, later ? C.later : C.red, later ? '#13242e' : '#fff');
		used.push([p[0] - 13 * u, p[1] - 13 * u, p[0] + 13 * u, p[1] + 13 * u]);
	}
	for (const d of vis) {
		dot(d);
		if (!F && d.ids.includes(o.sel) && !(o.day >= 0)) {
			g.beginPath();
			g.arc(...d.s, d.r + 5 * u, 0, 7);
			g.strokeStyle = C.ink;
			g.lineWidth = 2.5 * u;
			g.stroke();
		}
		used.push([d.s[0] - d.r, d.s[1] - d.r, d.s[0] + d.r, d.s[1] + d.r]);
	}
	// day trips, close view only
	const dd = F
			? []
			: dayDots().map((d) => ({ ...d, s: sc(d.p), r: 6.5 * u, ids: [], on: o.sel === d.i && o.day === d.j })),
		dc = look === 'sat' ? '#ffd23f' : C.ink;
	for (const d of dd) {
		g.beginPath();
		g.moveTo(...sc(d.base));
		g.lineTo(...d.s);
		g.strokeStyle = dc;
		g.globalAlpha = 0.7;
		g.lineWidth = 1.6 * u;
		g.setLineDash([3 * u, 4 * u]);
		g.stroke();
		g.setLineDash([]);
		g.globalAlpha = 1;
	}
	for (const d of dd) {
		g.beginPath();
		g.arc(...d.s, d.r, 0, 7);
		g.fillStyle = dc;
		g.fill();
		g.strokeStyle = C.halo;
		g.lineWidth = 2.5 * u;
		g.stroke();
		if (d.on) {
			g.beginPath();
			g.arc(...d.s, d.r + 5 * u, 0, 7);
			g.strokeStyle = C.ink;
			g.stroke();
		}
		used.push([d.s[0] - d.r, d.s[1] - d.r, d.s[0] + d.r, d.s[1] + d.r]);
	}
	if (dd.length) {
		const b = vis.find((d) => d.ids.includes(S.close));
		if (b) dot(b);
	}
	if (head) {
		badge(g, head.p, head.mode, head.an, 21 * u, C.red, '#fff', 1);
		used.push([head.p[0] - 24 * u, head.p[1] - 24 * u, head.p[0] + 24 * u, head.p[1] + 24 * u]);
	}
	// names
	g.lineJoin = 'round';
	g.textBaseline = 'middle';
	g.textAlign = 'left';
	const top = (d) => (F ? (d.ids.includes(F.i) ? 1 : 0) : d.on || d.ids.includes(o.sel) ? 1 : 0);
	for (const d of [...vis, ...dd, ...mini].sort(
		(a, b) => top(b) - top(a) || (a.small || 0) - (b.small || 0),
	)) {
		if (F && d.later) continue;
		const big = F && top(d) && !head,
			fs = (d.small ? 13 : big ? 21 : 15) * u,
			nm = (d.star ? '★ ' : '') + d.n;
		g.font = `${big ? 800 : 600} ${fs}px Overpass,sans-serif`;
		const tw = g.measureText(nm).width,
			H = fs * 1.2,
			e = d.r + 7 * u,
			[x, y] = d.s;
		if (x < -60 || x > w + 60 || y < -40 || y > h + 40) continue;
		const tries = [
			[x + e, y - H / 2],
			[x - e - tw, y - H / 2],
			[x - tw / 2, y - e - H + 4 * u],
			[x - tw / 2, y + e - 4 * u],
			[x + e * 0.7, y - e * 0.7 - H],
			[x + e * 0.7, y + e * 0.7],
			[x - e * 0.7 - tw, y - e * 0.7 - H],
			[x - e * 0.7 - tw, y + e * 0.7],
		];
		if (big) tries.unshift([x - tw / 2, y - e - H]);
		const c = tries.find((q) => !clash(q[0], q[1], tw, H) && q[0] > 4 && q[0] + tw < w - 4);
		if (!c && !top(d)) continue;
		const q = c || tries[0];
		used.push([q[0] - 3, q[1], q[0] + tw + 3, q[1] + H]);
		g.strokeStyle = C.halo;
		g.lineWidth = (big ? 5 : 4) * u;
		g.strokeText(nm, q[0], q[1] + H / 2 + 1);
		g.fillStyle = C.ink;
		g.fillText(nm, q[0], q[1] + H / 2 + 1);
		if (d.star) {
			g.fillStyle = look === 'sat' || dark() ? '#ffd23f' : '#b97f00';
			g.fillText('★', q[0], q[1] + H / 2 + 1);
			g.fillStyle = C.ink;
		}
		if (big) {
			const s = n[F.i],
				t = [s.c, s.ele === null ? '' : (s.est ? 'about ' : '') + high(s.ele, s.est)]
					.filter(Boolean)
					.join(', ');
			g.font = `600 ${14 * u}px Overpass,sans-serif`;
			const t2 = g.measureText(t).width,
				X = x - t2 / 2,
				Y = y + d.r + 17 * u;
			g.strokeText(t, X, Y);
			g.fillText(t, X, Y);
			used.push([X, Y - 9 * u, X + t2, Y + 9 * u]);
		}
	}
	const small = (t, x, y) => {
		g.strokeStyle = C.halo;
		g.lineWidth = 3 * u;
		g.globalAlpha = 0.9;
		g.strokeText(t, x, y);
		g.fillStyle = C.mut;
		g.fillText(t, x, y);
		g.globalAlpha = 1;
	};
	if ((S.close >= 0 || z > 7.4) && places.length && !F) {
		const b = m.getBounds(),
			c = m.getCenter().lng,
			a = [];
		for (const q of places) {
			if (!q.pop || q.lat < b.getSouth() || q.lat > b.getNorth()) continue;
			const l = near(q.lon, c);
			if (l > b.getWest() && l < b.getEast()) a.push([q, l]);
		}
		a.sort((x, y) => y[0].pop - x[0].pop);
		g.font = `400 ${13 * u}px Overpass,sans-serif`;
		let k = 0;
		for (const [q, l] of a.slice(0, 70)) {
			if (k > 15) break;
			const [x, y] = sc([l, q.lat]),
				tw = g.measureText(q.n).width;
			if (clash(x - 4 * u, y - 8 * u, tw + 14 * u, 16 * u)) continue;
			g.beginPath();
			g.arc(x, y, 2.5 * u, 0, 7);
			g.fillStyle = C.mut;
			g.fill();
			small(q.n, x + 7 * u, y + 1);
			used.push([x - 4 * u, y - 8 * u, x + tw + 10 * u, y + 8 * u]);
			k++;
		}
	}
	const k = (512 * 2 ** z) / 360;
	for (const l of labels) {
		if (l.w * k < 56 * u) continue;
		const lo = [near(l.p[0], m.getCenter().lng), l.p[1]];
		if (hid(lo)) continue;
		const [x, y] = sc(lo);
		if (x < 0 || x > w || y < 0 || y > h) continue;
		const f = Math.min(19, 13 + (l.w * k) / 170) * u;
		g.font = `400 ${f}px Overpass,sans-serif`;
		const tw = g.measureText(l.n).width;
		if (tw > l.w * k * 1.05 || clash(x - tw / 2, y - f / 2, tw, f)) continue;
		small(l.n, x - tw / 2, y);
		used.push([x - tw / 2, y - f / 2, x + tw / 2, y + f / 2]);
	}
}
const P2 = {};
function badge(g, p, mode, an, r, bg, fg, ring) {
	// A plain dot when the way of traveling isn't set
	if (!ICON[mode]) r *= 0.5;
	g.save();
	g.translate(...p);
	if (ring) {
		g.beginPath();
		g.arc(0, r * 0.12, r * 1.15, 0, 7);
		g.fillStyle = '#0005';
		g.fill();
	}
	g.beginPath();
	g.arc(0, 0, r, 0, 7);
	g.fillStyle = bg;
	g.fill();
	g.strokeStyle = '#fff';
	g.lineWidth = ring ? r * 0.13 : r * 0.12;
	g.stroke();
	if (!ICON[mode]) return g.restore();
	const s = r / 16;
	if (mode === 'air') g.rotate(an + Math.PI / 2);
	else if (mode !== 'sea' && Math.cos(an) < 0 && mode !== 'bus' && mode !== 'train') g.scale(-1, 1);
	g.scale(s, s);
	g.translate(-12, -12);
	g.fillStyle = fg;
	g.fill((P2[mode] ||= new Path2D(ICON[mode])));
	g.restore();
}

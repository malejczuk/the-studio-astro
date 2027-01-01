// Map buttons, and the animated replay with its on-screen totals.

// Map buttons
const zoomOut = () => {
	S.sel = -1;
	fit();
	card();
	list();
};
$('fit').onclick = () => {
	viewOpts(false);
	zoomOut();
};
$('zi').onclick = () => M?.zoomIn();
$('zo').onclick = () => M?.zoomOut();
const setSeg = (id, v) =>
		$(id)
			.querySelectorAll('button')
			.forEach((b) => b.setAttribute('aria-pressed', b.value === v)),
	onSeg = (id, f) =>
		$(id).addEventListener('click', (e) => {
			const b = e.target.closest('button');
			if (b) {
				setSeg(id, b.value);
				f(b.value);
			}
		});
setSeg('look', look);
onSeg('look', (v) => {
	look = v;
	keep('look', v);
	seenKey = '';
	restyle();
});
$('pvs').checked = showProv;
$('pvs').onchange = () => {
	showProv = $('pvs').checked;
	keep('prov', showProv ? 'on' : 'off');
	restyle();
};
$('sized').checked = sized;
$('sized').onchange = () => {
	sized = $('sized').checked;
	keep('sized', sized ? 'on' : 'off');
	list();
	card();
	redraw();
};
// View options: a small panel under the map buttons. A tap anywhere else or Escape closes it
// On a phone the list would cover the end of it, so the list makes way until it closes
let listWas = null;
const viewOpts = (open) => {
	$('vop').hidden = !open;
	$('vo').setAttribute('aria-expanded', open);
	if (open && phone() && sheet_ !== 'down') {
		listWas = sheet_;
		setSheet('down', true);
	} else if (!open && listWas) {
		setSheet(listWas, true);
		listWas = null;
	}
};
$('vo').onclick = () => viewOpts($('vop').hidden);
addEventListener(
	'pointerdown',
	(e) => {
		if (!e.target.closest?.('#vop,#vo')) viewOpts(false);
	},
	true,
);
addEventListener('keydown', (e) => {
	if (e.key !== 'Escape' || $('vop').hidden) return;
	viewOpts(false);
	$('vo').focus();
});
setSeg('unit', unit);
onSeg('unit', (v) => {
	unit = v;
	keep('unit', v);
	all();
});

// Replay: one timeline drives both the live view and the video
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2),
	mix = (a, b, f) => a + (b - a) * f;
const blend = (a, b, f) => ({
	center: [mix(a.center[0], b.center[0], f), unmy(mix(my(a.center[1]), my(b.center[1]), f))],
	zoom: mix(a.zoom, b.zoom, f),
	pitch: mix(a.pitch, b.pitch, f),
	bearing: 0,
});
function film(m, view, secs, pad) {
	const t = trip(),
		n = t.stops,
		w = m.getContainer().clientWidth,
		h = m.getContainer().clientHeight,
		roomy = (P, { alt, run, ...a }) => {
			const x = whole(m, a, P),
				y = alt && whole(m, alt, P);
			return y && y.zoom > x.zoom ? y : x;
		},
		// The end card needs a lot of room, so the map only makes way for it at the end
		all = roomy(corePts(), pad),
		snug = roomy(corePts(), pad.run),
		full = roomy(allPts(), pad.run),
		seg = [],
		base = [0],
		km = [0],
		follow = view === 'follow';
	n.forEach((s, i) => {
		base.push(base[i] + s.days);
		if (i) km.push(km[i - 1] + (counted(t, i) ? legMi(t, i) : 0));
	});
	const wide = (i) => (counted(t, Math.max(0, Math.min(n.length - 2, i)) + 1) ? snug : full);
	// 0 leaves the day count out: it can't be right while a stop on the way has no nights set
	const total = known(t, n.length - 1) ? base[n.length] : 0;
	const zl = G.legs.map((l) => {
		const b = box(l.pts),
			y = (b[0][1] + b[1][1]) / 2,
			mi = Math.max(6, l.cum.at(-1) * 0.75);
		return Math.max(
			1.7,
			Math.min(7.6, Math.log2((24901 * Math.cos((y * Math.PI) / 180) * Math.min(w, h) * 0.62) / (512 * mi))),
		);
	});
	const zs = n.map((_, i) => Math.min(7.9, Math.max(zl[i - 1] ?? 0, zl[i] ?? 0, 3) + 0.3)),
		cam = (i) => ({ center: G.at[i], zoom: zs[i], pitch: 48, bearing: 0 });
	const push = (d, f) => seg.push({ d, f });
	push(follow ? 1.9 : 0.8, (f) => ({
		cam: follow ? blend(wide(0), cam(0), ease(f)) : wide(0),
		prog: 0,
		i: 0,
		stay: 0,
		mi: 0,
		day: 0,
		intro: 1 - f,
	}));
	n.forEach((s, i) => {
		const mv = !follow && i > 0 && wide(i - 1) !== wide(i);
		push(0.55 + Math.min(1.3, s.days * 0.13) + (mv ? 1 : 0), (f) => ({
			cam: follow ? cam(i) : mv ? blend(wide(i - 1), wide(i), ease(f)) : wide(i),
			prog: i,
			i,
			stay: f,
			mi: km[i],
			day: base[i] + f * s.days,
		}));
		if (i < n.length - 1) {
			const l = G.legs[i];
			push(
				Math.max(1.3, Math.min(3.4, 1 + 0.95 * Math.log10(1 + l.cum.at(-1) / 25))) * (follow ? 1 : 0.75),
				(f) => {
					const e = ease(f),
						p = along(l, e).p;
					return {
						cam: follow
							? {
									center: p,
									zoom: f < 0.5 ? mix(zs[i], zl[i], ease(f * 2)) : mix(zl[i], zs[i + 1], ease(f * 2 - 1)),
									pitch: 48,
									bearing: 0,
								}
							: wide(i),
						prog: i + Math.min(0.9999, e),
						i,
						stay: 1,
						mi: km[i] + (counted(t, i + 1) ? l.cum.at(-1) * e : 0),
						day: base[i + 1],
					};
				},
			);
		}
	});
	const z = n.length - 1,
		end = { prog: Infinity, i: z, stay: 1, mi: km[z] || 0, day: base[n.length] };
	push(1.5, (f) => ({ ...end, cam: blend(follow ? cam(z) : wide(z), all, ease(f)), sum: f * f }));
	push(2.8, () => ({ ...end, cam: all, sum: 1 }));
	let dur = d3.sum(seg, (s) => s.d);
	const natural = dur;
	if (secs) {
		const hold = Math.max(0.8, Math.min(3.2, secs * 0.12)),
			k = (secs - hold) / (dur - seg.at(-1).d);
		seg.forEach((s, i) => (s.d = i === seg.length - 1 ? hold : s.d * k));
	}
	dur = 0;
	for (const s of seg) {
		s.t = dur;
		dur += s.d;
	}
	return {
		dur,
		natural,
		total,
		at: (x) => {
			x = Math.max(0, Math.min(dur - 1e-4, x));
			const s = seg.findLast((s) => s.t <= x);
			return s.f((x - s.t) / s.d);
		},
	};
}
// hide leaves the date out, for a picture or video made with "Hide my dates" on
function hud(g, w, h, dpr, q, total, safe = 0, sz = 1, hide = false) {
	const t = trip(),
		u = (Math.min(w, h) / 400) * sz,
		ds = t.start && !hide && known(t, t.stops.length - 1) ? pd(t.start) : null;
	g.setTransform(dpr, 0, 0, dpr, 0, 0);
	g.textBaseline = 'alphabetic';
	g.lineJoin = 'round';
	const grd = g.createLinearGradient(0, 0, 0, 150 * u + safe);
	grd.addColorStop(0, '#050b12d9');
	grd.addColorStop(1, '#050b1200');
	g.fillStyle = grd;
	g.fillRect(0, 0, w, 150 * u + safe);
	const x = 18 * u;
	let y = safe + 30 * u;
	g.fillStyle = '#fff';
	g.textAlign = 'left';
	g.font = `600 ${15 * u}px Overpass,sans-serif`;
	g.fillText(t.name || 'My trip', x, y, w * 0.6);
	if (total) {
		const d = Math.min(total, Math.floor(q.day + 1e-6));
		g.font = `800 ${44 * u}px Overpass,sans-serif`;
		y += 43 * u;
		const s = `Day ${d}`;
		g.fillText(s, x, y);
		const sw = g.measureText(s).width;
		g.font = `600 ${16 * u}px Overpass,sans-serif`;
		g.globalAlpha = 0.85;
		g.fillText(`of ${total}`, x + sw + 8 * u, y);
		g.globalAlpha = 1;
	}
	if (ds) {
		y += 24 * u;
		g.font = `600 ${17 * u}px Overpass,sans-serif`;
		g.fillText(fmt(plus(ds, Math.min(total, Math.floor(q.day + 1e-6))), 1), x, y);
	}
	g.textAlign = 'right';
	g.font = `800 ${24 * u}px Overpass,sans-serif`;
	g.fillText(far(q.mi), w - x, safe + 34 * u);
	g.textAlign = 'left';
	const got = lands({
		stops: t.stops.map((s, i) => (i <= (q.i ?? 1e9) && !isHome(t, i) ? s : { ...s, cc: '' })),
	});
	flagRow(g, got.slice(-12), w - x, safe + 44 * u, u, 'right');
	if (q.sum) {
		const n = core(t),
			ls = lands(t),
			cs = ls.length,
			B = sumBox(w, h, u, safe, sz),
			{ c, bx, bw, bh, cells, per } = B,
			mid = bx + bw / 2,
			by = h - bh - B.gap,
			e = n.filter((s) => s.ele !== null).sort((a, b) => b.ele - a.ele)[0],
			R = [
				[far(q.mi), 'traveled'],
				[num(new Set(n.map((s) => s.lat + ',' + s.lon)).size), 'places'],
				[num(cs), cs === 1 ? 'country' : 'countries'],
				...(total ? [[num(total), total === 1 ? 'day' : 'days']] : []),
			];
		g.globalAlpha = q.sum;
		g.fillStyle = '#06101ae6';
		g.beginPath();
		g.roundRect(bx, by, bw, bh, 12 * c);
		g.fill();
		g.fillStyle = '#fff';
		g.textAlign = 'center';
		const F = (k, z) => (g.font = `${k} ${z * c}px Overpass,sans-serif`),
			cw = [1.5, 1, 1, 1],
			S = d3.sum(R, (_, i) => cw[i]);
		let X = bx;
		R.forEach(([a, b], i) => {
			const W = (bw * cw[i]) / S;
			F(800, 25);
			g.fillText(a, X + W / 2, by + 38 * c, W - 8 * c);
			F(400, 13.5);
			g.fillText(b, X + W / 2, by + 57 * c);
			X += W;
		});
		let y = by + 72 * c;
		if (cs === 1) {
			F(600, 15);
			const nw = g.measureText(ls[0].c).width;
			flagRow(g, ls, mid - (nw + 32 * c) / 2, y, c, 'left');
			g.textAlign = 'left';
			g.fillText(ls[0].c, mid - (nw + 32 * c) / 2 + 32 * c, y + 13 * c);
			g.textAlign = 'center';
		} else flagRow(g, ls.slice(0, 11), mid, y, c, 'center');
		y += 30 * c;
		g.fillStyle = '#ffffff2e';
		g.fillRect(bx + 16 * c, y, bw - 32 * c, 1 * c);
		for (let k = 0; k < cells.length; k += per) {
			const row = cells.slice(k, k + per),
				W = (bw - 16 * c) / Math.max(row.length, Math.min(per, 3)),
				x0 = mid - (W * row.length) / 2;
			row.forEach(([m, a, b], i) => {
				const cx = x0 + W * (i + 0.5);
				F(800, 16);
				const tw = g.measureText(a).width,
					L = cx - (tw + 21 * c) / 2;
				g.save();
				g.translate(L, y + 10 * c);
				g.scale(c * 0.7, c * 0.7);
				g.fillStyle = '#ff7a72';
				g.fill((P2[m] ||= new Path2D(ICON[m])));
				g.restore();
				g.fillStyle = '#fff';
				g.textAlign = 'left';
				g.fillText(a, L + 21 * c, y + 24 * c);
				g.textAlign = 'center';
				F(400, 13);
				g.fillText(b, cx, y + 41 * c);
			});
			y += 46 * c;
		}
		if (e) {
			F(600, 14.5);
			g.fillStyle = '#fff';
			g.fillText(`Highest stop: ${e.n}, ${high(e.ele, e.est)}`, mid, y + 22 * c, bw - 20 * c);
		}
		g.globalAlpha = 1;
		g.textAlign = 'left';
	}
}
// The end card grows with the number of ways traveled, and the map makes room for it. In a wide frame it
// sits in the bottom left corner with the map beside it, because the map would be tiny above it
function sumBox(w, h, u, safe, sz = 1) {
	const t = trip(),
		{ by, hikes, hikeKm } = byMode(t),
		cells = [
			...Object.keys(MODES)
				.filter((m) => ICON[m] && by[m] > 0)
				.map((m) => [m, far(by[m]), MODES[m].toLowerCase()]),
			...(hikes ? [['hike', hk(hikeKm), pl(hikes, 'hike')]] : []),
		],
		tall = h > w * 1.2,
		broad = w > h * 1.3,
		c = tall || sz < 1 ? u : u * 0.74,
		side = w > h * 1.5 && sz === 1,
		per = broad && !side ? 7 : 4,
		bw = Math.min(w - 32 * u, (broad && !side ? Math.max(370, cells.length * 92) : 370) * c),
		bh = (110 + 46 * Math.ceil(cells.length / per) + (core(t).some((s) => s.ele !== null) ? 30 : 0)) * c;
	return {
		c,
		cells,
		per,
		side,
		bx: side ? 16 * u : (w - bw) / 2,
		bw,
		bh,
		gap: side ? Math.max(16 * u, safe * 0.7) : Math.max(14 * u, safe * 1.2),
	};
}
function flagRow(g, ls, x, y, u, al) {
	const W = 25.5 * u,
		H = 17 * u,
		gap = 6 * u,
		per = al === 'right' ? 4 : 11;
	for (let i = 0; i < ls.length; i += per) {
		const row = ls.slice(i, i + per),
			tw = row.length * W + (row.length - 1) * gap;
		let X = al === 'right' ? x - tw : al === 'center' ? x - tw / 2 : x;
		const Y = y + (i / per) * (H + gap);
		for (const l of row) {
			const im = flags.get(l.cc);
			if (im?.complete && im.naturalWidth) {
				g.drawImage(im, X, Y, W, H);
				g.strokeStyle = '#ffffff66';
				g.lineWidth = 0.8 * u;
				g.strokeRect(X, Y, W, H);
			}
			X += W + gap;
		}
	}
}
const hudBox = (w, h, safe) => {
	const u = Math.min(w, h) / 400;
	return [
		[0, 0, Math.min(w * 0.7, 215 * u), safe + 106 * u],
		[w - 140 * u, 0, w, safe + 72 * u],
	];
};
let camView = pref('cam', 'follow'),
	running = 0;
setSeg('cam', camView);
onSeg('cam', (v) => {
	camView = v;
	keep('cam', v);
	if (show) {
		stopFilm();
		startFilm();
	}
});
const SAFE = () => 58,
	FP = (w, h, safe = SAFE()) => {
		const tall = h > w * 1.2,
			B = sumBox(w, h, Math.min(w, h) / 400, safe),
			bottom = Math.min(h * 0.56, B.bh + B.gap + h * 0.045);
		// bottom: room for the end card. run: the same frame before the card shows
		const pads = (bottom) =>
			tall
				? { top: h * 0.24, right: w * 0.14, bottom, left: w * 0.12 }
				: {
						top: safe + h * 0.07,
						right: w * 0.14,
						bottom,
						left: Math.min(w * 0.52, Math.min(w, h) * 0.6),
						alt: { top: safe + h * 0.29, right: w * 0.14, bottom, left: w * 0.1 },
					};
		const run = pads(h * 0.09),
			end = B.side
				? { top: safe + h * 0.07, right: w * 0.1, bottom: h * 0.09, left: B.bx + B.bw + w * 0.07 }
				: pads(bottom);
		return { ...end, run };
	};
function stopFilm() {
	cancelAnimationFrame(running);
	show = null;
	untuck();
	$('play').textContent = 'Play route';
	$('map').classList.remove('film');
	fit(500);
	redraw();
}
function startFilm() {
	if (!G.legs.length || !M) {
		say('Add at least two stops to play the route.');
		return;
	}
	S.close = -1;
	near1();
	select(-1);
	tuck();
	getFine();
	$('map').classList.add('film');
	$('play').textContent = 'Stop';
	const f = film(M, camView, 0, FP(cw, ch));
	let t0 = null,
		q = f.at(0);
	S.fi = 0;
	show = () => {
		paint(ctx, M, cw, ch, devicePixelRatio || 1, { film: q, block: hudBox(cw, ch, SAFE()) });
		hud(ctx, cw, ch, devicePixelRatio || 1, q, f.total, SAFE());
	};
	const step = (t) => {
		t0 ??= t;
		const x = (t - t0) / 1000;
		if (x >= f.dur) {
			stopFilm();
			return;
		}
		q = f.at(x);
		S.fi = q.i;
		M.jumpTo(q.cam);
		redraw();
		running = requestAnimationFrame(step);
	};
	running = requestAnimationFrame(step);
}
$('play').onclick = () => (show ? stopFilm() : startFilm());

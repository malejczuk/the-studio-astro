// City search and dropping a pin.

// City lookup
let places = [],
	regions = new Map(),
	pl8 = null,
	loaded = 0;
const norm = (s) =>
	s
		.toLowerCase()
		.replace(/[øłßđæœı]/g, (c) => ({ ø: 'o', ł: 'l', ß: 'ss', đ: 'd', æ: 'ae', œ: 'oe', ı: 'i' })[c])
		.normalize('NFD')
		.replace(/[^\p{L}\p{N}]/gu, '');
const CA = {
	usa: 'US',
	us: 'US',
	america: 'US',
	unitedstatesofamerica: 'US',
	uk: 'GB',
	greatbritain: 'GB',
	britain: 'GB',
	holland: 'NL',
	czechrepublic: 'CZ',
	turkey: 'TR',
	turkiye: 'TR',
	burma: 'MM',
	ivorycoast: 'CI',
	capeverde: 'CV',
	swaziland: 'SZ',
	macedonia: 'MK',
	easttimor: 'TL',
	uae: 'AE',
	korea: 'KR',
};
const cReady = d3.json('countries.json').then((a) => {
	countries = new Map(a.map((r) => [r[0], [r[1], r[2], norm(r[1])]]));
	redraw();
});
// Later words count too, so “Holbox” finds “Isla Holbox”
const tails = (n) => {
	const w = n.split(/[\s-]+/);
	return w.length < 2
		? ''
		: w
				.slice(1)
				.map((_, i) => '~' + norm(w.slice(i + 1).join('')))
				.join('') + '~';
};
function loadPlaces() {
	return (pl8 ||= (async () => {
		await cReady;
		regions = new Map((await d3.json('regions.json')).map((r) => [r[0], [r[1], norm(r[1])]]));
		for (const f of ['places-large.json', 'places-small.json']) {
			const a = await d3.json(f);
			for (const r of a)
				places.push({
					n: r[0],
					cc: r[1],
					a: r[2],
					lat: r[3],
					lon: r[4],
					pop: r[5],
					ele: r[6],
					est: !!r[8],
					k: norm(r[0]),
					al: (r[7] ? '|' + r[7].replace(/ /g, '') + '|' : '') + tails(r[0]),
				});
			loaded++;
		}
	})().catch((e) => {
		pl8 = null;
		throw e;
	}));
}
const quals = (p, q) => {
	const c = countries.get(p.cc),
		r = regions.get(p.cc + '.' + p.a);
	return CA[q]
		? CA[q] === p.cc
		: q === p.cc.toLowerCase() ||
				(q === p.a.toLowerCase() && isNaN(q)) ||
				(q.length > 2 && (c?.[2].startsWith(q) || r?.[1].startsWith(q)));
};
// Places close to the last stop rank higher, but less so after a flight, which often goes far.
// Only for a place's own name: as another spelling, “Puno” is also Pune in India
function match(text, prev, exact, nearby, flew) {
	const parts = text.split(',').map(norm).filter(Boolean);
	if (!parts.length) return [];
	const run = (k, qs) => {
		const out = [];
		for (const p of places) {
			let s;
			if (p.k === k) s = 3;
			else if (p.al.includes('|' + k + '|')) s = 2.6;
			else if (k.length > 2 && p.al.includes('~' + k + '~')) s = 1;
			else if (
				!exact &&
				k.length > 1 &&
				(p.k.startsWith(k) || p.al.includes('|' + k) || (k.length > 2 && p.al.includes('~' + k)))
			)
				s = 0;
			else continue;
			if (!qs.every((q) => quals(p, q))) continue;
			s += Math.log10(p.pop + 100) * 1.2 + (p.est ? 3.5 : 0);
			if (prev) s -= nearby ? Math.min(9, dist(prev, p) / 30) : Math.min(2.2, dist(prev, p) / 2500) / (flew && p.k === k ? 2 : 1);
			out.push([s, p]);
		}
		return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
	};
	let r = run(parts[0], parts.slice(1));
	if (!r.length && parts.length === 1) {
		const w = text.trim().split(/\s+/);
		for (let i = w.length - 1; i > 0 && !r.length; i--)
			r = run(norm(w.slice(0, i).join('')), [norm(w.slice(i).join(''))]);
	}
	return r;
}
const off1 = (a, b) => {
	if (Math.abs(a.length - b.length) > 1) return false;
	let i = 0;
	while (i < a.length && a[i] === b[i]) i++;
	return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};
// The place a pasted line means. A name that fits only somewhere far away may be a misspelling of a place near the
// last stop, so that one wins, unless you flew. Places without a population are too small and too many to guess at. If the name is exactly that of a sizable city, only a place nearby
// with the very same name and a tenth of its people wins: Kingston after Ottawa is in Ontario, not Jamaica
const SIZABLE = 50000;
function best(text, prev, flew) {
	const same = match(text, prev, true, false, flew)[0],
		m = same || match(text, prev, false, false, flew)[0],
		k = norm(text);
	if (same && flew) return same;
	const sure = same?.pop >= SIZABLE;
	if (!prev || text.includes(',') || k.length < 5 || (m && dist(prev, m) < 600)) return m;
	return (
		places
			.filter((p) => (p.pop || p.est) && Math.abs(p.lat - prev.lat) < 4 && (sure ? p.k === k && p.pop > same.pop / 10 : off1(p.k, k)) && dist(prev, p) < 250)
			.sort((a, b) => dist(prev, a) - dist(prev, b))[0] || m
	);
}
const toStop = (p, days, mode) => ({
	n: p.n,
	r: regions.get(p.cc + '.' + p.a)?.[0] || '',
	cc: p.cc,
	c: countries.get(p.cc)?.[0] || p.cc,
	lat: p.lat,
	lon: p.lon,
	pop: p.pop || null,
	ele: p.ele,
	days,
	mode,
	...(p.est ? { est: true } : {}),
});
const XY = /^(.*?)[\s,(]*(-?\d{1,2}\.\d+)\s*°?\s*[,;\s]\s*(-?\d{1,3}\.\d+)\s*°?\)?\s*$/;
function combo(q, u, ref, take, pin) {
	let hits = [],
		hi = 0,
		xy = null;
	const id = u.id + 'o',
		shut = () => {
			u.hidden = true;
			q.setAttribute('aria-expanded', false);
		};
	const go = (h) => {
		const v = q.value.trim();
		q.value = '';
		shut();
		if (h === 'pin') pin(v);
		else if (h === 'xy') take(at(xy[1].trim() || 'Unnamed place', +xy[2], +xy[3]));
		else if (hits[+h]) take(toStop(hits[+h], 2));
	};
	const search = () => {
		const v = q.value.trim();
		if (!v) return shut();
		xy = v.match(XY);
		if (xy && (Math.abs(xy[2]) > 85 || Math.abs(xy[3]) > 180)) xy = null;
		u.hidden = false;
		q.setAttribute('aria-expanded', true);
		if (!loaded) {
			u.innerHTML = '<li class="mut">Loading cities…</li>';
			pl8?.then(() => q.value.trim() === v && search());
			return;
		}
		const [r, nb] = ref();
		hits = xy ? [] : match(v, r, false, nb).slice(0, nb ? 5 : 7);
		hi = 0;
		const last = xy
			? ['xy', `Place “${esc(xy[1].trim() || 'Unnamed place')}” at ${esc(xy[2])}, ${esc(xy[3])}`]
			: [
					'pin',
					`Not listed? <b>Place “${esc(v)}” on the map</b><br><span class="mut">Or type a name, then coordinates copied from Google Maps</span>`,
				];
		u.innerHTML =
			hits
				.map((p, i) => {
					const s = toStop(p);
					return `<li role="option" id="${id}${i}" data-h="${i}" aria-selected="${!i}"><b>${esc(p.n)}</b> <span class="mut">${esc([s.r, s.c].filter(Boolean).join(', '))}${nb ? `, ${far(dist(r, p))}` : p.pop ? ', pop. ' + num(p.pop) : ''}</span></li>`;
				})
				.join('') +
			(loaded < 2 && hits.length < 3 && !xy ? '<li class="mut">Loading smaller towns…</li>' : '') +
			`<li role="option" id="${id}${hits.length}" data-h="${last[0]}" aria-selected="${!hits.length}">${last[1]}</li>`;
		if (loaded < 2) pl8?.then(() => q.value.trim() === v && !u.hidden && search());
		if (nb) {
			place();
			const k = $('card');
			k.scrollTop += Math.max(0, u.getBoundingClientRect().bottom - k.getBoundingClientRect().bottom + 12);
		}
	};
	q.oninput = search;
	q.onfocus = () => {
		loadPlaces().catch(() => say('Could not load the city list. Check your connection.', true));
		search();
	};
	q.onblur = () => setTimeout(shut, 180);
	q.onkeydown = (e) => {
		if (u.hidden) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			hi = Math.max(0, Math.min(hits.length, hi + (e.key === 'ArrowDown' ? 1 : -1)));
			u.querySelectorAll('[role=option]').forEach((l, i) => l.setAttribute('aria-selected', i === hi));
			q.setAttribute('aria-activedescendant', id + hi);
		} else if (e.key === 'Enter' && loaded) {
			e.preventDefault();
			go(hi < hits.length ? hi : xy ? 'xy' : 'pin');
		} else if (e.key === 'Escape') {
			e.stopPropagation();
			shut();
		}
	};
	u.onpointerdown = (e) => e.preventDefault();
	u.onclick = (e) => {
		const l = e.target.closest('[data-h]');
		if (l) go(l.dataset.h);
	};
}
const guess = (p, l = trip().stops.at(-1)) => {
	return l && dist(l, p) > 900 ? 'air' : 'land';
};
function add(s) {
	S.sel = trip().stops.length;
	S.tab = 'plan';
	edit((t) => t.stops.push({ ...s, note: '' }));
	fit();
}
// Put a stop before stop i. The leg it splits keeps its way of traveling from the new stop on
function insert(i, x) {
	const o = trip().stops,
		a = o[i - 1],
		b = o[i];
	S.via = -1;
	if (!a || !b) return add({ ...x, days: null, mode: guess(x) });
	const s = { ...x, days: null, mode: guess(x, a), note: '' },
		dated = stay(trip(), i),
		v = b.via || [],
		// A via point that becomes a stop is no longer a via. The others go to the side of the new stop where they
		// add the least distance
		is = v.findIndex((q) => q.n === s.n && q.lat === s.lat),
		way = (k) => {
			const p = [a, ...v.slice(0, k), s, ...v.slice(k), b];
			return d3.sum(p.slice(1), (q, j) => dist(p[j], q));
		},
		k = is < 0 ? d3.least(d3.range(v.length + 1), way) : is,
		pre = v.slice(0, k),
		post = v.slice(is < 0 ? k : k + 1);
	S.sel = i;
	S.day = -1;
	if (S.close >= i) S.close++;
	S.tab = 'plan';
	edit((t) => {
		const n = t.stops[i];
		if (post.length) n.via = post;
		else delete n.via;
		t.stops.splice(i, 0, { ...s, ...(pre.length ? { via: pre } : {}) });
	});
	fit();
	say(`Added ${s.n} after ${a.n}.${dated ? ` Set its nights to see ${trip().start ? 'dates' : 'days'} after it.` : ''}`);
}
let pinDay = -1,
	pinVia = -1,
	pinStop = -1;
function startPin(v, i = -1, w = -1, k = -1) {
	pin = v;
	pinDay = i;
	pinVia = w;
	pinStop = k;
	S.via = -1;
	if (i >= 0) closeUp(i);
	$('map').classList.add('pin');
	tuck();
	$('hint').hidden = false;
	$('hint').textContent = `Click the map where ${v} is. Esc cancels.`;
	S.sel = S.day = -1;
	card();
	list();
	redraw();
}
const unpin = () => {
	pin = null;
	$('map').classList.remove('pin');
	$('hint').hidden = true;
};
function at(n, lat, lon) {
	const w = { lat, lon };
	let b = null,
		bd = 1e9;
	for (const p of places) {
		if (Math.abs(p.lat - lat) > 3) continue;
		const d = dist(w, p);
		if (d < bd) {
			bd = d;
			b = p;
		}
	}
	const s = b && bd < 60 ? toStop(b) : { r: '', cc: '', c: '' };
	delete s.est;
	return { ...s, n, lat: +lat.toFixed(5), lon: +lon.toFixed(5), pop: null, ele: null, days: null, pin: true };
}
function dropPin(lon, lat) {
	const n = pin,
		i = pinDay,
		w = pinVia,
		k = pinStop;
	unpin();
	const s = at(n, lat, ((((lon + 180) % 360) + 360) % 360) - 180);
	if (w >= 0) addVia(w, s);
	else if (i >= 0) addDay(i, s);
	else if (k >= 0) insert(k, s);
	else add({ ...s, mode: guess(s) });
}
combo(
	$('q'),
	$('hits'),
	() => [trip().stops.at(-1), false],
	(s) => add({ ...s, days: null, mode: guess(s) }),
	(v) => startPin(v),
);
addEventListener('keydown', (e) => {
	if (e.key === 'Escape') {
		if (show) stopFilm();
		else if (pin !== null) unpin();
		else if (!$('dlg').open && S.day >= 0) {
			S.day = -1;
			card();
			redraw();
		} else if (!$('dlg').open && S.close >= 0) {
			S.sel = -1;
			fit();
			list();
		} else if (!$('dlg').open && S.sel >= 0) select(-1);
	} else if (
		(e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
		S.sel >= 0 &&
		!show &&
		!document.querySelector('dialog[open]') &&
		!e.target.closest?.('input,textarea,select')
	) {
		const i = S.sel + (e.key === 'ArrowLeft' ? -1 : 1);
		if (trip().stops[i]) {
			e.preventDefault();
			select(i);
		}
	}
});

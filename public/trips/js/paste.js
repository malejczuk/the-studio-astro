// Reads a pasted itinerary.

// Pasted list
const MR = [
	['air', /^(by )?(plane|air|airplane|fly|flying|flew|flight)$/i],
	['sea', /^(by )?(boat|sea|ferry|ship|cruise|sail|sailing|sailboat)$/i],
	['moto', /^(by )?(motorbike|motorcycle|moto|scooter)$/i],
	['car', /^(by )?(car|van|taxi|campervan|driving|drove)$/i],
	['foot', /^((by|on) )?(foot|walk|walking|walked|hike|hiking|hiked|trek|trekking)$/i],
	['train', /^(by )?(train|rail|railway)$/i],
	['bus', /^(by )?(bus|coach)$/i],
	// Ways the app has no mode for stay "Not set"
	['land', /^(by )?(land|bike|bicycle|hitchhiking)$/i],
];
// “Berat: Aug 9-11 (2 nights) booked” keeps its dates, nights and note
const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '),
	DR =
		/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? (\d{1,2})(?:,? (\d{4}))?(?:\s*(?:-|–|—|to)\s*(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? )?(\d{1,2})(?:,? (\d{4}))?)?/i;
function dated(l) {
	const m = l.match(/^\s*(?:\d+[.)]|[-*•])?\s*([^:]{2,60}):\s*(.+)$/),
		d = m && m[2].match(DR);
	if (!d) return null;
	const mi = (x) => MON.indexOf(x.toLowerCase().slice(0, 3)),
		now = new Date(),
		mk = (y) => new Date(y, mi(d[1]), +d[2]);
	const y = +(d[3] || d[6] || 0),
		a = y
			? mk(y)
			: [-1, 0, 1]
					.map((k) => mk(now.getFullYear() + k))
					.sort((p, q) => Math.abs(p - now) - Math.abs(q - now))[0];
	let days = 1;
	if (d[5]) {
		const b = new Date(a.getFullYear(), d[4] ? mi(d[4]) : a.getMonth(), +d[5]);
		if (b < a) b.setFullYear(b.getFullYear() + 1);
		days = Math.round((b - a) / 864e5);
	}
	const note = m[2]
		.replace(DR, '')
		.replace(/\(\s*\d+\s*(?:nights?|days?)\s*[,;]?\s*/i, '(')
		.replace(/\(\s*\)/g, '')
		.replace(/^[\s,;>-]+|\s+$/g, '')
		.replace(/^\(([^()]*)\)$/, '$1');
	return { city: m[1].trim(), days, mode: /\bferry\b/i.test(note) ? 'sea' : null, note, date: a };
}
function parse(l) {
	let via = null;
	l = l.replace(/[\s,(]*\bvia ([^,;()0-9]+?)\)?(?=\s*(?:$|[,;:(]|\d|by ))/i, (m, v) => {
		via = v.trim();
		return '';
	});
	const w = dated(l);
	if (w) return { ...w, via };
	let s = l.replace(/^\s*(\d+[.)]|[-*•])\s+/, '').replace(/[()]/g, ','),
		days = null,
		mode = null;
	s = s.replace(/(?:,|\s|:|-|–)*\b(?:by|on) (foot|\w+)/i, (m, w) => {
		const f = MR.find((r) => r[1].test('by ' + w));
		if (f) {
			mode = f[0];
			return ',';
		}
		return m;
	});
	s = s.replace(/[\s,:–-]*\b(\d+(?:\.\d+)?)\s*(days?|d|nights?|n|weeks?|wks?|w|months?)\b/i, (m, n, u) => {
		days = Math.round(n * (/^w/i.test(u) ? 7 : /^m/i.test(u) ? 30 : 1));
		return ',';
	});
	const p = s
		.split(/[,\t]/)
		.map((x) => x.trim())
		.filter(Boolean)
		.filter((x) => {
			const f = MR.find((r) => r[1].test(x));
			if (f) mode = f[0];
			return !f;
		});
	if (days === null) {
		const a = p.findIndex((x, i) => i && /^\d+$/.test(x));
		if (a > 0) days = +p.splice(a, 1)[0];
		else if (p.length) {
			const m = p.at(-1).match(/^(.*\D)\s+(\d{1,3})$/);
			if (m) {
				days = +m[2];
				p[p.length - 1] = m[1].replace(/[\s:–-]+$/, '');
			}
		}
	}
	return { city: p.join(', '), days, mode, via };
}
function openPaste() {
	if (EMBED) return;
	$('dm').textContent = '';
	$('dlg').showModal();
	$('txt').focus();
}
$('paste').onclick = () => {
	loadPlaces().catch(() => {});
	openPaste();
};
$('dx').onclick = () => $('dlg').close();
$('dlg').addEventListener('close', () => {
	if (
		!trip().stops.length &&
		!isEx() &&
		!dirty.has(S.cur) &&
		trip().name === 'My trip' &&
		S.trips.size === 1
	) {
		S.trips.delete(S.cur);
		S.cur = null;
		all();
		fit();
	}
});
$('dgo').onclick = async () => {
	const raw = $('txt').value.trim();
	if (!raw) return;
	$('dgo').disabled = true;
	$('dm').textContent = 'Finding your cities…';
	try {
		await loadPlaces();
	} catch {
		$('dm').textContent = 'Could not load the city list. Check your connection and try again.';
		$('dgo').disabled = false;
		return;
	}
	let ls = raw
		.split('\n')
		.flatMap((l) => (dated(l) ? [l] : l.split(/;|→|->| > /)))
		.map((x) => x.trim())
		.filter(Boolean);
	if (ls.length === 1 && ls[0].split(',').length > 2 && !match(parse(ls[0]).city, null, true).length)
		ls = ls[0]
			.split(',')
			.map((x) => x.trim())
			.filter(Boolean);
	const bad = [],
		got = [];
	let first,
		prev = trip().stops.length ? JSON.parse(JSON.stringify(trip().stops.at(-1))) : null;
	const old = prev;
	for (const l of ls) {
		const dt = l.match(/^\s*(?:\+|day ?trips?(?: to)?\s*:?)\s*(.+)$/i);
		if (dt && prev) {
			const f = (x) => match(x, prev, true, true).find((m) => dist(prev, m) < 250),
				one = f(dt[1]);
			for (const x of one
				? [dt[1]]
				: dt[1]
						.split(/,|&|\band\b/)
						.map((x) => x.trim())
						.filter(Boolean)) {
				const m = one || f(x);
				if (!m) {
					bad.push('+ ' + x);
					continue;
				}
				const { days, mode, ...q } = toStop(m);
				(prev.trips ||= []).push({ ...q, note: '' });
			}
			if (got.length) got.at(-1).trips = prev.trips;
			continue;
		}
		const p = parse(l),
			m = p.city && best(p.city, prev, p.mode === 'air');
		if (!m) {
			bad.push(l);
			continue;
		}
		const s = toStop(m, p.days, p.mode || 'land');
		if (p.via && prev) {
			const v = match(p.via, prev, true, true)[0] || match(p.via, prev, false, true)[0];
			if (v) {
				const { days, mode, ...q } = toStop(v);
				s.via = [q];
			} else bad.push(`${l} (couldn’t place “${p.via}”)`);
		}
		got.push({ ...s, note: p.note || '' });
		first ??= p.date;
		prev = s;
	}
	$('dgo').disabled = false;
	S.sel = -1;
	if (got.length || old?.trips?.length > (trip().stops.at(-1)?.trips?.length || 0)) {
		edit((t) => {
			if (!t.start && !t.stops.length && first)
				t.start = [first.getFullYear(), first.getMonth() + 1, first.getDate()]
					.map((n) => String(n).padStart(2, '0'))
					.join('-');
			if (old?.trips && t.stops.length) t.stops.at(-1).trips = old.trips;
			t.stops.push(...got);
		});
		fit();
	}
	if (bad.length) {
		$('txt').value = bad.join('\n');
		$('dm').textContent =
			`${got.length ? 'Added ' + pl(got.length, 'stop') + '. ' : ''}Couldn’t find the ${bad.length === 1 ? 'one' : 'ones'} above. Try another spelling, or close this and place it on the map from the search box. New ones go at the end of the list.`;
	} else {
		$('txt').value = '';
		$('dlg').close();
		say(`Added ${pl(got.length, 'stop')}.`);
	}
};

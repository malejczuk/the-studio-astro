// The day-by-day plan.

// Day by day: one row per date, with what is planned and any travel that day. A stop with no nights set
// gets one row, and the rows after it have no date or day number (num is null)
function dayRows(t) {
	const n = t.stops;
	if (!n.length) return [];
	let b = 0;
	const len = n.map((s, k) => (blank(t, k) ? 1 : s.days || 0)),
		base = len.map((x) => (b += x) - x),
		st = t.start ? pd(t.start) : null,
		last = n.length - 1,
		R = [];
	// The last day is the one you leave on, unless nobody knows yet when that is
	for (let D = 0; D <= Math.min(blank(t, last) ? b - 1 : b, 400); D++) {
		let i = last,
			o = len[i];
		if (D < b) {
			i = n.findIndex((s, k) => base[k] <= D && D < base[k] + len[k]);
			o = D - base[i];
		}
		const ok = known(t, i),
			date = st && ok ? plus(st, D) : null,
			dated = (k) => (n[k].trips || []).filter((q) => q.date);
		R.push({
			num: ok ? D + 1 : null,
			date,
			i,
			o,
			arr: n.map((_, k) => k).filter((k) => k && base[k] === D),
			trips:
				blank(t, i) || !ok
					? o
						? []
						: dated(i)
					: date
						? n.flatMap((_, k) => (blank(t, k) || !known(t, k) ? [] : dated(k).filter((q) => q.date === iso(date))))
						: [],
		});
	}
	return R;
}
const wd = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
const HOW = {
	land: 'by land',
	car: 'by car',
	moto: 'by motorcycle',
	foot: 'on foot',
	air: 'by plane',
	sea: 'by boat',
};
const hop = (t, k) =>
	`${t.stops[k - 1].n} to ${t.stops[k].n}${t.stops[k].via?.length ? ' via ' + t.stops[k].via.map((v) => v.n).join(' and ') : ''}, ${far(legMi(t, k))} ${HOW[t.stops[k].mode]}`;
let view = pref('view', 'route');
function days() {
	const el = $('days'),
		t = trip(),
		e = can(),
		now = iso(new Date());
	document.body.classList.toggle('vd', view === 'days');
	setSeg('view', view);
	if (view !== 'days') return;
	if (el.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
	const R = dayRows(t);
	el.innerHTML =
		(e && R.length && !t.start ? '<li class="mut">Set a start date above to see real dates here.</li>' : '') +
			(e && t.stops.some((s, i) => blank(t, i)) ? '<li class="mut">Set the nights at each stop to plan every day.</li>' : '') +
			R.map((d) => {
				const s = t.stops[d.i],
					p = s.plan?.[d.o] || '',
					today = d.date && iso(d.date) === now;
				return `<li class="day${today ? ' today' : ''}"><div class="dn">${d.num ? `<b>${d.date ? wd(d.date) : 'Day'}</b><span>${d.date ? fmt(d.date) : d.num}</span>` : ''}</div><div class="db"><button class="nm" data-go="${d.i}"><b>${esc(s.n)}</b>${d.date ? `<span class="mut">${today ? 'Today' : 'Day ' + d.num}</span>` : ''}</button>${d.arr.map((k) => `<div class="tr">${icon(t.stops[k].mode)}<span>${esc(hop(t, k))}</span></div>`).join('')}${d.trips.map((q) => `<div class="tr"><i class="dd"></i><span>Day trip to ${esc(q.n)}</span></div>`).join('')}${e ? `<textarea rows="1" id="p${d.i}-${d.o}" data-i="${d.i}" data-o="${d.o}" maxlength="2000" aria-label="Plan for ${d.date ? fmt(d.date) : d.num ? 'day ' + d.num : esc(s.n)}" placeholder="What’s the plan?">${esc(p)}</textarea>` : p ? `<p>${esc(p)}</p>` : ''}</div></li>`;
			}).join('') || (e ? '<li class="mut">Add some stops first, then plan each day here.</li>' : '');
	el.querySelectorAll('textarea').forEach(grow);
}
const grow = (x) => {
	x.style.height = 'auto';
	x.style.height = x.scrollHeight + 2 + 'px';
};
$('days').addEventListener('focusin', (e) => {
	if (e.target.dataset.o !== undefined) snap();
});
$('days').addEventListener('input', (e) => {
	const x = e.target,
		o = +x.dataset.o,
		s = trip().stops[+x.dataset.i];
	if (!s || !can()) return;
	const p = (s.plan ||= []);
	while (p.length <= o) p.push('');
	p[o] = x.value;
	while (p.length && !p.at(-1)) p.pop();
	if (!p.length) delete s.plan;
	grow(x);
	save();
});
$('days').addEventListener('click', (e) => {
	const g = e.target.closest('[data-go]');
	if (g) select(+g.dataset.go);
});
$('view').addEventListener('click', (e) => {
	const b = e.target.closest('button');
	if (!b) return;
	view = b.value;
	keep('view', view);
	days();
});

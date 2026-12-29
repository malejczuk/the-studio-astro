// The day-by-day plan.

// Day by day: one row per date, with what is planned and any travel that day
function dayRows(t) {
	const n = t.stops;
	if (!n.length) return [];
	let b = 0;
	const base = n.map((s) => {
			const x = b;
			b += s.days;
			return x;
		}),
		st = t.start ? pd(t.start) : null,
		R = [];
	for (let D = 0; D <= Math.min(b, 400); D++) {
		let i = n.length - 1,
			o = n[i].days;
		if (D < b) {
			i = n.findIndex((s, k) => base[k] <= D && D < base[k] + s.days);
			o = D - base[i];
		}
		const date = st ? plus(st, D) : null;
		R.push({
			D,
			date,
			i,
			o,
			arr: n.map((_, k) => k).filter((k) => k && base[k] === D),
			trips: n.flatMap((s, k) =>
				(s.trips || []).filter((q) => (q.date ? date && q.date === iso(date) : base[k] + q.day === D)),
			),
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
			R.map((d) => {
				const s = t.stops[d.i],
					p = s.plan?.[d.o] || '',
					today = d.date && iso(d.date) === now;
				return `<li class="day${today ? ' today' : ''}"><div class="dn"><b>${d.date ? wd(d.date) : 'Day'}</b><span>${d.date ? fmt(d.date) : d.D + 1}</span></div><div class="db"><button class="nm" data-go="${d.i}"><b>${esc(s.n)}</b>${d.date ? `<span class="mut">${today ? 'Today' : 'Day ' + (d.D + 1)}</span>` : ''}</button>${d.arr.map((k) => `<div class="tr">${icon(t.stops[k].mode)}<span>${esc(hop(t, k))}</span></div>`).join('')}${d.trips.map((q) => `<div class="tr"><i class="dd"></i><span>Day trip to ${esc(q.n)}</span></div>`).join('')}${e ? `<textarea rows="1" id="p${d.i}-${d.o}" data-i="${d.i}" data-o="${d.o}" maxlength="2000" aria-label="Plan for ${d.date ? fmt(d.date) : 'day ' + (d.D + 1)}" placeholder="What’s the plan?">${esc(p)}</textarea>` : p ? `<p>${esc(p)}</p>` : ''}</div></li>`;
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

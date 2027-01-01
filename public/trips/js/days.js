// The itinerary: things to do in each place, and the day-by-day plan.

// A thing to do belongs to a stop. Its day, d, counts from arriving there (0), so it
// moves with the stop when dates change. With no day, or past the stay, it is "any day".
const stayBase = (t) => {
	let b = 0;
	return t.stops.map((s) => {
		const x = b;
		b += s.days;
		return x;
	});
};
const dayOf = (s, a) => (a.d !== undefined && a.d <= s.days ? a.d : null);
const todos = (s) => (s.todo || []).map((a, j) => ({ a, j })).filter((x) => x.a.t.trim());
const anyDay = (s) => todos(s).filter((x) => dayOf(s, x.a) === null);

// Day by day: a row for each day in each city, from the day you arrive to the day you leave.
// A day you travel is in both cities, so what you do before leaving stays with the city you leave.
// A stop with no nights set has one row. After it, D is null: nobody knows yet which day it is
function dayRows(t) {
	const base = stayBase(t),
		st = t.start ? pd(t.start) : null,
		last = t.stops.length - 1,
		R = [];
	t.stops.forEach((s, i) => {
		const ok = known(t, i);
		for (let o = 0; o <= s.days && base[i] + o <= 400; o++) {
			const D = base[i] + o,
				date = st && ok ? plus(st, D) : null,
				out = o === s.days && i < last,
				// A day trip dated outside its own stay goes with the city you are in that day. With no end
				// to the stay, or no date for it, a stop's own day trips go on its first row. One whose date
				// was hidden counts its day from arriving at its own stop
				trips =
					!ok || blank(t, i)
						? (s.trips || []).filter((q) =>
								q.day !== undefined && !blank(t, i) ? q.day === o : (q.date || q.day !== undefined) && !o,
							)
						: t.stops.flatMap((x, k) => {
								if (!known(t, k) || blank(t, k)) return [];
								const own = D >= base[k] && D <= base[k] + x.days;
								return (x.trips || []).filter((q) =>
									q.date ? date && q.date === iso(date) && (own ? k === i : !out) : k === i && q.day === o,
								);
							}),
				acts = todos(s).filter((x) => dayOf(s, x.a) === o),
				arr = o === 0 && i > 0;
			R.push({ D: ok ? D : null, date, i, o, arr, acts, trips, leaving: out && o > 0, bare: out && !arr && !acts.length && !trips.length && !s.plan?.[o] });
		}
	});
	return R;
}
const wd = (d) => d.toLocaleDateString('en-US', { weekday: 'short' });
const HOW = {
	land: '',
	bus: 'by bus',
	train: 'by train',
	car: 'by car',
	moto: 'by motorcycle',
	foot: 'on foot',
	air: 'by plane',
	sea: 'by boat',
};
const hop = (t, k) =>
	`${t.stops[k - 1].n} to ${t.stops[k].n}${loud(t.stops[k]).length ? ' via ' + loud(t.stops[k]).map((v) => v.n).join(' and ') : ''}, ${far(legMi(t, k))} ${HOW[t.stops[k].mode]}`.trim();
let view = pref('view', 'route');
// What has been typed in an "add" box but not added yet, so a redraw keeps it
const drafts = new Map();
const addId = (k, o) => `a${k}-${o ?? 'any'}`;
const dayName = (t, D) => {
	if (!t.start) return 'Day ' + D;
	const d = plus(pd(t.start), D);
	return `${wd(d)}, ${fmt(d)}`;
};
function item(t, k, { a, j }, e) {
	const s = t.stops[k],
		b = stayBase(t)[k],
		on = dayOf(s, a);
	if (!e) return `<li class="td"><div><p>${esc(a.t)}</p></div></li>`;
	const opts = Array.from(
		{ length: Math.min(s.days, 400) + 1 },
		(_, o) => `<option value="${o}" ${o === on ? 'selected' : ''}>${known(t, k) ? dayName(t, b + o) : `Day ${o} there`}</option>`,
	).join('');
	return `<li class="td ed"><div><textarea rows="1" id="t${k}-${j}" data-k="${k}" data-j="${j}" maxlength="300" aria-label="Thing to do">${esc(a.t)}</textarea></div><label class="when">${on === null ? '+ Day' : 'Move'}<select data-k="${k}" data-j="${j}" aria-label="Day for ${esc(a.t)}"><option value="">Any day</option>${opts}</select></label><button class="rmt" data-k="${k}" data-j="${j}" aria-label="Remove ${esc(a.t)}">×</button></li>`;
}
const adder = (k, o, label, hint) => {
	const id = addId(k, o);
	return `<div class="addt"><textarea rows="1" id="${id}" data-add="${k}" ${o === null ? '' : `data-on="${o}"`} aria-label="${esc(label)}" placeholder="${esc(hint)}">${esc(drafts.get(S.cur + id))}</textarea><button data-for="${id}" aria-label="${esc(label)}">+</button></div>`;
};
const ul = (x) => (x.length ? `<ul>${x.join('')}</ul>` : '');
function dayRow(t, d, e, now) {
	const p = t.stops[d.i].plan?.[d.o] || '',
		today = d.date && iso(d.date) === now,
		when = d.date ? fmt(d.date) : d.D === null ? `day ${d.o} there` : 'day ' + d.D;
	// Free text written before there were lists stays editable until it is emptied
	const note = !p
		? ''
		: e
			? `<textarea rows="1" class="plan" id="p${d.i}-${d.o}" data-i="${d.i}" data-o="${d.o}" maxlength="2000" aria-label="Plan for ${when}">${esc(p)}</textarea>`
			: `<p>${esc(p)}</p>`;
	return `<li class="day${today ? ' today' : ''}"><div class="dn">${d.D === null ? '' : `<b>${d.date ? wd(d.date) : 'Day'}</b><span>${d.date ? fmt(d.date) : d.D}</span>`}${today ? '<span>Today</span>' : ''}${d.leaving ? '<span>Leaving</span>' : ''}</div><div class="db">${d.arr ? `<div class="tr">${icon(t.stops[d.i].mode) || '<i></i>'}<span>${esc(hop(t, d.i))}</span></div>` : ''}${d.trips.map((q) => `<div class="tr"><i class="dd"></i><span>Day trip to ${esc(q.n)}</span></div>`).join('')}${note}${ul(d.acts.map((x) => item(t, d.i, x, e)))}${e ? adder(d.i, d.o, `Add something in ${t.stops[d.i].n} on ${when}`, 'Add to this day') : ''}</div></li>`;
}
function days(force) {
	const el = $('days'),
		t = trip(),
		e = can(),
		now = iso(new Date());
	document.body.classList.toggle('vd', view === 'days');
	setSeg('view', view);
	if (view !== 'days') return;
	if (!force && el.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
	const R = dayRows(t);
	el.innerHTML =
		(e && R.length && !t.start ? '<li class="mut">Set a start date above to see real dates here.</li>' : '') +
			(e && t.stops.some((s, i) => blank(t, i)) ? '<li class="mut">Set the nights at each stop to plan every day.</li>' : '') +
			t.stops
				.map((s, k) => {
					const any = anyDay(s);
					return `<li class="city" data-c="${k}"><button class="nm" data-go="${k}"><b>${esc(s.n)}</b><span class="mut">${[stay(t, k), s.days ? pl(s.days, 'night') : s.days === 0 && 'passing'].filter(Boolean).join(', ')}</span></button>${
						e || any.length
							? `<div class="any"><span class="mut">Any day</span>${ul(any.map((x) => item(t, k, x, e)))}${e ? adder(k, null, `Add things to do in ${s.n}`, 'Add ideas, or paste a list') : ''}</div>`
							: ''
					}<ol>${R.filter((d) => d.i === k && (e || !d.bare))
						.map((d) => dayRow(t, d, e, now))
						.join('')}</ol></li>`;
				})
				.join('') || (e ? '<li class="mut">Add some stops under Route first, then plan them here.</li>' : '');
	el.querySelectorAll('textarea').forEach(grow);
}
const grow = (x) => {
	x.style.height = 'auto';
	x.style.height = x.scrollHeight + 2 + 'px';
};
// One line is one thing to do, so a pasted list becomes many
function addTodo(box) {
	const k = +box.dataset.add,
		o = box.dataset.on === undefined ? {} : { d: +box.dataset.on },
		lines = box.value
			.split('\n')
			.map((x) =>
				x
					.replace(/^\s*(?:[-*•]|\d{1,3}[.)])\s+/, '')
					.trim()
					.slice(0, 300),
			)
			.filter(Boolean);
	if (!lines.length || !trip().stops[k] || !can()) return;
	const id = box.id;
	drafts.delete(S.cur + id);
	edit((t) => (t.stops[k].todo ||= []).push(...lines.map((x) => ({ t: x, ...o }))));
	days(true);
	$(id)?.focus();
}
// From the map: open the itinerary at one stop
function showTodo(k) {
	view = 'days';
	keep('view', view);
	select(-1);
	days(true);
	if (phone()) setSheet('full');
	document.querySelector(`#days [data-c="${k}"]`)?.scrollIntoView({ block: 'start' });
}
$('days').addEventListener('focusin', (e) => {
	const d = e.target.dataset;
	if (d.o !== undefined || d.j !== undefined) snap();
});
$('days').addEventListener('input', (e) => {
	const x = e.target;
	if (x.tagName !== 'TEXTAREA' || !can()) return;
	grow(x);
	if (x.dataset.add !== undefined) {
		drafts.set(S.cur + x.id, x.value);
		if (x.value.includes('\n')) addTodo(x);
		return;
	}
	if (x.dataset.j !== undefined) {
		const a = trip().stops[+x.dataset.k]?.todo?.[+x.dataset.j];
		if (!a) return;
		a.t = x.value.replace(/\n+/g, ' ');
		save();
		return;
	}
	const o = +x.dataset.o,
		s = trip().stops[+x.dataset.i];
	if (!s) return;
	const p = (s.plan ||= []);
	while (p.length <= o) p.push('');
	p[o] = x.value;
	while (p.length && !p.at(-1)) p.pop();
	if (!p.length) delete s.plan;
	save();
});
$('days').addEventListener('keydown', (e) => {
	if (e.key === 'Enter' && e.target.dataset.j !== undefined) {
		e.preventDefault();
		e.target.blur();
	}
});
$('days').addEventListener('change', (e) => {
	const x = e.target;
	if (x.tagName !== 'SELECT') return;
	edit((t) => {
		const a = t.stops[+x.dataset.k].todo[+x.dataset.j];
		if (x.value === '') delete a.d;
		else a.d = +x.value;
	});
	days(true);
});
// Keeps the keyboard up on a phone when + is tapped
$('days').addEventListener('pointerdown', (e) => {
	if (e.target.closest('[data-for]')) e.preventDefault();
});
$('days').addEventListener('click', (e) => {
	const g = e.target.closest('[data-go]'),
		add = e.target.closest('[data-for]'),
		rm = e.target.closest('.rmt');
	if (g) select(+g.dataset.go);
	else if (add) {
		const box = $(add.dataset.for);
		if (box.value.trim()) addTodo(box);
		else box.focus();
	} else if (rm) {
		edit((t) => {
			const s = t.stops[+rm.dataset.k];
			s.todo.splice(+rm.dataset.j, 1);
			if (!s.todo.length) delete s.todo;
		});
		days(true);
		say('Removed. Undo brings it back.');
	}
});
$('view').addEventListener('click', (e) => {
	const b = e.target.closest('button');
	if (!b) return;
	view = b.value;
	keep('view', view);
	days();
});

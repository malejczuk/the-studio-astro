// The itinerary: the one place to plan a stop. Its dates and nights, things to do day by day, notes, hikes and day trips.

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

// Days have a date or a number once the trip has a start date or any nights, as far as they can be worked out
const numbered = (t, i) => known(t, i) && !!(t.start || timed(t));

// Day by day: a row for each day in each city, from the day you arrive to the day you leave.
// A day you travel is in both cities, so what you do before leaving stays with the city you leave.
// A stop with no nights set has one row. After it, D is null: nobody knows yet which day it is. A loose row is
// the only one at a stop and has no day, so it says nothing that "any day" doesn't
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
			const n = numbered(t, i);
			R.push({ D: n ? D : null, loose: !n && !s.days, date, i, o, arr, acts, trips, leaving: out && o > 0, bare: out && !arr && !acts.length && !trips.length && !s.plan?.[o] });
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
function item(t, k, { a, j }) {
	const s = t.stops[k],
		b = stayBase(t)[k],
		on = dayOf(s, a),
		free = !numbered(t, k) && !s.days && on === null; // no days to choose from
	const opts = Array.from(
		{ length: Math.min(s.days, 400) + 1 },
		(_, o) => `<option value="${o}" ${o === on ? 'selected' : ''}>${numbered(t, k) ? dayName(t, b + o) : `Day ${o} there`}</option>`,
	).join('');
	return `<li class="td ed"><div><textarea rows="1" id="t${k}-${j}" data-k="${k}" data-j="${j}" maxlength="300" aria-label="Thing to do">${esc(a.t)}</textarea></div>${free ? '' : `<label class="when">${on === null ? '+ Day' : 'Move'}<select data-k="${k}" data-j="${j}" aria-label="Day for ${esc(a.t)}"><option value="">Any day</option>${opts}</select></label>`}<button class="rmt" data-k="${k}" data-j="${j}" aria-label="Remove ${esc(a.t)}">×</button></li>`;
}
const adder = (k, o, label, hint) => {
	const id = addId(k, o);
	return `<div class="addt"><textarea rows="1" id="${id}" data-add="${k}" ${o === null ? '' : `data-on="${o}"`} aria-label="${esc(label)}" placeholder="${esc(hint)}">${esc(drafts.get(S.cur + id))}</textarea><button data-for="${id}" aria-label="${esc(label)}">+</button></div>`;
};
const ul = (x) => (x.length ? `<ul>${x.join('')}</ul>` : '');
function dayRow(t, d, now) {
	const p = t.stops[d.i].plan?.[d.o] || '',
		today = d.date && iso(d.date) === now,
		when = d.date ? fmt(d.date) : d.D === null ? `day ${d.o} there` : 'day ' + d.D;
	// Free text written before there were lists stays editable until it is emptied
	const note = !p
		? ''
		: `<textarea rows="1" class="plan" id="p${d.i}-${d.o}" data-i="${d.i}" data-o="${d.o}" maxlength="2000" aria-label="Plan for ${when}">${esc(p)}</textarea>`;
	if (d.loose && !d.arr && !d.trips.length && !p && !d.acts.length) return '';
	return `<li class="day${today ? ' today' : ''}${d.loose ? ' loose' : ''}"><div class="dn">${d.D === null ? '' : `<b>${d.date ? wd(d.date) : 'Day'}</b><span>${d.date ? fmt(d.date) : d.D}</span>`}${today ? '<span>Today</span>' : ''}${d.leaving ? '<span>Leaving</span>' : ''}</div><div class="db">${d.arr ? `<div class="tr">${icon(t.stops[d.i].mode) || '<i></i>'}<span>${esc(hop(t, d.i))}</span></div>` : ''}${d.trips.map((q) => `<div class="tr"><i class="dd"></i><span>Day trip to ${esc(q.n)}</span></div>`).join('')}${note}${ul(d.acts.map((x) => item(t, d.i, x)))}${d.loose ? '' : adder(d.i, d.o, `Add something in ${t.stops[d.i].n} on ${when}`, 'Add to this day')}</div></li>`;
}
// Which stops have their notes, hikes and day trips unfolded, and where a day trip is being added
const opened = new Set();
let adding = -1;
// A date, with a Clear button once it is set: browsers don't all offer a way to empty one
const dateBox = (id, label, name, data, v, x, clear) =>
	`<div class="date"><label class="mut" for="${id}">${label}</label>${v && clear ? `<button class="clr" data-clr="${id}" aria-label="Clear: ${esc(name)}">Clear</button>` : ''}<input type="date" id="${id}" ${data} aria-label="${esc(name)}" value="${v}" ${x}></div>`;
// Arriving, leaving and nights
function stayRow(t, k) {
	const ds = dates(t),
		s = t.stops[k],
		n = esc(s.n),
		a = ds && known(t, k) ? iso(ds[k][0]) : '';
	const b = ds && known(t, k + 1) ? iso(ds[k][1]) : '';
	return `<div class="two">${dateBox(`ar${k}`, 'Arrive', `Arrive in ${s.n}`, `data-arr="${k}"`, a, '', true)}${dateBox(`lv${k}`, 'Leave', `Leave ${s.n}`, `data-lve="${k}"`, b, a ? `min="${a}"` : '', !isHome(t, k))}</div><div class="row st"><button id="nl${k}" data-step="-1" data-k="${k}" aria-label="${s.days === 0 ? `Clear the nights in ${n}` : `One night less in ${n}`}" ${s.days === null ? 'disabled' : ''}>−</button><input id="ni${k}" data-nights="${k}" inputmode="numeric" aria-label="Nights in ${n}" placeholder="–" value="${s.days ?? ''}"><button id="np${k}" data-step="1" data-k="${k}" aria-label="One night more in ${n}">+</button><span>${s.days === 1 ? 'night' : 'nights'}</span></div>`;
}
// A place someone put on the map themselves has no name or figures but theirs. at: "stop" or "stop,day trip"
const pinRow = (at, q) => {
	const box = (f, l, v, x = 'inputmode="numeric"') => `<label class="mut">${l}<input id="p${f}${at}" data-pin="${at}" data-f="${f}" ${x} value="${esc(v)}"></label>`;
	return q.pin
		? `<div class="pf">${box('n', 'Place name', q.n, 'maxlength="80"')}${box('ele', `Elevation (${unit === 'km' ? 'm' : 'ft'})`, q.ele === null ? '' : Math.round(unit === 'km' ? q.ele : ft(q.ele)))}${box('pop', 'Population', q.pop ?? '')}</div>`
		: '';
};
const moreSum = (s) => {
	const h = s.hikes || [],
		has = [
			s.note.trim() && 'Notes',
			h.length && pl(h.length, 'hike'),
			s.trips?.length && pl(s.trips.length, 'day trip'),
		].filter(Boolean);
	return has.join(', ') || (s.pin ? 'Add notes, hikes, day trips or place details' : 'Add notes, hikes or day trips');
};
function more(t, k) {
	const s = t.stops[k],
		h = s.hikes || [],
		tr = s.trips || [],
		end = !k || k === t.stops.length - 1;
	const box = (x) => `<details class="more" data-more="${k}" ${opened.has(S.cur + k) ? 'open' : ''}><summary>${moreSum(s)}</summary><div>${x}</div></details>`;
	const dist1 = (id, v, x) => `<input id="${id}" ${x} inputmode="decimal" aria-label="Distance" placeholder="0" value="${esc(v)}"><span>${unit}</span>`,
		dn = drafts.get(S.cur + 'hn' + k) ?? '',
		dd = drafts.get(S.cur + 'hd' + k) ?? '',
		ds = dates(t),
		lim = ds && known(t, k) ? `min="${iso(ds[k][0])}"${blank(t, k) ? '' : ` max="${iso(ds[k][1])}"`}` : '';
	return box(
		`${pinRow(k, s)}<label class="mut">Notes<textarea rows="2" id="no${k}" data-note="${k}" maxlength="8000" placeholder="What was it like?">${esc(s.note)}</textarea></label>
<div class="hk"><b>Hikes</b>${h.map((x, j) => `<div><input id="hn${k}-${j}" data-hn="${k},${j}" aria-label="Hike name" maxlength="80" value="${esc(x.n)}">${dist1(`hd${k}-${j}`, hk(x.km, 0), `data-hk="${k},${j}"`)}<button data-hx="${k},${j}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}<div><input id="hn${k}" data-hnew="${k}" aria-label="New hike name" maxlength="80" placeholder="Add a hike" value="${esc(dn)}">${dist1('hd' + k, dd, `data-hnew="${k}"`)}<button data-hadd="${k}" aria-label="Add hike">+</button></div></div>
<div><b>Day trips</b>${tr.map((q, j) => `<div class="trp" data-t="${k},${j}"><button class="dt" data-trip="${k},${j}"><i></i><span>${esc(q.n)}</span><span class="mut">${q.date ? '' : tripDay(t, k, q)}</span></button><button class="rmt" data-tx="${k},${j}" aria-label="Remove ${esc(q.n)}">×</button>${pinRow(k + ',' + j, q)}${dateBox(`td${k}-${j}`, 'Date', `Date of the day trip to ${q.n}`, `data-td="${k},${j}"`, q.date || '', lim, true)}<textarea rows="1" id="tn${k}-${j}" data-tn="${k},${j}" maxlength="8000" aria-label="Notes on ${esc(q.n)}" placeholder="Notes">${esc(q.note)}</textarea></div>`).join('')}<div class="adt">${adding === k ? `<input id="dq" type="text" role="combobox" aria-expanded="false" aria-controls="dhits" autocomplete="off" aria-label="Add a day trip from ${esc(s.n)}" placeholder="Where to?"><ul class="hits" id="dhits" role="listbox" hidden></ul>` : `<button id="at${k}" data-at="${k}">+ Day trip</button>`}</div></div>
${end ? `<label class="ck"><input type="checkbox" id="hm${k}" data-home="${k}" ${s.home ? 'checked' : ''}><span>${k ? 'End' : 'Start'} point only: leave it out of the distance, countries and places</span></label>` : ''}
<div class="row"><button data-mv="${k},${k - 1}" ${k ? '' : 'disabled'}>Move earlier</button><button data-mv="${k},${k + 1}" ${k < t.stops.length - 1 ? '' : 'disabled'}>Move later</button></div>`,
	);
}
// A box reports its change just as another one is clicked. Redrawing then would take away what is being
// clicked, so wait for the click to finish
let held = false,
	due = false,
	mute = false;
let changed = null;
// Something already typed in the next box would be lost too. Its own change brings the redraw
const typing = () => {
	const x = document.activeElement;
	return x?.tagName === 'INPUT' && x !== changed && $('days').contains(x) && x.dataset.hnew === undefined && x.type !== 'checkbox' && x.value !== x.defaultValue;
};
const redrawDays = () => typing() || days(true);
const later = () => setTimeout(() => (held ? (due = true) : redrawDays()));
const change = (f) => {
	mute = true;
	f();
	mute = false;
	later();
};
addEventListener('pointerdown', () => (held = true), true);
for (const x of ['pointerup', 'pointercancel'])
	addEventListener(
		x,
		() =>
			setTimeout(() => {
				held = false;
				if (due) redrawDays();
			}),
		true,
	);
function days(force) {
	if (mute) return;
	const el = $('days'),
		t = trip(),
		// Only for your own trips. One to look at shows its plans in the route, whatever you last chose for yours
		on = view === 'days' && can(),
		now = iso(new Date());
	document.body.classList.toggle('vd', on);
	setSeg('view', view);
	if (!on) return;
	if (!force && el.contains(document.activeElement) && /^(TEXTAREA|INPUT)$/.test(document.activeElement.tagName)) return;
	due = false;
	const R = dayRows(t);
	const was = document.activeElement,
		fo = el.contains(was) && was.id,
		sel = fo && was.selectionStart != null && [was.selectionStart, was.selectionEnd];
	if (!t.stops[adding]) adding = -1;
	el.innerHTML =
		(R.length && !t.start ? '<li class="mut">Set a start date above to see real dates here.</li>' : '') +
			(t.stops.some((s, i) => blank(t, i)) ? '<li class="mut">Set the nights at each stop to plan every day.</li>' : '') +
			t.stops
				.map((s, k) => {
					const any = anyDay(s);
					return `<li class="city" data-c="${k}"><div class="ch"><button class="nm" data-go="${k}"><b>${esc(s.n)}</b><span class="mut">${[stay(t, k), s.days ? pl(s.days, 'night') : passing(t, k) && 'passing'].filter(Boolean).join(', ')}</span></button><button class="rmt" data-rs="${k}" title="Remove ${esc(s.n)}" aria-label="Remove ${esc(s.n)} from the trip">×</button></div>${stayRow(t, k)}<div class="any"><span class="mut">Any day</span>${ul(any.map((x) => item(t, k, x)))}${adder(k, null, `Add things to do in ${s.n}`, 'Add ideas, or paste a list')}</div><ol>${R.filter((d) => d.i === k)
						.map((d) => dayRow(t, d, now))
						.join('')}</ol>${more(t, k)}</li>`;
				})
				.join('') || '<li class="mut">Add some stops under Route first, then plan them here.</li>';
	el.querySelectorAll('textarea').forEach(grow);
	if ($('dq')) {
		const k = adding;
		combo(
			$('dq'),
			$('dhits'),
			() => [trip().stops[k], true],
			(x) => addDay(k, x),
			(x) => {
				adding = -1;
				startPin(x, k);
				days(true);
			},
		);
	}
	if (fo && $(fo)) {
		$(fo).focus({ preventScroll: true });
		// Moving to a box with Tab selects what is in it, so typing replaces it. Keep that
		if (sel && $(fo).selectionStart != null) $(fo).setSelectionRange(...sel);
	}
}
const grow = (x) => {
	// Folded away, it has no height to measure
	if (!x.checkVisibility()) return;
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
// From the map: open the itinerary at one stop, or at one of its day trips
function showTodo(k, j = -1) {
	view = 'days';
	keep('view', view);
	if (j >= 0) opened.add(S.cur + k);
	// On a phone the list covers the map. On a computer both fit, so the card stays
	if (phone()) select(-1);
	days(true);
	if (phone()) setSheet('full');
	document.querySelector(j >= 0 ? `#days [data-t="${k},${j}"]` : `#days [data-c="${k}"]`)?.scrollIntoView({ block: 'start' });
}
// A date at stop i can only be set once the nights at every stop before it are
function needs(t, i) {
	if (known(t, i)) return false;
	const k = t.stops.findIndex((s, k) => blank(t, k));
	say(`Set the nights in ${t.stops[k].n} first.`);
	return true;
}
// Stays follow on from each other, so a date moves the neighbor's edge too
function leave(i, b) {
	const t = trip(),
		ds = dates(t);
	if (needs(t, i)) return;
	if (!ds) {
		if (blank(t, i)) {
			say('Set the day you arrive first.');
				return;
		}
		edit((t) => {
			t.start = iso(plus(b, -d3.sum(t.stops.slice(0, i + 1), (s) => s.days)));
		});
		return;
	}
	const n = gap(ds[i][0], b);
	if (n < 0 || n > 3650) {
		say('That is before you arrived.');
		return;
	}
	edit((t) => {
		t.stops[i].days = n;
	});
}
function arrive(i, a) {
	const t = trip(),
		ds = dates(t);
	// With a start date, arriving here sets the nights at the stop before, so that one may be blank
	if (needs(t, ds && i ? i - 1 : i)) return;
	if (!ds) {
		edit((t) => {
			t.start = iso(plus(a, -d3.sum(t.stops.slice(0, i), (s) => s.days)));
		});
		return;
	}
	const pre = i ? gap(ds[i - 1][0], a) : 0,
		own = gap(a, ds[i][1]);
	if (pre < 0 || pre > 3650) {
		say(`That is before you got to ${t.stops[i - 1].n}.`);
		return;
	}
	edit((t) => {
		if (i) t.stops[i - 1].days = pre;
		else t.start = iso(a);
		if (t.stops[i].days !== null && own > 0 && own <= 3650) t.stops[i].days = own;
	});
	if (i) say(`${t.stops[i - 1].n} now ends the day you arrived.`);
}
// From the itinerary you stay there, and on a computer the map shows where it is. A place pointed out on the map shows there
function addDay(i, x, onMap) {
	const { days: _, mode, ...q } = x;
	if (!trip().stops[i]) return;
	adding = -1;
	opened.add(S.cur + i);
	edit((t) => (t.stops[i].trips ||= []).push({ ...q, note: '' }));
	if (onMap || !phone()) {
		S.sel = i;
		closeUp(i);
	}
	days(true);
	if (!onMap) $(`td${i}-${trip().stops[i].trips.length - 1}`)?.focus({ preventScroll: true });
	say(`Added ${q.n} as a day trip.`);
}
// Dates follow from the trip's start and the nights before, so clearing one clears what it came from
function clearDate(d) {
	const t = trip(),
		k = +(d.arr ?? d.lve);
	if (d.td !== undefined) {
		const [i, j] = pair(d.td);
		return edit((t) => {
			delete t.stops[i].trips[j].date;
			delete t.stops[i].trips[j].day;
		});
	}
	if (d.lve !== undefined) {
		edit((t) => (t.stops[k].days = null));
		return say(`The nights in ${t.stops[k].n} are blank now. Undo brings them back.`);
	}
	if (!k || isHome(t, k - 1)) {
		edit((t) => (t.start = ''));
		return say('The trip has no start date now. Undo brings it back.');
	}
	edit((t) => (t.stops[k - 1].days = null));
	say(`The nights in ${t.stops[k - 1].n} are blank now, so there is no arrival date here. Undo brings it back.`);
}
const pair = (x) => x.split(',').map(Number);
const toNum = (v) => {
	v = v.trim().replace(/\s|km|mi/gi, '');
	v = /^\d+,\d{1,2}$/.test(v) ? v.replace(',', '.') : v.replace(/,/g, '');
	return v !== '' && +v >= 0 && +v < 10000 ? +v : null;
};
const setNights = (k, n) =>
	edit((t) => {
		t.stops[k].days = n === null ? null : Math.max(0, Math.min(3650, Math.round(n) || 0));
	});
function addHike(k) {
	const a = S.cur + 'hn' + k,
		b = S.cur + 'hd' + k,
		n = (drafts.get(a) || '').trim(),
		d = drafts.get(b) || '',
		v = toNum(d);
	if (!n && !d.trim()) return $('hn' + k).focus();
	if (v === null) {
		say('How long was the hike? Enter the distance as a number.');
		return $('hd' + k).focus();
	}
	drafts.delete(a);
	drafts.delete(b);
	edit((t) => (t.stops[k].hikes ||= []).push({ n: n || 'Hike', km: toKm(v) }));
	days(true);
	$('hn' + k).focus();
}
$('days').addEventListener('focusin', (e) => {
	const d = e.target.dataset;
	if ([d.o, d.j, d.note, d.tn].some((x) => x !== undefined)) snap();
});
// The card may be open beside the itinerary, so it shows what is typed right away
const typed = () => {
	save();
	if (S.sel >= 0) card();
};
// A date emptied with the keyboard counts once you leave it: until then it may be on its way to another date
$('days').addEventListener('focusout', (e) => {
	const x = e.target;
	if (x.type !== 'date' || x.value || !x.defaultValue || !x.isConnected || !can()) return;
	if (x.validity.badInput) later();
	else change(() => clearDate({ ...x.dataset }));
});
$('days').addEventListener('input', (e) => {
	const x = e.target;
	if (!can()) return;
	if (x.dataset.hnew !== undefined) drafts.set(S.cur + x.id, x.value);
	if (x.tagName !== 'TEXTAREA') return;
	grow(x);
	if (x.dataset.add !== undefined) {
		drafts.set(S.cur + x.id, x.value);
		if (x.value.includes('\n')) addTodo(x);
		return;
	}
	if (x.dataset.note !== undefined || x.dataset.tn !== undefined) {
		const [k, j] = pair(x.dataset.note ?? x.dataset.tn),
			s = trip().stops[k],
			on = j === undefined ? s : s?.trips?.[j];
		if (!on) return;
		on.note = x.value;
		typed();
		x.closest('.more').querySelector('summary').textContent = moreSum(s);
		return;
	}
	if (x.dataset.j !== undefined) {
		const a = trip().stops[+x.dataset.k]?.todo?.[+x.dataset.j];
		if (!a) return;
		a.t = x.value.replace(/\n+/g, ' ');
		typed();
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
	typed();
});
$('days').addEventListener('keydown', (e) => {
	if (e.key === 'Enter' && e.target.dataset.j !== undefined) {
		e.preventDefault();
		e.target.blur();
	} else if (e.key === 'Enter' && e.target.dataset.hnew !== undefined) {
		const k = e.target.dataset.hnew;
		if (e.target.id === 'hn' + k) $('hd' + k).focus();
		else addHike(+k);
	} else if (e.key === 'Escape' && e.target.id === 'dq') {
		const k = adding;
		adding = -1;
		days(true);
		$('at' + k)?.focus();
		e.stopPropagation();
	}
});
// Opening and closing doesn't bubble, so listen on the way down
$('days').addEventListener(
	'toggle',
	(e) => {
		const k = e.target.dataset.more;
		if (k === undefined) return;
		opened[e.target.open ? 'add' : 'delete'](S.cur + k);
		e.target.querySelectorAll('textarea').forEach(grow);
	},
	true,
);
$('days').addEventListener('change', (e) => {
	const x = e.target,
		d = x.dataset,
		// While a year is being typed the box reports years like 0002
		day = DAY.test(x.value) && x.value >= '1900' ? pd(x.value) : null;
	if (!can()) return;
	changed = x;
	if (d.nights !== undefined) {
		const v = x.value.trim();
		// Nothing, or a dash like the one a blank box shows, means not set. Anything else that isn't a number changes nothing
		return change(() => /^[-–—−]*$/.test(v) ? setNights(+d.nights, null) : Number.isNaN(+v) || setNights(+d.nights, +v));
	}
	if (d.arr !== undefined) return day && change(() => arrive(+d.arr, day));
	if (d.lve !== undefined) return day && change(() => leave(+d.lve, day));
	if (d.home !== undefined) return change(() => setHome(+d.home, x.checked));
	if (d.pin !== undefined) {
		const [k, j] = pair(d.pin),
			v = x.value.trim(),
			n = v.replace(/[, ]/g, ''),
			num = n === '' || !Number.isFinite(+n) ? null : +n;
		return change(() =>
			edit((t) => {
				const q = j === undefined ? t.stops[k] : t.stops[k].trips[j];
				if (d.f === 'n') q.n = v || 'Unnamed place';
				else if (d.f === 'ele') q.ele = num === null || unit === 'km' ? num : num / 3.28084;
				else q.pop = num;
			}),
		);
	}
	if (d.td !== undefined) {
		const [k, j] = pair(d.td);
		if (day)
			change(() =>
				edit((t) => {
					const q = t.stops[k].trips[j];
					delete q.day;
					q.date = x.value;
				}),
			);
		return;
	}
	if (d.hn !== undefined || d.hk !== undefined) {
		const [k, j] = pair(d.hn ?? d.hk),
			v = toNum(x.value);
		if (d.hk !== undefined && v === null) say('Enter the distance as a number.');
		return change(() => {
			if (d.hn !== undefined) edit((t) => (t.stops[k].hikes[j].n = x.value.trim() || 'Hike'));
			else if (v !== null) edit((t) => (t.stops[k].hikes[j].km = toKm(v)));
		});
	}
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
		rm = e.target.closest('.rmt[data-k]'),
		b = e.target.closest('button'),
		d = b?.dataset || {};
	if (g) select(+g.dataset.go);
	else if (d.trip) {
		const [k, j] = pair(d.trip);
		select(k);
		S.day = j;
		card();
		redraw();
	} else if (d.step) {
		// One less than 0 is not set: a phone's number keyboard has no dash
		const n = trip().stops[+d.k].days + +d.step;
		setNights(+d.k, n < 0 ? null : n);
		days(true);
	} else if (d.at) {
		adding = +d.at;
		days(true);
		$('dq').focus();
	} else if (d.clr) {
		clearDate({ ...$(d.clr).dataset });
		days(true);
		$(d.clr)?.focus({ preventScroll: true });
	} else if (d.mv) {
		const [k, o] = pair(d.mv),
			was = [k, o].map((i) => opened.has(S.cur + i));
		[o, k].forEach((i, n) => opened[was[n] ? 'add' : 'delete'](S.cur + i));
		moveStop(k, o);
		days(true);
		document.querySelector(`#days [data-c="${o}"]`).scrollIntoView({ block: 'start' });
		say(`Moved ${trip().stops[o].n}. Undo puts it back.`);
	} else if (d.rs) {
		const k = +d.rs,
			{ n } = trip().stops[k];
		S.sel = S.day = S.close = -1;
		for (const x of [...opened]) if (x.startsWith(S.cur)) opened.delete(x);
		edit((t) => t.stops.splice(k, 1));
		days(true);
		say(`Removed ${n}. Undo brings it back.`);
	} else if (d.hadd) addHike(+d.hadd);
	else if (d.hx || d.tx) {
		const [k, j] = pair(d.hx || d.tx),
			f = d.hx ? 'hikes' : 'trips',
			{ n } = trip().stops[k][f][j];
		if (d.tx && S.sel === k) S.day = -1;
		edit((t) => {
			const s = t.stops[k];
			s[f].splice(j, 1);
			if (!s[f].length) delete s[f];
		});
		days(true);
		say(`Removed ${n}. Undo brings it back.`);
	}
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

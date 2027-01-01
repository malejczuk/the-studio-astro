// The card for one stop on the map, and moving stops. What you plan there is edited in the itinerary (days.js).

// Detail card
function place() {
	const c = $('card');
	if (c.hidden || cw <= 0 || phone()) return;
	if (S.close >= 0) {
		c.style.left = cw - c.offsetWidth - 12 + 'px';
		c.style.top = '66px';
		return;
	}
	const p =
		S.day >= 0 ? dayDots().find((d) => d.i === S.sel && d.j === S.day)?.p || G.at[S.sel] : G.at[S.sel];
	if (!p) return;
	const { x, y } = M.project(p),
		r = (S.day >= 0 ? 7 : rad(trip().stops[S.sel].days)) + 16,
		w = c.offsetWidth,
		h = c.offsetHeight;
	let l = x + r;
	if (l + w > cw - 10) l = x - r - w;
	if (l < 10) l = Math.max(10, Math.min(cw - w - 10, x - w / 2));
	c.style.left = l + 'px';
	c.style.top = Math.max(66, Math.min(ch - h - 10, y - h / 2)) + 'px';
}
// Units
let unit = pref('unit', 'km');
const far = (mi, d) => num(unit === 'km' ? mi * 1.609344 : mi) + (unit === 'km' ? ' km' : ' mi'),
	ft = (m) => m * 3.28084;
const hk = (km, u = 1) =>
		(Math.round((unit === 'km' ? km : km / 1.609344) * 10) / 10).toLocaleString('en-US') +
		(u ? (unit === 'km' ? ' km' : ' mi') : ''),
	toKm = (v) => (unit === 'km' ? v : v * 1.609344);
const high = (m, est) => {
	const v = unit === 'km' ? m : ft(m);
	return num(est ? Math.round(v / 10) * 10 : v) + (unit === 'km' ? ' m' : ' ft');
};
// A visitor sees no figures for a place that has none, such as a forest camp
const figs = (s, e) =>
	!e && !can() && s.ele === null && !s.pop
		? ''
		: `<div><dt>Elevation${s.pin && e ? (unit === 'km' ? ' (m)' : ' (ft)') : ''}</dt><dd>${s.pin && e ? `<input id="ce" inputmode="numeric" aria-label="Elevation" value="${s.ele === null ? '' : Math.round(unit === 'km' ? s.ele : ft(s.ele))}">` : s.ele === null ? 'Unknown' : (s.est ? '~' : '') + high(s.ele, s.est)}</dd></div><div><dt>Population</dt><dd>${s.pin && e ? `<input id="cp" inputmode="numeric" aria-label="Population" value="${s.pop ?? ''}">` : s.pop ? num(s.pop) : 'Unknown'}</dd></div>`;
const starB = (s) =>
	can()
		? `<button class="star" id="sr" aria-pressed="${!!s.star}" aria-label="Favorite" title="Favorite">${s.star ? '★' : '☆'}</button>`
		: s.star
			? '<span class="star" title="Favorite">★</span>'
			: '';
const title = (s, e) =>
	`<button class="plain x" id="cx" aria-label="Close">×</button>${starB(s)}<div>${s.pin && e ? `<input id="cn" aria-label="Place name" value="${esc(s.n)}" maxlength="80" style="width:calc(100% - 84px);font-weight:600">` : `<h2>${esc(s.n)}</h2>`}<div>${esc([s.r, s.c].filter(Boolean).join(', '))}</div></div>`;
// What is planned at a stop, to read: ideas for any day, then each day that has something
function doing(t, i) {
	const any = anyDay(t.stops[i]).map((x) => x.a.t),
		byDay = dayRows(t)
			.filter((d) => d.i === i)
			.map((d) => [d.D === null ? `Day ${d.o} there` : dayName(t, d.D), [t.stops[i].plan?.[d.o], ...d.acts.map((x) => x.a.t)].filter((x) => x?.trim())])
			.filter((d) => d[1].length),
		part = (h, x) => `${h ? `<div class="mut">${h}</div>` : ''}<ul>${x.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>`;
	if (!any.length && !byDay.length) return '';
	return `<div class="do"><b>Things to do</b>${any.length ? part(byDay.length ? 'Any day' : '', any) : ''}${byDay.map(([h, x]) => part(h, x)).join('')}</div>`;
}
function card() {
	const c = $('card'),
		t = trip(),
		s = t.stops[S.sel];
	if (!s) {
		c.hidden = true;
		return;
	}
	c.hidden = false;
	const e = can(),
		i = S.sel,
		ds = dates(t),
		st = standing(t, i),
		d = same(i),
		q = S.day >= 0 ? s.trips?.[S.day] : null,
		on = (id, ev, f) => $(id)?.addEventListener(ev, f),
		get = (t) => (q ? t.stops[i].trips[S.day] : t.stops[i]);
	if (!q) S.day = -1;
	const up = S.close >= 0 && d.ids.includes(S.close),
		tr = s.trips || [],
		hks = s.hikes || [],
		plan = e ? '<button id="todo" class="go">Edit in itinerary</button>' : '',
		scr = c.scrollTop,
		was = c.dataset.k,
		key = i + ',' + S.day;
	c.dataset.k = key;
	if (q)
		c.innerHTML = `${title(q, e)}<div class="mut">Day trip from ${esc(s.n)}, ${far(dist(s, q))} away</div><dl>${figs(q, e)}</dl>
 ${tripDay(t, i, q) ? `<div><b>${tripDay(t, i, q, 1)}</b></div>` : ''}
 ${plan}
 ${q.note ? `<p>${esc(q.note)}</p>` : ''}
 <div class="row act"><button id="bk">Back to ${esc(s.n)}</button>${e ? '<button id="rm">Remove</button>' : ''}</div>`;
	else
		c.innerHTML = `${title(s, e)}
 <div class="nav"><button id="pv" ${i ? `aria-label="Previous stop, ${esc(t.stops[i - 1].n)}"` : 'disabled'}>‹ <span>${i ? esc(t.stops[i - 1].n) : 'Start'}</span></button><button id="fr">${up ? 'Zoom out' : 'Zoom in'}</button><button id="nx" ${t.stops[i + 1] ? `aria-label="Next stop, ${esc(t.stops[i + 1].n)}"` : 'disabled'}><span>${t.stops[i + 1] ? esc(t.stops[i + 1].n) : 'End'}</span> ›</button></div>
 ${d.ids.length > 1 ? `<div class="row act">${d.ids.map((q, j) => `<button id="v${j}" data-v="${q}" ${q === i ? 'class="go"' : ''}>${stay(t, q) || 'Visit ' + (j + 1)}</button>`).join('')}</div>` : ''}
 <dl class="f3">${timed(t) && (d.days || !d.ids.some((k) => t.stops[k].days === null)) ? `<div><dt>Nights</dt><dd>${num(d.days)}${d.ids.length > 1 ? `<small>over ${d.ids.length} visits</small>` : ''}</dd></div>` : ''}${s.pin && e ? '' : figs(s, e)}</dl>
 ${s.pin && e ? `<dl>${figs(s, e)}</dl>` : ''}
 <dl class="f2">${st ? `<div><dt>${st[0]}</dt><dd>${st[1]}${st[2] ? ` <small class="of">of ${st[2]}</small>` : ''}</dd></div>` : ''}${i ? `<div><dt>Getting here</dt><dd class="gh">${icon(s.mode)}${far(legMi(t, i))}</dd></div>` : ''}</dl>
 ${plan}
 ${doing(t, i)}
 ${s.note ? `<p>${esc(s.note)}</p>` : ''}
 ${hks.length ? `<div><b>Hikes, ${hk(d3.sum(hks, (x) => x.km))}</b>${hks.map((x) => `<div class="hv"><span>${esc(x.n)}</span><span>${hk(x.km)}</span></div>`).join('')}</div>` : ''}
 ${tr.length ? `<div><b>Day trips</b>${tr.map((q, j) => `<button class="dt" data-d="${j}" id="dt${j}"><i></i><span>${esc(q.n)}</span><span class="mut">${tripDay(t, i, q) ? tripDay(t, i, q) + ', ' : ''}${far(dist(s, q))}</span></button>`).join('')}</div>` : ''}
 ${e ? `<div class="row act"><button id="up" ${i ? '' : 'disabled'}>Move earlier</button><button id="dn" ${i < t.stops.length - 1 ? '' : 'disabled'}>Move later</button><button id="rm">Remove</button></div>` : ''}`;
	c.scrollTop = was === key ? scr : 0;
	on('cx', 'click', () => select(-1));
	on('bk', 'click', () => {
		S.day = -1;
		card();
		redraw();
	});
	on('todo', 'click', () => showTodo(i, S.day));
	on('fr', 'click', () => (up ? zoomOut() : closeUp(i)));
	on('pv', 'click', () => {
		select(i - 1);
		$('pv')?.focus();
	});
	on('nx', 'click', () => {
		select(i + 1);
		$('nx')?.focus();
	});
	on('sr', 'click', () => {
		edit((t) => {
			const x = get(t);
			if (x.star) delete x.star;
			else x.star = true;
		});
		$('sr')?.focus();
	});
	c.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => select(+b.dataset.v)));
	c.querySelectorAll('[data-d]').forEach(
		(b) =>
			(b.onclick = () => {
				const j = +b.dataset.d;
				if (!up) closeUp(i);
				S.sel = i;
				S.day = j;
				card();
				list();
				redraw();
			}),
	);
	if (!e) {
		place();
		return;
	}
	on('cn', 'change', (ev) =>
		edit((t) => {
			get(t).n = ev.target.value.trim() || 'Unnamed place';
		}),
	);
	const n = (v) => {
		v = v.replace(/[, ]/g, '');
		return v === '' || !Number.isFinite(+v) ? null : +v;
	};
	on('ce', 'change', (ev) =>
		edit((t) => {
			const v = n(ev.target.value);
			get(t).ele = v === null ? null : unit === 'km' ? v : v / 3.28084;
		}),
	);
	on('cp', 'change', (ev) =>
		edit((t) => {
			get(t).pop = n(ev.target.value);
		}),
	);
	on('up', 'click', () => moveStop(i, i - 1));
	on('dn', 'click', () => moveStop(i, i + 1));
	on('rm', 'click', () => {
		const j = S.day;
		if (q) {
			S.day = -1;
			edit((t) => {
				t.stops[i].trips.splice(j, 1);
				if (!t.stops[i].trips.length) delete t.stops[i].trips;
			});
		} else {
			S.sel = -1;
			S.close = -1;
			edit((t) => t.stops.splice(i, 1));
		}
		say(`Removed ${(q || s).n}. Undo brings it back.`);
	});
	place();
}
function setHome(i, on) {
	edit((t) => {
		if (on) t.stops[i].home = true;
		else delete t.stops[i].home;
	});
	say(on ? `${trip().stops[i].n} is left out of the totals.` : `${trip().stops[i].n} counts again.`);
}
function moveStop(a, b) {
	if (a === b) return;
	S.via = -1;
	const o = trip().stops,
		cur = o[S.sel],
		cl = o[S.close];
	edit((t) => {
		const [s] = t.stops.splice(a, 1);
		t.stops.splice(b, 0, s);
		S.sel = cur ? t.stops.indexOf(cur) : -1;
		S.close = cl ? t.stops.indexOf(cl) : -1;
	});
}

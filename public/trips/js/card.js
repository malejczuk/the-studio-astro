// The card for one stop, and moving stops and dates.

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
S.tab = pref('tab', 'info');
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
		P = e && S.tab === 'plan',
		hks = s.hikes || [],
		scr = c.scrollTop,
		was = c.dataset.k,
		key = i + S.tab + S.day;
	c.dataset.k = key;
	if (q)
		c.innerHTML = `${title(q, e)}<div class="mut">Day trip from ${esc(s.n)}, ${far(dist(s, q))} away</div><dl>${figs(q, e)}</dl>
 ${e ? `<label class="mut" for="dd">Date<input id="dd" type="date" value="${esc(q.date || '')}" ${ds && known(t, i) ? `min="${iso(ds[i][0])}"${blank(t, i) ? '' : ` max="${iso(ds[i][1])}"`}` : ''}></label>` : tripDay(t, i, q) ? `<div><b>${tripDay(t, i, q, 1)}</b></div>` : ''}
 ${e ? `<label class="mut">Notes<textarea id="cnote" maxlength="8000" placeholder="What was it like?">${esc(q.note)}</textarea></label>` : q.note ? `<p>${esc(q.note)}</p>` : ''}
 <div class="row act"><button id="bk">Back to ${esc(s.n)}</button>${e ? '<button id="rm">Remove</button>' : ''}</div>`;
	else
		c.innerHTML = `${title(s, P)}
 ${e ? `<div class="seg" id="tab" role="group" aria-label="Show"><button value="info" aria-pressed="${!P}">Info</button><button value="plan" aria-pressed="${P}">Plan</button></div>` : ''}
 <div class="nav"><button id="pv" ${i ? `aria-label="Previous stop, ${esc(t.stops[i - 1].n)}"` : 'disabled'}>‹ <span>${i ? esc(t.stops[i - 1].n) : 'Start'}</span></button><button id="fr">${up ? 'Zoom out' : 'Zoom in'}</button><button id="nx" ${t.stops[i + 1] ? `aria-label="Next stop, ${esc(t.stops[i + 1].n)}"` : 'disabled'}><span>${t.stops[i + 1] ? esc(t.stops[i + 1].n) : 'End'}</span> ›</button></div>
 ${d.ids.length > 1 ? `<div class="row act">${d.ids.map((q, j) => `<button id="v${j}" data-v="${q}" ${q === i ? 'class="go"' : ''}>${stay(t, q) || 'Visit ' + (j + 1)}</button>`).join('')}</div>` : ''}
 ${
		P
			? `<div class="two"><label class="mut">Arrive<input id="da" type="date" value="${ds && known(t, i) ? iso(ds[i][0]) : ''}"></label><label class="mut">Leave<input id="dl" type="date" value="${ds && known(t, i + 1) ? iso(ds[i][1]) : ''}" ${ds && known(t, i) ? `min="${iso(ds[i][0])}"` : ''}></label></div>
 <div class="row st"><button id="dm1" aria-label="One night less" ${s.days ? '' : 'disabled'}>−</button><input id="cd" inputmode="numeric" aria-label="Nights stayed" placeholder="–" value="${s.days ?? ''}"><button id="dp1" aria-label="One night more">+</button><span>${s.days === 1 ? 'night' : 'nights'}${d.ids.length > 1 ? ' this visit' : ''}</span></div>`
			: `<dl class="f3">${timed(t) && (d.days || !d.ids.some((k) => t.stops[k].days === null)) ? `<div><dt>Nights</dt><dd>${num(d.days)}${d.ids.length > 1 ? `<small>over ${d.ids.length} visits</small>` : ''}</dd></div>` : ''}${figs(s, P)}</dl>
 <dl class="f2">${st ? `<div><dt>${st[0]}</dt><dd>${st[1]}${st[2] ? ` <small class="of">of ${st[2]}</small>` : ''}</dd></div>` : ''}${i ? `<div><dt>Getting here</dt><dd class="gh">${icon(s.mode)}${far(legMi(t, i))}</dd></div>` : ''}</dl>`
 }
 ${P && s.pin ? `<dl>${figs(s, true)}</dl>` : ''}
 ${P && (!i || i === t.stops.length - 1) ? `<label class="ck"><input type="checkbox" id="hm" ${s.home ? 'checked' : ''}><span>${i ? 'End' : 'Start'} point only: leave it out of the distance, countries and places</span></label>` : ''}
 ${e || todos(s).length ? `<button id="todo">Things to do${todos(s).length ? ` (${todos(s).length})` : ''}</button>` : ''}
 ${e ? `<label class="mut">Notes<textarea id="cnote" maxlength="8000" placeholder="What was it like?">${esc(s.note)}</textarea></label>` : s.note ? `<p>${esc(s.note)}</p>` : ''}
 ${P ? `<div class="hk"><b>Hikes${s.hikes?.length ? `, ${hk(d3.sum(s.hikes, (x) => x.km))}` : ''}</b>${(s.hikes || []).map((x, j) => `<div><input data-hn="${j}" aria-label="Hike name" maxlength="80" value="${esc(x.n)}"><input data-hk="${j}" inputmode="decimal" aria-label="Distance" value="${hk(x.km, 0)}"><span>${unit}</span><button data-hx="${j}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}<div><input id="hn" aria-label="New hike name" maxlength="80" placeholder="Add a hike"><input id="hd" inputmode="decimal" aria-label="Distance" placeholder="0"><span>${unit}</span><button id="ha" aria-label="Add hike">+</button></div></div>` : hks.length ? `<div><b>Hikes, ${hk(d3.sum(s.hikes, (x) => x.km))}</b>${s.hikes.map((x) => `<div class="hv"><span>${esc(x.n)}</span><span>${hk(x.km)}</span></div>`).join('')}</div>` : ''}
 ${tr.length || P ? `<div><b>Day trips</b>${tr.map((q, j) => `<button class="dt" data-d="${j}" id="dt${j}"><i></i><span>${esc(q.n)}</span><span class="mut">${tripDay(t, i, q) ? tripDay(t, i, q) + ', ' : ''}${far(dist(s, q))}</span></button>`).join('')}${P ? `<input id="dq" type="text" role="combobox" aria-expanded="false" aria-controls="dhits" autocomplete="off" aria-label="Add a day trip" placeholder="Add a day trip"><ul class="hits" id="dhits" role="listbox" hidden></ul>` : ''}</div>` : ''}
 ${P ? `<div class="row act"><button id="up" ${i ? '' : 'disabled'}>Move earlier</button><button id="dn" ${i < t.stops.length - 1 ? '' : 'disabled'}>Move later</button><button id="rm">Remove</button></div>` : ''}`;
	c.scrollTop = was === key ? scr : 0;
	c.querySelectorAll('#tab button').forEach(
		(b) =>
			(b.onclick = () => {
				S.tab = b.value;
				keep('tab', S.tab);
				card();
				$('tab')?.querySelector(`[value=${S.tab}]`)?.focus();
			}),
	);
	on('cx', 'click', () => select(-1));
	on('bk', 'click', () => {
		S.day = -1;
		card();
		redraw();
	});
	on('todo', 'click', () => showTodo(i));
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
	on('hm', 'change', (ev) => setHome(i, ev.target.checked));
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
	const setD = (n) =>
		edit((t) => {
			t.stops[i].days = n === null ? null : Math.max(0, Math.min(3650, Math.round(n) || 0));
		});
	on('dm1', 'click', () => setD(s.days - 1));
	on('dp1', 'click', () => setD(s.days + 1));
	on('cd', 'change', (ev) => setD(ev.target.value.trim() ? +ev.target.value : null));
	on('da', 'change', (ev) => {
		if (DAY.test(ev.target.value)) arrive(i, pd(ev.target.value));
	});
	on('dl', 'change', (ev) => {
		if (DAY.test(ev.target.value)) leave(i, pd(ev.target.value));
	});
	on('dd', 'change', (ev) =>
		edit((t) => {
			const v = ev.target.value;
			delete get(t).day;
			if (DAY.test(v)) get(t).date = v;
			else delete get(t).date;
		}),
	);
	on('cnote', 'focus', () => snap());
	on('cnote', 'input', (ev) => {
		get(trip()).note = ev.target.value;
		save();
	});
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
	const dec = (v) => {
		v = v.trim().replace(/\s|km|mi/gi, '');
		v = /^\d+,\d{1,2}$/.test(v) ? v.replace(',', '.') : v.replace(/,/g, '');
		return v !== '' && +v >= 0 && +v < 10000 ? +v : null;
	};
	// Typing in a hike row must not redraw the card, or Tab would lose its place
	const quiet = (f) => {
		snap();
		f(trip().stops[i]);
		save();
		panel();
		list();
		const b = c.querySelector('.hk>b');
		if (b) b.textContent = `Hikes, ${hk(d3.sum(trip().stops[i].hikes || [], (x) => x.km))}`;
	};
	c.querySelectorAll('[data-hn]').forEach(
		(x) =>
			(x.onchange = () =>
				quiet((s) => {
					s.hikes[+x.dataset.hn].n = x.value.trim() || 'Hike';
				})),
	);
	c.querySelectorAll('[data-hk]').forEach(
		(x) =>
			(x.onchange = () => {
				const v = dec(x.value),
					h = trip().stops[i].hikes[+x.dataset.hk];
				if (v === null) {
					x.value = hk(h.km, 0);
					say('Enter the distance as a number.');
					return;
				}
				quiet(() => {
					h.km = toKm(v);
				});
			}),
	);
	c.querySelectorAll('[data-hx]').forEach(
		(x) =>
			(x.onclick = () =>
				edit((t) => {
					const h = t.stops[i].hikes;
					h.splice(+x.dataset.hx, 1);
					if (!h.length) delete t.stops[i].hikes;
				})),
	);
	if ($('hn')) {
		const d = S.hd?.i === i ? S.hd : (S.hd = { i, n: '', k: '' });
		$('hn').value = d.n;
		$('hd').value = d.k;
		$('hn').oninput = () => (d.n = $('hn').value);
		$('hd').oninput = () => (d.k = $('hd').value);
		const add = () => {
			const n = d.n.trim(),
				v = dec(d.k);
			if (!n && !d.k.trim()) {
				$('hn').focus();
				return;
			}
			if (v === null) {
				say('How long was the hike? Enter the distance as a number.');
				$('hd').focus();
				return;
			}
			S.hd = null;
			edit((t) => (t.stops[i].hikes ||= []).push({ n: n || 'Hike', km: toKm(v) }));
			$('hn')?.focus();
		};
		$('ha').onclick = add;
		$('hn').onkeydown = (e) => {
			if (e.key === 'Enter') $('hd').focus();
		};
		$('hd').onkeydown = (e) => {
			if (e.key === 'Enter') add();
		};
	}
	if ($('dq'))
		combo(
			$('dq'),
			$('dhits'),
			() => [s, true],
			(x) => addDay(i, x),
			(x) => startPin(x, i),
		);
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
// A date at stop i can only be set once the nights at every stop before it are
function needs(t, i) {
	if (known(t, i)) return false;
	const k = t.stops.findIndex((s, k) => blank(t, k));
	say(`Set the nights in ${t.stops[k].n} first.`);
	card();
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
			card();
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
		card();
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
		card();
		return;
	}
	edit((t) => {
		if (i) t.stops[i - 1].days = pre;
		else t.start = iso(a);
		if (t.stops[i].days !== null && own > 0 && own <= 3650) t.stops[i].days = own;
	});
	if (i) say(`${t.stops[i - 1].n} now ends the day you arrived.`);
}
function addDay(i, x) {
	const { days, mode, ...q } = x;
	if (!trip().stops[i]) return;
	edit((t) => (t.stops[i].trips ||= []).push({ ...q, note: '' }));
	S.sel = i;
	closeUp(i);
	say(`Added ${q.n} as a day trip.`);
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

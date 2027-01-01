// The side panel: totals, countries, favorites and the list of stops.

// Side panel
let dragged = false;
// The buttons on a leg, and the search box one of them opens. Pressing that one again closes it
function adders(i) {
	const on = S.via === i,
		what = S.ins ? 'Add a stop here' : 'Passing through',
		b = (id, ins, text) =>
			`<button class="addv" id="${id}${i}" data-v="${i}"${ins ? ' data-ins="1"' : ''} aria-expanded="${on && S.ins === ins}" aria-label="${ins ? 'Add a stop' : 'Add a place you pass through'} between ${esc(trip().stops[i - 1].n)} and ${esc(trip().stops[i].n)}">${text}</button>`;
	return (
		`<span class="adds">${b('p', true, '+ stop')}${b('w', false, '+ via')}</span>` +
		(on
			? `<div class="vq"><input id="vq" type="text" role="combobox" aria-expanded="false" aria-controls="vhits" autocomplete="off" aria-label="${what}" placeholder="${what}…"><ul class="hits" id="vhits" role="listbox" hidden></ul></div>`
			: '')
	);
}
// Someone else's trip has no Itinerary to switch to, so what is planned at a stop unfolds here
const unfolded = new Set();
function unfold(t, i) {
	const { n, html } = plans(t, i);
	return n
		? `<details class="more tk" data-tk="${i}" ${unfolded.has(S.cur + i) ? 'open' : ''}><summary>${n === 1 ? '1 thing' : n + ' things'} to do</summary><div class="do">${html}</div></details>`
		: '';
}
// Opening and closing doesn't bubble, so listen on the way down
$('stops').addEventListener(
	'toggle',
	(e) => {
		const i = e.target.dataset.tk;
		if (i !== undefined) unfolded[e.target.open ? 'add' : 'delete'](S.cur + i);
	},
	true,
);
function list() {
	const t = trip(),
		e = can(),
		ds = dates(t),
		now = new Date(),
		fo = document.activeElement?.id;
	$('stops').classList.toggle('ed', e);
	$('stops').innerHTML =
		t.stops
			.map((s, i) => {
				const r = Math.max(7, rad(s.days) * 1.25),
					o = t.stops[i - 1],
					fut = ds && ds[i][0] > now;
				return (
					(i
						? `<li class="leg${fut ? ' fut' : ''}">${line(s.mode, 1)}<div class="lg">${
								e
									? `<label class="md">${icon(s.mode)}<select id="m${i}" data-m="${i}" aria-label="How you got to ${esc(s.n)}">${Object.keys(
											MODES,
										)
											.map(
												(m) => `<option value="${m}" ${m === s.mode ? 'selected' : ''}>${MODES[m]}</option>`,
											)
											.join('')}</select></label>`
									: ICON[s.mode]
										? `<span class="md">${icon(s.mode)}${MODES[s.mode]}</span>`
										: ''
							}<span class="km">${far(legMi(t, i))}${counted(t, i) ? '' : ', not counted'}</span>${(s.via || []).map((v, j) => (v.quiet && !e ? '' : `<span class="via">via ${esc(v.n)}${e ? `<button class="vh" data-vh="${i},${j}" aria-label="${v.quiet ? 'Show' : 'Hide'} ${esc(v.n)} on the map">${v.quiet ? 'Show on map' : 'Hide on map'}</button><button data-vx="${i},${j}" aria-label="Remove ${esc(v.n)}">×</button>` : ''}</span>`)).join('')}${e ? adders(i) : ''}</div></li>`
						: '') +
					`<li class="stop${i === S.sel ? ' on' : ''}" data-s="${i}"><span class="dot"><i class="${fut ? 'fut' : ''}" style="width:${r}px;height:${r}px"></i></span><button class="nm" id="s${i}" data-go="${i}"><b>${esc(s.n)}</b><span class="mut">${esc([s.r, s.c].filter(Boolean).join(', '))}${s.trips?.length ? `<br>${pl(s.trips.length, 'day trip')}` : ''}${s.hikes?.length ? `<br>${pl(s.hikes.length, 'hike')}, ${hk(d3.sum(s.hikes, (x) => x.km))}` : ''}</span></button><span class="days">${ds && known(t, i) && ds[i][0] <= now && now < ds[i][1] ? '<em>You’re here</em>' : ''}${stay(t, i) ? `<b>${stay(t, i)}</b>` : ''}<span>${s.days ? pl(s.days, 'night') : timed(t) && s.days === 0 ? 'passing' : ''}</span></span>${e ? `<button class="star" id="f${i}" data-f="${i}" aria-pressed="${!!s.star}" aria-label="Favorite ${esc(s.n)}">${s.star ? '★' : '☆'}</button><span class="grip" title="Drag to reorder" aria-hidden="true"><svg viewBox="0 0 10 16"><circle cx="2" cy="2" r="1.500"/><circle cx="8" cy="2" r="1.500"/><circle cx="2" cy="8" r="1.500"/><circle cx="8" cy="8" r="1.500"/><circle cx="2" cy="14" r="1.500"/><circle cx="8" cy="14" r="1.500"/></svg></span>` : s.star ? '<span class="star">★</span>' : ''}${isHome(t, i) ? `<div class="hb">Not counted in the totals${e ? ` <button data-h="${i}" data-on="">Count it</button>` : ''}</div>` : e && t.stops.length > 2 && (!i || i === t.stops.length - 1) && s.cc !== t.stops[i ? i - 1 : 1].cc ? `<div class="hb"><button data-h="${i}" data-on="1">Leave out of totals</button></div>` : ''}${e ? '' : unfold(t, i)}</li>`
				);
			})
			.join('') ||
		'<li class="mut">No stops yet. Add your first city above, or paste the whole list.</li>';
	if ($('vq')) {
		combo(
			$('vq'),
			$('vhits'),
			() => [t.stops[S.via - 1], !S.ins],
			(x) => (S.ins ? insert : addVia)(S.via, x),
			(x) => (S.ins ? startPin(x, -1, -1, S.via) : startPin(x, -1, S.via)),
		);
		$('vq').onkeydown = ((f) => (k) => {
			if (k.key === 'Escape' && $('vhits').hidden) {
				S.via = -1;
				list();
			} else f(k);
		})($('vq').onkeydown);
		$('vq').focus({ preventScroll: true });
	} else if (fo && /^[mpswf]\d/.test(fo)) $(fo)?.focus({ preventScroll: true });
}
function addVia(i, x) {
	const { days, mode, ...q } = x;
	S.via = -1;
	const l = trip().stops[i].via?.at(-1);
	if (l && l.n === q.n && l.lat === q.lat) {
		list();
		return;
	}
	edit((t) => (t.stops[i].via ||= []).push(q));
	say(`Now going via ${q.n}.`);
}
$('stops').addEventListener('click', (e) => {
	const g = e.target.closest('[data-go]'),
		v = e.target.closest('[data-v]'),
		x = e.target.closest('[data-vx]'),
		q = e.target.closest('[data-vh]'),
		f = e.target.closest('[data-f]'),
		h = e.target.closest('[data-h]');
	// A search result has its own handler, and its data-h is not the one on “Count it”
	if (dragged || e.target.closest('.hits')) return;
	if (f)
		edit((t) => {
			const s = t.stops[+f.dataset.f];
			if (s.star) delete s.star;
			else s.star = true;
		});
	else if (h) setHome(+h.dataset.h, !!h.dataset.on);
	else if (x) {
		const [i, j] = x.dataset.vx.split(',').map(Number);
		edit((t) => {
			t.stops[i].via.splice(j, 1);
			if (!t.stops[i].via.length) delete t.stops[i].via;
		});
	} else if (q) {
		const [i, j] = q.dataset.vh.split(',').map(Number),
			{ n, quiet } = trip().stops[i].via[j];
		edit((t) => {
			const v = t.stops[i].via[j];
			if (v.quiet) delete v.quiet;
			else v.quiet = true;
		});
		say(quiet ? `${n} shows on the map again.` : `${n} is hidden. The route still goes that way.`);
	} else if (v) {
		const i = +v.dataset.v,
			ins = !!v.dataset.ins;
		S.via = S.via === i && S.ins === ins ? -1 : i;
		S.ins = ins;
		list();
		// Leave room under the box for the places it finds
		if (phone()) $('vq')?.scrollIntoView({ block: 'start' });
	} else if (g) select(+g.dataset.go);
});
$('stops').addEventListener('change', (e) => {
	const i = e.target.dataset.m;
	if (i)
		edit((t) => {
			t.stops[+i].mode = e.target.value;
		});
});
// Drag a row anywhere with a mouse; on a touch screen, by its handle, so the list still scrolls
{
	let from = -1,
		to = -1,
		y0 = 0,
		on = false,
		row = null,
		sy = 0;
	const L = $('stops'),
		S1 = $('side'),
		rows = () => [...L.querySelectorAll('.stop')];
	L.addEventListener('pointerdown', (e) => {
		dragged = false;
		const d = e.target.closest('.stop');
		if (
			!d ||
			!can() ||
			e.button ||
			e.target.closest('.star,.hb') ||
			(e.pointerType !== 'mouse' && !e.target.closest('.grip,.dot'))
		)
			return;
		from = to = +d.dataset.s;
		y0 = e.clientY;
		sy = S1.scrollTop;
		row = d;
		on = false;
	});
	L.addEventListener('pointermove', (e) => {
		if (from < 0) return;
		if (!on) {
			if (Math.abs(e.clientY - y0) < 5) return;
			on = dragged = true;
			L.setPointerCapture(e.pointerId);
			L.classList.add('dragging');
			row.classList.add('lift');
		}
		e.preventDefault();
		const b = S1.getBoundingClientRect();
		if (e.clientY < b.top + 44) S1.scrollTop -= 12;
		if (e.clientY > b.bottom - 44) S1.scrollTop += 12;
		row.style.transform = `translateY(${e.clientY - y0 + S1.scrollTop - sy}px)`;
		const r = rows();
		to = r.findIndex((x, i) => {
			if (i === from) return false;
			const b = x.getBoundingClientRect();
			return e.clientY < b.top + b.height / 2;
		});
		if (to < 0) to = r.length;
		const same = to === from || to === from + 1;
		r.forEach((x, i) => {
			x.classList.toggle('over', !same && i === to);
			x.classList.toggle('under', !same && to === r.length && i === r.length - 1);
		});
	});
	const end = (ok) => {
		if (from < 0) return;
		const f = from,
			t = to > from ? to - 1 : to,
			was = on;
		from = -1;
		on = false;
		L.classList.remove('dragging');
		if (!was) return;
		setTimeout(() => (dragged = false), 0);
		if (ok && t !== f && t >= 0) {
			moveStop(f, t);
			say('Moved. Undo puts it back.');
		} else list();
	};
	L.addEventListener('pointerup', () => end(true));
	L.addEventListener('pointercancel', () => end(false));
}
function panel() {
	const t = trip(),
		e = can(),
		ex = isEx();
	document.body.classList.toggle('ex', ex);
	const sh = shared();
	$('eg').hidden = !(ex || sh) || !(S.edit && S.ready);
	$('egt').textContent = sh
		? 'Someone shared this trip with you.'
		: 'This is an example route. Tap any dot to look around.';
	$('keepit').hidden = !sh;
	const only = e && !t.stops.length && S.trips.size < 2; // nothing to switch to, leave or delete yet
	$('bar').hidden = ex || only || (sh && S.trips.size < 2);
	$('showex').hidden = !e || t.stops.length > 0;
	$('new').hidden = !(S.edit && S.ready);
	$('share').hidden = $('video').hidden = t.stops.length < 1;
	$('view').hidden = !e;
	$('safe').hidden = !e;
	$('find').hidden = !e;
	$('del').hidden = !e || only;
	$('sd').hidden = !e;
	$('name').hidden = !e;
	$('h').hidden = e;
	$('h').textContent = t.name || 'Untitled trip';
	if (document.activeElement !== $('name')) $('name').value = t.name;
	if (document.activeElement !== $('start')) $('start').value = t.start;
	$('nostart').hidden = !t.start;
	$('start').setAttribute('value', t.start); // the blank style in index.html looks at the attribute
	$('pick').innerHTML = [...S.trips]
		.sort((a, b) => b[1].made - a[1].made)
		.map(([id, x]) => `<option value="${esc(id)}">${esc(x.name || 'Untitled trip')}</option>`)
		.join('');
	$('pick').value = S.cur ?? '';
	$('undo').disabled = !S.undo.length;
	$('redo').hidden = !e || !S.redo.length;
	$('undo').hidden = !e || (!t.stops.length && !S.undo.length);
	const n = t.stops,
		cn = core(t),
		ls = lands(t),
		days = d3.sum(cn, (s) => s.days),
		{ by, away, hikes, hikeKm } = byMode(t);
	$('make').hidden = n.length < 2;
	const ds = dates(t);
	$('when').textContent = !ds?.length
		? ''
		: known(t, n.length)
			? `${fmt(ds[0][0], 1)} to ${fmt(ds.at(-1)[1], 1)}`
			: `From ${fmt(ds[0][0], 1)}`;
	$('stats').innerHTML = n.length
		? [
				[new Set(cn.map((s) => s.lat + ',' + s.lon)).size, 'places'],
				[ls.length, 'countries'],
				...(timed(t) ? [[days, 'nights']] : []),
			]
				.map(
					([v, l]) =>
						`<div><dt>${v === 1 ? { places: 'place', countries: 'country', nights: 'night' }[l] : l}</dt><dd>${num(v)}</dd></div>`,
				)
				.join('')
		: '';
	$('modes').innerHTML =
		Object.keys(by)
			.filter((m) => by[m] > 0)
			.map((m) => `<div>${line(m)}<span>${MODES[m]}</span><b>${far(by[m])}</b></div>`)
			.join('') +
		(hikes
			? `<div><span class="hi">${icon('hike')}</span><span>${pl(hikes, 'hike')}</span><b>${hk(hikeKm)}</b></div>`
			: '') +
		(away
			? `<div class="mut"><span></span><span>Getting there and back</span><span>${far(away)}, not counted</span></div>`
			: '');
	$('lands').innerHTML = ls
		.map((l) => {
			const a = provs?.get(l.cc),
				k = new Set(
					l.stops
						.filter((s) => s.days !== 0 || !timed(t))
						.map((s) => provOf(s)?.id)
						.filter((x) => x !== undefined),
				).size;
			return `<li>${flag(l.cc)}<b>${esc(l.c)}</b><span class="mut">${[timed(t) && (l.nights || !l.stops.some((s) => s.days === null)) && pl(l.nights, 'night'), a && a.length > 1 && k && `${k} of ${a.length} provinces`].filter(Boolean).join(', ')}</span></li>`;
		})
		.join('');
	const fv = n
		.flatMap((s, i) => [
			...(s.star ? [[i, -1, s.n]] : []),
			...(s.trips || []).flatMap((q, j) => (q.star ? [[i, j, q.n]] : [])),
		])
		.filter((f, i, a) => a.findIndex((x) => x[2] === f[2]) === i);
	$('favs').innerHTML = fv.length
		? '<span class="star">★</span>' +
			fv.map(([i, j, x]) => `<button data-i="${i}" data-j="${j}">${esc(x)}</button>`).join('')
		: '';
	profile(t);
}
$('favs').addEventListener('click', (e) => {
	const b = e.target.closest('button');
	if (!b) return;
	select(+b.dataset.i);
	if (+b.dataset.j >= 0) {
		S.day = +b.dataset.j;
		card();
		redraw();
	}
});
function profile(t) {
	const n = core(t).filter((s) => s.ele !== null),
		b = $('prof');
	if (n.length < 2) {
		b.innerHTML = '';
		return;
	}
	const tot = d3.sum(n, (s) => Math.max(s.days, 0.4)) + (n.length - 1) * 0.8,
		hi = d3.max(n, (s) => s.ele),
		lo = Math.min(
			0,
			d3.min(n, (s) => s.ele),
		),
		top = n.find((s) => s.ele === hi),
		y = (e) => 76 - ((e - lo) / Math.max(hi - lo, 300)) * 70;
	let x = 0;
	const P = [];
	n.forEach((s, i) => {
		if (i) x += 0.8;
		P.push([x, y(s.ele)]);
		x += Math.max(s.days, 0.4);
		P.push([x, y(s.ele)]);
	});
	const d = 'M' + P.map((p) => ((p[0] / tot) * 340).toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
	b.innerHTML = `<div class="mut" style="margin-bottom:6px">Highest stop: <b style="color:var(--ink)">${esc(top.n)}, ${high(hi, top.est)}</b></div><svg viewBox="0 0 340 78" preserveAspectRatio="none" role="img" aria-label="Elevation over the trip"><path d="${d}L340 78L0 78Z" fill="var(--hill)"/><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
}

// Share links and the plain-text list.

// Sharing. The whole trip travels inside the link, after the #, so it is never sent to any server
const b64 = (u) => {
		let s = '';
		for (const c of u) s += String.fromCharCode(c);
		return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	},
	un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pack(t, notes, hide) {
	const o = clean(hide ? undated(t) : JSON.parse(JSON.stringify(t)));
	delete o.made;
	for (const s of o.stops) {
		if (!notes) delete s.note;
		else if (!s.note) delete s.note;
		for (const q of s.trips || []) if (!notes || !q.note) delete q.note;
		for (const x of [s, ...(s.trips || []), ...(s.via || [])])
			for (const k of ['pop', 'ele']) if (x[k] === null) delete x[k];
	}
	const u = new TextEncoder().encode(JSON.stringify(o));
	if (!window.CompressionStream) return 'j' + b64(u);
	return (
		'z' +
		b64(
			new Uint8Array(
				await new Response(
					new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw')),
				).arrayBuffer(),
			),
		)
	);
}
async function unpack(c) {
	let u = un64(c.slice(1));
	if (c[0] === 'z') {
		const rd = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),
			P = [];
		let n = 0;
		for (;;) {
			const { done, value } = await rd.read();
			if (done) break;
			n += value.length;
			if (n > 6e5) throw Error('too big');
			P.push(value);
		}
		u = new Uint8Array(await new Blob(P).arrayBuffer());
	}
	const o = JSON.parse(new TextDecoder().decode(u));
	if (!Array.isArray(o?.stops) || !o.stops.length || o.stops.length > 300) throw Error('not a trip');
	return clean(o);
}
const asText = (t) => {
	const out = [t.name || 'My trip'];
	for (const d of dayRows(t).filter((d) => !d.bare)) {
		const s = t.stops[d.i];
		out.push(
			'',
			`${d.date ? `${wd(d.date)}, ${fmt(d.date)}: ` : d.D === null ? '' : `Day ${d.D}: `}${s.n}`,
			...(d.arr ? [`  ${hop(t, d.i)}`] : []),
			...d.trips.map((q) => `  Day trip to ${q.n}`),
			...(s.plan?.[d.o] ? s.plan[d.o].split('\n').map((x) => '  ' + x) : []),
			...d.acts.map((x) => `  • ${x.a.t}`),
		);
	}
	for (const s of t.stops) {
		const any = anyDay(s);
		if (any.length) out.push('', `Any day in ${s.n}:`, ...any.map((x) => `  • ${x.a.t}`));
	}
	return out.join('\n');
};
const copy = async (x) => {
	try {
		await navigator.clipboard.writeText(x);
		return true;
	} catch {
		const a = document.createElement('textarea');
		a.value = x;
		$('sdlg').append(a);
		a.select();
		const ok = document.execCommand?.('copy');
		a.remove();
		return ok;
	}
};
let link = '',
	linkNo = 0;
// The same link with ?embed, in a frame as wide as the page it is pasted into. It keeps Provinces and
// Scale dots as they are set now
const embedLook = () => '?embed' + (showProv ? '' : '&prov=off') + (sized ? '' : '&sized=off');
const embedCode = (url, name) =>
	`<iframe src="${esc(url.replace('#t=', embedLook() + '#t='))}" title="${esc('Route map: ' + (name || 'My trip'))}" loading="lazy" style="display:block;width:100%;height:70vh;min-height:360px;max-height:600px;border:0;border-radius:8px"></iframe>`;
const relink = async () => {
	link = '';
	const no = ++linkNo,
		c = await pack(trip(), $('snote').checked, $('shide').checked).catch(() => '');
	// A box was changed while this link was being made, so a newer one is on its way
	if (no !== linkNo) return;
	link = c && location.origin + location.pathname + '#t=' + c;
	$('slen').textContent =
		link.length > 12000
			? 'This trip has a lot of text, so the link is very long and some chat apps may cut it off. Leaving notes out helps.'
			: '';
};
$('share').onclick = () => {
	$('sm').textContent = '';
	$('snote').checked = false;
	// Remembered on this device, so dates someone hid once don't slip into the next link
	$('shide').checked = pref('hidedates', 'off') === 'on';
	$('shidel').hidden = !trip().start && !trip().stops.some((s) => s.trips?.some((q) => q.date));
	relink();
	$('sdlg').showModal();
};
$('sx').onclick = () => $('sdlg').close();
$('snote').onchange = relink;
$('shide').onchange = () => {
	keep('hidedates', $('shide').checked ? 'on' : 'off');
	relink();
};
$('slink').onclick = async () => {
	if (!link) return;
	if (navigator.share && matchMedia('(pointer:coarse)').matches) {
		try {
			await navigator.share({ title: trip().name || 'My trip', url: link });
			return;
		} catch (e) {
			if (e?.name === 'AbortError') return;
		}
	}
	$('sm').textContent = (await copy(link))
		? 'Link copied. Paste it in any chat.'
		: 'Could not copy the link.';
};
$('sembed').onclick = async () => {
	if (!link) return;
	$('sm').textContent = (await copy(embedCode(link, trip().name)))
		? 'Embed code copied. Paste it into your page’s HTML.'
		: 'Could not copy the embed code.';
};
$('scopy').onclick = async () => {
	$('sm').textContent = (await copy(asText($('shide').checked ? undated(trip()) : trip())))
		? 'Copied. Paste it into WhatsApp or an email.'
		: 'Could not copy the list.';
};
const leaveShared = () => {
	if (EMBED) return;
	if (location.hash.startsWith('#t=')) history.replaceState(null, '', location.pathname);
	S.trips.delete('shared');
};
$('keepit').onclick = () => {
	if (EMBED) return;
	const t = JSON.parse(JSON.stringify(trip())),
		id = nid();
	leaveShared();
	t.made = Date.now();
	S.trips.set(id, t);
	S.cur = id;
	S.undo = [];
	S.redo = [];
	save(id);
	all();
	say('Saved to your trips.');
};

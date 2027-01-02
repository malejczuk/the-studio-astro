// Editing, undo, and saving on this device.

function all() {
	geom();
	const L = trip().stops.length;
	if (S.sel >= L) S.sel = -1;
	if (S.close >= L) S.close = -1;
	near1();
	panel();
	list();
	days();
	card();
	redraw();
}
let mt;
const say = (m, keep) => {
	$('msg').textContent = m;
	// The bottom of the panel is often out of sight, so anything but "Saved" also shows under the view buttons
	if (m !== 'Saved') $('tip').textContent = m;
	clearTimeout(mt);
	if (!keep) mt = setTimeout(() => ($('msg').textContent = $('tip').textContent = ''), 6000);
};

// Editing and saving
function snap() {
	const j = JSON.stringify(trip());
	if (S.undo.at(-1)?.j !== j) S.undo.push({ id: S.cur, j });
	if (S.undo.length > 60) S.undo.shift();
	$('undo').disabled = false;
}
function edit(f) {
	if (!can()) return;
	snap();
	f(trip());
	all();
	save();
}
// Undo and redo each keep the trip as it was before them on the other's list. Any other change empties the redo list, in save()
let back = false;
function swap(a, b) {
	// A box being typed in isn't redrawn, so leave it first
	document.activeElement?.blur();
	const now = (id) => JSON.stringify(S.trips.get(id));
	let u;
	do u = a.pop();
	while (u && (!S.trips.has(u.id) || u.j === now(u.id)));
	if (!u) return panel();
	b.push({ id: u.id, j: now(u.id) });
	S.cur = u.id;
	S.trips.set(u.id, JSON.parse(u.j));
	$('tip').textContent = ''; // what it said is no longer so
	back = true;
	all();
	save();
	back = false;
}
$('undo').onclick = () => swap(S.undo, S.redo);
$('redo').onclick = () => swap(S.redo, S.undo);
const dirty = new Set(),
	saving = new Set();
let busy = false,
	st;
function save(id = S.cur) {
	if (EMBED) return;
	if (!back) {
		S.redo = [];
		$('redo').hidden = true;
	}
	dirty.add(id);
	clearTimeout(st);
	st = setTimeout(flush, 700);
}
async function flush() {
	if (busy || !S.backend) return;
	busy = true;
	let bad = false;
	for (const id of [...dirty]) {
		const t = S.trips.get(id);
		dirty.delete(id);
		if (!t) continue;
		saving.add(id);
		try {
			await S.backend.set(id, JSON.parse(JSON.stringify(t)));
		} catch (e) {
			dirty.add(id);
			bad = e?.code || 'error';
		}
		saving.delete(id);
	}
	busy = false;
	if (bad === 'invalid_argument') {
		S.edit = false;
		dirty.clear();
		all();
		say('You can look at this trip but not change it.', true);
	} else if (bad) {
		say('Not saved yet. Trying again.', true);
		clearTimeout(st);
		st = setTimeout(flush, 5000);
	} else {
		if (dirty.size) flush();
		else say('Saved');
	}
}
// Don't lose the last edit when the page is reloaded, closed or, on a phone, put away: save it now, not in a moment
const saveNow = () => {
	clearTimeout(st);
	if (dirty.size) flush();
};
addEventListener('pagehide', () => {
	document.activeElement?.blur?.(); // a box reports what was typed in it only once you leave it
	saveNow();
});
document.addEventListener('visibilitychange', () => document.hidden && saveNow());
const nid = () => 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// A blank trip, kept on the device only once something in it changes
function emptyTrip() {
	const id = nid();
	S.trips.set(id, { name: 'My trip', start: '', made: Date.now(), stops: [] });
	return id;
}
function create() {
	if (EMBED) return;
	S.cur = emptyTrip();
	S.sel = S.day = S.close = -1;
	S.undo = [];
	S.redo = [];
	all();
	return S.cur;
}
$('new').onclick = () => {
	if (shared()) leaveShared();
	create();
	save();
	near1();
	fit();
	$('name').select();
};
// The example is offered on a trip without stops, and "Make my own" goes back to that trip
let from = null;
$('showex').onclick = () => {
	from = S.cur;
	S.cur = null;
	S.sel = S.day = S.close = -1;
	all();
	fit();
	$('side').scrollTop = 0;
};
$('mine').onclick = () => {
	if (isEx() && S.trips.has(from)) {
		S.cur = from;
		S.sel = S.day = S.close = -1;
		all();
		fit();
		return;
	}
	leaveShared();
	create();
	fit(0);
	loadPlaces();
	openPaste();
};
$('pick').onchange = (e) => {
	if (shared()) leaveShared();
	S.cur = e.target.value;
	S.sel = S.day = S.close = -1;
	all();
	fit();
};
$('name').onfocus = () => snap();
$('name').oninput = (e) => {
	trip().name = e.target.value;
	save();
	const o = $('pick').selectedOptions[0];
	if (o) o.textContent = e.target.value || 'Untitled trip';
};
$('start').onchange = (e) =>
	edit((t) => {
		t.start = e.target.value;
	});
$('nostart').onclick = (e) => {
	// It sits in the date's label, which would open the date picker
	e.preventDefault();
	$('start').value = '';
	edit((t) => (t.start = ''));
	say('The trip has no start date now. Undo brings it back.');
};
let arm = 0;
$('del').onclick = async () => {
	const b = $('del');
	if (!arm) {
		b.textContent = 'Delete for good?';
		arm = setTimeout(() => {
			arm = 0;
			b.textContent = 'Delete trip';
		}, 4000);
		return;
	}
	clearTimeout(arm);
	arm = 0;
	b.textContent = 'Delete trip';
	const id = S.cur;
	dirty.delete(id);
	while (busy) await sleep(80);
	try {
		await S.backend?.del(id);
	} catch {
		say('Could not delete it. Try again.');
		return;
	}
	S.trips.delete(id);
	S.undo = S.undo.filter((u) => u.id !== id);
	S.redo = S.redo.filter((u) => u.id !== id);
	newest();
	all();
	fit();
};
const newest = () => {
	S.cur = [...S.trips].filter((x) => x[0] !== 'shared').sort((a, b) => b[1].made - a[1].made)[0]?.[0] ?? (EMBED ? null : emptyTrip());
	S.sel = S.day = S.close = -1;
};

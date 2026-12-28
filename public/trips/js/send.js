// Sends a copy of each saved route to the site's owner, unless turned off. Only places, nights and travel modes.

const SENT = 'route-map-sent';
const sent = (() => {
	let o;
	try {
		o = JSON.parse(localStorage.getItem(SENT));
	} catch {}
	return { off: false, seen: false, ids: {}, todo: {}, gone: [], ...o };
})();
const keepSent = () => {
	try {
		localStorage.setItem(SENT, JSON.stringify(sent));
	} catch {}
};
const bare = ({ n, cc, lat, lon, pin }) => ({ n: pin ? '' : n, cc, lat, lon, pin });
const route = (t) => ({
	stops: t.stops.map((s) => ({
		...bare(s),
		days: s.days,
		mode: s.mode,
		via: s.via?.map(bare),
		trips: s.trips?.map(bare),
	})),
});
let sendTimer;
const later = () => {
	clearTimeout(sendTimer);
	// Long enough to read the notice and say no before anything leaves
	sendTimer = setTimeout(sendNow, 15000);
};
const call = async (id, options) => {
	const r = await fetch('/api/trips/' + id, options);
	if (!r.ok) throw Error(r.status);
};
async function sendNow() {
	try {
		while (sent.gone.length) {
			await call(sent.gone[0], { method: 'DELETE' });
			sent.gone.shift();
			keepSent();
		}
		for (const key of Object.keys(sent.todo)) {
			const t = S.trips.get(key);
			if (!sent.off && t?.stops.length > 1)
				await call((sent.ids[key] ||= crypto.randomUUID()), {
					method: 'PUT',
					body: JSON.stringify(route(t)),
				});
			delete sent.todo[key];
			keepSent();
		}
	} catch {
		// Offline, or the server said no. It is tried again after the next change or visit.
	}
}
const notice = () => {
	$('note').hidden = sent.off || sent.seen || !Object.keys(sent.todo).length;
	$('sending').textContent = sent.off
		? 'Your routes are not sent anywhere.'
		: 'A copy of each route (places, nights, how you travel, and your country) is sent to Kristoff, who runs this site. Notes, day plans, trip names and dates are not.';
	$('sendoff').textContent = sent.off ? 'Send my routes' : 'Stop sending and delete my copies';
};
// Called after a trip is saved on this device
function send(key) {
	const t = S.trips.get(key);
	if (sent.off || key === 'shared' || !(t?.stops.length > 1)) return;
	sent.todo[key] = 1;
	keepSent();
	notice();
	later();
}
// Called after a trip is deleted
function unsend(key) {
	if (sent.ids[key]) sent.gone.push(sent.ids[key]);
	delete sent.ids[key];
	delete sent.todo[key];
	keepSent();
	later();
}
const stopSending = () => {
	sent.off = true;
	sent.gone.push(...Object.values(sent.ids));
	sent.ids = {};
	sent.todo = {};
	keepSent();
	notice();
	sendNow();
};
$('noteok').onclick = () => {
	sent.seen = true;
	keepSent();
	notice();
};
$('noteno').onclick = stopSending;
$('sendoff').onclick = () => {
	if (!sent.off) return stopSending();
	sent.off = false;
	sent.seen = true;
	keepSent();
	for (const key of S.trips.keys()) send(key);
	notice();
};
notice();
addEventListener('online', later);
later();

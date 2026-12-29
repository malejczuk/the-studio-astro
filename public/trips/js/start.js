// Loads the map data and the saved trips, then starts the app. Must stay last.

connectMap();
setSheet('half', true);
geom();
panel();
list();
days();
d3.json('flags.json')
	.then((a) => {
		for (const [c, v] of a) flagSrc.set(c, 'data:image/svg+xml,' + encodeURIComponent(v));
		for (const [c, v] of flagSrc) {
			const i = new Image();
			i.src = v;
			flags.set(c, i);
		}
		panel();
	})
	.catch(() => {});
const loadProvs = () =>
	d3
		.json('provinces.json')
		.then((t) => {
			const m = new Map();
			topojson.feature(t, t.objects.p).features.forEach((f, i) => {
				f.id = i + 1;
				const a = f.properties.a;
				m.has(a) ? m.get(a).push(f) : m.set(a, [f]);
			});
			provs = m;
			panel();
			redraw();
		})
		.catch(() => {});
setTimeout(loadProvs, 900);
d3.json('world-50m.json')
	.then((t) => {
		if (geo) return;
		geo = build(t);
		const f = () => {
			feed(M);
			redraw();
		};
		if (M) {
			M.getSource('land') ? f() : M.once('load', f);
		}
	})
	.catch(() => {});
if (M)
	M.once('idle', () => {
		$('load').hidden = true;
	});

// Trips live in this browser only
const local = {
	KEY: 'route-map-trips',
	read() {
		try {
			return JSON.parse(localStorage.getItem(this.KEY)) || {};
		} catch {
			return {};
		}
	},
	put(o) {
		localStorage.setItem(this.KEY, JSON.stringify(o));
	},
	async set(id, t) {
		const o = this.read();
		o[id] = t;
		this.put(o);
	},
	async del(id) {
		const o = this.read();
		delete o[id];
		this.put(o);
	},
};
function begin() {
	S.ready = true;
	if (!S.trips.has(S.cur)) newest();
	const f = !isEx();
	all();
	if (f && cw) fit(0);
	if (can()) setTimeout(() => loadPlaces().catch(() => {}), 1200);
}

// Phones get their own share sheet, computers a normal download
const siteSave = {
	async save({ filename, data }) {
		const type = filename.endsWith('.mp4') ? 'video/mp4' : 'image/png',
			f = new File([data], filename, { type });
		if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
			try {
				await navigator.share({ files: [f] });
				return;
			} catch (e) {
				if (e?.name === 'AbortError') throw { code: 'declined' };
			}
		}
		const a = document.createElement('a');
		a.href = URL.createObjectURL(f);
		a.download = filename;
		document.body.append(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(a.href), 60000);
	},
};
$('png').hidden = $('video').hidden = false;
const savePicture = async (tell, route) => {
	tell('Drawing the image…', true);
	try {
		await siteSave.save({ filename: fname('.png'), data: await picture(route) });
		tell('Image saved.');
	} catch (e) {
		tell(e?.code === 'declined' ? 'Image not saved.' : 'The image could not be saved.');
	}
};
$('png').onclick = () => savePicture(say);
$('spng').onclick = async () => {
	$('spng').disabled = true;
	await savePicture((x) => ($('sm').textContent = x), true);
	$('spng').disabled = false;
};
$('svideo').onclick = () => {
	$('sdlg').close();
	$('video').click();
};
$('vsave').onclick = async () => {
	try {
		await siteSave.save({ filename: fname('.mp4'), data: made });
		$('vsave').textContent = 'Saved';
	} catch (e) {
		if (e?.code !== 'declined') $('vsave').textContent = 'Could not save, try again';
	}
};

(async () => {
	if (EMBED) {
		await startEmbed();
		return;
	}
	if (location.hash.startsWith('#t=')) {
		try {
			S.trips.set('shared', await unpack(location.hash.slice(3)));
			S.cur = 'shared';
			if (trip().stops.some((s) => s.plan || s.todo)) view = 'days';
		} catch {
			say('This link is incomplete, so the trip could not be opened. Ask for it again.', true);
		}
	}
	addEventListener('hashchange', () => {
		if (location.hash.startsWith('#t=')) location.reload();
	});
	navigator.storage?.persist?.().catch(() => {});
	S.edit = true;
	S.backend = local;
	for (const [id, t] of Object.entries(local.read())) S.trips.set(id, clean(t));
	begin();
})();

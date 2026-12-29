// Big map files are kept after the first visit, so the app opens with a weak signal. Page and code always try the network first.
const V = 'v4',
	BIG = /\/(sat|lib)\/|\.(json|png)$/;
self.addEventListener('install', (e) => {
	self.skipWaiting();
	e.waitUntil(
		caches
			.open(V)
			.then((c) =>
				c.addAll([
					'./',
					'js/core.js',
					'js/geometry.js',
					'js/roads.js',
					'js/map.js',
					'js/draw.js',
					'js/camera.js',
					'js/card.js',
					'js/route.js',
					'js/days.js',
					'js/share.js',
					'js/edit.js',
					'js/places.js',
					'js/paste.js',
					'js/replay.js',
					'js/export.js',
					'js/embed.js',
					'js/start.js',
					'lib/d3.min.js',
					'lib/topojson.min.js',
					'lib/maplibre-gl.js',
					'lib/maplibre-gl.css',
					'lib/mp4-muxer.js',
					'lib/fonts.css',
				]),
			),
	);
});
self.addEventListener('activate', (e) =>
	e.waitUntil(
		caches
			.keys()
			.then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x))))
			.then(() => self.clients.claim()),
	),
);
self.addEventListener('fetch', (e) => {
	const u = new URL(e.request.url);
	if (e.request.method !== 'GET' || u.origin !== location.origin) return;
	const keep = (r) => {
		if (r.ok) {
			const c = r.clone();
			caches
				.open(V)
				.then((x) => x.put(e.request, c))
				.catch(() => {});
		}
		return r;
	};
	e.respondWith(
		BIG.test(u.pathname)
			? caches.match(e.request).then((h) => h || fetch(e.request).then(keep))
			: fetch(e.request)
					.then(keep)
					.catch(() => caches.match(e.request).then((h) => h || caches.match('./'))),
	);
});

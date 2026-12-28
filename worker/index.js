// Takes in routes from the trip map. Everything else on the site is served as static files.
const MODES = ['land', 'car', 'moto', 'foot', 'air', 'sea'];
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const text = (v) => String(v ?? '').slice(0, 80);
const near = (v) => Math.round((Number(v) || 0) * 100) / 100; // about 1 km
// Only these fields are stored, whatever the browser sends
const place = (s) => ({
	n: s?.pin ? 'Pinned place' : text(s?.n),
	cc: text(s?.cc).slice(0, 2),
	lat: near(s?.lat),
	lon: near(s?.lon),
});
const list = (v) => (Array.isArray(v) ? v.slice(0, 100) : []);
const stop = (s) => ({
	...place(s),
	days: Math.min(999, Math.max(0, Number(s?.days) || 0)),
	mode: MODES.includes(s?.mode) ? s.mode : 'land',
	...(list(s?.via).length ? { via: list(s.via).map(place) } : {}),
	...(list(s?.trips).length ? { trips: list(s.trips).map(place) } : {}),
});
const reply = (status) => new Response(null, { status });

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const id = url.pathname.match(/^\/api\/trips\/([^/]+)$/)?.[1];
		if (!id) return env.ASSETS.fetch(request);
		if (!ID.test(id)) return reply(404);
		if (request.headers.get('origin') !== url.origin) return reply(403);
		// The address is only used to slow down floods. It is not stored.
		const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || '' });
		if (!success) return reply(429);

		if (request.method === 'DELETE') {
			await env.DB.prepare('DELETE FROM trips WHERE id = ?').bind(id).run();
			return reply(204);
		}
		if (request.method !== 'PUT') return reply(405);
		const body = await request.text();
		if (body.length > 100000) return reply(413);
		let stops;
		try {
			stops = JSON.parse(body).stops;
		} catch {
			return reply(400);
		}
		if (!Array.isArray(stops) || stops.length < 2 || stops.length > 300) return reply(400);
		await env.DB.prepare(
			`INSERT INTO trips (id, country, route) VALUES (?1, ?2, ?3)
			 ON CONFLICT (id) DO UPDATE SET country = ?2, route = ?3, updated = datetime('now')`,
		)
			.bind(id, request.cf?.country || null, JSON.stringify(stops.map(stop)))
			.run();
		return reply(204);
	},
};

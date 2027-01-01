// Saves the image and the video.

// A second, off-screen map draws pictures and video frames at full size
async function studio(w, h, px) {
	const el = document.createElement('div');
	el.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;
	document.body.append(el);
	const had = geo,
		m = makeMap(el, { interactive: false, pixelRatio: px, center: [15, 25], zoom: 2, maxTileCacheSize: 4 });
	await new Promise((r, j) => {
		m.once('load', r);
		setTimeout(() => j(Error('The map took too long to load')), 30000);
	}).catch((e) => {
		m.remove();
		el.remove();
		throw e;
	});
	// The map starts with the borders there are, so they are only sent again if better ones came in meanwhile
	if (geo !== had) feed(m);
	m.setFilter('seen', ['in', ['get', 'iso'], ['literal', seenIso()]]);
	m.setFilter('seenline', ['in', ['get', 'iso'], ['literal', seenIso()]]);
	const c = document.createElement('canvas');
	c.width = w * px;
	c.height = h * px;
	const g = c.getContext('2d', { alpha: false });
	return {
		m,
		c,
		async draw(cam, over, reach) {
			applyProv(m, reach);
			m.jumpTo(cam);
			m.redraw();
			const t = performance.now();
			while (!m.areTilesLoaded() && performance.now() - t < 6000) {
				await sleep(12);
				m.redraw();
			}
			m.redraw();
			g.setTransform(1, 0, 0, 1, 0, 0);
			g.fillStyle = '#05080d';
			g.fillRect(0, 0, c.width, c.height);
			g.drawImage(m.getCanvas(), 0, 0, c.width, c.height);
			over(g);
		},
		end() {
			if (!el.isConnected) return;
			m.remove();
			el.remove();
			c.width = c.height = 0; // gives the memory back at once
		},
	};
}
const fname = (x) =>
	(trip()
		.name.replace(/[^\p{L}\p{N} _-]/gu, '')
		.trim() || 'My trip') + x;
async function picture() {
	await roadsReady();
	const w = 1200,
		h = 900,
		st = await studio(w, h, 2);
	try {
		const one = S.close >= 0,
			t = trip(),
			mi = d3.sum(t.stops, (s, i) => (i && counted(t, i) ? legMi(t, i) : 0)),
			tot = known(t, t.stops.length - 1) ? d3.sum(core(t), (s) => s.days) : 0;
		await st.draw(
			one
				? whole(st.m, { top: 90, right: 200, bottom: 90, left: 200 }, closePts(), 10)
				: whole(st.m, {
						top: 80,
						right: 150,
						bottom: sumBox(w, h, (Math.min(w, h) / 400) * 0.62, 0, 0.62).bh + 60,
						left: 150,
					}),
			(g) => {
				paint(g, st.m, w, h, 2, { u: 1.5, keep: 1 });
				if (one) {
					g.font = '800 44px Overpass,sans-serif';
					g.fillStyle = '#fff';
					g.strokeStyle = '#08131d';
					g.lineWidth = 8;
					g.textBaseline = 'alphabetic';
					g.strokeText(t.stops[S.close].n, 40, 70);
					g.fillText(t.stops[S.close].n, 40, 70);
				} else {
					const u = Math.min(w, h) / 400;
					g.save();
					g.beginPath();
					g.rect(0, 0, w, h);
					g.clip();
					g.font = `800 ${26 * u}px Overpass,sans-serif`;
					g.textBaseline = 'alphabetic';
					g.lineJoin = 'round';
					g.strokeStyle = '#08131dd0';
					g.lineWidth = (6 * u) / 2;
					g.strokeText(t.name || 'My trip', 18 * u, 36 * u);
					g.fillStyle = '#fff';
					g.fillText(t.name || 'My trip', 18 * u, 36 * u);
					g.restore();
					stats(g, w, h, mi, tot);
				}
			},
		);
		return await new Promise((r) => st.c.toBlob(r, 'image/png'));
	} finally {
		st.end();
	}
}
function stats(g, w, h, mi, tot) {
	const c = document.createElement('canvas');
	c.width = w * 2;
	c.height = h * 2;
	const x = c.getContext('2d');
	hud(x, w, h, 2, { sum: 1, mi, day: tot }, tot, 0, 0.62, $('shide').checked);
	const y = Math.round((h - sumBox(w, h, (Math.min(w, h) / 400) * 0.62, 0, 0.62).bh - 40) * 2);
	g.setTransform(1, 0, 0, 1, 0, 0);
	g.drawImage(c, 0, y, w * 2, h * 2 - y, 0, y, w * 2, h * 2 - y);
	c.width = c.height = 0;
}

// Video, made one frame at a time so it never stutters
const SIZE = { tall: [540, 960], square: [540, 540], wide: [960, 540] };
let vs = { shape: 'tall', cam: 'follow', secs: 0 },
	making = null,
	made = null;
for (const k of ['shape', 'cam']) {
	setSeg('v' + k, vs[k]);
	onSeg('v' + k, (v) => {
		vs[k] = v;
		vlen();
	});
}
const vlen = () => {
	if (!M || !G.legs.length) return;
	const n = Math.round(film(M, vs.cam, 0, FP(cw, ch)).natural),
		v = vs.secs || n;
	$('vsec').max = Math.max(60, n * 2, v);
	$('vsec').value = v;
	$('vsn').value = v;
	$('vm').textContent = `An easy pace for this trip is ${n} seconds.`;
};
$('vsec').oninput = (e) => {
	vs.secs = +e.target.value;
	$('vsn').value = vs.secs;
};
$('vsn').onchange = (e) => {
	vs.secs = Math.max(4, Math.min(300, Math.round(+e.target.value) || 0));
	vlen();
};
const vstate = (s) => {
	$('vset').hidden = s !== 'set';
	$('vprog').hidden = s !== 'run';
	$('vout').hidden = s !== 'done';
	$('vgo').hidden = s !== 'set';
	$('vsave').hidden = s !== 'done';
	$('vagain').hidden = s !== 'done';
	$('vx').textContent = s === 'run' ? 'Stop' : 'Close';
};
$('video').onclick = $('svideo').onclick = () => {
	// The share box may not have been opened yet, and dates hidden there stay hidden here
	$('shide').checked = pref('hidedates', 'off') === 'on';
	$('vdate').hidden = !trip().start || $('shide').checked;
	$('sdlg').close();
	if (G.legs.length < 1) {
		say('Add at least two stops to make a video.');
		return;
	}
	if (show) stopFilm();
	S.close = -1;
	near1();
	select(-1);
	fit(300);
	getFine(false);
	vs.cam = camView;
	setSeg('vcam', camView);
	vstate('set');
	vlen();
	$('vdlg').showModal();
};
$('vagain').onclick = () => {
	vstate('set');
	vlen();
};
$('vx').onclick = () => $('vdlg').close();
$('vdlg').addEventListener('close', () => {
	if (making) making.stop = true;
	$('vid').pause();
});
async function pickCodec(w, h) {
	if (!window.VideoEncoder) return null;
	for (const [codec, mux] of [
		['avc1.640028', 'avc'],
		['avc1.4d0028', 'avc'],
		['avc1.42e028', 'avc'],
		['vp09.00.40.08', 'vp9'],
		['av01.0.08M.08', 'av1'],
	]) {
		const c = { codec, width: w, height: h, bitrate: 12e6, framerate: 30 };
		try {
			if ((await VideoEncoder.isConfigSupported(c)).supported) return { c, mux };
		} catch {}
	}
	return null;
}
async function render(onp, job) {
	const [w, h] = SIZE[vs.shape],
		px = 2,
		W = w * px,
		H = h * px,
		hide = $('shide').checked,
		k = await pickCodec(W, H);
	await roadsReady();
	if (!k) throw Error('This browser can’t make videos. Try Chrome, Edge or an up-to-date Safari.');
	await document.fonts?.load('800 20px Overpass').catch(() => {});
	for (let i = 0; !riv && i < 80; i++) await sleep(100);
	const st = await studio(w, h, px);
	let err = null,
		enc = null;
	try {
		const mux = new Mp4Muxer.Muxer({
				target: new Mp4Muxer.ArrayBufferTarget(),
				video: { codec: k.mux, width: W, height: H, frameRate: 30 },
				fastStart: 'in-memory',
			});
		enc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: (e) => (err = e) });
		enc.configure(k.c);
		const safe = vs.shape === 'tall' ? 56 : 0,
			f = film(st.m, vs.cam, vs.secs, FP(w, h, safe)),
			N = Math.round(f.dur * 30);
		for (let i = 0; i < N; i++) {
			if (job.stop) return null;
			if (err) throw err;
			const q = f.at(i / 30);
			await st.draw(
				q.cam,
				(g) => {
					paint(g, st.m, w, h, px, {
						film: q,
						keep: 1,
						u: 1.15,
						ds: vs.shape === 'tall' ? 1 : 0.72,
						block: hudBox(w, h, safe),
					});
					hud(g, w, h, px, q, f.total, safe, 1, hide);
				},
				q.i,
			);
			const fr = new VideoFrame(st.c, { timestamp: Math.round((i * 1e6) / 30), duration: 33333 });
			enc.encode(fr, { keyFrame: i % 60 === 0 });
			fr.close();
			while (enc.encodeQueueSize > 6) await sleep(4);
			if (i % 3 === 0) {
				onp(i / N);
				await sleep(0);
			}
		}
		await enc.flush();
		if (err) throw err;
		// Putting the file together needs room for a few copies of it, so the map goes first
		st.end();
		mux.finalize();
		return new Blob([mux.target.buffer], { type: 'video/mp4' });
	} finally {
		if (enc && enc.state !== 'closed') enc.close();
		st.end();
	}
}
$('vgo').onclick = async () => {
	const job = (making = { stop: false });
	vstate('run');
	$('vbar').value = 0;
	$('vpm').textContent = 'Getting the map ready…';
	let t0 = performance.now();
	try {
		const b = await render((p) => {
			$('vbar').value = p;
			const s = (performance.now() - t0) / 1000;
			if (!p) t0 = performance.now();
			$('vpm').textContent =
				p > 0.04
					? `${Math.round(p * 100)}%, about ${Math.max(1, Math.round(s / p - s))} seconds left. Keep this tab open.`
					: 'Drawing frames…';
		}, job);
		if (!b) return;
		made = b;
		if ($('vid').src) URL.revokeObjectURL($('vid').src);
		$('vid').src = URL.createObjectURL(b);
		vstate('done');
		$('vid')
			.play()
			.catch(() => {});
	} catch (e) {
		vstate('set');
		$('vm').textContent = e?.message || 'The video could not be made. Try again.';
	} finally {
		if (making === job) making = null;
	}
};

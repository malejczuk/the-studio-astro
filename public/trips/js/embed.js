// Embed mode: one shared route, read-only, for an iframe on another page.

// Called by start.js instead of loading saved trips. S.edit stays off and there is no backend.
async function startEmbed() {
	addEventListener('hashchange', () => location.reload());
	try {
		if (!location.hash.startsWith('#t=')) throw Error('no trip');
		S.trips.set('shared', await unpack(location.hash.slice(3)));
		S.cur = 'shared';
		plainMap();
	} catch {
		$('bad').hidden = false;
		$('tools').hidden = $('load').hidden = true;
		return;
	}
	begin();
	$('play').hidden = trip().stops.length < 2;
	// The normal share link: the same address without ?embed
	$('full').href = location.pathname + location.hash;
	$('full').hidden = false;
}

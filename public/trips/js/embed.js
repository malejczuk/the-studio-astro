// Embed mode: one shared route, read-only, for an iframe on another page.

// Called by start.js instead of loading saved trips. S.edit stays off and there is no backend.
async function startEmbed() {
	addEventListener('hashchange', () => location.reload());
	try {
		if (!location.hash.startsWith('#t=')) throw Error('no trip');
		S.trips.set('shared', await unpack(location.hash.slice(3)));
		S.cur = 'shared';
	} catch {
		$('bad').hidden = false;
		$('tools').hidden = $('load').hidden = true;
		return;
	}
	// Embeds have no View options, so this button sits with the others
	$('zi').before($('fit'));
	begin();
	$('play').hidden = trip().stops.length < 2;
	// Gives visitors something to press: the first stop's card, whose arrows lead through the rest
	$('first').hidden = !trip().stops.length;
	$('first').onclick = () => {
		select(isHome(trip(), 0) && trip().stops.length > 1 ? 1 : 0);
		// The button is gone now, so the keyboard moves on to the card
		$(trip().stops[S.sel + 1] ? 'nx' : 'cx').focus({ preventScroll: true });
	};
	// The normal share link: the same address without ?embed
	$('full').href = location.pathname + location.hash;
	$('full').hidden = false;
}

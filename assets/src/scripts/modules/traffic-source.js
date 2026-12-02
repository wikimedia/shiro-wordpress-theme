/**
 * Work out how a visitor reached the site, for the donate links.
 *
 * Pure function with no DOM or storage access, so it can be unit tested.
 */

/**
 * Get the traffic source of a page view.
 *
 * ChatGPT sometimes sends no referrer, but adds utm_source=chatgpt.com to its
 * links, so that parameter wins over the referrer.
 *
 * @param {Object} visit          The page view.
 * @param {string} visit.referrer document.referrer, possibly empty.
 * @param {string} visit.search   location.search.
 * @param {string} visit.hostname location.hostname.
 * @return {?string} The referring hostname as the browser reports it, such as
 *                   www.google.com, or `direct` when there is no referrer.
 *                   Null when the visitor came from another page of this site,
 *                   so the caller keeps its earlier answer.
 */
export const getVisitSource = ( { referrer, search, hostname } ) => {
	const utmSource = new URLSearchParams( search ).get( 'utm_source' ) || '';
	if ( utmSource.toLowerCase() === 'chatgpt.com' ) {
		return 'chatgpt.com';
	}

	let url;
	try {
		url = new URL( referrer );
	} catch {
		return 'direct';
	}
	if ( url.hostname === hostname ) {
		return null;
	}
	return url.hostname;
};

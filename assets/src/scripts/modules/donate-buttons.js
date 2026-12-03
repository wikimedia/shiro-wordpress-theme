import { getVisitSource } from './traffic-source';

const COOKIE_NAME = 'wmf_traffic_source';

/**
 * Read the stored traffic source from its cookie.
 *
 * @return {string|null} The stored source, or null when there is none.
 */
const readStoredSource = () => {
	const match = document.cookie.match( new RegExp( `(?:^|;\\s*)${ COOKIE_NAME }=([^;]*)` ) );
	return match ? decodeURIComponent( match[ 1 ] ) : null;
};

/**
 * Store the traffic source in a session cookie. Every tab shares it, and the
 * browser deletes it when the browser session ends.
 *
 * @param {string} source The traffic source.
 */
const storeSource = source => {
	const secure = window.location.protocol === 'https:' ? '; Secure' : '';
	document.cookie = `${ COOKIE_NAME }=${ encodeURIComponent( source ) }; path=/; SameSite=Lax${ secure }`;
};

/**
 * Work out how the visitor reached the site this browser session.
 *
 * A page reached from another page of this site, or by typing the address,
 * keeps the source stored by the first page, in this tab or any other. With
 * cookies blocked or unreadable, each page reports its own source.
 *
 * @return {string} The traffic source.
 */
export const getTrafficSource = () => {
	const current = getVisitSource( {
		referrer: document.referrer,
		search: window.location.search,
		hostname: window.location.hostname,
	} );

	if ( current && current !== 'direct' ) {
		try {
			storeSource( current );
		} catch {
			// Fall through to the per-page value.
		}
		return current;
	}

	try {
		return readStoredSource() || 'direct';
	} catch {
		return 'direct';
	}
};

/**
 * Add the traffic source to every link and form that goes to
 * donate.wikimedia.org. Links also get the page's wmf_source.
 *
 * @param {ParentNode} root          The element to search, usually document.
 * @param {string}     trafficSource The value for wmf_traffic_source.
 * @param {string}     objectId      The value for wmf_source on links.
 */
export const addTrafficSource = ( root, trafficSource, objectId ) => {
	root.querySelectorAll( '[href^="https://donate.wikimedia.org"]' ).forEach( link => {
		const url = new URL( link.href );
		url.searchParams.set( 'wmf_source', objectId );
		url.searchParams.set( 'wmf_traffic_source', trafficSource );
		link.href = url.toString();
	} );

	root.querySelectorAll( 'form[action^="https://donate.wikimedia.org"]' ).forEach( form => {
		let input = form.querySelector( 'input[name="wmf_traffic_source"]' );
		if ( ! input ) {
			input = document.createElement( 'input' );
			input.type = 'hidden';
			input.name = 'wmf_traffic_source';
			form.append( input );
		}
		input.value = trafficSource;
	} );
};

const init = () => {
	addTrafficSource( document, getTrafficSource(), window.shiro.object_id );
};

document.addEventListener( 'DOMContentLoaded', init );

if ( module.hot ) {
	module.hot.accept();
	init();
}

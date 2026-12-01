import { getVisitSource } from './traffic-source';

const STORAGE_KEY = 'wmf_traffic_source';

/**
 * Work out how the visitor reached the site this browser session.
 *
 * A page reached from another page of this site, or by typing the address,
 * keeps the source stored by the first page. sessionStorage throws in some
 * privacy modes, in which case each page reports its own source.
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
			window.sessionStorage.setItem( STORAGE_KEY, current );
		} catch {
			// Fall through to the per-page value.
		}
		return current;
	}

	try {
		return window.sessionStorage.getItem( STORAGE_KEY ) || 'direct';
	} catch {
		return current || 'direct';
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

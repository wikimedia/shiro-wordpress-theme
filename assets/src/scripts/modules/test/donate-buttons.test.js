// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addTrafficSource, getTrafficSource } from '../donate-buttons';

const setReferrer = referrer => {
	Object.defineProperty( document, 'referrer', { value: referrer, configurable: true } );
};

describe( 'getTrafficSource', () => {
	beforeEach( () => {
		window.sessionStorage.clear();
		window.history.replaceState( null, '', '/' );
		setReferrer( '' );
	} );

	afterEach( () => {
		vi.restoreAllMocks();
	} );

	it( 'stores an external referrer and keeps it on later pages of this site', () => {
		setReferrer( 'https://www.google.com/' );
		expect( getTrafficSource() ).toBe( 'www.google.com' );

		setReferrer( `${ window.location.origin }/about/` );
		expect( getTrafficSource() ).toBe( 'www.google.com' );
	} );

	it( 'keeps the stored source on a page with no referrer', () => {
		setReferrer( 'https://www.google.com/' );
		getTrafficSource();

		setReferrer( '' );
		expect( getTrafficSource() ).toBe( 'www.google.com' );
	} );

	it( 'replaces the stored source on a new external arrival', () => {
		setReferrer( 'https://www.google.com/' );
		getTrafficSource();

		setReferrer( 'https://www.facebook.com/' );
		expect( getTrafficSource() ).toBe( 'www.facebook.com' );
	} );

	it( 'reports direct with no referrer and nothing stored', () => {
		expect( getTrafficSource() ).toBe( 'direct' );
	} );

	it( 'reports the page source when storage throws', () => {
		vi.spyOn( Storage.prototype, 'setItem' ).mockImplementation( () => {
			throw new Error( 'blocked' );
		} );
		vi.spyOn( Storage.prototype, 'getItem' ).mockImplementation( () => {
			throw new Error( 'blocked' );
		} );

		setReferrer( 'https://www.google.com/' );
		expect( getTrafficSource() ).toBe( 'www.google.com' );

		setReferrer( `${ window.location.origin }/about/` );
		expect( getTrafficSource() ).toBe( 'direct' );
	} );
} );

describe( 'addTrafficSource', () => {
	beforeEach( () => {
		document.body.innerHTML = `
			<a id="query" href="https://donate.wikimedia.org/?appeal=WP25&wmf_medium=wmfSite">Donate</a>
			<a id="bare" href="https://donate.wikimedia.org">Donate</a>
			<a id="other" href="https://example.org/?a=1">Other</a>
			<form id="new" method="get" action="https://donate.wikimedia.org">
				<input type="hidden" name="wmf_source" value="5" />
			</form>
			<form id="existing" method="get" action="https://donate.wikimedia.org">
				<input type="hidden" name="wmf_traffic_source" value="old" />
			</form>
		`;
	} );

	it( 'appends the parameters to donate links and keeps the existing ones in order', () => {
		addTrafficSource( document, 'www.google.com', '12' );

		expect( document.getElementById( 'query' ).href ).toBe(
			'https://donate.wikimedia.org/?appeal=WP25&wmf_medium=wmfSite&wmf_source=12&wmf_traffic_source=www.google.com'
		);
		expect( document.getElementById( 'bare' ).href ).toBe(
			'https://donate.wikimedia.org/?wmf_source=12&wmf_traffic_source=www.google.com'
		);
		expect( document.getElementById( 'other' ).href ).toBe( 'https://example.org/?a=1' );
	} );

	it( 'adds one hidden field to donate forms and leaves their wmf_source alone', () => {
		addTrafficSource( document, 'chatgpt.com', '12' );
		addTrafficSource( document, 'chatgpt.com', '12' );

		[ 'new', 'existing' ].forEach( id => {
			const fields = document.querySelectorAll( `#${ id } input[name="wmf_traffic_source"]` );
			expect( fields ).toHaveLength( 1 );
			expect( fields[ 0 ].value ).toBe( 'chatgpt.com' );
		} );
		expect( document.querySelector( '#new input[name="wmf_source"]' ).value ).toBe( '5' );
	} );
} );

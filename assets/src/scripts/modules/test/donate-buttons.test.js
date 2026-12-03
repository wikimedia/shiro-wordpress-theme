// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addTrafficSource, getTrafficSource } from '../donate-buttons';

const setReferrer = referrer => {
	Object.defineProperty( document, 'referrer', { value: referrer, configurable: true } );
};

const clearCookie = () => {
	document.cookie = 'wmf_traffic_source=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
};

describe( 'getTrafficSource', () => {
	beforeEach( () => {
		clearCookie();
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

	it( 'stores the source in a session cookie for the whole site', () => {
		const set = vi.spyOn( document, 'cookie', 'set' );
		setReferrer( 'https://www.google.com/' );
		getTrafficSource();

		expect( set ).toHaveBeenCalledWith( 'wmf_traffic_source=www.google.com; path=/; SameSite=Lax' );
	} );

	it( 'keeps other cookies and reads only its own', () => {
		document.cookie = 'other=1; path=/';
		document.cookie = 'xwmf_traffic_source=nope; path=/';
		expect( getTrafficSource() ).toBe( 'direct' );

		setReferrer( 'https://www.google.com/' );
		getTrafficSource();
		setReferrer( '' );
		expect( getTrafficSource() ).toBe( 'www.google.com' );
		expect( document.cookie ).toContain( 'other=1' );
	} );

	it( 'reports direct when the stored cookie cannot be decoded', () => {
		document.cookie = 'wmf_traffic_source=%E0%A4%A; path=/';
		expect( getTrafficSource() ).toBe( 'direct' );
	} );

	it( 'reports the page source when the cookie getter and setter throw', () => {
		const blocked = () => {
			throw new DOMException( 'blocked', 'SecurityError' );
		};
		vi.spyOn( document, 'cookie', 'get' ).mockImplementation( blocked );
		vi.spyOn( document, 'cookie', 'set' ).mockImplementation( blocked );

		setReferrer( 'https://www.google.com/' );
		expect( getTrafficSource() ).toBe( 'www.google.com' );

		setReferrer( '' );
		expect( getTrafficSource() ).toBe( 'direct' );
	} );

	it( 'reports the page source when cookies are blocked', () => {
		vi.spyOn( document, 'cookie', 'get' ).mockReturnValue( '' );
		vi.spyOn( document, 'cookie', 'set' ).mockImplementation( () => {} );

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

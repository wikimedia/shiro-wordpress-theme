// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://localhost/"}
import { expect, it, vi } from 'vitest';

import { getTrafficSource } from '../donate-buttons';

it( 'marks the cookie Secure on https', () => {
	Object.defineProperty( document, 'referrer', { value: 'https://www.google.com/', configurable: true } );
	const set = vi.spyOn( document, 'cookie', 'set' );

	getTrafficSource();

	expect( set ).toHaveBeenCalledWith( 'wmf_traffic_source=www.google.com; path=/; SameSite=Lax; Secure' );
} );

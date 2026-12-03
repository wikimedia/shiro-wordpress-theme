import { describe, expect, it } from 'vitest';

import { getVisitSource } from '../traffic-source';

const HOST = 'wikimediafoundation.org';

describe( 'getVisitSource', () => {
	it.each( [
		[ 'Google', 'https://www.google.com/', '', 'www.google.com' ],
		[ 'Google with a path and a country TLD', 'https://www.google.co.uk/search?q=x', '', 'www.google.co.uk' ],
		[ 'Wikipedia', 'https://en.wikipedia.org/wiki/Foo', '', 'en.wikipedia.org' ],
		[ 'Perplexity', 'https://www.perplexity.ai/', '', 'www.perplexity.ai' ],
		[ 'a referrer with a port', 'https://example.org:8443/post', '', 'example.org' ],
		[ 'no referrer', '', '', 'direct' ],
		[ 'this site', `https://${ HOST }/about/`, '', null ],
		[ 'this site on another port', `https://${ HOST }:8443/about/`, '', null ],
		[ 'ChatGPT without a referrer', '', '?utm_source=chatgpt.com', 'chatgpt.com' ],
		[ 'ChatGPT over another referrer', 'https://www.bing.com/', '?utm_source=ChatGPT.com', 'chatgpt.com' ],
		[ 'ChatGPT from this site', `https://${ HOST }/about/`, '?utm_source=chatgpt.com', 'chatgpt.com' ],
		[ 'another utm_source', '', '?utm_source=newsletter', 'direct' ],
	] )( '%s', ( name, referrer, search, expected ) => {
		expect( getVisitSource( { referrer, search, hostname: HOST } ) ).toBe( expected );
	} );
} );

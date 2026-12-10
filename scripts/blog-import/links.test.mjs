import { describe, expect, it, vi } from 'vitest';
import { createLinkResolver, parseRedirectMap } from './links.mjs';

const MAP = `
| Old path | New path | Kind | Status | Note |
|---|---|---|---|---|
| \`/utah-white-water-rafting/cataract-canyon/\` | \`/trips/cataract-canyon\` | page | ready | |
| \`/meet-the-guides/\` | \`/about\` | page | decision | |
| \`/category/*\` | \`/blog\` | pattern | ready | |
`;

describe('parseRedirectMap', () => {
    it('reads table rows and skips patterns', () => {
        const rows = parseRedirectMap(MAP);
        expect([...rows.keys()]).toEqual([
            '/utah-white-water-rafting/cataract-canyon/',
            '/meet-the-guides/',
        ]);
        expect(rows.get('/meet-the-guides/')).toEqual({
            target: '/about',
            status: 'decision',
        });
    });
});

describe('createLinkResolver', () => {
    const onLeftAlone = vi.fn();
    const resolve = createLinkResolver({
        movedSlugs: new Set(['seven-river-songs']),
        mapRows: parseRedirectMap(MAP),
        onLeftAlone,
    });

    it('leaves other sites alone', () => {
        expect(resolve('https://www.nps.gov/dino/')).toBe(
            'https://www.nps.gov/dino/',
        );
        expect(resolve('mailto:holiday@example.com')).toBe(
            'mailto:holiday@example.com',
        );
    });

    it('points a link to a moved post at its new page', () => {
        expect(resolve('https://www.bikeraft.com/seven-river-songs/')).toBe(
            '/blog/seven-river-songs',
        );
        expect(resolve('http://bikeraft.com/seven-river-songs')).toBe(
            '/blog/seven-river-songs',
        );
    });

    it('uses a ready row from the address map', () => {
        expect(
            resolve(
                'https://www.bikeraft.com/utah-white-water-rafting/cataract-canyon',
            ),
        ).toBe('/trips/cataract-canyon');
    });

    it('keeps and reports a link whose row is not ready or missing', () => {
        onLeftAlone.mockClear();
        expect(resolve('https://www.bikeraft.com/meet-the-guides/')).toBe(
            'https://www.bikeraft.com/meet-the-guides/',
        );
        expect(resolve('/some-retired-post/')).toBe(
            'https://www.bikeraft.com/some-retired-post/',
        );
        expect(
            resolve('https://www.bikeraft.com/wp-content/uploads/a.pdf'),
        ).toBe('https://www.bikeraft.com/wp-content/uploads/a.pdf');
        expect(onLeftAlone.mock.calls.map(([, reason]) => reason)).toEqual([
            'its address map row is marked decision',
            'no row in the address map',
            'a file on the old site',
        ]);
    });

    it('sends the old homepage to the new one', () => {
        expect(resolve('https://www.bikeraft.com/')).toBe('/');
    });
});

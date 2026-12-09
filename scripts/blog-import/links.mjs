/**
 * Rewrites links inside a moved post that point at the old site.
 *
 * A link to another moved post becomes `/blog/<slug>`. A link to an old
 * page with a `ready` row in the address map (docs/project/redirect-map.md)
 * becomes that row's target. Every other old-site link is left as it is and
 * reported, so it still works through the redirects after the switch.
 */

const OLD_HOSTS = new Set(['bikeraft.com', 'www.bikeraft.com']);
const OLD_ORIGIN = 'https://www.bikeraft.com';

const normalise = (path) => `/${path.replace(/^\/+|\/+$/g, '')}/`;

/**
 * Reads the address map's tables. Same row shape verify-redirect-map.mjs
 * reads: `| \`/old/\` | \`/new\` | kind | status | note |`.
 * @returns {Map<string, { target: string, status: string }>}
 */
export function parseRedirectMap(markdown) {
    const rows = new Map();
    for (const line of markdown.split('\n')) {
        if (!line.startsWith('|')) continue;
        const cells = line
            .slice(1, line.endsWith('|') ? -1 : undefined)
            .split('|')
            .map((c) => c.trim());
        if (cells.length < 4) continue;
        const oldPath = (cells[0].match(/^`([^`]+)`$/) ?? [])[1];
        const target = (cells[1].match(/^`([^`]+)`$/) ?? [])[1];
        if (!oldPath || !target || oldPath.includes('*')) continue;
        rows.set(normalise(oldPath), { target, status: cells[3] });
    }
    return rows;
}

/**
 * @param {{
 *   movedSlugs: Set<string>,
 *   mapRows?: Map<string, { target: string, status: string }>,
 *   onLeftAlone?: (href: string, reason: string) => void,
 * }} options
 * @returns {(href: string) => string}
 */
export function createLinkResolver({
    movedSlugs,
    mapRows = new Map(),
    onLeftAlone = () => {},
}) {
    return (href) => {
        let url;
        try {
            url = new URL(href, OLD_ORIGIN);
        } catch {
            return href;
        }
        if (!/^https?:$/.test(url.protocol)) return href;
        if (!OLD_HOSTS.has(url.hostname)) return href;

        const absolute = `${OLD_ORIGIN}${url.pathname}${url.search}${url.hash}`;
        if (url.pathname.startsWith('/wp-content/')) {
            onLeftAlone(absolute, 'a file on the old site');
            return absolute;
        }
        const path = normalise(url.pathname);
        if (path === '//') return '/';

        const segments = path.split('/').filter(Boolean);
        if (segments.length === 1 && movedSlugs.has(segments[0])) {
            return `/blog/${segments[0]}`;
        }
        const row = mapRows.get(path);
        if (row?.status === 'ready') return row.target;

        onLeftAlone(
            absolute,
            row
                ? `its address map row is marked ${row.status}`
                : 'no row in the address map',
        );
        return absolute;
    };
}

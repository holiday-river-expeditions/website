/**
 * Turns one WordPress post's rendered HTML into the Portable Text the
 * `post` body field stores. Pure: no network, no Sanity client, so it runs
 * under Vitest (see convert.test.mjs) and in a dry run.
 *
 * The words are never changed. What does change is the markup WordPress
 * wraps around them:
 *
 * - Pictures become their own blocks. The old theme floated a picture
 *   beside the paragraph it sat in, so each one moves to just above that
 *   paragraph. A picture keeps its alt text and its caption.
 * - Spacer paragraphs, empty headings, tracking scripts and the invisible
 *   images a browser extension left behind are dropped.
 * - An Instagram embed becomes a link to the same Instagram post, using
 *   the link text Instagram's own fallback markup carries ("A post shared
 *   by ..."), or the post's address when the embed has no words.
 * - A heading 1 becomes a heading 2, because the page title is the h1.
 * - Links to the old site are rewritten by `resolveLink` (see links.mjs).
 *
 * Image blocks come back with `_sourceUrls` in place of an asset. The
 * import script uploads the file and swaps in the asset reference.
 */
import { htmlToPortableText } from '@portabletext/html';
import { compileSchema, defineSchema } from '@portabletext/schema';
import { JSDOM } from 'jsdom';

const schema = compileSchema(
    defineSchema({
        styles: [
            { name: 'normal' },
            { name: 'h2' },
            { name: 'h3' },
            { name: 'h4' },
            { name: 'h5' },
            { name: 'blockquote' },
        ],
        decorators: [{ name: 'strong' }, { name: 'em' }, { name: 'underline' }],
        annotations: [
            { name: 'link', fields: [{ name: 'href', type: 'string' }] },
        ],
        lists: [{ name: 'bullet' }, { name: 'number' }],
        blockObjects: [
            {
                name: 'image',
                fields: [{ name: 'src', type: 'string' }],
            },
            {
                name: 'divider',
                fields: [{ name: 'style', type: 'string' }],
            },
        ],
    }),
);

/** Placeholder host for pictures while the HTML passes through the
    converter. The number after it indexes the `images` list. */
const IMAGE_TOKEN = 'https://image.invalid/';

const BLOCK_TAGS = new Set([
    'P',
    'DIV',
    'SECTION',
    'ARTICLE',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'HR',
    'TABLE',
    'FIGURE',
]);

/** Decodes entities and strips tags: `Josie &amp; Ben` → `Josie & Ben`. */
export function htmlToText(html) {
    const { document } = new JSDOM(`<body>${html ?? ''}</body>`).window;
    return document.body.textContent.replace(/\s+/g, ' ').trim();
}

/**
 * The files worth trying for one <img>, best first: the original upload
 * (WordPress names resized copies `name-300x200.jpg`), then the widest
 * srcset entry, then the src itself.
 */
export function imageCandidates(img) {
    const src =
        img.getAttribute('data-src')?.trim() || img.getAttribute('src')?.trim();
    if (!src || src.startsWith('data:')) return [];
    const out = [];
    const original = src.replace(/-\d+x\d+(\.[a-z0-9]+)(\?.*)?$/i, '$1');
    if (original !== src) out.push(original);
    const srcset =
        img.getAttribute('data-srcset') || img.getAttribute('srcset') || '';
    const widest = srcset
        .split(',')
        .map((entry) => entry.trim().split(/\s+/))
        .filter(([url, w]) => url && /^\d+w$/.test(w ?? ''))
        .sort((a, b) => parseInt(b[1], 10) - parseInt(a[1], 10))[0];
    if (widest) out.push(widest[0]);
    out.push(src);
    return [...new Set(out)];
}

/**
 * The files worth trying for a post's featured picture, best first.
 * When an editor scales a picture inside WordPress, it saves the result as
 * `name-e1566838632850.jpg` and keeps the untouched upload as `name.jpg`.
 * The featured picture fills the banner, so the untouched upload goes
 * first. Pictures in the text keep the edited file, because they show at
 * their own width and a larger file would change the layout.
 */
export function featuredCandidates(url) {
    if (!url) return [];
    const untouched = url.replace(/-e\d{10,}(\.[a-z0-9]+)$/i, '$1');
    return untouched === url ? [url] : [untouched, url];
}

function isBlank(el) {
    return (
        el.textContent.replace(/[\s ]+/g, '') === '' &&
        !el.querySelector('img, hr')
    );
}

function unwrap(el) {
    el.replaceWith(...el.childNodes);
}

function rename(document, el, tag) {
    const next = document.createElement(tag);
    next.append(...el.childNodes);
    el.replaceWith(next);
    return next;
}

/** Cleans the WordPress markup in place and lists the pictures it holds. */
function prepare(document, resolveLink, warnings) {
    const body = document.body;
    const images = [];

    // Instagram embeds: keep the link Instagram's fallback markup carries.
    for (const embed of body.querySelectorAll('blockquote.instagram-media')) {
        const permalink = embed.getAttribute('data-instgrm-permalink');
        const anchors = [...embed.querySelectorAll('a')].filter((a) =>
            a.textContent.trim(),
        );
        const anchor = anchors[anchors.length - 1];
        const href = (permalink || anchor?.getAttribute('href') || '').replace(
            /\?.*$/,
            '',
        );
        if (!href) {
            warnings.push('An Instagram embed had no link and was dropped.');
            embed.remove();
            continue;
        }
        // Instagram's own wording when the embed carries any. An embed
        // with no words in it shows its address.
        const label = anchor?.textContent.replace(/\s+/g, ' ').trim() || href;
        const p = document.createElement('p');
        const a = document.createElement('a');
        a.setAttribute('href', href);
        a.textContent = label;
        p.append(a);
        embed.replaceWith(p);
        warnings.push(`Instagram embed became a link: ${href}`);
    }

    for (const el of body.querySelectorAll('script, style, noscript')) {
        el.remove();
    }
    for (const el of body.querySelectorAll('iframe, video, table')) {
        warnings.push(
            `A <${el.tagName.toLowerCase()}> was dropped. Add it by hand.`,
        );
        el.remove();
    }

    // Captioned pictures: fold the caption into the <img> and drop the box.
    for (const box of body.querySelectorAll('.wp-caption')) {
        const img = box.querySelector('img');
        const caption = box.querySelector('.wp-caption-text');
        if (!img) {
            box.remove();
            continue;
        }
        if (caption) {
            img.setAttribute(
                'data-caption',
                caption.textContent.replace(/\s+/g, ' ').trim(),
            );
        }
        const link = img.closest('a');
        box.replaceWith(link && box.contains(link) ? link : img);
    }

    // Every picture: record it, then lift it out to sit above the block
    // it was floated beside.
    for (const img of [...body.querySelectorAll('img')]) {
        const sources = imageCandidates(img);
        if (sources.length === 0) {
            img.remove();
            continue;
        }
        const index = images.length;
        const alt = img.getAttribute('alt')?.trim();
        const caption = img.getAttribute('data-caption')?.trim();
        images.push({
            sources,
            ...(alt ? { alt } : {}),
            ...(caption ? { caption } : {}),
        });

        const marker = document.createElement('img');
        marker.setAttribute('src', `${IMAGE_TOKEN}${index}`);

        let top = img;
        while (top.parentElement && top.parentElement !== body) {
            top = top.parentElement;
        }
        // A link that only wrapped the picture pointed at the full-size
        // file. The picture is the full-size file now, so the link goes.
        const link = img.closest('a');
        if (top === img) {
            img.replaceWith(marker);
        } else {
            img.remove();
            top.before(marker);
            if (link && isBlank(link)) link.remove();
        }
    }

    // Wrappers: a box that holds blocks is opened up, and one that holds
    // only text becomes a paragraph.
    let wrapper;
    while ((wrapper = body.querySelector('div, section, article, figure'))) {
        const holdsBlocks = [...wrapper.children].some(
            (child) => BLOCK_TAGS.has(child.tagName) || child.tagName === 'IMG',
        );
        if (holdsBlocks) unwrap(wrapper);
        else rename(document, wrapper, 'p');
    }

    for (const el of body.querySelectorAll('h1')) rename(document, el, 'h2');
    for (const el of body.querySelectorAll('h6')) rename(document, el, 'h5');

    // A blank line inside a heading is layout, not text.
    for (const br of body.querySelectorAll(
        'h2 br, h3 br, h4 br, h5 br, li > br:last-child',
    )) {
        br.replaceWith(' ');
    }

    // `<a> <span>text</span></a>`: a space that sits just inside a link or
    // a bold run belongs outside it, or the two words on either side join.
    const isSpace = (node) =>
        node?.nodeType === 3 && node.textContent.trim() === '';
    for (const el of body.querySelectorAll('a, b, strong, em, i, u, span')) {
        while (isSpace(el.firstChild)) el.before(el.firstChild);
        while (isSpace(el.lastChild)) el.after(el.lastChild);
    }

    for (const a of body.querySelectorAll('a')) {
        const href = a.getAttribute('href')?.trim();
        if (!href || href.startsWith('#')) {
            unwrap(a);
            continue;
        }
        a.setAttribute('href', resolveLink(href));
    }

    // Spacer paragraphs and headings left empty once pictures moved out.
    for (const el of [
        ...body.querySelectorAll('p, h2, h3, h4, h5, li, blockquote, ul, ol'),
    ].reverse()) {
        if (isBlank(el)) el.remove();
    }

    return images;
}

const hrRule = {
    deserialize(el, _next, createBlock) {
        if (el.nodeName !== 'HR') return undefined;
        return createBlock({ _type: 'divider', style: 'line' });
    },
};

const isTextBlock = (block) => block._type === 'block';

/** Trims the ends of a text block and merges nothing: marks stay put. */
function tidyTextBlock(block) {
    const children = (block.children ?? []).map((child) =>
        child._type === 'span'
            ? { ...child, text: child.text.replace(/ /g, ' ') }
            : child,
    );
    const first = children[0];
    const last = children[children.length - 1];
    if (first?._type === 'span') first.text = first.text.replace(/^\s+/, '');
    if (last?._type === 'span') last.text = last.text.replace(/\s+$/, '');
    const kept = children.filter(
        (child) => child._type !== 'span' || child.text !== '',
    );
    return { ...block, children: kept };
}

/** Stable keys, so a second run of the same post gives the same document. */
function rekey(blocks) {
    return blocks.map((block, i) => {
        if (!isTextBlock(block)) return { ...block, _key: `b${i}` };
        const markKeys = new Map(
            (block.markDefs ?? []).map((def, j) => [def._key, `m${i}x${j}`]),
        );
        return {
            ...block,
            _key: `b${i}`,
            markDefs: (block.markDefs ?? []).map((def) => ({
                ...def,
                _key: markKeys.get(def._key),
            })),
            children: block.children.map((child, j) => ({
                ...child,
                _key: `b${i}s${j}`,
                ...(child.marks
                    ? { marks: child.marks.map((m) => markKeys.get(m) ?? m) }
                    : {}),
            })),
        };
    });
}

/**
 * @param {string} html  `content.rendered` from the WordPress REST API.
 * @param {{ resolveLink?: (href: string) => string }} [options]
 * @returns {{ body: object[], warnings: string[] }}
 */
export function convertPostHtml(html, { resolveLink = (href) => href } = {}) {
    const warnings = [];
    const { document } = new JSDOM(`<body>${html ?? ''}</body>`).window;
    const images = prepare(document, resolveLink, warnings);

    const raw = htmlToPortableText(document.body.innerHTML, {
        schema,
        parseHtml: (source) => new JSDOM(source).window.document,
        whitespaceMode: 'normalize',
        rules: [hrRule],
        types: {
            image: ({ context, value, isInline }) => {
                if (isInline || !value.src?.startsWith(IMAGE_TOKEN)) {
                    return undefined;
                }
                return {
                    _key: context.keyGenerator(),
                    _type: 'image',
                    src: value.src,
                };
            },
        },
    });

    const body = [];
    let placed = 0;
    for (const block of raw) {
        if (block._type === 'image') {
            const image = images[Number(block.src.slice(IMAGE_TOKEN.length))];
            if (!image) continue;
            placed += 1;
            body.push({
                _type: 'image',
                _sourceUrls: image.sources,
                ...(image.alt ? { alt: image.alt } : {}),
                ...(image.caption ? { caption: image.caption } : {}),
            });
            continue;
        }
        if (isTextBlock(block)) {
            const tidy = tidyTextBlock(block);
            if (tidy.children.length === 0) continue;
            body.push(tidy);
            continue;
        }
        body.push(block);
    }
    if (placed !== images.length) {
        warnings.push(
            `${images.length - placed} of ${images.length} pictures did not make it into the body.`,
        );
    }

    return { body: rekey(body), warnings };
}

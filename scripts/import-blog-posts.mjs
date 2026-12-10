#!/usr/bin/env node
/**
 * Copies blog posts from the old WordPress site (bikeraft.com) into Sanity
 * `post` documents: title, publish date, text, pictures and captions, word
 * for word. Nothing is rewritten. See scripts/blog-import/convert.mjs for
 * what happens to the markup.
 *
 * Without --write it is a dry run. It reads the old site, converts every
 * post, saves the result as JSON under scripts/blog-import/out/ and prints
 * a report. It never touches Sanity.
 *
 *   --write         Upload the pictures and create the posts in Sanity.
 *   --force         With --write: replace posts that already exist. Without
 *                   it an existing post is skipped, so edits made in the
 *                   Studio after the first import are safe.
 *   --only a,b      Limit the run to these slugs.
 *   --list <file>   Slugs to move. Default scripts/blog-import/posts-to-move.txt
 *   --map <file>    The address map (docs/project/redirect-map.md). When
 *                   given, links to old pages with a `ready` row point at
 *                   the new page.
 *   --source <url>  Old site origin. Default https://www.bikeraft.com
 *
 * Each post keeps its WordPress slug, so `/some-post/` on the old site is
 * `/blog/some-post` on the new one. The report ends with the rows to put
 * in the address map.
 *
 * Run from website/:
 *   node scripts/import-blog-posts.mjs --map ../docs/project/redirect-map.md
 *   node scripts/import-blog-posts.mjs --map ../docs/project/redirect-map.md --write
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@sanity/client';
import {
    convertPostHtml,
    featuredCandidates,
    htmlToText,
} from './blog-import/convert.mjs';
import { createLinkResolver, parseRedirectMap } from './blog-import/links.mjs';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i === -1 ? fallback : args[i + 1];
};

const write = flag('--write');
const force = flag('--force');
const only = opt('--only')?.split(',').filter(Boolean);
const listPath = opt(
    '--list',
    new URL('./blog-import/posts-to-move.txt', import.meta.url),
);
const mapPath = opt('--map');
const source = opt('--source', 'https://www.bikeraft.com').replace(/\/$/, '');
const outDir = new URL('./blog-import/out/', import.meta.url);

/** Old category slug → the new site's category. Posts filed only under
    The Holiday Way or Where We Go get no category. When a post has more
    than one, the first match in this order wins. */
const CATEGORY_BY_OLD_SLUG = [
    ['preparing-for-your-trip', 'trip-prep'],
    ['science-conservation-advocacy', 'conservation'],
    ['education-art-wellness', 'culture-history'],
];

// Be a light guest on the old server: one request at a time, with a pause.
const PAUSE_MS = 250;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadEnv(path) {
    const env = {};
    for (const line of readFileSync(path, 'utf8').split('\n')) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
        if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
    }
    return env;
}

async function wp(path) {
    await sleep(PAUSE_MS);
    const res = await fetch(`${source}/wp-json/wp/v2/${path}`);
    if (!res.ok) throw new Error(`${res.status} from the old site: ${path}`);
    return res.json();
}

const chunk = (items, size) =>
    Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
        items.slice(i * size, (i + 1) * size),
    );

// --- What to move ---
let slugs = readFileSync(listPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
const movedSlugs = new Set(slugs);
if (only) slugs = slugs.filter((slug) => only.includes(slug));
if (slugs.length === 0) {
    console.error('No posts to move. Check --list and --only.');
    process.exit(2);
}

const leftAlone = new Map(); // href → { reason, posts: Set }
let currentSlug = '';
const resolveLink = createLinkResolver({
    movedSlugs,
    mapRows: mapPath
        ? parseRedirectMap(readFileSync(mapPath, 'utf8'))
        : undefined,
    onLeftAlone: (href, reason) => {
        const entry = leftAlone.get(href) ?? { reason, posts: new Set() };
        entry.posts.add(currentSlug);
        leftAlone.set(href, entry);
    },
});

// --- Read the old site ---
console.log(`Reading ${slugs.length} posts from ${source} ...`);
const wpPosts = new Map();
for (const group of chunk(slugs, 20)) {
    const fields =
        'id,slug,date_gmt,title,excerpt,content,featured_media,categories,yoast_head_json.description,yoast_head_json.og_image';
    const found = await wp(
        `posts?slug=${group.join(',')}&per_page=100&_fields=${fields}`,
    );
    for (const post of found) wpPosts.set(post.slug, post);
}
const notFound = slugs.filter((slug) => !wpPosts.has(slug));

const categories = new Map(
    (await wp('categories?per_page=100&_fields=id,slug')).map((c) => [
        c.id,
        c.slug,
    ]),
);

const featured = new Map();
const featuredIds = [...wpPosts.values()]
    .map((post) => post.featured_media)
    .filter(Boolean);
for (const group of chunk([...new Set(featuredIds)], 50)) {
    const media = await wp(
        `media?include=${group.join(',')}&per_page=100&_fields=id,source_url`,
    );
    for (const item of media) featured.set(item.id, item.source_url);
}

// --- Convert ---
const docs = [];
for (const slug of slugs) {
    const post = wpPosts.get(slug);
    if (!post) continue;
    currentSlug = slug;
    const { body, warnings } = convertPostHtml(post.content.rendered, {
        resolveLink,
    });

    const oldCategories = post.categories.map((id) => categories.get(id));
    const category = CATEGORY_BY_OLD_SLUG.find(([old]) =>
        oldCategories.includes(old),
    )?.[1];
    if (!category) {
        warnings.push(
            `No category. On the old site it is under: ${oldCategories.join(', ')}`,
        );
    }

    // The description Holiday wrote for search results, when there is one.
    // Otherwise WordPress's own teaser, which is the post's opening words.
    const excerpt =
        post.yoast_head_json?.description?.trim() ||
        htmlToText(post.excerpt?.rendered);

    // The media endpoint hides a few featured pictures. The share image
    // the old page advertises is the same file.
    const mainImageUrl =
        featured.get(post.featured_media) ??
        (post.featured_media
            ? post.yoast_head_json?.og_image?.[0]?.url
            : undefined);
    if (!mainImageUrl) warnings.push('No featured picture on the old site.');
    const mainImageUrls = featuredCandidates(mainImageUrl);
    if (mainImageUrls.length > 1) {
        warnings.push(
            `Featured picture was edited in WordPress. The untouched upload is tried first: ${mainImageUrls[0]}`,
        );
    }

    docs.push({
        warnings,
        doc: {
            _id: `post-${slug}`,
            _type: 'post',
            title: htmlToText(post.title.rendered),
            slug: { _type: 'slug', current: slug },
            ...(excerpt ? { excerpt } : {}),
            ...(mainImageUrl
                ? { mainImage: { _type: 'image', _sourceUrls: mainImageUrls } }
                : {}),
            publishedAt: `${post.date_gmt}Z`,
            ...(category ? { category } : {}),
            body,
        },
    });
}

// --- Write ---
const results = { created: [], replaced: [], skipped: [], failed: [] };
const missingPictures = [];

if (write) {
    const env = loadEnv(new URL('../.env.local', import.meta.url));
    if (!env.NEXT_PUBLIC_SANITY_PROJECT_ID || !env.SANITY_API_TOKEN) {
        console.error('Missing Sanity env vars in .env.local');
        process.exit(1);
    }
    const client = createClient({
        projectId: env.NEXT_PUBLIC_SANITY_PROJECT_ID,
        dataset: env.NEXT_PUBLIC_SANITY_DATASET,
        apiVersion: '2024-01-01',
        token: env.SANITY_API_TOKEN,
        useCdn: false,
    });

    const existing = new Set(
        await client.fetch(`*[_type == "post" && _id in $ids]._id`, {
            ids: docs.map(({ doc }) => doc._id),
        }),
    );

    // Pictures already uploaded by an earlier run, by their old address.
    const uploaded = new Map(
        (
            await client.fetch(
                `*[_type == "sanity.imageAsset" && source.name == "bikeraft-blog"]{ _id, "url": source.id }`,
            )
        ).map((asset) => [asset.url, asset._id]),
    );

    async function assetFor(sourceUrls) {
        for (const url of sourceUrls) {
            if (uploaded.has(url)) return uploaded.get(url);
        }
        for (const url of sourceUrls) {
            await sleep(PAUSE_MS);
            let res;
            try {
                res = await fetch(url);
            } catch {
                continue;
            }
            const type = res.headers.get('content-type') ?? '';
            if (!res.ok || !type.startsWith('image/')) continue;
            const asset = await client.assets.upload(
                'image',
                Buffer.from(await res.arrayBuffer()),
                {
                    filename: decodeURIComponent(url.split('/').pop() ?? ''),
                    source: { name: 'bikeraft-blog', id: url, url },
                },
            );
            uploaded.set(url, asset._id);
            return asset._id;
        }
        return null;
    }

    const imageValue = (assetId, rest = {}) => ({
        _type: 'image',
        asset: { _type: 'reference', _ref: assetId },
        ...rest,
    });

    for (const { doc } of docs) {
        const exists = existing.has(doc._id);
        if (exists && !force) {
            results.skipped.push(doc._id);
            continue;
        }
        try {
            const body = [];
            for (const block of doc.body) {
                if (block._type !== 'image') {
                    body.push(block);
                    continue;
                }
                const { _sourceUrls, ...rest } = block;
                const assetId = await assetFor(_sourceUrls);
                if (!assetId) {
                    missingPictures.push(`${doc._id}: ${_sourceUrls.at(-1)}`);
                    continue;
                }
                body.push(imageValue(assetId, rest));
            }
            let mainImage;
            if (doc.mainImage) {
                const assetId = await assetFor(doc.mainImage._sourceUrls);
                if (assetId) mainImage = imageValue(assetId);
                else
                    missingPictures.push(
                        `${doc._id} (featured): ${doc.mainImage._sourceUrls[0]}`,
                    );
            }
            // An undefined mainImage is left out when the document is sent.
            await client.createOrReplace({ ...doc, mainImage, body });
            (exists ? results.replaced : results.created).push(doc._id);
            console.log(`  ${exists ? 'replaced' : 'created '} ${doc._id}`);
        } catch (err) {
            results.failed.push(`${doc._id}: ${err.message}`);
            console.log(`  FAILED   ${doc._id}: ${err.message}`);
        }
    }
} else {
    mkdirSync(outDir, { recursive: true });
    for (const { doc } of docs) {
        writeFileSync(
            new URL(`${doc.slug.current}.json`, outDir),
            `${JSON.stringify(doc, null, 2)}\n`,
        );
    }
}

// --- Report ---
const count = (doc, type) => doc.body.filter((b) => b._type === type).length;
console.log('');
console.log(write ? 'IMPORT' : 'DRY RUN. Nothing was written to Sanity.');
console.log('');
for (const { doc, warnings } of docs) {
    console.log(
        `${doc.slug.current}\n    ${doc.publishedAt.slice(0, 10)}  ${count(doc, 'block')} text blocks  ${count(doc, 'image')} pictures  ${doc.category ?? 'no category'}`,
    );
    for (const warning of warnings) console.log(`    ! ${warning}`);
}

console.log('');
console.log(`Posts converted: ${docs.length} of ${slugs.length}`);
console.log(
    `Pictures: ${docs.reduce((n, { doc }) => n + count(doc, 'image'), 0)} in the text, ${docs.filter(({ doc }) => doc.mainImage).length} featured`,
);
if (notFound.length) {
    console.log(`Not found on the old site (${notFound.length}):`);
    for (const slug of notFound) console.log(`  ${slug}`);
}
if (write) {
    console.log(
        `Created ${results.created.length}, replaced ${results.replaced.length}, skipped ${results.skipped.length} that already exist, failed ${results.failed.length}`,
    );
    for (const line of results.failed) console.log(`  FAILED ${line}`);
    if (missingPictures.length) {
        console.log(
            `Pictures that would not download (${missingPictures.length}):`,
        );
        for (const line of missingPictures) console.log(`  ${line}`);
    }
} else {
    console.log(`Saved to ${outDir.pathname}`);
}

if (leftAlone.size) {
    console.log('');
    console.log(
        `Old-site links left as they are (${leftAlone.size}). They work through the redirects after the switch.`,
    );
    for (const [href, { reason, posts }] of [...leftAlone].sort()) {
        console.log(`  ${href}\n      ${reason}. In: ${[...posts].join(', ')}`);
    }
}

console.log('');
console.log('Address map rows:');
for (const { doc } of docs) {
    console.log(
        `| \`/${doc.slug.current}/\` | \`/blog/${doc.slug.current}\` | 1:1 | ready | |`,
    );
}

if (notFound.length || results.failed.length) process.exit(1);

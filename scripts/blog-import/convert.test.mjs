import { describe, expect, it } from 'vitest';
import {
    convertPostHtml,
    featuredCandidates,
    htmlToText,
    imageCandidates,
} from './convert.mjs';
import { JSDOM } from 'jsdom';

const text = (block) => block.children.map((child) => child.text).join('');
const UPLOADS = 'https://www.bikeraft.com/wp-content/uploads';

describe('convertPostHtml', () => {
    it('keeps the words and drops the WordPress span wrappers', () => {
        const { body } = convertPostHtml(
            '<p><span style="font-weight: 400;">It’s named for a woman who, in her 70s, could still be found racing.</span></p>',
        );
        expect(body).toHaveLength(1);
        expect(body[0]).toMatchObject({ _type: 'block', style: 'normal' });
        expect(text(body[0])).toBe(
            'It’s named for a woman who, in her 70s, could still be found racing.',
        );
    });

    it('turns a captioned picture into an image block with alt and caption', () => {
        const { body } = convertPostHtml(
            `<p>Before.</p>
            <div id="attachment_1" style="width: 375px" class="wp-caption alignleft"><img class="wp-image-1" src="${UPLOADS}/2016/06/georgie.jpg" alt="georgie white" width="365" height="264" /><p class="wp-caption-text">River legend Georgie White. 1959.</p></div>
            <p>After.</p>`,
        );
        expect(body.map((block) => block._type)).toEqual([
            'block',
            'image',
            'block',
        ]);
        expect(body[1]).toMatchObject({
            alt: 'georgie white',
            caption: 'River legend Georgie White. 1959.',
            _sourceUrls: [`${UPLOADS}/2016/06/georgie.jpg`],
        });
        expect(text(body[2])).toBe('After.');
    });

    it('lifts a picture out of its paragraph and keeps the paragraph', () => {
        const { body } = convertPostHtml(
            `<p><a href="${UPLOADS}/2019/02/raft.jpg"><img class="alignleft" src="${UPLOADS}/2019/02/raft-300x200.jpg" alt="" /></a>The words beside it.</p>`,
        );
        expect(body.map((block) => block._type)).toEqual(['image', 'block']);
        expect(text(body[1])).toBe('The words beside it.');
        // The link around the picture pointed at the file, so it is gone.
        expect(body[1].markDefs).toEqual([]);
        expect(body[0]).not.toHaveProperty('alt');
    });

    it('drops spacer paragraphs, empty headings and stray extension images', () => {
        const { body, warnings } = convertPostHtml(
            `<h4></h4><p>&nbsp;</p><p>Real text.</p>
            <p><img id="hzDownscaled" style="position: absolute; top: -10000px;" /></p>`,
        );
        expect(body).toHaveLength(1);
        expect(text(body[0])).toBe('Real text.');
        expect(warnings).toEqual([]);
    });

    it('keeps links, bold and italics', () => {
        const { body } = convertPostHtml(
            '<p>Listen here:</span><a href="https://www.youtube.com/watch?v=9uu"> <span>canyon wren call</span></a>. <b>Bold</b> and <em>slanted</em>.</p>',
        );
        const [block] = body;
        expect(text(block)).toBe(
            'Listen here: canyon wren call. Bold and slanted.',
        );
        expect(block.markDefs).toEqual([
            {
                _key: 'm0x0',
                _type: 'link',
                href: 'https://www.youtube.com/watch?v=9uu',
            },
        ]);
        const marked = Object.fromEntries(
            block.children.map((child) => [child.text, child.marks]),
        );
        expect(marked['canyon wren call']).toEqual(['m0x0']);
        expect(marked['Bold']).toEqual(['strong']);
        expect(marked['slanted']).toEqual(['em']);
    });

    it('keeps headings and lists, and turns an h1 into an h2', () => {
        const { body } = convertPostHtml(
            '<h1>Top</h1><h4><b>Reptiles</b></h4><ul><li>One</li><li>Two</li></ul><ol><li>First</li></ol>',
        );
        expect(
            body.map((block) => [block.style, block.listItem ?? null]),
        ).toEqual([
            ['h2', null],
            ['h4', null],
            ['normal', 'bullet'],
            ['normal', 'bullet'],
            ['normal', 'number'],
        ]);
    });

    it('turns a horizontal rule into the divider block', () => {
        const { body } = convertPostHtml('<p>One</p><hr /><p>Two</p>');
        expect(body[1]).toEqual({
            _type: 'divider',
            _key: 'b1',
            style: 'line',
        });
    });

    it('opens up pasted article wrappers', () => {
        const { body } = convertPostHtml(
            '<article class="post"><section><div><p>Inside.</p></div><div>Loose words.</div></section></article>',
        );
        expect(body.map(text)).toEqual(['Inside.', 'Loose words.']);
    });

    it('turns an Instagram embed into a link with Instagram’s own words', () => {
        const { body, warnings } = convertPostHtml(
            `<blockquote class="instagram-media" data-instgrm-permalink="https://www.instagram.com/p/CDH_PipH9id/?utm_source=ig_embed&amp;utm_campaign=loading">
                <div><a href="https://www.instagram.com/p/CDH_PipH9id/?utm_source=ig_embed"><div>View this post on Instagram</div></a>
                <p><a href="https://www.instagram.com/p/CDH_PipH9id/?utm_source=ig_embed">A post shared by Amie Engerbretson (@amieski)</a></p></div>
            </blockquote><script async src="//www.instagram.com/embed.js"></script>`,
        );
        expect(body).toHaveLength(1);
        expect(text(body[0])).toBe(
            'A post shared by Amie Engerbretson (@amieski)',
        );
        expect(body[0].markDefs[0].href).toBe(
            'https://www.instagram.com/p/CDH_PipH9id/',
        );
        expect(warnings).toHaveLength(1);
    });

    it('passes every link through resolveLink', () => {
        const { body } = convertPostHtml(
            '<p><a href="https://www.bikeraft.com/seven-river-songs/">songs</a></p>',
            { resolveLink: () => '/blog/seven-river-songs' },
        );
        expect(body[0].markDefs[0].href).toBe('/blog/seven-river-songs');
    });

    it('gives the same keys on a second run', () => {
        const html = '<p>One <a href="https://example.com">two</a></p><hr />';
        expect(convertPostHtml(html)).toEqual(convertPostHtml(html));
    });
});

describe('imageCandidates', () => {
    const img = (attrs) =>
        new JSDOM(`<img ${attrs} />`).window.document.querySelector('img');

    it('tries the original upload before the resized copy', () => {
        expect(
            imageCandidates(
                img(
                    `src="${UPLOADS}/a-300x200.jpg" srcset="${UPLOADS}/a-300x200.jpg 300w, ${UPLOADS}/a-1024x683.jpg 1024w"`,
                ),
            ),
        ).toEqual([
            `${UPLOADS}/a.jpg`,
            `${UPLOADS}/a-1024x683.jpg`,
            `${UPLOADS}/a-300x200.jpg`,
        ]);
    });

    it('reads a lazy-loaded picture and ignores one with no file', () => {
        expect(
            imageCandidates(
                img(
                    `src="data:image/gif;base64,R0" data-src="${UPLOADS}/b.png"`,
                ),
            ),
        ).toEqual([`${UPLOADS}/b.png`]);
        expect(imageCandidates(img('id="hzDownscaled"'))).toEqual([]);
    });
});

describe('htmlToText', () => {
    it('decodes entities and strips tags', () => {
        expect(htmlToText('Best Time for River Rafting in UT &#038; CO')).toBe(
            'Best Time for River Rafting in UT & CO',
        );
        expect(htmlToText('<p>When is it,&#8230;</p>\n')).toBe('When is it,…');
    });
});

describe('featuredCandidates', () => {
    it('tries the untouched upload before the copy edited in WordPress', () => {
        expect(
            featuredCandidates(
                `${UPLOADS}/2019/08/River-Songs-e1566838632850.jpg`,
            ),
        ).toEqual([
            `${UPLOADS}/2019/08/River-Songs.jpg`,
            `${UPLOADS}/2019/08/River-Songs-e1566838632850.jpg`,
        ]);
    });

    it('leaves an unedited picture alone', () => {
        expect(featuredCandidates(`${UPLOADS}/2023/03/Lodore.jpg`)).toEqual([
            `${UPLOADS}/2023/03/Lodore.jpg`,
        ]);
        // A short number after -e is part of the name, not an edit stamp.
        expect(featuredCandidates(`${UPLOADS}/2020/01/raft-e12.png`)).toEqual([
            `${UPLOADS}/2020/01/raft-e12.png`,
        ]);
    });

    it('returns nothing when the post has no featured picture', () => {
        expect(featuredCandidates(undefined)).toEqual([]);
    });
});

import { describe, expect, it } from 'vitest';
import { fillsBanner, pictureInBody } from './post-banner';

const image = (width: number, height: number, crop?: object) => ({
    asset: { _ref: `image-abc123-${width}x${height}-jpg` },
    ...(crop ? { crop } : {}),
});

describe('fillsBanner', () => {
    it('lets a picture 1440px wide or more fill the banner', () => {
        expect(fillsBanner(image(1440, 960))).toBe(true);
        expect(fillsBanner(image(6720, 4480))).toBe(true);
    });

    it('keeps a narrower picture out of the banner', () => {
        expect(fillsBanner(image(1439, 960))).toBe(false);
        expect(fillsBanner(image(364, 243))).toBe(false);
    });

    it('measures what is left after a crop in the Studio', () => {
        expect(fillsBanner(image(2000, 1000, { left: 0.2, right: 0.2 }))).toBe(
            false,
        );
        expect(fillsBanner(image(2000, 1000, { top: 0.4 }))).toBe(true);
    });

    it('treats a post with no picture as not filling the banner', () => {
        expect(fillsBanner(null)).toBe(false);
        expect(fillsBanner({})).toBe(false);
    });
});

describe('pictureInBody', () => {
    const body = [
        { _type: 'block' },
        { _type: 'image', asset: { _ref: 'image-abc123-552x399-jpg' } },
    ];

    it('finds the main image among the pictures in the text', () => {
        expect(pictureInBody(image(552, 399), body)).toBe(true);
    });

    it('says no for a picture the text does not use', () => {
        expect(pictureInBody(image(600, 400), body)).toBe(false);
        expect(pictureInBody(image(552, 399), null)).toBe(false);
        expect(pictureInBody(null, body)).toBe(false);
    });
});

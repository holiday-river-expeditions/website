import { describe, expect, it } from 'vitest';
import { fitPicture, imageSize } from './image-size';

describe('imageSize', () => {
    it('reads the size from the asset reference', () => {
        expect(
            imageSize({ asset: { _ref: 'image-abc123-364x243-jpg' } }),
        ).toEqual({ width: 364, height: 243 });
    });

    it('takes off what the editor cropped', () => {
        expect(
            imageSize({
                asset: { _ref: 'image-abc123-2000x1000-jpg' },
                crop: { left: 0.25, right: 0.25, top: 0.1 },
            }),
        ).toEqual({ width: 1000, height: 900 });
    });

    it('is null without a file', () => {
        expect(imageSize(null)).toBeNull();
        expect(imageSize({})).toBeNull();
    });
});

describe('fitPicture', () => {
    it('shows a small picture at its own size', () => {
        expect(fitPicture({ width: 364, height: 243 }, 520, 400)).toEqual({
            shownWidth: 364,
            width: 364,
            height: 243,
        });
    });

    it('holds a wide picture to the box and asks for twice the pixels', () => {
        expect(fitPicture({ width: 3000, height: 2000 }, 520, 400)).toEqual({
            shownWidth: 520,
            width: 1040,
            height: 693,
        });
    });

    it('never asks for more pixels than the file holds', () => {
        expect(fitPicture({ width: 700, height: 375 }, 520, 400)).toEqual({
            shownWidth: 520,
            width: 700,
            height: 375,
        });
    });

    it('caps a tall picture in height', () => {
        expect(
            fitPicture({ width: 1200, height: 1800 }, 520, 400).shownWidth,
        ).toBe(267);
    });
});

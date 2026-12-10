import { render } from '@testing-library/react';
import { preload } from 'react-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ImagePreload } from './ImagePreload';
import { PageBanner } from './PageBanner';

vi.mock('react-dom', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react-dom')>()),
    preload: vi.fn(),
}));

const WIDE = 'https://cdn.sanity.io/images/p/d/photo-2880x1046.jpg';
const PHONE = 'https://cdn.sanity.io/images/p/d/photo-1170x1380.jpg';

beforeEach(() => {
    vi.mocked(preload).mockClear();
});

describe('ImagePreload', () => {
    it('preloads the image at high priority for its breakpoint', () => {
        const { container } = render(
            <ImagePreload
                src='/a.jpg'
                srcSet='/a.jpg 640w'
                sizes='100vw'
                media='(max-width: 767px)'
            />,
        );
        expect(preload).toHaveBeenCalledWith('/a.jpg', {
            as: 'image',
            imageSrcSet: '/a.jpg 640w',
            imageSizes: '100vw',
            fetchPriority: 'high',
            media: '(max-width: 767px)',
        });
        expect(container).toBeEmptyDOMElement();
    });
});

describe('PageBanner preloads', () => {
    const medias = () =>
        vi.mocked(preload).mock.calls.map(([, options]) => options?.media);

    it('preloads each crop only at its own breakpoint', () => {
        render(
            <PageBanner image={WIDE} phoneImage={PHONE}>
                <h1>Cataract Canyon</h1>
            </PageBanner>,
        );
        expect(medias()).toEqual(['(min-width: 768px)', '(max-width: 767px)']);
    });

    it('preloads the wide crop everywhere when there is no phone crop', () => {
        render(
            <PageBanner image={WIDE}>
                <h1>Cataract Canyon</h1>
            </PageBanner>,
        );
        expect(medias()).toEqual([undefined]);
    });

    it('preloads nothing when it is not the first thing on the page', () => {
        render(
            <PageBanner image={WIDE} phoneImage={PHONE} preload={false}>
                <h2>More</h2>
            </PageBanner>,
        );
        expect(preload).not.toHaveBeenCalled();
    });
});

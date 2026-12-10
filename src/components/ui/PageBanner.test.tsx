import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageBanner } from './PageBanner';

const WIDE = 'https://cdn.sanity.io/images/p/d/photo-2880x1046.jpg';
const PHONE = 'https://cdn.sanity.io/images/p/d/photo-1170x1380.jpg';

describe('PageBanner', () => {
    it('gives phones their own crop and wider screens the wide one', () => {
        const { container } = render(
            <PageBanner image={WIDE} phoneImage={PHONE} imageAlt='Rafts'>
                <h1>Cataract Canyon</h1>
            </PageBanner>,
        );
        const source = container.querySelector('picture source');
        expect(source).toHaveAttribute('media', '(max-width: 767px)');
        expect(source?.getAttribute('srcset')).toContain(
            encodeURIComponent(PHONE),
        );
        const img = screen.getByAltText('Rafts');
        expect(img.getAttribute('srcset')).toContain(encodeURIComponent(WIDE));
        expect(img).toHaveAttribute('loading', 'eager');
    });

    it('uses the wide crop everywhere when there is no phone crop', () => {
        const { container } = render(
            <PageBanner image={WIDE} imageAlt='Rafts'>
                <h1>Cataract Canyon</h1>
            </PageBanner>,
        );
        expect(container.querySelector('picture source')).toBeNull();
        expect(screen.getByAltText('Rafts')).toBeInTheDocument();
    });

    it('loads lazily when it is not the first thing on the page', () => {
        render(
            <PageBanner
                image={WIDE}
                phoneImage={PHONE}
                imageAlt='Rafts'
                preload={false}
            >
                <h2>More</h2>
            </PageBanner>,
        );
        expect(screen.getByAltText('Rafts')).toHaveAttribute('loading', 'lazy');
    });

    it('shows the heading on plain green when there is no photo', () => {
        const { container } = render(
            <PageBanner>
                <h1>Our Story</h1>
            </PageBanner>,
        );
        expect(container.querySelector('img')).toBeNull();
        expect(
            screen.getByRole('heading', { name: 'Our Story' }),
        ).toBeInTheDocument();
    });
});

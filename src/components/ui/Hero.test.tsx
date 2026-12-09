import { render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { muxPosterUrl } from '@/lib/mux';
import { Hero } from './Hero';

const PHOTO = 'https://cdn.sanity.io/images/p/d/photo-2880x1200.jpg';

function heroImages(container: HTMLElement): HTMLImageElement[] {
    // The anniversary seal is an SVG, so every <img> here is a hero still.
    return [...container.querySelectorAll('img')];
}

test('with an uploaded video the hero opens on its first frame', () => {
    const { container } = render(
        <Hero
            heading='Heading'
            backgroundImage={PHOTO}
            videoPlaybackId='abc123'
        />,
    );

    const images = heroImages(container);
    expect(images).toHaveLength(1);
    const [still] = images;
    expect(still.getAttribute('src')).toBe(muxPosterUrl('abc123', 1920));
    expect(still.getAttribute('srcset')).toContain(
        `${muxPosterUrl('abc123', 640)} 640w`,
    );
    // Decorative, like the video that plays over it.
    expect(still.getAttribute('alt')).toBe('');
    // The Studio photo isn't drawn or fetched.
    expect(container.innerHTML).not.toContain('cdn.sanity.io');
});

test('with no uploaded video the hero shows the Studio photo', () => {
    const { container } = render(
        <Hero heading='Heading' backgroundImage={PHOTO} imageAlt='Rafts' />,
    );

    const images = heroImages(container);
    expect(images).toHaveLength(1);
    expect(images[0].getAttribute('alt')).toBe('Rafts');
    expect(images[0].getAttribute('src')).toContain('cdn.sanity.io');
    expect(container.innerHTML).not.toContain('image.mux.com');
});

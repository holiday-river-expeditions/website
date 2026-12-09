import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/sanity', () => ({
    imageUrl: (_source: unknown, width: number) =>
        `https://cdn.sanity.io/images/p/d/abc.jpg?w=${width}`,
}));

import { PostBodyImage } from './PostBodyImage';

const asset = (size: string) => ({ _ref: `image-abc123-${size}-jpg` });

describe('PostBodyImage', () => {
    it('shows the picture at its own size with its alt text and caption', () => {
        render(
            <PostBodyImage
                value={{
                    asset: asset('552x399'),
                    alt: 'georgie white',
                    caption: 'River legend Georgie White. 1959.',
                }}
            />,
        );
        const img = screen.getByAltText('georgie white');
        expect(img).toHaveAttribute('width', '552');
        expect(img).toHaveAttribute('height', '399');
        // A small file shows at its own width, not stretched to the column.
        expect(img).toHaveStyle({ width: '552px' });
        expect(
            screen.getByText('River legend Georgie White. 1959.').tagName,
        ).toBe('FIGCAPTION');
    });

    it('holds a large picture to the column and asks for twice the pixels', () => {
        const { container } = render(
            <PostBodyImage value={{ asset: asset('3072x2048') }} />,
        );
        const img = container.querySelector('img');
        expect(img).toHaveAttribute('width', '1536');
        expect(img).toHaveAttribute('height', '1024');
        expect(img).toHaveStyle({ width: '768px' });
        expect(img).toHaveAttribute('alt', '');
        expect(container.querySelector('figcaption')).toBeNull();
    });

    it('caps a tall picture in height', () => {
        const { container } = render(
            <PostBodyImage value={{ asset: asset('1000x2000') }} />,
        );
        // 576px tall at a 1:2 shape is 288px wide.
        expect(container.querySelector('img')).toHaveStyle({ width: '288px' });
    });

    it('renders nothing for a picture with no file', () => {
        const { container } = render(<PostBodyImage value={{}} />);
        expect(container).toBeEmptyDOMElement();
    });
});

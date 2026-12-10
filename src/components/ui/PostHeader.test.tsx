import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/sanity', () => ({
    imageUrl: (_source: unknown, width: number) =>
        `https://cdn.sanity.io/images/p/d/abc.jpg?w=${width}`,
}));

import { PostHeader } from './PostHeader';

const picture = (size: string) => ({
    asset: { _ref: `image-abc123-${size}-jpg` },
});

describe('PostHeader', () => {
    it('shows a small picture at its own size beside the heading', () => {
        render(
            <PostHeader picture={picture('364x243')} pictureAlt='Bears'>
                <h1>The Role of Bears</h1>
            </PostHeader>,
        );
        const img = screen.getByAltText('Bears');
        expect(img).toHaveAttribute('width', '364');
        expect(img).toHaveStyle({ width: '364px' });
        expect(
            screen.getByRole('heading', { name: 'The Role of Bears' }),
        ).toBeInTheDocument();
    });

    it('holds a larger picture to the space beside the heading', () => {
        render(
            <PostHeader picture={picture('1318x880')} pictureAlt='John'>
                <h1>Living Rivers</h1>
            </PostHeader>,
        );
        expect(screen.getByAltText('John')).toHaveStyle({ width: '520px' });
    });

    it('shows the heading alone when there is no picture', () => {
        const { container } = render(
            <PostHeader picture={null}>
                <h1>Prairie Dogs</h1>
            </PostHeader>,
        );
        expect(container.querySelector('img')).toBeNull();
        expect(
            screen.getByRole('heading', { name: 'Prairie Dogs' }),
        ).toBeInTheDocument();
    });
});

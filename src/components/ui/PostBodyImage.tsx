import type { PortableTextComponents } from '@portabletext/react';
import Image from 'next/image';
import { imageUrl } from '@/lib/sanity';
import { richTextComponents } from './RichText';

/** The text column's width on a wide screen (max-w-3xl). */
const COLUMN_WIDTH = 768;
/** The tallest a picture may show, so one portrait does not fill a screen. */
const MAX_HEIGHT = 576;

interface PostBodyImageValue {
    asset?: { _ref?: string };
    alt?: string;
    caption?: string;
}

/**
 * A picture inside a blog post's body, with its caption underneath. It
 * shows at its own shape and its own width, never wider than the text
 * column and never enlarged past the file's real size, so the small
 * pictures moved over from the old blog stay sharp. Tall pictures are
 * capped in height.
 */
export function PostBodyImage({ value }: { value: PostBodyImageValue }) {
    // A Sanity image reference carries the file's size:
    // image-<id>-<width>x<height>-<format>
    const size = value.asset?._ref?.match(/-(\d+)x(\d+)-[a-z0-9]+$/);
    if (!size) return null;
    const naturalWidth = Number(size[1]);
    const naturalHeight = Number(size[2]);
    const shape = naturalWidth / naturalHeight;

    // Shown size in CSS pixels: the file's own width, held inside the
    // column and under the height cap.
    let shownWidth = Math.min(naturalWidth, COLUMN_WIDTH);
    if (shownWidth / shape > MAX_HEIGHT) {
        shownWidth = Math.round(MAX_HEIGHT * shape);
    }
    // Requested size: up to twice that for dense screens, never more
    // than the file holds.
    const width = Math.min(naturalWidth, shownWidth * 2);
    const height = Math.round(width / shape);

    return (
        <figure className='py-4'>
            {/* The width is set here, not left to the browser. next/image
                never enlarges a file, so a small picture's srcset would
                otherwise make it show smaller than it is. */}
            <Image
                src={imageUrl(value, width)}
                alt={value.alt ?? ''}
                width={width}
                height={height}
                sizes={`(max-width: ${shownWidth}px) 100vw, ${shownWidth}px`}
                style={{ width: shownWidth }}
                className='mx-auto h-auto max-w-full'
            />
            {value.caption && (
                <figcaption className='mt-2 text-center text-[14px] leading-snug text-onyx/70'>
                    {value.caption}
                </figcaption>
            )}
        </figure>
    );
}

/** The shared rich text renderers plus pictures, for a blog post's body. */
export const postBodyComponents: PortableTextComponents = {
    ...richTextComponents,
    types: { ...richTextComponents.types, image: PostBodyImage },
};

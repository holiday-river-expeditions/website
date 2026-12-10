import Image from 'next/image';
import type { ReactNode } from 'react';
import { imageUrl } from '@/lib/sanity';
import {
    fitPicture,
    imageSize,
    type SizedImage,
} from '@/lib/sanity/image-size';
import { Section } from './Section';

/** The widest and tallest the picture may show beside the title. */
const PICTURE_MAX_WIDTH = 520;
const PICTURE_MAX_HEIGHT = 400;

/**
 * The top of a blog post whose main image is too small to fill a banner.
 * The picture sits beside the title at its own size, never enlarged, on
 * the same sand band the blog index gives its latest story. With no
 * picture the title stands alone. Posts with a large main image open
 * with PageBanner instead.
 */
export function PostHeader({
    picture,
    pictureAlt = '',
    children,
}: {
    /** The post's main image. Left out when the body already shows it. */
    picture?: SizedImage | null;
    pictureAlt?: string;
    /** Category chip, heading and date. */
    children: ReactNode;
}) {
    const size = imageSize(picture);
    const fit = size
        ? fitPicture(size, PICTURE_MAX_WIDTH, PICTURE_MAX_HEIGHT)
        : null;

    return (
        <Section background='sand' className='max-md:py-10 md:py-14'>
            <div
                className={`mx-auto max-w-5xl ${fit ? 'grid items-center gap-8 lg:grid-cols-[auto_1fr] lg:gap-12' : ''}`}
            >
                {picture && fit && (
                    <Image
                        src={imageUrl(picture, fit.width)}
                        alt={pictureAlt}
                        width={fit.width}
                        height={fit.height}
                        preload
                        sizes={`(max-width: ${fit.shownWidth}px) 100vw, ${fit.shownWidth}px`}
                        style={{ width: fit.shownWidth }}
                        className='h-auto max-w-full'
                    />
                )}
                <div>{children}</div>
            </div>
        </Section>
    );
}

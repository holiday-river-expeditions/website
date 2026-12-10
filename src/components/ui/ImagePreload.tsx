'use client';

import { preload } from 'react-dom';

/**
 * Preloads one responsive image from the document head, optionally only
 * at a breakpoint. It is a client component on purpose. `preload()` called
 * from a server component reaches the HTML only on prerendered routes. On
 * a route rendered per request (trip, blog post, Page) the hint gets no
 * further than the RSC payload, so the browser hears of it after
 * hydration. Called here it runs during the HTML render, which is how
 * the `preload` prop of `next/image` works too.
 */
export function ImagePreload({
    src,
    srcSet,
    sizes,
    media,
}: {
    src: string;
    srcSet?: string;
    sizes?: string;
    /** Media query the preload applies at. Omit to preload everywhere. */
    media?: string;
}) {
    preload(src, {
        as: 'image',
        imageSrcSet: srcSet,
        imageSizes: sizes,
        fetchPriority: 'high',
        media,
    });
    return null;
}

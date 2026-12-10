import { imageSize, type SizedImage } from '@/lib/sanity/image-size';

/**
 * The narrowest picture that may fill a blog post's banner. The banner
 * spans the page, so on a 1440px wide screen a narrower file would be
 * enlarged and look soft. The old blog showed each post's picture as a
 * thumbnail about 280px wide, so most of the pictures moved from it are
 * 364 to 800px wide.
 */
export const POST_BANNER_MIN_WIDTH = 1440;

/** True when a post's main image is wide enough to fill the banner. */
export function fillsBanner(image: SizedImage | null | undefined): boolean {
    const size = imageSize(image);
    return size !== null && size.width >= POST_BANNER_MIN_WIDTH;
}

/**
 * True when the post's body already shows this picture. A small main
 * image goes above the text, and it should not appear there twice.
 */
export function pictureInBody(
    image: SizedImage | null | undefined,
    body:
        | ReadonlyArray<{ _type: string; asset?: { _ref?: string } }>
        | null
        | undefined,
): boolean {
    const ref = image?.asset?._ref;
    if (!ref || !body) return false;
    return body.some(
        (block) => block._type === 'image' && block.asset?._ref === ref,
    );
}

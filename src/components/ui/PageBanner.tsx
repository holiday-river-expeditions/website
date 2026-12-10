import { getImageProps } from 'next/image';
import type { ReactNode } from 'react';
import { ImagePreload } from '@/components/ui/ImagePreload';

/**
 * The banner every inner page opens with — trip, section, landing, blog
 * post, and Page hero blocks. The desktop height tracks a 1440:523 ratio
 * with a viewport cap instead of a fixed pixel height. It matched the
 * homepage hero from 2026-09-12 until 2026-11-06, when the homepage went
 * to 1440:600 so its photo could hold the rafts on the beach (Darius).
 *
 * Text sits bottom-left straight on the photo. Holiday asked for the dark
 * scrim to go (Oct 22 sync), so headings carry a soft text shadow instead
 * and the smaller sublines a tighter, darker one. Keep sublines full
 * white: nothing else separates them from a bright photo. Eyebrow chips
 * have their own ground and get no shadow. The evergreen base keeps white
 * text legible before a photo is set. Pass the crop from
 * `imageUrl(..., PAGE_BANNER_WIDTH, PAGE_BANNER_HEIGHT)` so the request
 * matches the display aspect at 2x.
 */
export const PAGE_BANNER_WIDTH = 2880;
export const PAGE_BANNER_HEIGHT = 1046;

/**
 * Phone crop. Below md the banner is a fixed 460px tall, so a phone's box
 * is portrait (390x460 on most). The wide crop would show only its middle
 * third there, and a subject off to one side would be cut out whatever
 * hotspot the editor set. Sanity centres this crop on the hotspot. 3x of
 * 390x460, the same as the homepage hero's phone crop.
 */
export const PAGE_BANNER_PHONE_WIDTH = 1170;
export const PAGE_BANNER_PHONE_HEIGHT = 1380;

const PHONE = '(max-width: 767px)';
const WIDE = '(min-width: 768px)';

export function PageBanner({
    image,
    phoneImage,
    imageAlt = '',
    preload = true,
    children,
}: {
    /** Resolved image URL; empty string or undefined = evergreen only. */
    image?: string;
    /** The same photo from `imageUrl(..., PAGE_BANNER_PHONE_WIDTH,
        PAGE_BANNER_PHONE_HEIGHT)`, shown below md. Without it phones get
        the wide crop. */
    phoneImage?: string;
    imageAlt?: string;
    /** Off for a hero block that isn't the first thing on the page. */
    preload?: boolean;
    /** Eyebrow, heading, subline — whatever the page puts over the photo. */
    children: ReactNode;
}) {
    return (
        <section>
            <div className='relative flex h-[460px] items-end overflow-hidden bg-evergreen md:aspect-[1440/523] md:h-auto md:max-h-[75vh]'>
                {image && (
                    <BannerPhoto
                        wide={image}
                        phone={phoneImage || undefined}
                        alt={imageAlt}
                        preload={preload}
                    />
                )}
                <div className='relative z-10 w-full px-6 pb-10 md:px-12 md:pb-14 [&_:is(h1,h2)]:[text-shadow:0_2px_12px_rgb(0_0_0/0.55)] [&_p]:[text-shadow:0_1px_3px_rgb(0_0_0/0.8),0_2px_12px_rgb(0_0_0/0.55)]'>
                    {children}
                </div>
            </div>
        </section>
    );
}

/**
 * The banner photo, art-directed the way the homepage hero's is: the wide
 * crop from md up and the portrait crop on phones. Each is preloaded only
 * at its own breakpoint, so a phone never fetches the wide one.
 *
 * The preloads go through `ImagePreload`, a client component, so they
 * reach the head on routes rendered per request as well.
 */
function BannerPhoto({
    wide,
    phone,
    alt,
    preload,
}: {
    wide: string;
    phone?: string;
    alt: string;
    preload: boolean;
}) {
    const common = { alt, sizes: '100vw' };
    const {
        props: { srcSet: wideSet, ...img },
    } = getImageProps({
        ...common,
        src: wide,
        width: PAGE_BANNER_WIDTH,
        height: PAGE_BANNER_HEIGHT,
    });
    const phoneProps = phone
        ? getImageProps({
              ...common,
              src: phone,
              width: PAGE_BANNER_PHONE_WIDTH,
              height: PAGE_BANNER_PHONE_HEIGHT,
          }).props
        : undefined;

    return (
        <>
            {preload && (
                <ImagePreload
                    src={img.src}
                    srcSet={wideSet}
                    sizes='100vw'
                    media={phoneProps ? WIDE : undefined}
                />
            )}
            {preload && phoneProps && (
                <ImagePreload
                    src={phoneProps.src}
                    srcSet={phoneProps.srcSet}
                    sizes='100vw'
                    media={PHONE}
                />
            )}
            <picture>
                {phoneProps && (
                    <source
                        media={PHONE}
                        srcSet={phoneProps.srcSet}
                        sizes='100vw'
                    />
                )}
                <img
                    {...img}
                    srcSet={wideSet}
                    alt={alt}
                    loading={preload ? 'eager' : 'lazy'}
                    fetchPriority={preload ? 'high' : 'auto'}
                    className='absolute inset-0 h-full w-full object-cover'
                />
            </picture>
        </>
    );
}

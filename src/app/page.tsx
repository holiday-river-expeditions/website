import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import { Button } from '@/components/ui/Button';
import { ContentCard } from '@/components/ui/ContentCard';
import {
    Hero,
    HERO_HEIGHT,
    HERO_PHONE_HEIGHT,
    HERO_PHONE_WIDTH,
    HERO_WIDTH,
} from '@/components/ui/Hero';
import { Section } from '@/components/ui/Section';
import {
    TripCard,
    tripCardProps,
    type TripCardProps,
} from '@/components/ui/TripCard';
import { TripFinderEntry } from '@/components/ui/TripFinderEntry';
import { TripsMapSection } from '@/components/ui/TripsMapSection';
import {
    OUTPOST_MARKERS,
    TRIP_MAP_COORDS,
    type TripMapMarker,
} from '@/lib/trip-map-data';
import { contactEmail, contactPhone } from '@/lib/contact-defaults';
import {
    getHomepage,
    getSiteSettings,
    imageUrl,
    placeholderUrl,
} from '@/lib/sanity';
import { organizationJsonLd } from '@/lib/structured-data';
import { resolveTripFinderSpec } from '@/lib/trip-finder-spec';

// Re-fetch from Sanity at most once a minute so content edits in /studio appear
// on the live site without a redeploy. (Swap for webhook-based on-demand
// revalidation later if the team wants near-instant updates.)
export const revalidate = 60;

export const metadata: Metadata = {
    alternates: { canonical: '/' },
};

export default async function Home() {
    const [homepage, settings, finderSpec] = await Promise.all([
        getHomepage(),
        getSiteSettings(),
        resolveTripFinderSpec(),
    ]);

    if (!homepage) {
        return (
            <Section background='white' className='py-24'>
                <p className='text-body text-onyx'>
                    Homepage content hasn’t been set up yet. Add it in the{' '}
                    <Link className='text-holiday-red underline' href='/studio'>
                        Studio
                    </Link>
                    .
                </p>
            </Section>
        );
    }

    const featuredTrips: TripCardProps[] = (homepage.featuredTrips ?? []).map(
        (trip) => tripCardProps(trip),
    );

    // Trips-map markers: coords joined to the river docs' photos and
    // descriptions by slug, plus Holiday's outposts. Rivers without
    // coords are skipped. (Coords live in code for now — moving them
    // onto the river documents is the follow-up so editors own them.)
    const mapMarkers: TripMapMarker[] = [
        ...(homepage.rivers ?? []).flatMap((river) => {
            const slug = river.slug?.current;
            const coords = slug ? TRIP_MAP_COORDS[slug] : undefined;
            if (!slug || !coords || !river.name) return [];
            return [
                {
                    label: river.name,
                    href: `/rivers/${slug}`,
                    imageSrc: imageUrl(river.image, 160, 160) || undefined,
                    context: river.description ?? undefined,
                    ...coords,
                },
            ];
        }),
        ...OUTPOST_MARKERS,
    ];

    const learnContent = (homepage.learnContent ?? []).map((card) => ({
        title: card.title ?? '',
        image: imageUrl(card.image, 616, 856),
        href: card.link ?? '#',
        isVideo: card.isVideo ?? false,
    }));

    // Wide banner crop for the full-bleed hero; the editor-set hotspot in
    // Studio controls which part of the photo shows at every viewport.
    // HERO_WIDTH x HERO_HEIGHT matches the Hero's 1440:600 box at 2x DPR.
    const heroImage = imageUrl(homepage.heroImage, HERO_WIDTH, HERO_HEIGHT);
    const heroPlaceholder = placeholderUrl(
        homepage.heroImage,
        HERO_WIDTH,
        HERO_HEIGHT,
    );
    const storyImageLeft = imageUrl(homepage.storyImageLeft, 940, 1058);
    const storyImagePortrait = imageUrl(homepage.storyImagePortrait, 940, 1410);

    const structuredData = organizationJsonLd({
        telephone: contactPhone(settings),
        email: contactEmail(settings),
        address: settings?.address,
        socialLinks: settings?.socialLinks,
        image: heroImage,
    });

    return (
        <>
            <JsonLd data={structuredData} />
            {/* Hero — CTA is the low-commitment exploration entry; the nav's
                Book Now stays the persistent high-commitment action. */}
            <Hero
                heading={homepage.heroHeading ?? ''}
                backgroundImage={heroImage}
                placeholderImage={heroPlaceholder}
                phoneImage={imageUrl(
                    homepage.heroImage,
                    HERO_PHONE_WIDTH,
                    HERO_PHONE_HEIGHT,
                )}
                phonePlaceholder={placeholderUrl(
                    homepage.heroImage,
                    HERO_PHONE_WIDTH,
                    HERO_PHONE_HEIGHT,
                )}
                imageAlt={homepage.heroImageAlt ?? ''}
                videoPlaybackId={homepage.heroVideoPlaybackId ?? undefined}
                cta={{
                    text: homepage.heroCtaText ?? 'Find Your Trip',
                    href: homepage.heroCtaLink ?? '/trips',
                }}
                contact={{
                    phone: contactPhone(settings),
                    email: contactEmail(settings),
                }}
            />

            {/* Trip Grid */}
            <Section background='white' className='py-20 md:py-24'>
                <div
                    data-reveal-stagger
                    className='grid gap-10 sm:grid-cols-2 lg:grid-cols-3'
                >
                    {featuredTrips.map((trip) => (
                        <TripCard key={trip.href} {...trip} />
                    ))}
                </div>
                <div className='mt-14 text-center'>
                    <Button href='/trips' variant='outline' size='lg'>
                        View All Trips
                    </Button>
                </div>
            </Section>

            {/* Find Your Trip wizard entry (Aug 20 decision; graduated from
                the trip-finder demo flag 2026-09-04). */}
            <section>
                <TripFinderEntry spec={finderSpec} />
            </section>

            {/* Rafting Since 1966 */}
            <Section background='white' className='py-20 md:py-24'>
                {/* Mock geometry: the collage owns ~3/4 of the row and the copy
                    sits in a narrow right rail, so the photography carries the
                    section. Everything top-aligns: the near-square (8:9) action
                    shot and the copy hang from the same line as the taller 2:3
                    founder portrait, which runs past both. */}
                <div className='grid items-start gap-10 md:grid-cols-[3.2fr_1fr]'>
                    {/* Left: two-image collage */}
                    <div className='grid grid-cols-2 items-start gap-5'>
                        <div className='relative aspect-[8/9] overflow-hidden bg-holiday-grey/15'>
                            {storyImageLeft && (
                                <Image
                                    src={storyImageLeft}
                                    alt='Whitewater rafting on a Holiday River Expeditions trip'
                                    fill
                                    className='object-cover'
                                    sizes='(max-width: 768px) 50vw, 33vw'
                                />
                            )}
                        </div>
                        {/* Portrait cell is `relative` (no clip of its own) so the
                            founder signature + arrow can be absolutely positioned
                            over its bottom-right corner and stay anchored to it at
                            any screen size. The photo is clipped by the inner div. */}
                        <div className='relative aspect-[2/3]'>
                            <div className='absolute inset-0 overflow-hidden bg-holiday-grey/15'>
                                {storyImagePortrait && (
                                    <Image
                                        src={storyImagePortrait}
                                        alt='Dee Holladay, founder of Holiday River Expeditions'
                                        fill
                                        className='object-cover grayscale'
                                        sizes='(max-width: 768px) 50vw, 33vw'
                                    />
                                )}
                            </div>

                            {/* Founder signature, composed from two separate exports.
                                Mock geometry (% of the portrait box, from the Figma
                                API): signature sits fully OUTSIDE the photo's right
                                edge (left edge at 106%), bottom-aligned; the arrow
                                bridges from it back into the photo (left 84%, width
                                26%, 4% up from the bottom), pointing at Dee. Mobile
                                pulls both onto the photo corner so nothing overflows
                                the viewport. */}
                            <Image
                                src='/hand-drawn-arrow.svg'
                                alt=''
                                aria-hidden='true'
                                width={122}
                                height={63}
                                className='absolute bottom-[10%] left-[58%] z-10 w-[26%] md:bottom-[4%] md:left-[84%]'
                            />
                            <Image
                                src='/dee-holiday-signature.svg'
                                alt='Dee Holladay'
                                width={129}
                                height={67}
                                className='absolute bottom-0 left-[68%] z-10 w-[31%] md:left-[106%]'
                            />
                        </div>
                    </div>

                    {/* Right: copy */}
                    <div>
                        <h2 className='font-alt-gothic text-h1 font-black uppercase leading-h1 text-holiday-red'>
                            Rafting
                            <br />
                            Since
                            <br />
                            1966
                        </h2>
                        {homepage.storyBody && (
                            <p className='mt-6 text-[20px] leading-[1.1] text-onyx'>
                                {homepage.storyBody}
                            </p>
                        )}
                        {homepage.storyCtaText && (
                            <div className='mt-8'>
                                <Button
                                    href={homepage.storyCtaLink ?? '/about'}
                                    variant='outline'
                                >
                                    {homepage.storyCtaText}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </Section>

            {/* Rivers Selector */}
            {/* The trips map (below the Dee story) — replaced the river
                selector carousel per the Aug 20 decision, graduated from
                the demo flag 2026-08-27. */}
            <TripsMapSection markers={mapMarkers} />

            {/* Learn & Get Inspired */}
            <Section background='white' className='py-20 md:py-24'>
                <h2 className='font-alt-gothic text-section font-black uppercase text-holiday-red'>
                    Learn &amp; Get Inspired
                </h2>
                <div className='mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
                    {learnContent.map((item) => (
                        <ContentCard key={item.href} {...item} />
                    ))}
                </div>
                <div className='mt-14 text-center'>
                    <Button href='/blog' variant='outline' size='lg'>
                        Read the Blog
                    </Button>
                </div>
            </Section>
        </>
    );
}

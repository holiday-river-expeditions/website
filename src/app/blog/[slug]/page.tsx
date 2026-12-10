import { PortableText } from '@portabletext/react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import {
    PAGE_BANNER_HEIGHT,
    PAGE_BANNER_WIDTH,
    PageBanner,
} from '@/components/ui/PageBanner';
import {
    PostBodyImage,
    postBodyComponents,
} from '@/components/ui/PostBodyImage';
import { Section } from '@/components/ui/Section';
import { fillsBanner, pictureInBody } from '@/lib/post-banner';
import { getPostBySlug, getSiteSettings, imageUrl } from '@/lib/sanity';
import { openGraphFor } from '@/lib/seo';

// Same ISR window as the homepage: Studio edits go live within a minute.
export const revalidate = 60;

interface PostPageProps {
    params: Promise<{ slug: string }>;
}

const categoryLabels: Record<string, string> = {
    'trip-prep': 'Trip Prep',
    conservation: 'Conservation',
    'culture-history': 'Culture & History',
};

const dateFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
});

export async function generateMetadata({
    params,
}: PostPageProps): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPostBySlug(slug);
    if (!post) return {};
    const path = `/blog/${slug}`;
    return {
        title: post.title ?? undefined,
        description: post.excerpt ?? undefined,
        alternates: { canonical: path },
        openGraph: {
            ...openGraphFor(path, post.mainImage),
            type: 'article',
            publishedTime: post.publishedAt ?? undefined,
        },
    };
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug } = await params;
    const post = await getPostBySlug(slug);
    if (!post) notFound();

    // A main image wide enough to span the page fills the banner. A
    // smaller one would be enlarged and look soft, so the banner takes the
    // shared blog photo from Site Settings and the post's own picture
    // shows at its real size above the text.
    const ownBanner = fillsBanner(post.mainImage);
    const bannerImage = ownBanner
        ? post.mainImage
        : (await getSiteSettings())?.blogBannerImage;
    const heroPhoto = imageUrl(
        bannerImage,
        PAGE_BANNER_WIDTH,
        PAGE_BANNER_HEIGHT,
    );
    const leadPicture =
        !ownBanner &&
        post.mainImage?.asset &&
        !pictureInBody(post.mainImage, post.body)
            ? post.mainImage
            : null;
    const category = post.category ? categoryLabels[post.category] : null;

    return (
        <>
            <PageBanner
                image={heroPhoto}
                imageAlt={ownBanner ? (post.title ?? '') : ''}
            >
                {category && (
                    <span className='inline-block bg-teal px-3.5 py-1.5 text-[14px] font-bold leading-tight text-holiday-white'>
                        {category}
                    </span>
                )}
                <h1 className='mt-3 font-alt-gothic text-h2 font-black uppercase leading-h2 text-holiday-white md:text-h1 md:leading-h1'>
                    {post.title}
                </h1>
                {post.publishedAt && (
                    <p className='mt-2 text-[13px] uppercase tracking-wider text-holiday-white'>
                        {dateFormat.format(new Date(post.publishedAt))}
                    </p>
                )}
            </PageBanner>

            <Section background='white' className='py-12 md:py-16'>
                <div className='mx-auto max-w-3xl'>
                    {leadPicture && (
                        <div className='-mt-4 mb-2'>
                            <PostBodyImage
                                value={{
                                    ...leadPicture,
                                    alt: post.title ?? '',
                                }}
                            />
                        </div>
                    )}
                    {/* No placeholder when empty — an unwritten post should
                        read as a shorter page, not as a note to the editor. */}
                    {post.body && (
                        <div className='space-y-4 text-body leading-body text-onyx [&_a]:text-holiday-red [&_a]:underline [&_h2]:font-alt-gothic [&_h2]:text-section [&_h2]:font-black [&_h2]:uppercase [&_h2]:text-holiday-red [&_h3]:font-alt-gothic [&_h3]:text-h3 [&_h3]:font-black [&_h3]:uppercase [&_h3]:leading-h3 [&_h3]:text-onyx [&_h4]:pt-2 [&_h4]:text-subheading [&_h4]:font-bold [&_h4]:leading-subheading [&_h5]:font-bold [&_h5]:uppercase [&_h5]:tracking-wider [&_li]:ml-5 [&_ul]:list-disc [&_ol]:list-decimal [&_blockquote]:border-l-4 [&_blockquote]:border-teal [&_blockquote]:pl-4 [&_blockquote]:italic'>
                            <PortableText
                                value={post.body}
                                components={postBodyComponents}
                            />
                        </div>
                    )}
                    <div className='mt-12'>
                        <Button href='/blog' variant='outline'>
                            More From the Canyon
                        </Button>
                    </div>
                </div>
            </Section>
        </>
    );
}

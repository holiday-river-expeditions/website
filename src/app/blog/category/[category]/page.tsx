import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BlogCategoryNav } from '@/components/ui/BlogCategoryNav';
import { PostGrid } from '@/components/ui/PostGrid';
import { Section } from '@/components/ui/Section';
import { BLOG_CATEGORIES, blogCategoryLabel } from '@/lib/blog-categories';
import { getAllPosts } from '@/lib/sanity';

// Same ISR window as the blog index: Studio edits go live within a minute.
export const revalidate = 60;

// Only the categories on the list have a page. Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
    return BLOG_CATEGORIES.map((category) => ({ category: category.slug }));
}

interface CategoryPageProps {
    params: Promise<{ category: string }>;
}

export async function generateMetadata({
    params,
}: CategoryPageProps): Promise<Metadata> {
    const { category } = await params;
    const label = blogCategoryLabel(category);
    if (!label) return {};
    return {
        title: `${label} | Blog`,
        alternates: { canonical: `/blog/category/${category}` },
    };
}

/** One blog category (HRE-38): the index's grid, with only its posts. */
export default async function BlogCategoryPage({ params }: CategoryPageProps) {
    const { category } = await params;
    const match = BLOG_CATEGORIES.find((c) => c.slug === category);
    if (!match) notFound();

    const posts = (await getAllPosts()).filter(
        (post) => post.category === match.slug,
    );

    return (
        <>
            <Section background='white' className='pb-4 pt-14 md:pt-20'>
                <p className='font-alt-gothic text-[13px] font-semibold uppercase tracking-[0.1em] text-onyx'>
                    From the Canyon
                </p>
                <h1 className='mt-2 font-alt-gothic text-h2 font-black uppercase leading-h2 text-holiday-red md:text-h1 md:leading-h1'>
                    {match.label}
                </h1>
                <div className='mt-8'>
                    <BlogCategoryNav current={match.slug} />
                </div>
            </Section>

            <Section background='white' className='pb-20 pt-10 md:pb-24'>
                {posts.length === 0 ? (
                    <p className='text-body leading-body text-onyx/70'>
                        No posts in this category yet.
                    </p>
                ) : (
                    <PostGrid posts={posts} />
                )}
            </Section>
        </>
    );
}

import Image from 'next/image';
import Link from 'next/link';
import { blogCategoryLabel } from '@/lib/blog-categories';
import { imageUrl } from '@/lib/sanity';

type SanityImage = Parameters<typeof imageUrl>[0];

/** The post fields a card reads, as allPostsQuery projects them. */
export interface PostCardSource {
    _id: string;
    title?: string | null;
    slug?: { current?: string | null } | null;
    excerpt?: string | null;
    mainImage?: SanityImage;
    publishedAt?: string | null;
    category?: string | null;
}

const dateFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
});

/** The card grid on the blog index and on each category page. */
export function PostGrid({ posts }: { posts: readonly PostCardSource[] }) {
    return (
        <div
            data-reveal-stagger
            className='grid gap-10 sm:grid-cols-2 lg:grid-cols-3'
        >
            {posts.map((post) => {
                const href = post.slug?.current
                    ? `/blog/${post.slug.current}`
                    : '#';
                const photo = imageUrl(post.mainImage, 760, 500);
                const category = blogCategoryLabel(post.category);
                return (
                    <article key={post._id}>
                        <Link href={href} className='group block'>
                            <div className='relative aspect-[3/2] overflow-hidden bg-holiday-grey/15'>
                                {photo && (
                                    <Image
                                        src={photo}
                                        alt={post.title ?? ''}
                                        fill
                                        className='object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105'
                                        sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                                    />
                                )}
                            </div>
                            {category && (
                                <span className='mt-4 inline-block bg-teal px-3.5 py-1.5 text-[14px] font-bold leading-tight text-holiday-white'>
                                    {category}
                                </span>
                            )}
                            <h2 className='mt-3 font-alt-gothic text-h3 font-black uppercase leading-h3 text-onyx transition-opacity group-hover:opacity-70'>
                                {post.title}
                            </h2>
                            {post.publishedAt && (
                                <p className='mt-1 text-[13px] uppercase tracking-wider text-onyx/70'>
                                    {dateFormat.format(
                                        new Date(post.publishedAt),
                                    )}
                                </p>
                            )}
                            {post.excerpt && (
                                <p className='mt-2 text-body leading-body text-onyx/80'>
                                    {post.excerpt}
                                </p>
                            )}
                        </Link>
                    </article>
                );
            })}
        </div>
    );
}

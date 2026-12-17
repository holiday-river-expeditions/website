import Link from 'next/link';
import {
    BLOG_CATEGORIES,
    type BlogCategorySlug,
    blogCategoryPath,
} from '@/lib/blog-categories';

/**
 * The category menu on the blog index and on each category page. Plain
 * links to real pages, so it works without JavaScript and each category
 * has an address to share. The page in view is underlined, never filled
 * red, because red is kept for booking.
 */
export function BlogCategoryNav({
    current,
}: {
    /** The category in view. Null on the index, where All is current. */
    current: BlogCategorySlug | null;
}) {
    const items = [
        { href: '/blog', label: 'All', active: current === null },
        ...BLOG_CATEGORIES.map((category) => ({
            href: blogCategoryPath(category.slug),
            label: category.label,
            active: current === category.slug,
        })),
    ];

    return (
        <nav aria-label='Blog categories'>
            <ul className='flex flex-wrap gap-x-8 gap-y-3'>
                {items.map((item) => (
                    <li key={item.href}>
                        <Link
                            href={item.href}
                            aria-current={item.active ? 'page' : undefined}
                            className={`font-alt-gothic text-[15px] font-semibold uppercase tracking-[0.05em] underline-offset-8 transition-opacity hover:opacity-70 ${
                                item.active
                                    ? 'text-onyx underline decoration-2'
                                    : 'text-holiday-red'
                            }`}
                        >
                            {item.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

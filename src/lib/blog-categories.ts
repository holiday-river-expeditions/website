/**
 * The blog's categories, in the order the category menu lists them. The
 * values match the Category list on the Post schema, so adding one means
 * adding it in both places.
 */
export const BLOG_CATEGORIES = [
    { slug: 'trip-prep', label: 'Trip Prep' },
    { slug: 'conservation', label: 'Conservation' },
    { slug: 'culture-history', label: 'Culture & History' },
] as const;

export type BlogCategorySlug = (typeof BLOG_CATEGORIES)[number]['slug'];

/** The label for a post's category. Null for none or one not on the list. */
export function blogCategoryLabel(
    slug: string | null | undefined,
): string | null {
    return BLOG_CATEGORIES.find((c) => c.slug === slug)?.label ?? null;
}

export function blogCategoryPath(slug: BlogCategorySlug): string {
    return `/blog/category/${slug}`;
}

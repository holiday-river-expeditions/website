import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageBuilder } from '@/components/ui/PageBuilder';
import { RESERVED_SLUGS } from '@/lib/reserved-slugs';
import { getPageBySlug } from '@/lib/sanity';

// Same ISR window as the homepage: Studio edits go live within a minute.
export const revalidate = 60;

// A dynamic route is only cached when it has generateStaticParams. Without
// it Next renders the page again for every visitor and ignores revalidate,
// so each visit waited on Sanity, Arctic and USGS (HRE-34). The list is
// empty on purpose: nothing is built at deploy, which keeps the build from
// calling Arctic for every page at once. Each page is rendered on its first
// visit, then served from the cache and refreshed in the background.
export function generateStaticParams() {
    return [];
}

interface CmsPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateMetadata({
    params,
}: CmsPageProps): Promise<Metadata> {
    const { slug } = await params;
    if (RESERVED_SLUGS.has(slug)) return {};
    const page = await getPageBySlug(slug);
    if (!page) return {};
    return {
        title: page.title ?? undefined,
        alternates: { canonical: `/${slug}` },
    };
}

export default async function CmsPage({ params }: CmsPageProps) {
    const { slug } = await params;
    if (RESERVED_SLUGS.has(slug)) notFound();

    const page = await getPageBySlug(slug);
    if (!page) notFound();

    return <PageBuilder content={page.content ?? []} />;
}

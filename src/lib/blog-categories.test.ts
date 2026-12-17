import { describe, expect, test } from 'vitest';
import { post } from '@/sanity/schemas/post';
import {
    BLOG_CATEGORIES,
    blogCategoryLabel,
    blogCategoryPath,
} from './blog-categories';

describe('blog categories', () => {
    test('match the Category list on the Post schema', () => {
        const field = post.fields.find((f) => f.name === 'category');
        const list = (
            field?.options as { list: { title: string; value: string }[] }
        ).list;
        expect(BLOG_CATEGORIES.map((c) => ({ ...c }))).toEqual(
            list.map((item) => ({ slug: item.value, label: item.title })),
        );
    });

    test('label a known category and nothing else', () => {
        expect(blogCategoryLabel('trip-prep')).toBe('Trip Prep');
        expect(blogCategoryLabel('recipes')).toBeNull();
        expect(blogCategoryLabel(null)).toBeNull();
    });

    test('give each category its own address', () => {
        expect(blogCategoryPath('culture-history')).toBe(
            '/blog/category/culture-history',
        );
    });
});

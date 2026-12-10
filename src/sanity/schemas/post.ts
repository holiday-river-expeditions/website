import { defineArrayMember, defineField, defineType } from 'sanity';
import { richTextOf } from './blocks/divider';

export const post = defineType({
    name: 'post',
    title: 'Blog Post',
    type: 'document',
    fields: [
        defineField({
            name: 'title',
            title: 'Title',
            type: 'string',
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: 'slug',
            title: 'Slug',
            type: 'slug',
            options: { source: 'title', maxLength: 96 },
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: 'excerpt',
            title: 'Excerpt',
            type: 'text',
            rows: 3,
            description: 'Short teaser shown on the blog index.',
        }),
        defineField({
            name: 'mainImage',
            title: 'Main Image',
            type: 'image',
            options: { hotspot: true },
            description:
                'A photo 1440 pixels wide or more fills the banner at the top of the post. A smaller one shows at its own size above the text, and the banner uses the Blog Banner Image from Site Settings.',
        }),
        defineField({
            name: 'publishedAt',
            title: 'Published At',
            type: 'datetime',
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: 'category',
            title: 'Category',
            type: 'string',
            options: {
                list: [
                    { title: 'Trip Prep', value: 'trip-prep' },
                    { title: 'Conservation', value: 'conservation' },
                    {
                        title: 'Culture & History',
                        value: 'culture-history',
                    },
                ],
            },
        }),
        defineField({
            name: 'body',
            title: 'Body',
            type: 'array',
            of: [
                ...richTextOf,
                defineArrayMember({
                    type: 'image',
                    options: { hotspot: true },
                    fields: [
                        defineField({
                            name: 'alt',
                            title: 'Alt Text',
                            type: 'string',
                        }),
                        defineField({
                            name: 'caption',
                            title: 'Caption',
                            type: 'string',
                            description: 'Shown under the picture.',
                        }),
                    ],
                }),
            ],
        }),
    ],
    preview: {
        select: { title: 'title', subtitle: 'category', media: 'mainImage' },
    },
    orderings: [
        {
            title: 'Newest First',
            name: 'newestFirst',
            by: [{ field: 'publishedAt', direction: 'desc' }],
        },
    ],
});

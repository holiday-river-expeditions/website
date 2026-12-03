import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { muxInput } from 'sanity-plugin-mux-input';
import type { StructureBuilder } from 'sanity/structure';
import { structureTool } from 'sanity/structure';
import { apiVersion, dataset, projectId } from '@/sanity/env';
import { schemaTypes } from '@/sanity/schemas';

const singletonTypes = new Set(['homepage', 'siteSettings', 'tripFinderSpec']);

/**
 * Grouped sidebar. The flat default list put the four taxonomies, the trip
 * documents and the two form-capture inboxes in one undifferentiated run,
 * which is how trip copy ended up on section documents.
 */
function structure(S: StructureBuilder) {
    const listFor = (type: string, title: string) =>
        S.listItem()
            .title(title)
            .id(type)
            .child(S.documentTypeList(type).title(title));

    return S.list()
        .title('Content')
        .items([
            listFor('trip', 'Trips'),

            S.divider(),

            S.listItem()
                .title('Pages & Posts')
                .id('pages')
                .child(
                    S.list()
                        .title('Pages & Posts')
                        .items([
                            listFor('page', 'Pages'),
                            listFor('post', 'Blog Posts'),
                            listFor('faq', 'FAQs'),
                            listFor('tripInfoSection', 'Trip Info Sections'),
                        ]),
                ),

            S.listItem()
                .title('Taxonomy')
                .id('taxonomy')
                .child(
                    S.list()
                        .title('Taxonomy')
                        .items([
                            listFor('river', 'Sections'),
                            listFor('tripType', 'Trip Types'),
                            listFor('specialtyType', 'Specialty Types'),
                        ]),
                ),

            S.divider(),

            S.listItem()
                .title('Homepage')
                .id('homepage')
                .child(
                    S.document()
                        .schemaType('homepage')
                        .documentId('homepage')
                        .title('Homepage'),
                ),
            S.listItem()
                .title('Site Settings')
                .id('siteSettings')
                .child(
                    S.document()
                        .schemaType('siteSettings')
                        .documentId('siteSettings')
                        .title('Site Settings'),
                ),
            S.listItem()
                .title('Trip Finder')
                .id('tripFinderSpec')
                .child(
                    S.document()
                        .schemaType('tripFinderSpec')
                        .documentId('tripFinderSpec')
                        .title('Trip Finder'),
                ),

            S.divider(),

            // Written by the contact and newsletter API routes. Read-only at
            // the schema level; grouped here so they read as an inbox rather
            // than as content anyone is expected to author.
            S.listItem()
                .title('Form Submissions')
                .id('submissions')
                .child(
                    S.list()
                        .title('Form Submissions')
                        .items([
                            listFor('contactSubmission', 'Contact Messages'),
                            listFor(
                                'newsletterSubscriber',
                                'Newsletter Signups',
                            ),
                        ]),
                ),
        ]);
}

export default defineConfig({
    basePath: '/studio',
    projectId,
    dataset,
    schema: {
        types: schemaTypes,
        // Singletons are reached through their pinned sidebar entries; keep
        // them out of global "create new" so a second Homepage can't appear.
        templates: (prev) =>
            prev.filter((t) => !singletonTypes.has(t.schemaType)),
    },
    document: {
        actions: (prev, { schemaType }) =>
            singletonTypes.has(schemaType)
                ? prev.filter(
                      ({ action }) =>
                          action !== 'duplicate' &&
                          action !== 'delete' &&
                          action !== 'unpublish',
                  )
                : prev,
    },
    plugins: [
        structureTool({ structure }),
        visionTool({ defaultApiVersion: apiVersion }),
        // Video uploads go to Mux, which encodes them and streams each
        // visitor a size that fits their screen and connection. Editors
        // upload the editor's master as is. Basic quality has free encoding
        // and tops out at 1080p, which is plenty for a muted background
        // loop. The per-upload options are hidden so a Holiday editor can't
        // pick a paid tier or signed playback by accident, and only admins
        // can enter the Mux API token.
        muxInput({
            video_quality: 'basic',
            max_resolution_tier: '1080p',
            acceptedMimeTypes: ['video/*'],
            disableUploadConfig: true,
            disableTextTrackConfig: true,
            defaultDrm: false,
            allowedRolesForConfiguration: ['administrator'],
        }),
    ],
});

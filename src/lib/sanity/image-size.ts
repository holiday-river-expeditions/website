// Kept apart from image.ts so it can be used, and tested, without the
// Sanity client that image.ts builds its URLs with.

/** The parts of a Sanity image value that decide its size. */
export interface SizedImage {
    asset?: { _ref?: string };
    crop?: {
        top?: number;
        bottom?: number;
        left?: number;
        right?: number;
    } | null;
}

/**
 * The size in pixels a Sanity image shows at before any resizing: the
 * file's own size, less whatever the editor cropped off in the Studio.
 * Null when there is no file. A Sanity image reference carries the file's
 * size: image-<id>-<width>x<height>-<format>.
 */
export function imageSize(
    source: SizedImage | null | undefined,
): { width: number; height: number } | null {
    const size = source?.asset?._ref?.match(/-(\d+)x(\d+)-[a-z0-9]+$/);
    if (!size) return null;
    const crop = source?.crop;
    const across = 1 - (crop?.left ?? 0) - (crop?.right ?? 0);
    const down = 1 - (crop?.top ?? 0) - (crop?.bottom ?? 0);
    return {
        width: Math.round(Number(size[1]) * across),
        height: Math.round(Number(size[2]) * down),
    };
}

/**
 * How large to show a picture so it is never enlarged past its own
 * pixels and stays inside a box. `shownWidth` is the width on the page
 * in CSS pixels. `width` and `height` are the size to ask Sanity for: up
 * to twice that for dense screens, never more than the file holds.
 */
export function fitPicture(
    size: { width: number; height: number },
    maxWidth: number,
    maxHeight: number,
): { shownWidth: number; width: number; height: number } {
    const shape = size.width / size.height;
    let shownWidth = Math.min(size.width, maxWidth);
    if (shownWidth / shape > maxHeight) {
        shownWidth = Math.round(maxHeight * shape);
    }
    const width = Math.min(size.width, shownWidth * 2);
    return { shownWidth, width, height: Math.round(width / shape) };
}

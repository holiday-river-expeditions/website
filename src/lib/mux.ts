/** Mux's adaptive stream for a playback ID. */
export function muxStreamUrl(playbackId: string): string {
    return `https://stream.mux.com/${playbackId}.m3u8`;
}

/** Widths the first-frame still is offered at. The largest is the 1080p
    cap the Studio plugin sets on uploads, so nothing is upscaled. */
export const MUX_POSTER_WIDTHS = [640, 960, 1280, 1920];

/** A still of the video's first frame, uncropped, `width` pixels wide. */
export function muxPosterUrl(playbackId: string, width: number): string {
    return `https://image.mux.com/${playbackId}/thumbnail.webp?time=0&width=${width}`;
}

/** The first-frame still as a `srcset`, one entry per width. */
export function muxPosterSrcSet(playbackId: string): string {
    return MUX_POSTER_WIDTHS.map(
        (width) => `${muxPosterUrl(playbackId, width)} ${width}w`,
    ).join(', ');
}

import { expect, test } from 'vitest';
import {
    MUX_POSTER_WIDTHS,
    muxPosterSrcSet,
    muxPosterUrl,
    muxStreamUrl,
} from './mux';

test('the stream URL is the playback ID on stream.mux.com', () => {
    expect(muxStreamUrl('abc123')).toBe('https://stream.mux.com/abc123.m3u8');
});

test('the still is the first frame at the width asked for', () => {
    const url = new URL(muxPosterUrl('abc123', 960));
    expect(url.origin + url.pathname).toBe(
        'https://image.mux.com/abc123/thumbnail.webp',
    );
    expect(url.searchParams.get('time')).toBe('0');
    expect(url.searchParams.get('width')).toBe('960');
    // No height or crop: the frame keeps the video's shape, so
    // object-cover places it exactly where the video will be.
    expect(url.searchParams.has('height')).toBe(false);
    expect(url.searchParams.has('fit_mode')).toBe(false);
});

test('the srcset offers every width, none past 1080p', () => {
    const entries = muxPosterSrcSet('abc123').split(', ');
    expect(entries).toHaveLength(MUX_POSTER_WIDTHS.length);
    expect(entries[0]).toBe(`${muxPosterUrl('abc123', 640)} 640w`);
    expect(Math.max(...MUX_POSTER_WIDTHS)).toBe(1920);
});

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { muxStreamUrl } from '@/lib/mux';
import { FALLBACK_LOOP_SRC, HeroVideo } from './HeroVideo';

// A stand-in for hls.js: records what it was given and lets a test fire
// its events.
const hls = vi.hoisted(() => {
    const instances: {
        loadSource: ReturnType<typeof vi.fn>;
        attachMedia: ReturnType<typeof vi.fn>;
        destroy: ReturnType<typeof vi.fn>;
        handlers: Record<string, (event: string, data: unknown) => void>;
    }[] = [];
    return { instances, supported: true };
});
vi.mock('hls.js/light', () => {
    class FakeHls {
        static Events = { ERROR: 'error', MANIFEST_PARSED: 'manifest' };
        static isSupported = () => hls.supported;
        loadSource = vi.fn();
        attachMedia = vi.fn();
        destroy = vi.fn();
        handlers: Record<string, (event: string, data: unknown) => void> = {};
        constructor() {
            hls.instances.push(this);
        }
        on(event: string, handler: (event: string, data: unknown) => void) {
            this.handlers[event] = handler;
        }
    }
    return { default: FakeHls };
});

// jsdom can't play media: canPlayType returns '' and play() throws. These
// say which formats the pretend browser plays.
let playsMp4 = true;
let playsHls = false;
let hasMse = false;
beforeEach(() => {
    playsMp4 = true;
    playsHls = false;
    hasMse = false;
    hls.instances.length = 0;
    hls.supported = true;
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockImplementation(
        (type) =>
            (type === 'video/mp4' && playsMp4) ||
            (type === 'application/vnd.apple.mpegurl' && playsHls)
                ? 'maybe'
                : '',
    );
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
});
afterEach(() => {
    vi.restoreAllMocks();
    if (hasMse) Reflect.deleteProperty(window, 'MediaSource');
});

function withMediaSource() {
    hasMse = true;
    Object.defineProperty(window, 'MediaSource', {
        value: class {},
        configurable: true,
    });
}

function preferReducedMotion(reduce: boolean) {
    vi.spyOn(window, 'matchMedia').mockImplementation(
        (query: string) =>
            ({
                matches: reduce && query.includes('reduce'),
                media: query,
            }) as MediaQueryList,
    );
}

test('plays the built-in loop over the photo when no video is uploaded', () => {
    preferReducedMotion(false);
    const { container } = render(<HeroVideo />);
    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe(FALLBACK_LOOP_SRC);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
});

test('keeps the photo for reduced motion and offers a play button', () => {
    preferReducedMotion(true);
    const { container } = render(<HeroVideo />);
    expect(container.querySelector('video')).toBeNull();

    fireEvent.click(
        screen.getByRole('button', { name: 'Play background video' }),
    );
    expect(container.querySelector('video')).not.toBeNull();
});

test('renders nothing when the browser cannot play MP4', () => {
    playsMp4 = false;
    preferReducedMotion(false);
    const { container } = render(<HeroVideo />);
    expect(container).toBeEmptyDOMElement();
});

test('uses hls.js even where the browser claims native HLS, if it has MSE', async () => {
    playsHls = true;
    withMediaSource();
    preferReducedMotion(false);
    const { container } = render(<HeroVideo playbackId='abc123' />);
    expect(container.querySelector('video')?.hasAttribute('src')).toBe(false);
    await waitFor(() => expect(hls.instances).toHaveLength(1));
});

test('plays the Mux stream directly where HLS is native and MSE is missing', () => {
    playsHls = true;
    preferReducedMotion(false);
    const { container } = render(<HeroVideo playbackId='abc123' />);
    expect(container.querySelector('video')?.getAttribute('src')).toBe(
        'https://stream.mux.com/abc123.m3u8',
    );
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    expect(hls.instances).toHaveLength(0);
});

test('streams through hls.js elsewhere and starts once the stream is ready', async () => {
    withMediaSource();
    preferReducedMotion(false);
    const { container } = render(<HeroVideo playbackId='abc123' />);
    const video = container.querySelector('video');
    expect(video?.hasAttribute('src')).toBe(false);

    await waitFor(() => expect(hls.instances).toHaveLength(1));
    const player = hls.instances[0]!;
    expect(player.loadSource).toHaveBeenCalledWith(muxStreamUrl('abc123'));
    expect(player.attachMedia).toHaveBeenCalledWith(video);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();

    player.handlers.manifest!('manifest', {});
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
});

test('drops the stream on a fatal hls.js error so the photo stays', async () => {
    withMediaSource();
    preferReducedMotion(false);
    render(<HeroVideo playbackId='abc123' />);
    await waitFor(() => expect(hls.instances).toHaveLength(1));
    const player = hls.instances[0]!;

    player.handlers.error!('error', { fatal: false });
    expect(player.destroy).not.toHaveBeenCalled();
    player.handlers.error!('error', { fatal: true });
    expect(player.destroy).toHaveBeenCalled();
});

test('renders nothing when the browser can play neither HLS nor MSE', () => {
    preferReducedMotion(false);
    const { container } = render(<HeroVideo playbackId='abc123' />);
    expect(container).toBeEmptyDOMElement();
});

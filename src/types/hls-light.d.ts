// hls.js ships its light build (no subtitles, alternate audio or DRM)
// without its own declaration file. Its API is the full build's, so reuse
// those types.
declare module 'hls.js/light' {
    export * from 'hls.js';
    export { default } from 'hls.js';
}

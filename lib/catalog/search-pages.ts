/**
 * Catalog tools offered to search engines. Every other catalog tool works the same for
 * visitors but is noindex, carries no ads and stays out of the sitemap: hundreds of short,
 * similar pages read as low-value content and count against the whole site.
 *
 * Add a tool only when its page stands on its own: a tool with real depth, help written for
 * it (examples, limits, specific errors) and no close duplicate already on this list.
 */
export const SEARCH_CATALOG_SLUGS: ReadonlySet<string> = new Set([
    // Images and PDF
    "pdf-editor",
    "image-converter",
    "image-combiner",
    "image-to-text",
    "passport-photo-maker",
    // Audio and video
    "video-to-gif",
    "compress-video",
    "audio-trimmer",
    "voice-recorder",
    "screen-recorder",
    "subtitle-converter",
    "mic-camera-test",
    // Code and data
    "encoder-decoder",
    "code-formatter",
    "regex-tools",
    "code-to-image",
    "diff-checker",
    "jwt-decoder",
    "csv-json-converter",
    "excel-viewer",
    // Text and design
    "word-counter",
    "case-converter",
    "typing-speed-test",
    "css-gradient-generator",
    "contrast-checker",
    // Everyday
    "percentage-calculator",
    "unit-converter",
    "resistor-color-code",
    "encrypt-file",
    "barcode-generator",
]);

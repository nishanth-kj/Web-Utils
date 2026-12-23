/**
 * Big canvas and editor tools give their space to the tool, not to the site's navbar.
 * Every other page keeps the normal navbar.
 */

/** No navbar at all: the tool shows its buttons in its own toolbar (components/layout/site-buttons.tsx). */
export const NO_NAVBAR_PATHS: ReadonlySet<string> = new Set([
    "/draw",
    "/circuit",
    "/system-design",
    "/uml",
    "/sql-visualization",
    "/code-visualizer",
    "/editor",
    "/ide",
]);

/** A slim bar in place of the navbar, for big tools without one toolbar across the top. */
export const COMPACT_NAVBAR_PATHS: ReadonlySet<string> = new Set([
    "/image-editor",
    "/video-editor",
    "/pdf-editor",
    "/code-to-image",
    "/code-video",
    "/json-formatter",
    "/yaml-formatter",
    "/xml-formatter",
    "/csv-viewer",
    "/svg-viewer",
    "/html-preview",
    "/markdown-preview",
    "/react-preview",
    "/android-xml-viewer",
]);

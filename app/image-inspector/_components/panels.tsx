"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "image-viewer": dynamic(() => import("./image-viewer").then((m) => m.ImageViewerPage), { loading }),
    "image-metadata-viewer": dynamic(() => import("./image-metadata-viewer").then((m) => m.ImageMetadataViewerPage), { loading }),
    "exif-viewer": dynamic(() => import("./exif-viewer").then((m) => m.ExifViewerPage), { loading }),
    "exif-editor": dynamic(() => import("./exif-editor").then((m) => m.ExifEditorPage), { loading }),
    "exif-remover": dynamic(() => import("./exif-remover").then((m) => m.ExifRemoverPage), { loading }),
    "strip-image-metadata": dynamic(() => import("./strip-image-metadata").then((m) => m.StripImageMetadataPage), { loading }),
    "image-compare": dynamic(() => import("./image-compare").then((m) => m.ImageComparePage), { loading }),
    "image-histogram": dynamic(() => import("./image-histogram").then((m) => m.ImageHistogramPage), { loading }),
    "image-color-picker": dynamic(() => import("./image-color-picker").then((m) => m.ImageColorPickerPage), { loading }),
    "dominant-color-extractor": dynamic(() => import("./dominant-color-extractor").then((m) => m.DominantColorExtractorPage), { loading }),
    "palette-from-image": dynamic(() => import("./palette-from-image").then((m) => m.PaletteFromImagePage), { loading }),
    "image-color-blindness-preview": dynamic(() => import("./image-color-blindness-preview").then((m) => m.ImageColorBlindnessPreviewPage), { loading }),
    "image-steganography": dynamic(() => import("./image-steganography").then((m) => m.ImageSteganographyPage), { loading }),
    "signature-extractor": dynamic(() => import("./signature-extractor").then((m) => m.SignatureExtractorPage), { loading }),
};

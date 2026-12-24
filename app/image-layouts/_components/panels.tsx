"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "photo-collage-maker": dynamic(() => import("./photo-collage-maker").then((m) => m.PhotoCollageMakerPage), { loading }),
    "stitch-images-horizontal": dynamic(() => import("./stitch-images-horizontal").then((m) => m.StitchImagesHorizontalPage), { loading }),
    "stitch-screenshots-vertical": dynamic(() => import("./stitch-screenshots-vertical").then((m) => m.StitchScreenshotsVerticalPage), { loading }),
    "image-splitter": dynamic(() => import("./image-splitter").then((m) => m.ImageSplitterPage), { loading }),
    "split-image-in-half": dynamic(() => import("./split-image-in-half").then((m) => m.SplitImageInHalfPage), { loading }),
    "poster-splitter": dynamic(() => import("./poster-splitter").then((m) => m.PosterSplitterPage), { loading }),
    "contact-sheet": dynamic(() => import("./contact-sheet").then((m) => m.ContactSheetPage), { loading }),
    "image-overlay": dynamic(() => import("./image-overlay").then((m) => m.ImageOverlayPage), { loading }),
    "image-watermark": dynamic(() => import("./image-watermark").then((m) => m.ImageWatermarkPage), { loading }),
    "add-text-to-image": dynamic(() => import("./add-text-to-image").then((m) => m.AddTextToImagePage), { loading }),
    "add-caption-to-image": dynamic(() => import("./add-caption-to-image").then((m) => m.AddCaptionToImagePage), { loading }),
    "add-logo-to-image": dynamic(() => import("./add-logo-to-image").then((m) => m.AddLogoToImagePage), { loading }),
    "meme-generator": dynamic(() => import("./meme-generator").then((m) => m.MemeGeneratorPage), { loading }),
    "image-border-frame": dynamic(() => import("./image-border-frame").then((m) => m.ImageBorderFramePage), { loading }),
    "polaroid-frame-maker": dynamic(() => import("./polaroid-frame-maker").then((m) => m.PolaroidFrameMakerPage), { loading }),
    "sprite-sheet-generator": dynamic(() => import("./sprite-sheet-generator").then((m) => m.SpriteSheetGeneratorPage), { loading }),
    "images-to-gif": dynamic(() => import("./images-to-gif").then((m) => m.ImagesToGifPage), { loading }),
    "gif-maker": dynamic(() => import("./gif-maker").then((m) => m.GifMakerPage), { loading }),
    "gif-speed-changer": dynamic(() => import("./gif-speed-changer").then((m) => m.GifSpeedChangerPage), { loading }),
    "gif-resizer-optimizer": dynamic(() => import("./gif-resizer-optimizer").then((m) => m.GifResizerOptimizerPage), { loading }),
    "gif-frame-extractor": dynamic(() => import("./gif-frame-extractor").then((m) => m.GifFrameExtractorPage), { loading }),
    "add-text-to-gif": dynamic(() => import("./add-text-to-gif").then((m) => m.AddTextToGifPage), { loading }),
};

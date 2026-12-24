"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "convert-image": dynamic(() => import("./convert-image").then((m) => m.ImageConverterPage), { loading }),
    "image-compressor": dynamic(() => import("./image-compressor").then((m) => m.ImageCompressorPage), { loading }),
    "image-resizer": dynamic(() => import("./image-resizer").then((m) => m.ImageResizerPage), { loading }),
    "compress-image-to-size": dynamic(() => import("./compress-image-to-size").then((m) => m.CompressImageToSizePage), { loading }),
    "image-cropper": dynamic(() => import("./image-cropper").then((m) => m.ImageCropperPage), { loading }),
    "circle-crop": dynamic(() => import("./circle-crop").then((m) => m.CircleCropPage), { loading }),
    "rounded-corners": dynamic(() => import("./rounded-corners").then((m) => m.RoundedCornersPage), { loading }),
    "make-image-square": dynamic(() => import("./make-image-square").then((m) => m.MakeImageSquarePage), { loading }),
    "image-rotator": dynamic(() => import("./image-rotator").then((m) => m.ImageRotatorPage), { loading }),
    "image-flipper": dynamic(() => import("./image-flipper").then((m) => m.ImageFlipperPage), { loading }),
    "heic-to-jpg": dynamic(() => import("./heic-to-jpg").then((m) => m.HeicToJpgPage), { loading }),
    "heic-to-png": dynamic(() => import("./heic-to-png").then((m) => m.HeicToPngPage), { loading }),
    "heic-to-webp": dynamic(() => import("./heic-to-webp").then((m) => m.HeicToWebpPage), { loading }),
    "svg-to-png": dynamic(() => import("./svg-to-png").then((m) => m.SvgToPngPage), { loading }),
    "svg-to-jpg": dynamic(() => import("./svg-to-jpg").then((m) => m.SvgToJpgPage), { loading }),
    "svg-to-webp": dynamic(() => import("./svg-to-webp").then((m) => m.SvgToWebpPage), { loading }),
    "tiff-to-png": dynamic(() => import("./tiff-to-png").then((m) => m.TiffToPngPage), { loading }),
    "png-to-ico": dynamic(() => import("./png-to-ico").then((m) => m.PngToIcoPage), { loading }),
    "image-to-ico": dynamic(() => import("./image-to-ico").then((m) => m.ImageToIcoPage), { loading }),
    "jpg-to-gif": dynamic(() => import("./jpg-to-gif").then((m) => m.JpgToGifPage), { loading }),
    "png-to-gif": dynamic(() => import("./png-to-gif").then((m) => m.PngToGifPage), { loading }),
    "image-to-base64": dynamic(() => import("./image-to-base64").then((m) => m.ImageToBase64Page), { loading }),
    "base64-to-image": dynamic(() => import("./base64-to-image").then((m) => m.Base64ToImagePage), { loading }),
    "image-dimensions": dynamic(() => import("./image-dimensions").then((m) => m.ImageDimensionsPage), { loading }),
    "image-dpi-changer": dynamic(() => import("./image-dpi-changer").then((m) => m.ImageDpiChangerPage), { loading }),
    "web-image-optimizer": dynamic(() => import("./web-image-optimizer").then((m) => m.WebImageOptimizerPage), { loading }),
    "batch-image-compressor": dynamic(() => import("./batch-image-compressor").then((m) => m.BatchImageCompressorPage), { loading }),
    "batch-image-converter": dynamic(() => import("./batch-image-converter").then((m) => m.BatchImageConverterPage), { loading }),
    "batch-image-resizer": dynamic(() => import("./batch-image-resizer").then((m) => m.BatchImageResizerPage), { loading }),
    "batch-image-rotate": dynamic(() => import("./batch-image-rotate").then((m) => m.BatchImageRotatePage), { loading }),
    "batch-image-transform": dynamic(() => import("./batch-image-transform").then((m) => m.BatchImageTransformPage), { loading }),
    "batch-crop-to-ratio": dynamic(() => import("./batch-crop-to-ratio").then((m) => m.BatchCropToRatioPage), { loading }),
    "batch-image-processor": dynamic(() => import("./batch-image-processor").then((m) => m.BatchImageProcessorPage), { loading }),
};

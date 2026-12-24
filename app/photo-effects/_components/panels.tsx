"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "image-filters": dynamic(() => import("./image-filters").then((m) => m.ImageFiltersPage), { loading }),
    "image-effects": dynamic(() => import("./image-effects").then((m) => m.ImageEffectsPage), { loading }),
    "grayscale-image": dynamic(() => import("./grayscale-image").then((m) => m.GrayscaleImagePage), { loading }),
    "sepia-filter": dynamic(() => import("./sepia-filter").then((m) => m.SepiaFilterPage), { loading }),
    "invert-colors": dynamic(() => import("./invert-colors").then((m) => m.InvertColorsPage), { loading }),
    "blur-image": dynamic(() => import("./blur-image").then((m) => m.BlurImagePage), { loading }),
    "sharpen-image": dynamic(() => import("./sharpen-image").then((m) => m.SharpenImagePage), { loading }),
    "image-denoise": dynamic(() => import("./image-denoise").then((m) => m.ImageDenoisePage), { loading }),
    "auto-white-balance": dynamic(() => import("./auto-white-balance").then((m) => m.AutoWhiteBalancePage), { loading }),
    "gamma-correction": dynamic(() => import("./gamma-correction").then((m) => m.GammaCorrectionPage), { loading }),
    "hue-shift": dynamic(() => import("./hue-shift").then((m) => m.HueShiftPage), { loading }),
    "levels-curves-editor": dynamic(() => import("./levels-curves-editor").then((m) => m.LevelsCurvesEditorPage), { loading }),
    "lut-color-grading": dynamic(() => import("./lut-color-grading").then((m) => m.LutColorGradingPage), { loading }),
    "colorize-image": dynamic(() => import("./colorize-image").then((m) => m.ColorizeImagePage), { loading }),
    "duotone-effect": dynamic(() => import("./duotone-effect").then((m) => m.DuotoneEffectPage), { loading }),
    "posterize-image": dynamic(() => import("./posterize-image").then((m) => m.PosterizeImagePage), { loading }),
    "solarize-image": dynamic(() => import("./solarize-image").then((m) => m.SolarizeImagePage), { loading }),
    "threshold-image": dynamic(() => import("./threshold-image").then((m) => m.ThresholdImagePage), { loading }),
    "image-dithering": dynamic(() => import("./image-dithering").then((m) => m.ImageDitheringPage), { loading }),
    "halftone-effect": dynamic(() => import("./halftone-effect").then((m) => m.HalftoneEffectPage), { loading }),
    "emboss-effect": dynamic(() => import("./emboss-effect").then((m) => m.EmbossEffectPage), { loading }),
    "edge-detection": dynamic(() => import("./edge-detection").then((m) => m.EdgeDetectionPage), { loading }),
    "photo-to-sketch": dynamic(() => import("./photo-to-sketch").then((m) => m.PhotoToSketchPage), { loading }),
    "pixel-art-effect": dynamic(() => import("./pixel-art-effect").then((m) => m.PixelArtEffectPage), { loading }),
    "image-to-ascii": dynamic(() => import("./image-to-ascii").then((m) => m.ImageToAsciiPage), { loading }),
    "film-grain": dynamic(() => import("./film-grain").then((m) => m.FilmGrainPage), { loading }),
    "vignette-effect": dynamic(() => import("./vignette-effect").then((m) => m.VignetteEffectPage), { loading }),
    "image-to-svg-tracer": dynamic(() => import("./image-to-svg-tracer").then((m) => m.ImageToSvgTracerPage), { loading }),
    "replace-color": dynamic(() => import("./replace-color").then((m) => m.ReplaceColorPage), { loading }),
    "remove-solid-background": dynamic(() => import("./remove-solid-background").then((m) => m.RemoveSolidBackgroundPage), { loading }),
    "remove-white-background": dynamic(() => import("./remove-white-background").then((m) => m.RemoveWhiteBackgroundPage), { loading }),
    "chroma-key-remover": dynamic(() => import("./chroma-key-remover").then((m) => m.ChromaKeyRemoverPage), { loading }),
    "add-background-to-image": dynamic(() => import("./add-background-to-image").then((m) => m.AddBackgroundToImagePage), { loading }),
};

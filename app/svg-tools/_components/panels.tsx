"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "svg-optimizer": dynamic(() => import("./svg-optimizer").then((m) => m.SvgOptimizerPage), { loading }),
    "svg-inspector": dynamic(() => import("./svg-inspector").then((m) => m.SvgInspectorPage), { loading }),
    "svg-path-editor": dynamic(() => import("./svg-path-editor").then((m) => m.SvgPathEditorPage), { loading }),
    "svg-sprite-builder": dynamic(() => import("./svg-sprite-builder").then((m) => m.SvgSpriteBuilderPage), { loading }),
    "svg-to-react-component": dynamic(() => import("./svg-to-react-component").then((m) => m.SvgToReactComponentPage), { loading }),
    "svg-blob-generator": dynamic(() => import("./svg-blob-generator").then((m) => m.SvgBlobGeneratorPage), { loading }),
    "svg-wave-generator": dynamic(() => import("./svg-wave-generator").then((m) => m.SvgWaveGeneratorPage), { loading }),
    "pattern-generator": dynamic(() => import("./pattern-generator").then((m) => m.PatternGeneratorPage), { loading }),
    "noise-texture-generator": dynamic(() => import("./noise-texture-generator").then((m) => m.NoiseTextureGeneratorPage), { loading }),
    "background-generator": dynamic(() => import("./background-generator").then((m) => m.BackgroundGeneratorPage), { loading }),
    "pixel-art-editor": dynamic(() => import("./pixel-art-editor").then((m) => m.PixelArtEditorPage), { loading }),
};

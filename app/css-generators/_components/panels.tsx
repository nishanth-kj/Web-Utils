"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "box-shadow-generator": dynamic(() => import("./box-shadow-generator").then((m) => m.BoxShadowGeneratorPage), { loading }),
    "text-shadow-generator": dynamic(() => import("./text-shadow-generator").then((m) => m.TextShadowGeneratorPage), { loading }),
    "border-radius-generator": dynamic(() => import("./border-radius-generator").then((m) => m.BorderRadiusGeneratorPage), { loading }),
    "dashed-border-generator": dynamic(() => import("./dashed-border-generator").then((m) => m.DashedBorderGeneratorPage), { loading }),
    "css-button-generator": dynamic(() => import("./css-button-generator").then((m) => m.CssButtonGeneratorPage), { loading }),
    "css-loader-generator": dynamic(() => import("./css-loader-generator").then((m) => m.CssLoaderGeneratorPage), { loading }),
    "css-keyframes-generator": dynamic(() => import("./css-keyframes-generator").then((m) => m.CssKeyframesGeneratorPage), { loading }),
    "cubic-bezier-editor": dynamic(() => import("./cubic-bezier-editor").then((m) => m.CubicBezierEditorPage), { loading }),
    "css-grid-generator": dynamic(() => import("./css-grid-generator").then((m) => m.CssGridGeneratorPage), { loading }),
    "flexbox-playground": dynamic(() => import("./flexbox-playground").then((m) => m.FlexboxPlaygroundPage), { loading }),
    "clip-path-maker": dynamic(() => import("./clip-path-maker").then((m) => m.ClipPathMakerPage), { loading }),
    "css-triangle-generator": dynamic(() => import("./css-triangle-generator").then((m) => m.CssTriangleGeneratorPage), { loading }),
    "css-blob-generator": dynamic(() => import("./css-blob-generator").then((m) => m.CssBlobGeneratorPage), { loading }),
    "css-pattern-generator": dynamic(() => import("./css-pattern-generator").then((m) => m.CssPatternGeneratorPage), { loading }),
    "css-noise-generator": dynamic(() => import("./css-noise-generator").then((m) => m.CssNoiseGeneratorPage), { loading }),
    "gradient-text-generator": dynamic(() => import("./gradient-text-generator").then((m) => m.GradientTextGeneratorPage), { loading }),
    "mesh-gradient-generator": dynamic(() => import("./mesh-gradient-generator").then((m) => m.MeshGradientGeneratorPage), { loading }),
    "glassmorphism-generator": dynamic(() => import("./glassmorphism-generator").then((m) => m.GlassmorphismGeneratorPage), { loading }),
    "neumorphism-generator": dynamic(() => import("./neumorphism-generator").then((m) => m.NeumorphismGeneratorPage), { loading }),
    "neo-brutalism-generator": dynamic(() => import("./neo-brutalism-generator").then((m) => m.NeoBrutalismGeneratorPage), { loading }),
    "scrollbar-styler": dynamic(() => import("./scrollbar-styler").then((m) => m.ScrollbarStylerPage), { loading }),
    "css-clamp-generator": dynamic(() => import("./css-clamp-generator").then((m) => m.CssClampGeneratorPage), { loading }),
    "responsive-font-calculator": dynamic(() => import("./responsive-font-calculator").then((m) => m.ResponsiveFontCalculatorPage), { loading }),
    "type-scale-generator": dynamic(() => import("./type-scale-generator").then((m) => m.TypeScaleGeneratorPage), { loading }),
    "spacing-scale-generator": dynamic(() => import("./spacing-scale-generator").then((m) => m.SpacingScaleGeneratorPage), { loading }),
    "px-rem-em-converter": dynamic(() => import("./px-rem-em-converter").then((m) => m.PxRemEmConverterPage), { loading }),
    "viewport-unit-calculator": dynamic(() => import("./viewport-unit-calculator").then((m) => m.ViewportUnitCalculatorPage), { loading }),
    "grid-snap-calculator": dynamic(() => import("./grid-snap-calculator").then((m) => m.GridSnapCalculatorPage), { loading }),
    "golden-ratio-calculator": dynamic(() => import("./golden-ratio-calculator").then((m) => m.GoldenRatioCalculatorPage), { loading }),
};

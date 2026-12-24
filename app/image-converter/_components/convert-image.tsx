"use client";

import { useSyncExternalStore } from "react";
import { ImageFilterTool, type ImageControl } from "@/components/tool-kit/image-filter-tool";

const CONTROLS: ImageControl[] = [];
const FORMATS = ["png", "jpeg", "webp"] as const;

const subscribe = () => () => {};

/** The format in `?to=`: old single-format pages such as /png-to-jpg redirect here with it. */
function requestedFormat(): (typeof FORMATS)[number] {
    const to = new URLSearchParams(window.location.search).get("to");
    return FORMATS.find((format) => format === to) ?? "webp";
}

export function ImageConverterPage() {
    const format = useSyncExternalStore(subscribe, requestedFormat, () => "webp" as const);
    return (
        <ImageFilterTool
            key={format}
            name="Image Converter"
            description="Convert PNG, JPG, WebP, AVIF, BMP and GIF images to PNG, JPG or WebP in your browser."
            controls={CONTROLS}
            defaultFormat={format}
        />
    );
}

import { type DrawElement } from "@/lib/draw/elements";
import { boundsOfElements } from "@/lib/draw/geometry";
import { drawingToSvg, EXPORT_PADDING, PAPER, renderElement, type RenderOptions } from "@/lib/draw/render";

/** Browsers refuse bigger canvases, or return an empty picture. */
const MAX_SIDE = 8192;
const MAX_IMAGE_SIDE = 2400;

export type ExportOptions = Pick<RenderOptions, "theme" | "fonts" | "measure"> & { background: boolean };

const blobOf = (canvas: HTMLCanvasElement) =>
    new Promise<Blob>((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("The browser could not create the picture."))), "image/png"));

export const loadImage = (src: string) =>
    new Promise<HTMLImageElement>((done, fail) => {
        const image = new Image();
        image.onload = () => done(image);
        image.onerror = () => fail(new Error("This picture could not be opened."));
        image.src = src;
    });

export async function drawingToPng(elements: readonly DrawElement[], { background, ...options }: ExportOptions, scale = 2): Promise<Blob> {
    const area = boundsOfElements(elements);
    if (!area) throw new Error("There is nothing to export yet.");
    const sources = [...new Set(elements.flatMap((el) => el.src ?? []))];
    const images = new Map(await Promise.all(sources.map(async (src) => [src, await loadImage(src).catch(() => null)] as const)));
    const w = area.w + EXPORT_PADDING * 2;
    const h = area.h + EXPORT_PADDING * 2;
    const k = Math.min(scale, MAX_SIDE / w, MAX_SIDE / h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    const ctx = canvas.getContext("2d")!;
    if (background) {
        ctx.fillStyle = PAPER[options.theme];
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.scale(k, k);
    ctx.translate(EXPORT_PADDING - area.x, EXPORT_PADDING - area.y);
    for (const el of elements) renderElement(ctx, el, { ...options, image: (src) => images.get(src) ?? null });
    return blobOf(canvas);
}

const dataUrl = (blob: Blob) =>
    new Promise<string>((done, fail) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result as string);
        reader.onerror = () => fail(reader.error);
        reader.readAsDataURL(blob);
    });

/** The page's own handwriting font as CSS, so an SVG looks the same on a computer without it. */
async function fontCss(family: string): Promise<string> {
    const name = family.split(",")[0].replace(/["']/g, "").trim();
    const faces: string[] = [];
    for (const sheet of Array.from(document.styleSheets)) {
        let rules: CSSRule[] = [];
        try {
            rules = Array.from(sheet.cssRules);
        } catch {
            continue; // A stylesheet from another site.
        }
        for (const rule of rules) {
            if (!(rule instanceof CSSFontFaceRule) || rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim() !== name) continue;
            const url = /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue("src"))?.[1];
            if (!url) continue;
            const response = await fetch(new URL(url, sheet.href ?? location.href));
            if (!response.ok) continue;
            const range = rule.style.getPropertyValue("unicode-range");
            faces.push(`@font-face{font-family:"${name}";src:url(${await dataUrl(await response.blob())}) format("woff2");${range ? `unicode-range:${range};` : ""}}`);
        }
    }
    return faces.join("");
}

export async function drawingToSvgFile(elements: readonly DrawElement[], options: ExportOptions): Promise<string> {
    if (!elements.length) throw new Error("There is nothing to export yet.");
    const handwriting = elements.some((el) => el.text && el.font === "hand");
    const css = handwriting ? await fontCss(options.fonts.hand).catch(() => "") : "";
    return drawingToSvg(elements, { ...options, fontCss: css });
}

/** Read a picture for the canvas. Big photos are made smaller, so drawings stay quick to save. */
export async function readPicture(file: Blob): Promise<{ src: string; width: number; height: number }> {
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml|bmp|avif)$/.test(file.type)) throw new Error("Choose a PNG, JPG, WebP, GIF or SVG picture.");
    const src = await dataUrl(file);
    const image = await loadImage(src);
    const width = image.naturalWidth || 300;
    const height = image.naturalHeight || 300;
    const k = Math.min(1, MAX_IMAGE_SIDE / Math.max(width, height));
    if (file.type === "image/svg+xml" || (k === 1 && file.size < 1_500_000 && /png|jpeg|webp|gif/.test(file.type))) return { src, width, height };
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * k);
    canvas.height = Math.round(height * k);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Browsers that cannot write WebP return a PNG here, which is fine too.
    return { src: canvas.toDataURL("image/webp", 0.9), width: canvas.width, height: canvas.height };
}

import { isLinear, isShape, type DrawElement, type DrawFont } from "@/lib/draw/elements";
import { boundsOfElements, center } from "@/lib/draw/geometry";
import { sketch, type Sketch } from "@/lib/draw/sketch";
import { labelWidth, LINE_HEIGHT, textLines, type Measure } from "@/lib/draw/text";

export const INK = { light: "#1e1e1e", dark: "#ececf1" } as const;
export const PAPER = { light: "#ffffff", dark: "#121214" } as const;
export type Theme = keyof typeof INK;

export type FontFamilies = Record<DrawFont, string>;

const resolve = (colour: string, theme: Theme) => (colour === "ink" ? INK[theme] : colour);

/** Text on a filled shape must stand out from the fill, not from the canvas. */
export function textColour(el: DrawElement, theme: Theme): string {
    if (el.stroke !== "ink" || !isShape(el) || el.fill === "none" || el.fillStyle !== "solid") return resolve(el.stroke, theme);
    const hex = el.fill.length === 4 ? el.fill.replace(/[0-9a-f]/gi, "$&$&") : el.fill;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? INK.light : INK.dark;
}

export function dashOf(el: DrawElement): number[] {
    if (el.strokeStyle === "dashed") return [el.strokeWidth * 2 + 6, el.strokeWidth + 6];
    if (el.strokeStyle === "dotted") return [0.1, el.strokeWidth * 2 + 3];
    return [];
}

/** Where each line of text starts, in the element's own coordinates. */
export function placedText(el: DrawElement, measure: Measure): { line: string; x: number; y: number }[] {
    const lines = textLines(el, measure);
    const lineHeight = el.fontSize * LINE_HEIGHT;
    const width = isShape(el) ? labelWidth(el) : el.w;
    const left = (el.w - width) / 2;
    const top = isShape(el) ? (el.h - lines.length * lineHeight) / 2 : 0;
    const share = el.align === "left" ? 0 : el.align === "center" ? 0.5 : 1;
    return lines.map((line, i) => ({ line, x: left + width * share, y: top + lineHeight * (i + 0.5) }));
}

interface Compiled {
    fill?: Path2D;
    hachure?: Path2D;
    stroke: Path2D;
    heads?: Path2D;
}

// Elements never change in place, so a drawing is only worked out again for elements that did.
const compiled = new WeakMap<DrawElement, Compiled>();

function compile(el: DrawElement): Compiled {
    const known = compiled.get(el);
    if (known) return known;
    const s: Sketch = sketch(el);
    const paths: Compiled = {
        stroke: new Path2D(s.stroke),
        fill: s.fill ? new Path2D(s.fill) : undefined,
        hachure: s.hachure ? new Path2D(s.hachure) : undefined,
        heads: s.heads ? new Path2D(s.heads) : undefined,
    };
    compiled.set(el, paths);
    return paths;
}

export interface RenderOptions {
    theme: Theme;
    fonts: FontFamilies;
    measure: Measure;
    image: (src: string) => CanvasImageSource | null;
    /** The element whose text is being typed in a text box above the canvas. */
    editing?: string | null;
    /** Elements about to be erased. */
    faded?: ReadonlySet<string>;
}

export function renderElement(ctx: CanvasRenderingContext2D, el: DrawElement, options: RenderOptions) {
    const { theme, fonts, measure, image } = options;
    ctx.save();
    ctx.globalAlpha *= (el.opacity / 100) * (options.faded?.has(el.id) ? 0.2 : 1);
    ctx.translate(el.x, el.y);
    if (el.angle) {
        ctx.translate(el.w / 2, el.h / 2);
        ctx.rotate(el.angle);
        ctx.translate(-el.w / 2, -el.h / 2);
    }
    if (el.type === "image") {
        const picture = image(el.src!);
        if (picture) ctx.drawImage(picture, 0, 0, el.w, el.h);
        else {
            ctx.strokeStyle = "#8888";
            ctx.strokeRect(0, 0, el.w, el.h);
        }
    } else if (el.type !== "text") {
        const paths = compile(el);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = el.strokeWidth;
        if (paths.fill) {
            ctx.fillStyle = el.fill;
            ctx.fill(paths.fill);
        }
        if (paths.hachure) {
            ctx.strokeStyle = el.fill;
            ctx.stroke(paths.hachure);
        }
        ctx.strokeStyle = ctx.fillStyle = resolve(el.stroke, theme);
        ctx.setLineDash(dashOf(el));
        ctx.stroke(paths.stroke);
        ctx.setLineDash([]);
        if (paths.heads) ctx.fill(paths.heads);
    }
    if (el.text && options.editing !== el.id && !isLinear(el)) {
        ctx.fillStyle = textColour(el, theme);
        ctx.font = `${el.fontSize}px ${fonts[el.font]}`;
        ctx.textAlign = el.align;
        ctx.textBaseline = "middle";
        for (const { line, x, y } of placedText(el, measure)) ctx.fillText(line, x, y);
    }
    ctx.restore();
}

export const EXPORT_PADDING = 24;

const escapeXml = (text: string) =>
    text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The drawing as a standalone SVG file. `fontCss` can carry embedded fonts. */
export function drawingToSvg(
    elements: readonly DrawElement[],
    { theme, fonts, measure, background, fontCss = "" }: Pick<RenderOptions, "theme" | "fonts" | "measure"> & { background: boolean; fontCss?: string },
): string {
    const area = boundsOfElements(elements) ?? { x: 0, y: 0, w: 0, h: 0 };
    const n = (value: number) => String(Math.round(value * 100) / 100);
    const x = area.x - EXPORT_PADDING;
    const y = area.y - EXPORT_PADDING;
    const w = area.w + EXPORT_PADDING * 2;
    const h = area.h + EXPORT_PADDING * 2;
    const body = elements.map((el) => {
        const c = center({ x: 0, y: 0, w: el.w, h: el.h });
        const turn = el.angle ? ` rotate(${n((el.angle * 180) / Math.PI)} ${n(c.x)} ${n(c.y)})` : "";
        const parts: string[] = [];
        if (el.type === "image") {
            parts.push(`<image href="${escapeXml(el.src!)}" width="${n(el.w)}" height="${n(el.h)}" preserveAspectRatio="none"/>`);
        } else if (el.type !== "text") {
            const s = sketch(el);
            const ink = resolve(el.stroke, theme);
            const dash = dashOf(el);
            if (s.fill) parts.push(`<path d="${s.fill}" fill="${el.fill}" stroke="none"/>`);
            if (s.hachure) parts.push(`<path d="${s.hachure}" stroke="${el.fill}"/>`);
            parts.push(`<path d="${s.stroke}" stroke="${ink}"${dash.length ? ` stroke-dasharray="${dash.map(n).join(" ")}"` : ""}/>`);
            if (s.heads) parts.push(`<path d="${s.heads}" fill="${ink}" stroke="none"/>`);
        }
        if (el.text && !isLinear(el)) {
            const anchor = { left: "start", center: "middle", right: "end" }[el.align];
            const lines = placedText(el, measure)
                .map((t) => `<tspan x="${n(t.x)}" y="${n(t.y)}">${escapeXml(t.line)}</tspan>`)
                .join("");
            parts.push(
                `<text fill="${textColour(el, theme)}" stroke="none" font-family="${escapeXml(fonts[el.font])}" font-size="${n(el.fontSize)}" text-anchor="${anchor}" dominant-baseline="central" xml:space="preserve">${lines}</text>`,
            );
        }
        const opacity = el.opacity < 100 ? ` opacity="${el.opacity / 100}"` : "";
        return `<g transform="translate(${n(el.x)} ${n(el.y)})${turn}" stroke-width="${n(el.strokeWidth)}"${opacity}>${parts.join("")}</g>`;
    });
    return (
        `<svg xmlns="http://www.w3.org/2000/svg" width="${n(w)}" height="${n(h)}" viewBox="${n(x)} ${n(y)} ${n(w)} ${n(h)}" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
        (fontCss ? `<style>${fontCss}</style>` : "") +
        (background ? `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${PAPER[theme]}"/>` : "") +
        body.join("") +
        "</svg>"
    );
}

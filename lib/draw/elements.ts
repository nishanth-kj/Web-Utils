/** The drawing model shared by the /draw editor, its renderer and its files. Everything is in world units. */

export interface Point {
    x: number;
    y: number;
}

export interface Box {
    x: number;
    y: number;
    w: number;
    h: number;
}

export const ELEMENT_TYPES = ["rectangle", "diamond", "ellipse", "arrow", "line", "pen", "text", "image"] as const;
export type ElementType = (typeof ELEMENT_TYPES)[number];

export const FILL_STYLES = ["solid", "hachure"] as const;
export const STROKE_STYLES = ["solid", "dashed", "dotted"] as const;
export const FONTS = ["hand", "sans", "mono"] as const;
export const ALIGNS = ["left", "center", "right"] as const;
export const ROUTES = ["straight", "curved", "elbow"] as const;
export const HEADS = ["none", "arrow", "triangle", "dot"] as const;

export type DrawFont = (typeof FONTS)[number];
export type ArrowHead = (typeof HEADS)[number];

export interface DrawStyle {
    /** A hex colour, or "ink": dark on a light canvas and light on a dark one. */
    stroke: string;
    /** A hex colour or "none". */
    fill: string;
    fillStyle: (typeof FILL_STYLES)[number];
    strokeWidth: number;
    strokeStyle: (typeof STROKE_STYLES)[number];
    /** 0 draws clean lines; higher looks more hand-drawn. */
    roughness: number;
    rounded: boolean;
    /** 10 to 100. */
    opacity: number;
    fontSize: number;
    font: DrawFont;
    align: (typeof ALIGNS)[number];
    route: (typeof ROUTES)[number];
    startHead: ArrowHead;
    endHead: ArrowHead;
}

export interface DrawElement extends DrawStyle {
    id: string;
    type: ElementType;
    x: number;
    y: number;
    w: number;
    h: number;
    /** Radians, about the centre. Always 0 for arrows and lines, whose points are turned instead. */
    angle: number;
    /** Keeps the hand-drawn wobble the same on every redraw. */
    seed: number;
    group?: string;
    locked?: boolean;
    /** Arrow, line and pen: points relative to x, y. */
    points?: Point[];
    /** Text elements, and labels inside shapes. */
    text?: string;
    /** Text: true once a side was dragged, so the text wraps at `w` instead of growing. */
    fixedWidth?: boolean;
    /** Image: a data URL, so files stay self-contained. */
    src?: string;
    /** Arrow and line: ids of the shapes the ends stick to. */
    startId?: string;
    endId?: string;
    /** Elbow connectors: the direction they leave in. */
    axis?: "h" | "v";
}

export const DEFAULT_STYLE: DrawStyle = {
    stroke: "ink",
    fill: "none",
    fillStyle: "solid",
    strokeWidth: 2,
    strokeStyle: "solid",
    roughness: 1,
    rounded: true,
    opacity: 100,
    fontSize: 20,
    font: "hand",
    align: "center",
    route: "straight",
    startHead: "none",
    endHead: "arrow",
};

export const isLinear = (el: DrawElement) => el.type === "arrow" || el.type === "line";
/** Shapes that can hold a label. */
export const isShape = (el: DrawElement) => el.type === "rectangle" || el.type === "diamond" || el.type === "ellipse";
/** Things an arrow can stick to. */
export const isBindable = (el: DrawElement) => isShape(el) || el.type === "text" || el.type === "image";

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

/** Sizes of common Avery and A4 label sheets. */

export interface LabelTemplate {
    label: string;
    page: [number, number];
    cols: number;
    rows: number;
    /** Label width and height, left and top margins, horizontal and vertical pitch, all in points. */
    w: number;
    h: number;
    left: number;
    top: number;
    pitchX: number;
    pitchY: number;
}

const IN = 72, MM = 72 / 25.4;

export const LABEL_TEMPLATES: Record<string, LabelTemplate> = {
    "5160": { label: "Avery 5160 / 8160 (30 per Letter sheet)", page: [8.5 * IN, 11 * IN], cols: 3, rows: 10, w: 2.625 * IN, h: 1 * IN, left: 0.1875 * IN, top: 0.5 * IN, pitchX: 2.75 * IN, pitchY: 1 * IN },
    "5163": { label: "Avery 5163 / 8163 (10 per Letter sheet)", page: [8.5 * IN, 11 * IN], cols: 2, rows: 5, w: 4 * IN, h: 2 * IN, left: 0.15625 * IN, top: 0.5 * IN, pitchX: 4.1875 * IN, pitchY: 2 * IN },
    "5167": { label: "Avery 5167 return address (80 per Letter sheet)", page: [8.5 * IN, 11 * IN], cols: 4, rows: 20, w: 1.75 * IN, h: 0.5 * IN, left: 0.3 * IN, top: 0.5 * IN, pitchX: 2.05 * IN, pitchY: 0.5 * IN },
    L7160: { label: "Avery L7160 (21 per A4 sheet)", page: [210 * MM, 297 * MM], cols: 3, rows: 7, w: 63.5 * MM, h: 38.1 * MM, left: 7.2 * MM, top: 15.1 * MM, pitchX: 66 * MM, pitchY: 38.1 * MM },
    L7163: { label: "Avery L7163 (14 per A4 sheet)", page: [210 * MM, 297 * MM], cols: 2, rows: 7, w: 99.1 * MM, h: 38.1 * MM, left: 4.65 * MM, top: 15.15 * MM, pitchX: 101.6 * MM, pitchY: 38.1 * MM },
    L7651: { label: "Avery L7651 (65 per A4 sheet)", page: [210 * MM, 297 * MM], cols: 5, rows: 13, w: 38.1 * MM, h: 21.2 * MM, left: 4.75 * MM, top: 10.7 * MM, pitchX: 40.6 * MM, pitchY: 21.2 * MM },
};

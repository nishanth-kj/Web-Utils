/** Address label sheets as print-ready PDFs for common Avery and A4 templates. */

import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { LABEL_TEMPLATES } from "@/lib/pdf/label-templates";

/** Blocks separated by blank lines; each block is one label. "×3" at the end of a block repeats it. */
export function parseLabels(text: string): string[][] {
    const out: string[][] = [];
    for (const block of text.split(/\n\s*\n/)) {
        const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        if (!lines.length) continue;
        const rep = /^(?:x|×)\s*(\d+)$/i.exec(lines[lines.length - 1]);
        const body = rep ? lines.slice(0, -1) : lines;
        for (let i = 0; i < (rep ? Math.min(1000, Number(rep[1])) : 1); i++) out.push(body);
    }
    if (!out.length) throw new Error("Type at least one address. Separate labels with a blank line.");
    return out;
}

/** Replace characters the standard PDF fonts cannot draw. */
const winAnsi = (s: string) => s.normalize("NFC").replace(/[^\x20-\x7e\xa0-\xff€‘’“”–—•…]/g, "?");

export async function labelSheetPdf(text: string, templateId: string, opts: { skip?: number; fontSize?: number; outlines?: boolean; center?: boolean } = {}): Promise<{ bytes: Uint8Array; labels: number; pages: number }> {
    const t = LABEL_TEMPLATES[templateId] ?? LABEL_TEMPLATES["5160"];
    const labels = parseLabels(text);
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const per = t.cols * t.rows;
    const skip = Math.max(0, Math.min(per - 1, Math.round(opts.skip ?? 0)));
    const total = skip + labels.length;
    const pages = Math.ceil(total / per);
    for (let p = 0; p < pages; p++) {
        const page = doc.addPage(t.page);
        for (let slot = 0; slot < per; slot++) {
            const idx = p * per + slot - skip;
            const x = t.left + (slot % t.cols) * t.pitchX;
            const yTop = t.page[1] - t.top - Math.floor(slot / t.cols) * t.pitchY;
            if (opts.outlines) page.drawRectangle({ x, y: yTop - t.h, width: t.w, height: t.h, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 0.5 });
            if (idx < 0 || idx >= labels.length) continue;
            const lines = labels[idx].map(winAnsi);
            let size = opts.fontSize ?? Math.min(11, (t.h - 8) / (lines.length * 1.2));
            const pad = Math.min(8, t.w * 0.06);
            const widest = () => Math.max(...lines.map((l, i) => (i === 0 ? bold : font).widthOfTextAtSize(l, size)));
            while (size > 5 && (widest() > t.w - pad * 2 || lines.length * size * 1.2 > t.h - 6)) size -= 0.5;
            const blockH = lines.length * size * 1.2;
            let y = yTop - (t.h - blockH) / 2 - size;
            lines.forEach((line, i) => {
                const f = i === 0 ? bold : font;
                const lw = f.widthOfTextAtSize(line, size);
                page.drawText(line, { x: opts.center ? x + (t.w - lw) / 2 : x + pad, y, size, font: f });
                y -= size * 1.2;
            });
        }
    }
    return { bytes: await doc.save(), labels: labels.length, pages };
}

import { concatTransformationMatrix, popGraphicsState, pushGraphicsState, type PDFDocument, type PDFEmbeddedPage, type PDFPage, type TransformationMatrix } from "pdf-lib";

/** Rotation in quarter turns, normalised to 0, 90, 180 or 270. */
function turn(page: PDFPage): number {
    return ((page.getRotation().angle % 360) + 360) % 360;
}

/** Page size as a reader sees it: after cropping and rotation. */
export function displayedSize(page: PDFPage): { width: number; height: number } {
    const { width, height } = page.getCropBox();
    return turn(page) % 180 ? { width: height, height: width } : { width, height };
}

/** Turns displayed coordinates, from the visible bottom-left corner, into the page's own. */
function displayMatrix(page: PDFPage): TransformationMatrix {
    const { x, y, width, height } = page.getCropBox();
    const angle = turn(page);
    return angle === 90 ? [0, 1, -1, 0, x + width, y]
        : angle === 180 ? [-1, 0, 0, -1, x + width, y + height]
        : angle === 270 ? [0, -1, 1, 0, x, y + height]
        : [1, 0, 0, 1, x, y];
}

/** A displayed rectangle in the page's own coordinates, as annotations need. */
export function pageRect(page: PDFPage, box: { x: number; y: number; width: number; height: number }): { x: number; y: number; width: number; height: number } {
    const [a, b, c, d, e, f] = displayMatrix(page) as unknown as number[];
    const at = (px: number, py: number) => [a * px + c * py + e, b * px + d * py + f];
    const [p, q] = [at(box.x, box.y), at(box.x + box.width, box.y + box.height)];
    return { x: Math.min(p[0], q[0]), y: Math.min(p[1], q[1]), width: Math.abs(p[0] - q[0]), height: Math.abs(p[1] - q[1]) };
}

/** Draw on a page as it is displayed: (0, 0) is the visible bottom-left corner, whatever the rotation, crop or page origin. */
export function drawUpright(page: PDFPage, draw: (size: { width: number; height: number }) => void): void {
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...displayMatrix(page)));
    draw(displayedSize(page));
    page.pushOperators(popGraphicsState());
}

export interface UprightPage {
    page: PDFEmbeddedPage;
    width: number;
    height: number;
}

/** Embed pages the way they are displayed, so each one draws upright from its own (0, 0). */
export async function embedUpright(doc: PDFDocument, pages: PDFPage[]): Promise<UprightPage[]> {
    const boxes = pages.map((page) => page.getCropBox());
    const embedded = await doc.embedPages(
        pages,
        boxes.map((b) => ({ left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height })),
        pages.map((page, i): TransformationMatrix => {
            const { x, y, width, height } = boxes[i];
            const angle = turn(page);
            return angle === 90 ? [0, -1, 1, 0, -y, x + width]
                : angle === 180 ? [-1, 0, 0, -1, x + width, y + height]
                : angle === 270 ? [0, 1, -1, 0, y + height, -x]
                : [1, 0, 0, 1, -x, -y];
        }),
    );
    return pages.map((page, i) => ({ page: embedded[i], ...displayedSize(page) }));
}

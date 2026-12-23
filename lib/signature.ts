/** Crop a canvas to its ink, with a little room around it. Resolves to null when nothing is drawn. */
export async function trimmedPng(c: HTMLCanvasElement): Promise<Blob | null> {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 8) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
    }
    if (x1 <= x0) return null;
    const pad = 12;
    const out = document.createElement("canvas");
    out.width = x1 - x0 + pad * 2;
    out.height = y1 - y0 + pad * 2;
    out.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, out.width, out.height, 0, 0, out.width, out.height);
    return new Promise((done) => out.toBlob(done, "image/png"));
}

export const SIGNATURE_FONTS = ['"Brush Script MT", "Segoe Script", cursive', '"Lucida Handwriting", "Apple Chancery", cursive', '"Segoe Print", "Bradley Hand", cursive', 'Georgia, "Times New Roman", serif'];

/** Write a name across the canvas, as large as fits. */
export function drawName(c: HTMLCanvasElement, name: string, font: string, color: string): void {
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    let size = 120;
    do ctx.font = `${size}px ${font}`;
    while (ctx.measureText(name).width > c.width - 80 && (size -= 4) > 20);
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, c.width / 2, c.height / 2);
}

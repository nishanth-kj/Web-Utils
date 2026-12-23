import { PDF_OPERATIONS, type PdfOperation } from "@/lib/pdf/operations";

/** Other words people use for a tool. */
const ALSO: Record<string, string> = {
    pages: "organise reorder rearrange rotate turn delete remove extract duplicate copy move reverse sort odd even",
    merge: "combine join append add attach pdfs images together",
    "edit-text": "change modify words font fix typo delete text",
    markup: "highlight underline strikethrough pen pencil draw annotate annotation shape rectangle circle ellipse line arrow whiteout erase freehand",
    notes: "sticky comment annotation hyperlink url link",
    "make-form": "create fillable textbox checkbox dropdown field",
    background: "color colour paper",
    attach: "embed files attachment",
    "remove-attachments": "delete embedded files",
    "flatten-form": "lock fields",
    "replace-text": "search substitute change words",
    "replace-pages": "swap",
    "page-labels": "numbering roman",
    "to-json": "structured data convert",
    "form-data": "fields values json csv",
    "insert-blank": "add empty page",
    "remove-blank": "delete empty pages",
    interleave: "alternate mix duplex front back scan",
    resize: "a4 letter legal a3 a5 paper scale",
    crop: "trim cut",
    margins: "padding border whitespace",
    "split-spreads": "book double facing",
    "n-up": "2-up 4-up multiple sheet",
    booklet: "book fold",
    text: "write type annotate edit",
    image: "picture photo logo stamp insert png jpg",
    sign: "signature autograph esign",
    "header-footer": "title",
    "page-numbers": "numbering pagination roman",
    bates: "legal numbering",
    "date-stamp": "today",
    watermark: "draft confidential stamp",
    letterhead: "background template overlay",
    labels: "avery address sticker print",
    "fill-form": "acroform fields",
    bookmarks: "outline contents toc",
    metadata: "title author properties",
    "remove-metadata": "clean privacy strip author",
    compress: "reduce smaller shrink optimise size",
    "compress-to-size": "reduce smaller shrink target mb kb limit",
    ocr: "scan recognise searchable text",
    grayscale: "black white grey",
    invert: "dark night negative",
    rasterize: "flatten image",
    "scan-effect": "scanned photocopy",
    split: "separate divide burst bookmarks size",
    images: "png jpg jpeg webp picture convert",
    "long-image": "png tall stitch",
    "to-text": "txt convert extract",
    "to-markdown": "md convert",
    "to-html": "web convert",
    "to-docx": "word doc docx convert",
    "to-pptx": "powerpoint ppt pptx slides convert",
    "to-epub": "ebook kindle convert",
    tables: "csv excel xlsx spreadsheet convert",
    "extract-images": "pictures photos",
    attachments: "embedded files",
    protect: "password encrypt lock secure change",
    restrict: "permissions block printing copying lock",
    redact: "black out hide censor email phone",
    structure: "info properties inspect",
    dimensions: "size mm inches",
    words: "count characters",
    search: "find",
    compare: "diff difference changes",
    "read-aloud": "speak voice listen tts audio",
    accessibility: "a11y tagged wcag",
    size: "large weight",
    colors: "cmyk rgb",
    "form-fields": "acroform",
    annotations: "highlights notes comments",
    links: "url hyperlinks",
};

const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(Boolean);

function wordScore(op: PdfOperation, word: string): number {
    const name = words(op.name).filter((w) => w !== "to");
    if (name[0]?.startsWith(word)) return 4;
    if (name.some((w) => w.startsWith(word))) return 3;
    if (words(ALSO[op.id] ?? "").some((w) => w.startsWith(word))) return 2;
    return words(op.description).some((w) => w.startsWith(word)) ? 1 : 0;
}

/** Tools matching every typed word, best first. Description-only matches show just when nothing matches better. */
export function searchOperations(query: string): PdfOperation[] {
    const typed = words(query).filter((w) => w !== "pdf" && w !== "to");
    if (!typed.length) return PDF_OPERATIONS;
    const scored = PDF_OPERATIONS.map((op) => {
        const scores = typed.map((word) => wordScore(op, word));
        return { op, low: Math.min(...scores), sum: scores.reduce((a, b) => a + b, 0) };
    }).filter((s) => s.low > 0);
    const strong = scored.filter((s) => s.low > 1);
    return (strong.length ? strong : scored).sort((a, b) => b.sum - a.sum).map((s) => s.op);
}

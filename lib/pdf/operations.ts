/**
 * Every tool inside the PDF editor. Each entry describes its form and calls the
 * matching function on demand, so the PDF libraries load only when a tool runs.
 */

import { LABEL_TEMPLATES } from "@/lib/pdf/label-templates";
import { OPEN_ACCEPT, openAsPdf } from "@/lib/pdf/open";

export interface PdfFile {
    name: string;
    bytes: Uint8Array;
    type?: string;
}

export interface PdfResult {
    text?: string;
    files?: { name: string; bytes: Uint8Array; mime: string }[];
}

export interface PdfField {
    id: string;
    label: string;
    type: "text" | "number" | "select" | "textarea" | "password" | "date" | "color";
    defaultValue: string;
    placeholder?: string;
    options?: { value: string; label: string }[];
}

export type PdfGroup = "Pages" | "Add" | "Edit" | "Split and export" | "Secure" | "Inspect";

export interface PdfOperation {
    id: string;
    group: PdfGroup;
    name: string;
    description: string;
    /**
     * edit: the PDF it returns replaces the open document.
     * export: its files are offered as downloads and the document is unchanged.
     * panel: the editor draws its own controls.
     */
    kind: "edit" | "export" | "panel";
    fields?: PdfField[];
    /** Also works with no document open, starting a new one. */
    standalone?: boolean;
    /** Files needed besides the open document, which is always passed first. */
    extra?: { label: string; accept: string; multiple?: boolean; optional?: boolean };
    run?: (files: PdfFile[], fields: Record<string, string>) => Promise<PdfResult>;
}

type Choice = readonly [value: string, label: string];

const text = (id: string, label: string, defaultValue = "", placeholder?: string): PdfField => ({ id, label, type: "text", defaultValue, placeholder });
const area = (id: string, label: string, defaultValue = "", placeholder?: string): PdfField => ({ id, label, type: "textarea", defaultValue, placeholder });
const number = (id: string, label: string, defaultValue: string): PdfField => ({ id, label, type: "number", defaultValue });
const secret = (id: string, label: string): PdfField => ({ id, label, type: "password", defaultValue: "" });
const select = (id: string, label: string, defaultValue: string, choices: readonly Choice[]): PdfField => ({
    id,
    label,
    type: "select",
    defaultValue,
    options: choices.map(([value, name]) => ({ value, label: name })),
});
const toggle = (id: string, label: string, defaultValue: "yes" | "no" = "no") => select(id, label, defaultValue, [["no", "No"], ["yes", "Yes"]]);
const allow = (id: string, label: string) => select(id, label, "yes", [["yes", "Allow"], ["no", "Block"]]);
const dpi = (defaultValue: string, ...values: string[]) => select("dpi", "Resolution", defaultValue, values.map((v) => [v, `${v} DPI`] as const));

const PAGES = text("pages", "Pages", "", "All, or 1-3, 5");
const PDF_ACCEPT = "application/pdf,.pdf";
const IMAGE_ACCEPT = "image/png,image/jpeg,.png,.jpg,.jpeg";
const CORNERS: readonly Choice[] = [
    ["bottom-right", "Bottom right"],
    ["bottom-center", "Bottom centre"],
    ["bottom-left", "Bottom left"],
    ["top-right", "Top right"],
    ["top-center", "Top centre"],
    ["top-left", "Top left"],
];
const PAPER: readonly Choice[] = [["a4", "A4"], ["letter", "Letter"], ["legal", "Legal"], ["a3", "A3"], ["a5", "A5"], ["tabloid", "Tabloid"]];
const PERMISSIONS = [
    allow("print", "Printing"),
    allow("copy", "Copying text"),
    allow("modify", "Editing"),
    allow("annotate", "Comments"),
    allow("fillForms", "Form filling"),
    allow("assemble", "Page changes"),
];

const tools = () => import("@/lib/pdf/tools");
const more = () => import("@/lib/pdf/more");
const edit = () => import("@/lib/pdf/edit");
const render = () => import("@/lib/pdf/render");
const extras = () => import("@/lib/pdf/extras");
const stem = (name: string) => name.replace(/\.[^.]+$/, "") || "document";

const PAGE_TOOLS: PdfOperation[] = [
    { id: "pages", group: "Pages", kind: "panel", name: "Organize pages", description: "Reorder, rotate, duplicate, delete or extract the selected pages." },
    {
        id: "merge", group: "Pages", kind: "edit", name: "Merge files", description: "Add PDFs, images or documents at the end or after any page.",
        extra: { label: "Files to add", accept: OPEN_ACCEPT, multiple: true },
        fields: [text("after", "After page (blank = end, 0 = start)")],
        run: async (files, fields) => {
            const after = fields.after?.trim();
            const opened = await openAsPdf(after ? files.slice(1) : files);
            const bytes = after ? await (await extras()).insertPages(files[0], opened.bytes, Number(after)) : opened.bytes;
            const { notes } = opened;
            const added = files.length - 1;
            return { text: [`Added ${added} file${added === 1 ? "" : "s"}.`, ...notes].join("\n"), files: [{ name: "merged.pdf", bytes, mime: "application/pdf" }] };
        },
    },
    {
        id: "insert-blank", group: "Pages", kind: "edit", name: "Insert blank pages", description: "Add empty pages anywhere.",
        fields: [
            text("after", "After page (0 = start)", "1"),
            number("count", "How many", "1"),
            select("size", "Page size", "same", [["same", "Same as neighbour"], ["a4", "A4"], ["letter", "Letter"]]),
            toggle("every", "After every page instead"),
        ],
        run: async (files, fields) => (await more()).insertBlankPages(files, fields),
    },
    { id: "remove-blank", group: "Pages", kind: "edit", name: "Remove blank pages", description: "Find and delete pages with nothing on them.", run: async (files) => (await tools()).removeBlankPages(files) },
    {
        id: "interleave", group: "Pages", kind: "edit", name: "Interleave scans", description: "Combine separately scanned front pages (this document) and back pages.",
        extra: { label: "PDF of the back sides", accept: PDF_ACCEPT },
        fields: [toggle("reverse", "Back sides are in reverse order", "yes")],
        run: async (files, fields) => (await more()).interleaveScans(files, fields),
    },
    {
        id: "resize", group: "Pages", kind: "edit", name: "Resize pages", description: "Fit every page onto a standard paper size.",
        fields: [
            select("size", "Paper", "a4", PAPER),
            select("orientation", "Orientation", "auto", [["auto", "Match each page"], ["portrait", "Portrait"], ["landscape", "Landscape"]]),
            number("margin", "Margin (points)", "0"),
        ],
        run: async (files, fields) => (await tools()).resizePages(files, fields),
    },
    {
        id: "crop", group: "Pages", kind: "edit", name: "Crop", description: "Trim the edges of pages.",
        fields: [
            number("top", "Top", "5"), number("right", "Right", "5"), number("bottom", "Bottom", "5"), number("left", "Left", "5"),
            select("unit", "Unit", "%", [["%", "% of page"], ["mm", "mm"], ["pt", "Points"]]),
            PAGES,
            toggle("hard", "Also shrink the page size"),
        ],
        run: async (files, fields) => (await more()).cropPdf(files, fields),
    },
    {
        id: "margins", group: "Pages", kind: "edit", name: "Add margins", description: "Add white space around every page.",
        fields: [number("margin", "Margin", "10"), select("unit", "Unit", "mm", [["mm", "mm"], ["pt", "Points"], ["in", "Inches"]])],
        run: async (files, fields) => (await more()).addMargins(files, fields),
    },
    {
        id: "split-spreads", group: "Pages", kind: "edit", name: "Split spreads", description: "Cut two-page scans into single pages.",
        fields: [select("direction", "Cut", "vertical-cut", [["vertical-cut", "Left and right halves"], ["horizontal-cut", "Top and bottom halves"]])],
        run: async (files, fields) => (await tools()).splitSpreads(files, fields),
    },
    {
        id: "n-up", group: "Pages", kind: "edit", name: "Pages per sheet", description: "Put 2, 4, 6 or 9 pages on each sheet.",
        fields: [
            select("perSheet", "Pages per sheet", "2", ["2", "4", "6", "9"].map((v) => [v, v] as const)),
            select("size", "Paper", "a4", PAPER),
            toggle("border", "Draw page borders"),
        ],
        run: async (files, fields) => (await tools()).nUp(files, fields),
    },
    {
        id: "replace-pages", group: "Pages", kind: "edit", name: "Replace pages", description: "Swap pages for the pages of another PDF, in order.",
        extra: { label: "PDF with the new pages", accept: PDF_ACCEPT },
        fields: [text("pages", "Pages to replace", "1", "2, 4-6")],
        run: async (files, fields) => (await extras()).replacePages(files, fields),
    },
    {
        id: "page-labels", group: "Pages", kind: "edit", name: "Page labels", description: "Set the numbers readers show in their page box, such as i, ii, iii, then 1, 2, 3.",
        fields: [area("ranges", "First page | style | prefix | start at", "1 | roman\n3 | decimal")],
        run: async (files, fields) => (await extras()).setPageLabels(files, fields),
    },
    { id: "booklet", group: "Pages", kind: "edit", name: "Booklet", description: "Arrange pages for double-sided printing and folding.", run: async (files) => (await tools()).booklet(files) },
];

const ADD_TOOLS: PdfOperation[] = [
    { id: "edit-text", group: "Edit", kind: "panel", name: "Edit text", description: "Click a line on the page to change, restyle or remove it." },
    { id: "text", group: "Add", kind: "panel", name: "Add text", description: "Click the page to place text, then drag it into position." },
    { id: "markup", group: "Add", kind: "panel", name: "Draw and highlight", description: "Highlight, underline, strike out, draw, add shapes and arrows." },
    { id: "notes", group: "Add", kind: "panel", name: "Notes and links", description: "Pin sticky notes and make areas clickable." },
    { id: "make-form", group: "Add", kind: "panel", name: "Create form fields", description: "Drag to add text boxes, checkboxes and dropdowns people can fill in." },
    {
        id: "background", group: "Add", kind: "edit", name: "Page background", description: "Fill pages with a colour behind the content.",
        fields: [{ id: "color", label: "Colour", type: "color", defaultValue: "#fff8e7" }, PAGES],
        run: async (files, fields) => (await extras()).pageBackground(files, fields),
    },
    {
        id: "attach", group: "Add", kind: "edit", name: "Attach files", description: "Embed any files inside the PDF.",
        extra: { label: "Files to attach", accept: "", multiple: true },
        run: async (files) => (await extras()).attachFiles(files),
    },
    {
        id: "image", group: "Add", kind: "edit", name: "Add image", description: "Place a picture or logo on pages.",
        extra: { label: "PNG or JPG image", accept: IMAGE_ACCEPT },
        fields: [
            text("pages", "Pages", "1", "1-3, 5 or all"),
            select("position", "Position", "center", [["top-left", "Top left"], ["top", "Top"], ["top-right", "Top right"], ["center", "Centre"], ["bottom-left", "Bottom left"], ["bottom", "Bottom"], ["bottom-right", "Bottom right"]]),
            number("size", "Width (% of page)", "40"),
            number("opacity", "Opacity (%)", "100"),
        ],
        run: async (files, fields) => (await more()).addImageToPdf(files, fields),
    },
    {
        id: "sign", group: "Add", kind: "edit", name: "Sign", description: "Draw, type or upload your signature. This is a picture, not a certificate-based signature.",
        extra: { label: "Or use a signature image (PNG or JPG)", accept: IMAGE_ACCEPT },
        fields: [
            text("pages", "Pages", "last", "last, first, all or 1-3"),
            select("position", "Position", "bottom-right", [["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"], ["bottom-center", "Bottom centre"], ["top-right", "Top right"], ["top-left", "Top left"], ["center", "Centre"]]),
            number("size", "Width (% of page)", "25"),
            text("name", "Printed name (optional)"),
            toggle("date", "Add today's date", "yes"),
        ],
        run: async (files, fields) => (await edit()).signPdf(files, fields),
    },
    {
        id: "header-footer", group: "Add", kind: "edit", name: "Header and footer", description: "Use {page}, {pages}, {date} and {file} in the text.",
        fields: [
            text("header", "Header"),
            text("footer", "Footer", "Page {page} of {pages}"),
            select("align", "Alignment", "center", [["left", "Left"], ["center", "Centre"], ["right", "Right"]]),
            number("size", "Text size", "10"),
            PAGES,
            toggle("skipFirst", "Skip the first page"),
        ],
        run: async (files, fields) => (await more()).headerFooter(files, fields),
    },
    {
        id: "page-numbers", group: "Add", kind: "edit", name: "Page numbers", description: "Number pages in any corner.",
        fields: [
            select("position", "Position", "bottom-center", [["bottom-center", "Bottom centre"], ["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"], ["bottom-outside", "Bottom outside edge"], ["top-center", "Top centre"], ["top-right", "Top right"]]),
            text("format", "Format: {n}, {total} or roman", "{n}"),
            number("start", "Start at", "1"),
            toggle("skipFirst", "Skip the first page"),
        ],
        run: async (files, fields) => (await more()).addPageNumbers(files, fields),
    },
    {
        id: "bates", group: "Add", kind: "edit", name: "Bates numbers", description: "Stamp sequential numbers for legal documents.",
        fields: [text("prefix", "Prefix", "ABC"), number("start", "Start at", "1"), number("digits", "Digits", "6"), text("suffix", "Suffix"), select("position", "Position", "bottom-right", CORNERS), number("fontSize", "Text size", "10")],
        run: async (files, fields) => (await tools()).batesNumber(files, fields),
    },
    {
        id: "date-stamp", group: "Add", kind: "edit", name: "Date stamp", description: "Stamp a date on every page.",
        fields: [{ id: "date", label: "Date (blank = today)", type: "date", defaultValue: "" }, text("label", "Label", "", "Received"), toggle("pageNumbers", "Add page numbers"), select("position", "Position", "bottom-right", CORNERS), number("fontSize", "Text size", "10")],
        run: async (files, fields) => (await tools()).dateStamp(files, fields),
    },
    {
        id: "watermark", group: "Add", kind: "edit", name: "Watermark", description: "Draw large, faint text across every page.",
        fields: [text("text", "Text", "CONFIDENTIAL"), number("opacity", "Opacity (%)", "20"), number("angle", "Angle", "45"), number("fontSize", "Text size (0 = fit)", "0")],
        run: async (files, fields) => (await tools()).watermark(files, fields),
    },
    {
        id: "letterhead", group: "Add", kind: "edit", name: "Letterhead", description: "Put a letterhead PDF behind or over the pages.",
        extra: { label: "Letterhead PDF", accept: PDF_ACCEPT },
        fields: [select("pages", "Pages", "all", [["all", "Every page"], ["first", "First page"]]), select("layer", "Layer", "behind", [["behind", "Behind the content"], ["over", "Over the content"]])],
        run: async (files, fields) => (await edit()).letterheadOverlay(files, fields),
    },
    {
        id: "labels", group: "Add", kind: "edit", standalone: true, name: "Label sheets", description: "Make print-ready address labels for Avery sheets. Print at actual size.",
        fields: [
            area("text", "Labels, with a blank line between them (x3 on its own line repeats one)", "Jane Doe\n12 Market Street\nSpringfield, IL 62701\n\nJohn Smith\n400 Ocean Ave, Apt 3\nPortland, ME 04101\nx3"),
            select("template", "Template", "5160", Object.entries(LABEL_TEMPLATES).map(([id, template]) => [id, template.label] as const)),
            number("skip", "Skip used labels at the start", "0"),
            toggle("outlines", "Draw outlines for a test print"),
            toggle("center", "Centre the text"),
        ],
        run: async (files, fields) => {
            const { labelSheetPdf } = await import("@/lib/pdf/labels");
            const sheet = await labelSheetPdf(fields.text, fields.template, { skip: Number(fields.skip), outlines: fields.outlines === "yes", center: fields.center === "yes" });
            const name = `labels-${fields.template}.pdf`;
            const { bytes } = await openAsPdf([...files, { name, bytes: sheet.bytes }]);
            return { text: `${sheet.labels} labels on ${sheet.pages} page${sheet.pages === 1 ? "" : "s"}. Print at 100% scale ("Actual size"), not "Fit to page".`, files: [{ name, bytes, mime: "application/pdf" }] };
        },
    },
];

const EDIT_TOOLS: PdfOperation[] = [
    {
        id: "fill-form", group: "Edit", kind: "edit", name: "Fill form", description: "Run it once with no values to list the fields, then set them.",
        fields: [area("values", "Values, one per line", "", "Full name = Ada Lovelace"), toggle("flatten", "Flatten so it can no longer be edited")],
        run: async (files, fields) => (await more()).fillForm(files, fields),
    },
    { id: "flatten-form", group: "Edit", kind: "edit", name: "Flatten form", description: "Turn form fields into ordinary page content.", run: async (files) => (await extras()).flattenForm(files) },
    {
        id: "replace-text", group: "Edit", kind: "edit", name: "Find and replace", description: "Change a word or phrase throughout the document.",
        fields: [text("find", "Find"), text("replace", "Replace with"), toggle("matchCase", "Match case"), PAGES],
        run: async (files, fields) => (await render()).findAndReplace(files, fields),
    },
    { id: "remove-attachments", group: "Edit", kind: "edit", name: "Remove attachments", description: "Delete every file embedded in the PDF.", run: async (files) => (await extras()).removeAttachments(files) },
    {
        id: "bookmarks", group: "Edit", kind: "edit", name: "Bookmarks", description: "Replace the outline. Write Title | page on each line and indent to nest.",
        fields: [area("bookmarks", "Bookmarks", "Introduction | 1")],
        run: async (files, fields) => (await edit()).editBookmarks(files, fields),
    },
    {
        id: "metadata", group: "Edit", kind: "edit", name: "Edit metadata", description: "Blank boxes leave the current value alone.",
        fields: [text("title", "Title"), text("author", "Author"), text("subject", "Subject"), text("keywords", "Keywords"), text("creator", "Creator"), text("producer", "Producer")],
        run: async (files, fields) => (await tools()).editMetadata(files, fields),
    },
    { id: "remove-metadata", group: "Edit", kind: "edit", name: "Remove metadata", description: "Strip the author, title, software and dates.", run: async (files) => (await tools()).removeMetadata(files) },
    {
        id: "compress", group: "Edit", kind: "edit", name: "Compress", description: "Make the file smaller. Medium and strong turn pages into images.",
        fields: [select("mode", "Method", "lossless", [["lossless", "Lossless"], ["medium", "Medium (130 DPI images)"], ["strong", "Strong (96 DPI images)"]])],
        run: async (files, fields) => (await more()).compressPdf(files, fields),
    },
    {
        id: "compress-to-size", group: "Edit", kind: "edit", name: "Compress to size", description: "Shrink under a limit. Pages become images if lossless is not enough.",
        fields: [number("targetKb", "Target size (KB)", "1000")],
        run: async (files, fields) => (await more()).compressToSize(files, fields),
    },
    {
        id: "ocr", group: "Edit", kind: "edit", name: "OCR", description: "Make a scanned English document searchable.",
        fields: [dpi("250", "200", "250", "300")],
        run: async (files, fields) => (await import("@/lib/ocr")).ocrPdf(files, fields),
    },
    { id: "grayscale", group: "Edit", kind: "edit", name: "Grayscale", description: "Remove colour. Pages become images.", fields: [dpi("150", "100", "150", "200", "300")], run: async (files, fields) => (await render()).grayscalePdf(files, fields) },
    { id: "invert", group: "Edit", kind: "edit", name: "Invert colours", description: "Dark pages for reading at night. Pages become images.", fields: [dpi("150", "100", "150", "200")], run: async (files, fields) => (await render()).invertPdf(files, fields) },
    { id: "rasterize", group: "Edit", kind: "edit", name: "Flatten to images", description: "Turn every page into a picture.", fields: [dpi("150", "72", "150", "200", "300")], run: async (files, fields) => (await render()).rasterizePdf(files, fields) },
    {
        id: "scan-effect", group: "Edit", kind: "edit", name: "Scan effect", description: "Make pages look printed and scanned.",
        fields: [toggle("color", "Keep colour"), number("tilt", "Tilt (degrees)", "0.6"), number("noise", "Noise", "12")],
        run: async (files, fields) => (await render()).scanEffect(files, fields),
    },
];

const EXPORT_TOOLS: PdfOperation[] = [
    {
        id: "split", group: "Split and export", kind: "export", name: "Split", description: "Save the document as several PDFs.",
        fields: [
            select("by", "Split by", "page", [["page", "Every page"], ["size", "File size"], ["bookmarks", "Top-level bookmarks"]]),
            number("maxMb", "Largest file (MB, when splitting by size)", "5"),
        ],
        run: async (files, fields) => {
            if (fields.by === "size") return (await tools()).splitBySize(files, fields);
            if (fields.by === "bookmarks") return (await edit()).splitByBookmarks(files);
            return (await more()).extractPages(files, { pages: "1-", separate: "yes" });
        },
    },
    {
        id: "images", group: "Split and export", kind: "export", name: "Pages to images", description: "Save pages as PNG, JPG or WebP.",
        fields: [
            select("format", "Format", "png", [["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"]]),
            dpi("150", "72", "150", "200", "300"),
            number("quality", "JPG and WebP quality (%)", "90"),
            PAGES,
        ],
        run: async (files, fields) => (await render()).pdfToImages(files, fields),
    },
    {
        id: "long-image", group: "Split and export", kind: "export", name: "One long image", description: "Stack pages into a single tall picture.",
        fields: [select("format", "Format", "png", [["png", "PNG"], ["jpeg", "JPG"]]), dpi("110", "72", "110", "150"), number("gap", "Gap (px)", "16"), PAGES],
        run: async (files, fields) => (await render()).pdfToLongImage(files, fields),
    },
    {
        id: "to-text", group: "Split and export", kind: "export", name: "To text", description: "Extract the text. Scans need OCR first.",
        run: async ([file]) => {
            const { extractPdfText } = await import("@/lib/pdf-ops");
            const content = await extractPdfText(file.bytes);
            return { text: content, files: [{ name: `${stem(file.name)}.txt`, bytes: new TextEncoder().encode(content), mime: "text/plain" }] };
        },
    },
    { id: "to-markdown", group: "Split and export", kind: "export", name: "To Markdown", description: "Text with headings and lists.", run: async (files, fields) => (await render()).pdfToMarkdown(files, fields) },
    { id: "to-html", group: "Split and export", kind: "export", name: "To HTML", description: "A clean web page of the text.", run: async (files, fields) => (await render()).pdfToHtml(files, fields) },
    { id: "to-docx", group: "Split and export", kind: "export", name: "To Word", description: "An editable DOCX of the text.", run: async (files, fields) => (await render()).pdfToDocx(files, fields) },
    { id: "to-pptx", group: "Split and export", kind: "export", name: "To PowerPoint", description: "One slide per page, as pictures.", fields: [dpi("150", "72", "150", "200", "300")], run: async (files, fields) => (await render()).pdfToPptx(files, fields) },
    { id: "to-epub", group: "Split and export", kind: "export", name: "To EPUB", description: "An e-book with reflowing text.", fields: [text("title", "Title")], run: async (files, fields) => (await render()).pdfToEpub(files, fields) },
    { id: "tables", group: "Split and export", kind: "export", name: "Tables to Excel or CSV", description: "Pull tables out for a spreadsheet.", fields: [select("format", "Format", "xlsx", [["xlsx", "Excel (XLSX)"], ["csv", "CSV"]]), PAGES, toggle("separate", "One file per page", "yes")], run: async (files, fields) => (await render()).pdfTables(files, fields) },
    { id: "to-json", group: "Split and export", kind: "export", name: "To JSON", description: "Every line of text with its page, position, size and style.", run: async (files) => (await render()).pdfToJson(files) },
    { id: "form-data", group: "Split and export", kind: "export", name: "Export form data", description: "Save the filled-in values as JSON or CSV.", fields: [select("format", "Format", "json", [["json", "JSON"], ["csv", "CSV"]])], run: async (files, fields) => (await extras()).exportFormData(files, fields) },
    { id: "extract-images", group: "Split and export", kind: "export", name: "Extract images", description: "Save embedded pictures at full resolution.", run: async (files) => (await more()).extractImages(files) },
    { id: "attachments", group: "Split and export", kind: "export", name: "Extract attachments", description: "Save files embedded in the PDF.", run: async (files) => (await tools()).extractAttachments(files) },
];

const SECURE_TOOLS: PdfOperation[] = [
    {
        id: "protect", group: "Secure", kind: "export", name: "Protect with password", description: "Download an encrypted copy. The open document stays unlocked.",
        fields: [secret("password", "Password"), secret("confirm", "Confirm password"), secret("owner", "Owner password (optional)"), ...PERMISSIONS],
        run: async (files, fields) => (await edit()).protectPdf(files, fields),
    },
    {
        id: "restrict", group: "Secure", kind: "export", name: "Restrict permissions", description: "Download a copy that anyone can read but not print, copy or edit.",
        fields: [secret("owner", "Owner password"), ...PERMISSIONS.map((field) => ({ ...field, defaultValue: "no" }))],
        run: async (files, fields) => (await edit()).restrictPermissions(files, fields),
    },
    {
        id: "redact", group: "Secure", kind: "edit", name: "Redact", description: "Permanently black out words. Every page becomes an image.",
        fields: [area("terms", "Words to black out, one per line"), toggle("emails", "Email addresses"), toggle("phones", "Phone numbers"), dpi("200", "150", "200", "300")],
        run: async (files, fields) => (await render()).redactPdf(files, fields),
    },
];

const INSPECT_TOOLS: PdfOperation[] = [
    { id: "structure", group: "Inspect", kind: "export", name: "Document details", description: "Pages, sizes, objects, forms, tags and metadata.", run: async (files) => (await tools()).structureInspector(files) },
    {
        id: "dimensions", group: "Inspect", kind: "export", name: "Page dimensions", description: "The size of every page, with a CSV.",
        run: async ([file]) => {
            const [{ pdfPageBoxes }, { formatPageBoxes, pageBoxesCsv }] = await Promise.all([import("@/lib/pdf-ops"), import("@/lib/page-boxes")]);
            const boxes = await pdfPageBoxes(file.bytes);
            return { text: formatPageBoxes(boxes, file.name), files: [{ name: `${stem(file.name)}-dimensions.csv`, bytes: new TextEncoder().encode(pageBoxesCsv(boxes)), mime: "text/csv" }] };
        },
    },
    { id: "words", group: "Inspect", kind: "export", name: "Word and page count", description: "Count this document, and more PDFs if you add them.", extra: { label: "More PDFs (optional)", accept: PDF_ACCEPT, multiple: true, optional: true }, run: async (files) => (await tools()).wordCount(files) },
    {
        id: "search", group: "Inspect", kind: "export", name: "Search", description: "Find a phrase here, and in more PDFs if you add them.",
        extra: { label: "More PDFs (optional)", accept: PDF_ACCEPT, multiple: true, optional: true },
        fields: [text("query", "Word or phrase"), toggle("caseSensitive", "Match case")],
        run: async (files, fields) => (await tools()).searchPdfs(files, fields),
    },
    { id: "compare", group: "Inspect", kind: "export", name: "Compare", description: "List text differences from another version.", extra: { label: "PDF to compare with", accept: PDF_ACCEPT }, run: async (files) => (await more()).comparePdfs(files) },
    { id: "read-aloud", group: "Inspect", kind: "panel", name: "Read aloud", description: "Listen with your device's voices." },
    { id: "accessibility", group: "Inspect", kind: "export", name: "Accessibility check", description: "Look for common accessibility problems.", run: async (files) => (await tools()).accessibilityCheck(files) },
    { id: "size", group: "Inspect", kind: "export", name: "Size breakdown", description: "See what makes the file large.", run: async (files) => (await tools()).sizeAnalysis(files) },
    { id: "fonts", group: "Inspect", kind: "export", name: "Fonts", description: "List fonts and whether they are embedded.", run: async (files) => (await tools()).fontInspector(files) },
    { id: "colors", group: "Inspect", kind: "export", name: "Colour spaces", description: "Check for RGB, CMYK, gray and spot colours.", run: async (files) => (await tools()).colorSpaceInspector(files) },
    { id: "form-fields", group: "Inspect", kind: "export", name: "Form fields", description: "List fields with their types and values.", run: async (files) => (await tools()).formFields(files) },
    { id: "annotations", group: "Inspect", kind: "export", name: "Comments", description: "Export comments, highlights and notes.", run: async (files) => (await tools()).exportAnnotations(files) },
    {
        id: "links", group: "Inspect", kind: "export", name: "Links", description: "List every web link.",
        fields: [select("format", "Format", "list", [["list", "List"], ["csv", "CSV"]]), toggle("unique", "Remove duplicates", "yes")],
        run: async (files, fields) => (await tools()).extractLinks(files, fields),
    },
    { id: "version", group: "Inspect", kind: "export", name: "PDF version", description: "Version, linearization and saved revisions.", run: async (files) => (await tools()).pdfVersion(files) },
];

export const PDF_GROUPS: PdfGroup[] = ["Pages", "Add", "Edit", "Split and export", "Secure", "Inspect"];

export const PDF_OPERATIONS: PdfOperation[] = [...PAGE_TOOLS, ...ADD_TOOLS, ...EDIT_TOOLS, ...EXPORT_TOOLS, ...SECURE_TOOLS, ...INSPECT_TOOLS];

export function pdfOperation(id: string | null | undefined): PdfOperation | undefined {
    return PDF_OPERATIONS.find((op) => op.id === id);
}

export function defaultFields(op: PdfOperation): Record<string, string> {
    return Object.fromEntries((op.fields ?? []).map((field) => [field.id, field.defaultValue]));
}

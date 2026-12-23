import {
    Accessibility, AlignVerticalSpaceAround, ArrowLeftRight, Braces, FileJson, FilePlus, FileX2, Highlighter, Layers, ListChecks, PaintBucket, Replace, StickyNote, TextCursor, BadgeInfo, BookOpen, BookOpenText, Bookmark, Calendar, CaseSensitive, Code, Columns2, Combine, Contrast, Crop, Droplet, EyeOff, FileArchive, FileDiff, FileImage, FileLock2,
    FileMinus, FilePlus2, FileSearch, FileText, FileType2, Files, FormInput, Fullscreen, Gauge, GalleryVertical, Grid2x2, Hash, Heading, Image, Images, Info, LayoutTemplate, Link, ListOrdered, MessageSquare, Palette, PanelTop, Paperclip, PenLine, Presentation,
    Ruler, Scaling, ScanLine, ScanText, Scissors, ShieldCheck, Shuffle, Stamp, Sticker, Table, Tag, Tags, TextCursorInput, Type, Volume2, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
    pages: Files, merge: Combine, "insert-blank": FilePlus2, "remove-blank": FileMinus, interleave: Shuffle, resize: Scaling, crop: Crop, margins: Fullscreen, "split-spreads": Columns2, "n-up": Grid2x2, booklet: BookOpen,
    "edit-text": TextCursor, markup: Highlighter, notes: StickyNote, "make-form": ListChecks, background: PaintBucket, attach: FilePlus, "remove-attachments": FileX2, "flatten-form": Layers, "replace-text": Replace, "replace-pages": ArrowLeftRight, "page-labels": Hash, "to-json": Braces, "form-data": FileJson,
    text: Type, image: Image, sign: PenLine, "header-footer": PanelTop, "page-numbers": ListOrdered, bates: Hash, "date-stamp": Calendar, watermark: Stamp, letterhead: LayoutTemplate, labels: Sticker,
    "fill-form": FormInput, bookmarks: Bookmark, metadata: Tag, "remove-metadata": Tags, compress: FileArchive, "compress-to-size": Gauge, ocr: ScanText, grayscale: Droplet, invert: Contrast, rasterize: FileImage, "scan-effect": ScanLine,
    split: Scissors, images: Images, "long-image": GalleryVertical, "to-text": FileText, "to-markdown": Heading, "to-html": Code, "to-docx": FileType2, "to-pptx": Presentation, "to-epub": BookOpenText, tables: Table, "extract-images": Images, attachments: Paperclip,
    protect: FileLock2, restrict: ShieldCheck, redact: EyeOff,
    structure: Info, dimensions: Ruler, words: AlignVerticalSpaceAround, search: FileSearch, compare: FileDiff, "read-aloud": Volume2, accessibility: Accessibility, size: Gauge, fonts: CaseSensitive, colors: Palette, "form-fields": TextCursorInput, annotations: MessageSquare, links: Link, version: BadgeInfo,
};

export const toolIcon = (id: string): LucideIcon => ICONS[id] ?? FileText;

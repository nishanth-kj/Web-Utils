"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "file-type-detector": dynamic(() => import("./file-type-detector").then((m) => m.FileTypeDetectorPage), { loading }),
    "file-inspector": dynamic(() => import("./file-inspector").then((m) => m.FileInspectorPage), { loading }),
    "file-compare": dynamic(() => import("./file-compare").then((m) => m.FileComparePage), { loading }),
    "file-checksum": dynamic(() => import("./file-checksum").then((m) => m.FileChecksumPage), { loading }),
    "checksum-file-tool": dynamic(() => import("./checksum-file-tool").then((m) => m.ChecksumFileToolPage), { loading }),
    "duplicate-file-finder": dynamic(() => import("./duplicate-file-finder").then((m) => m.DuplicateFileFinderPage), { loading }),
    "file-splitter-joiner": dynamic(() => import("./file-splitter-joiner").then((m) => m.FileSplitterJoinerPage), { loading }),
    "batch-file-rename": dynamic(() => import("./batch-file-rename").then((m) => m.BatchFileRenamePage), { loading }),
    "dummy-file-generator": dynamic(() => import("./dummy-file-generator").then((m) => m.DummyFileGeneratorPage), { loading }),
    "folder-overview": dynamic(() => import("./folder-overview").then((m) => m.FolderOverviewPage), { loading }),
    "folder-size-analyzer": dynamic(() => import("./folder-size-analyzer").then((m) => m.FolderSizeAnalyzerPage), { loading }),
    "folder-tree-generator": dynamic(() => import("./folder-tree-generator").then((m) => m.FolderTreeGeneratorPage), { loading }),
    "gzip-tool": dynamic(() => import("./gzip-tool").then((m) => m.GzipToolPage), { loading }),
    "zip-browser": dynamic(() => import("./zip-browser").then((m) => m.ZipBrowserPage), { loading }),
    "hex-viewer": dynamic(() => import("./hex-viewer").then((m) => m.HexViewerPage), { loading }),
    "text-encoding-converter": dynamic(() => import("./text-encoding-converter").then((m) => m.TextEncodingConverterPage), { loading }),
    "line-ending-converter": dynamic(() => import("./line-ending-converter").then((m) => m.LineEndingConverterPage), { loading }),
    "bom-remover": dynamic(() => import("./bom-remover").then((m) => m.BomRemoverPage), { loading }),
    "mime-type-lookup": dynamic(() => import("./mime-type-lookup").then((m) => m.MimeTypeLookupPage), { loading }),
    "docx-viewer": dynamic(() => import("./docx-viewer").then((m) => m.DocxViewerPage), { loading }),
    "odt-viewer": dynamic(() => import("./odt-viewer").then((m) => m.OdtViewerPage), { loading }),
    "notebook-viewer": dynamic(() => import("./notebook-viewer").then((m) => m.NotebookViewerPage), { loading }),
    "eml-viewer": dynamic(() => import("./eml-viewer").then((m) => m.EmlViewerPage), { loading }),
    "outlook-msg-viewer": dynamic(() => import("./outlook-msg-viewer").then((m) => m.OutlookMsgViewerPage), { loading }),
    "vcf-contacts-converter": dynamic(() => import("./vcf-contacts-converter").then((m) => m.VcfContactsConverterPage), { loading }),
    "ics-calendar-tool": dynamic(() => import("./ics-calendar-tool").then((m) => m.IcsCalendarToolPage), { loading }),
    "plist-viewer": dynamic(() => import("./plist-viewer").then((m) => m.PlistViewerPage), { loading }),
    "torrent-file-inspector": dynamic(() => import("./torrent-file-inspector").then((m) => m.TorrentFileInspectorPage), { loading }),
    "apk-inspector": dynamic(() => import("./apk-inspector").then((m) => m.ApkInspectorPage), { loading }),
    "pe-elf-inspector": dynamic(() => import("./pe-elf-inspector").then((m) => m.PeElfInspectorPage), { loading }),
};

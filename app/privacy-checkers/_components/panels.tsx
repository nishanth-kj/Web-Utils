"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "suspicious-url-analyzer": dynamic(() => import("./suspicious-url-analyzer").then((m) => m.SuspiciousUrlAnalyzerPage), { loading }),
    "email-header-analyzer": dynamic(() => import("./email-header-analyzer").then((m) => m.EmailHeaderAnalyzerPage), { loading }),
    "security-headers-analyzer": dynamic(() => import("./security-headers-analyzer").then((m) => m.SecurityHeadersAnalyzerPage), { loading }),
    "csp-generator": dynamic(() => import("./csp-generator").then((m) => m.CspGeneratorPage), { loading }),
    "homoglyph-detector": dynamic(() => import("./homoglyph-detector").then((m) => m.HomoglyphDetectorPage), { loading }),
    "browser-fingerprint-viewer": dynamic(() => import("./browser-fingerprint-viewer").then((m) => m.BrowserFingerprintViewerPage), { loading }),
    "text-redactor": dynamic(() => import("./text-redactor").then((m) => m.TextRedactorPage), { loading }),
    "office-metadata-remover": dynamic(() => import("./office-metadata-remover").then((m) => m.OfficeMetadataRemoverPage), { loading }),
    "keyboard-event-inspector": dynamic(() => import("./keyboard-event-inspector").then((m) => m.KeyboardEventInspectorPage), { loading }),
    "ai-token-counter": dynamic(() => import("./ai-token-counter").then((m) => m.AiTokenCounterPage), { loading }),
};

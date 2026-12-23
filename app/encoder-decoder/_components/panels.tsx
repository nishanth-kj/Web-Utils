"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "base64": dynamic(() => import("./base64").then((m) => m.Base64Page), { loading }),
    "base64-decoder": dynamic(() => import("./base64-decoder").then((m) => m.Base64DecoderPage), { loading }),
    "base32-codec": dynamic(() => import("./base32-codec").then((m) => m.Base32CodecPage), { loading }),
    "base58-base85-codec": dynamic(() => import("./base58-base85-codec").then((m) => m.Base58Base85CodecPage), { loading }),
    "url-encoder": dynamic(() => import("./url-encoder").then((m) => m.UrlEncoderPage), { loading }),
    "url-decoder": dynamic(() => import("./url-decoder").then((m) => m.UrlDecoderPage), { loading }),
    "html-entity-encoder": dynamic(() => import("./html-entity-encoder").then((m) => m.HtmlEntityEncoderPage), { loading }),
    "html-entity-decoder": dynamic(() => import("./html-entity-decoder").then((m) => m.HtmlEntityDecoderPage), { loading }),
    "punycode-converter": dynamic(() => import("./punycode-converter").then((m) => m.PunycodeConverterPage), { loading }),
    "string-escaper": dynamic(() => import("./string-escaper").then((m) => m.StringEscaperPage), { loading }),
    "unicode-escape-converter": dynamic(() => import("./unicode-escape-converter").then((m) => m.UnicodeEscapeConverterPage), { loading }),
    "unicode-code-points": dynamic(() => import("./unicode-code-points").then((m) => m.UnicodeCodePointsPage), { loading }),
    "unicode-character-inspector": dynamic(() => import("./unicode-character-inspector").then((m) => m.UnicodeCharacterInspectorPage), { loading }),
    "text-to-hex": dynamic(() => import("./text-to-hex").then((m) => m.TextToHexPage), { loading }),
    "hex-to-text": dynamic(() => import("./hex-to-text").then((m) => m.HexToTextPage), { loading }),
    "text-to-binary": dynamic(() => import("./text-to-binary").then((m) => m.TextToBinaryPage), { loading }),
    "text-to-octal": dynamic(() => import("./text-to-octal").then((m) => m.TextToOctalPage), { loading }),
    "text-to-ascii-codes": dynamic(() => import("./text-to-ascii-codes").then((m) => m.TextToAsciiCodesPage), { loading }),
};

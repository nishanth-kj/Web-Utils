"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "ean-13-barcode": dynamic(() => import("./ean-13-barcode").then((m) => m.Ean13BarcodePage), { loading }),
    "upc-a-barcode": dynamic(() => import("./upc-a-barcode").then((m) => m.UpcABarcodePage), { loading }),
    "qr-code-generator": dynamic(() => import("./qr-code-generator").then((m) => m.QrCodeGeneratorPage), { loading }),
    "qr-code-scanner": dynamic(() => import("./qr-code-scanner").then((m) => m.QrCodeScannerPage), { loading }),
    "wifi-qr-code": dynamic(() => import("./wifi-qr-code").then((m) => m.WifiQrCodePage), { loading }),
    "vcard-qr-code": dynamic(() => import("./vcard-qr-code").then((m) => m.VcardQrCodePage), { loading }),
    "iban-validator": dynamic(() => import("./iban-validator").then((m) => m.IbanValidatorPage), { loading }),
    "vat-number-validator": dynamic(() => import("./vat-number-validator").then((m) => m.VatNumberValidatorPage), { loading }),
    "luhn-card-validator": dynamic(() => import("./luhn-card-validator").then((m) => m.LuhnCardValidatorPage), { loading }),
};

import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/code-and-id-validators",
    title: "Barcode, QR & Number Validators",
    description: "Make EAN and UPC barcodes and contact QR codes, scan QR codes, and check IBAN, VAT and card numbers. Works in your browser.",
    keywords: [
        "ean 13 barcode",
        "upc a barcode",
        "qr code generator",
        "qr code scanner",
        "wifi qr code",
        "vcard qr code",
        "iban validator",
        "vat number validator",
        "luhn card validator",
    ],
    applicationCategory: "BusinessApplication",
    featureList: [
        "EAN 13 Barcode",
        "UPC A Barcode",
        "QR Code Generator",
        "QR Code Scanner",
        "WIFI QR Code",
        "Vcard QR Code",
        "IBAN Validator",
        "VAT Number Validator",
        "LUHN Card Validator",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}

"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "make-invoice": dynamic(() => import("./make-invoice").then((m) => m.InvoiceGeneratorPage), { loading }),
    "proforma-invoice": dynamic(() => import("./proforma-invoice").then((m) => m.ProformaInvoicePage), { loading }),
    "quote-generator": dynamic(() => import("./quote-generator").then((m) => m.QuoteGeneratorPage), { loading }),
    "credit-note-generator": dynamic(() => import("./credit-note-generator").then((m) => m.CreditNoteGeneratorPage), { loading }),
    "receipt-generator": dynamic(() => import("./receipt-generator").then((m) => m.ReceiptGeneratorPage), { loading }),
    "simple-bill-generator": dynamic(() => import("./simple-bill-generator").then((m) => m.SimpleBillGeneratorPage), { loading }),
    "purchase-order-generator": dynamic(() => import("./purchase-order-generator").then((m) => m.PurchaseOrderGeneratorPage), { loading }),
    "packing-slip-generator": dynamic(() => import("./packing-slip-generator").then((m) => m.PackingSlipGeneratorPage), { loading }),
    "timesheet-to-invoice": dynamic(() => import("./timesheet-to-invoice").then((m) => m.TimesheetToInvoicePage), { loading }),
    "expense-report": dynamic(() => import("./expense-report").then((m) => m.ExpenseReportPage), { loading }),
    "receipt-scanner": dynamic(() => import("./receipt-scanner").then((m) => m.ReceiptScannerPage), { loading }),
    "business-card-maker": dynamic(() => import("./business-card-maker").then((m) => m.BusinessCardMakerPage), { loading }),
    "email-signature-generator": dynamic(() => import("./email-signature-generator").then((m) => m.EmailSignatureGeneratorPage), { loading }),
    "signature-generator": dynamic(() => import("./signature-generator").then((m) => m.SignatureGeneratorPage), { loading }),
    "nda-generator": dynamic(() => import("./nda-generator").then((m) => m.NdaGeneratorPage), { loading }),
    "privacy-policy-generator": dynamic(() => import("./privacy-policy-generator").then((m) => m.PrivacyPolicyGeneratorPage), { loading }),
    "swot-analysis": dynamic(() => import("./swot-analysis").then((m) => m.SwotAnalysisPage), { loading }),
    "business-model-canvas": dynamic(() => import("./business-model-canvas").then((m) => m.BusinessModelCanvasPage), { loading }),
    "gantt-chart-maker": dynamic(() => import("./gantt-chart-maker").then((m) => m.GanttChartMakerPage), { loading }),
};

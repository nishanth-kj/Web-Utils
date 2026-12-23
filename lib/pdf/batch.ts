/** Runs one tool over many files, one after another, and packs what comes out into a ZIP. */

import { DEFAULT_OPEN_OPTIONS, openAsPdf, PasswordNeededError } from "@/lib/pdf/open";
import type { PdfFile, PdfOperation, PdfResult } from "@/lib/pdf/operations";

const PDF = "application/pdf";
/** Longer reports go into the ZIP only. */
const SHORT = 160;

export interface BatchRow {
    ok: boolean;
    message: string;
    files: NonNullable<PdfResult["files"]>;
}

/** Tools drawn on the page need a person, and tools that start a new document have no use for a list of files. */
export const canBatch = (op: PdfOperation) => Boolean(op.run) && !op.standalone;

const stem = (name: string) => name.replace(/\.[^.]+$/, "") || "document";

/** One file through one tool. A failure is reported in the row, so the other files carry on. */
export async function runOnFile(op: PdfOperation, file: PdfFile, fields: Record<string, string>, extra: PdfFile[] = [], password = ""): Promise<BatchRow> {
    try {
        if (!op.run || !canBatch(op)) throw new Error(`${op.name} cannot run on a list of files.`);
        const opened = await openAsPdf([file], DEFAULT_OPEN_OPTIONS, password);
        const result = await op.run([{ name: `${stem(file.name)}.pdf`, type: PDF, bytes: opened.bytes }, ...extra], fields);
        const text = [...opened.notes, result.text ?? ""].filter(Boolean).join("\n");
        const files = result.files?.length ? result.files : text ? [{ name: `${stem(file.name)}-${op.id}.txt`, bytes: new TextEncoder().encode(text), mime: "text/plain" }] : [];
        return { ok: true, message: text.length <= SHORT && !text.includes("\n") ? text || "Done." : "Done.", files };
    } catch (caught) {
        const message = caught instanceof PasswordNeededError
            ? password ? "The password does not open this file." : "This file needs a password."
            : caught instanceof Error ? caught.message : "This file could not be processed.";
        return { ok: false, message, files: [] };
    }
}

/** Every file with a name of its own: a second report.pdf becomes "report (2).pdf". */
export function uniqueNames<T extends { name: string }>(files: T[]): T[] {
    const taken = new Set<string>();
    return files.map((file) => {
        const dot = file.name.lastIndexOf(".");
        const [base, end] = dot > 0 ? [file.name.slice(0, dot), file.name.slice(dot)] : [file.name, ""];
        let name = file.name;
        for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} (${n})${end}`;
        taken.add(name.toLowerCase());
        return { ...file, name };
    });
}

export async function zipResults(files: { name: string; bytes: Uint8Array }[]): Promise<Uint8Array> {
    const { zipSync } = await import("fflate");
    // PDFs and pictures are compressed already.
    return zipSync(Object.fromEntries(uniqueNames(files).map((f) => [f.name.replace(/[\\/]/g, "-"), f.bytes])), { level: 0 });
}

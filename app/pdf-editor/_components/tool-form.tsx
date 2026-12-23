"use client";

import { FileDropZone } from "@/components/tool-kit/file-drop-zone";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { PdfField, PdfOperation } from "@/lib/pdf/operations";

function Field({ field, value, onChange }: { field: PdfField; value: string; onChange: (value: string) => void }) {
    const id = `pdf-field-${field.id}`;
    if (field.type === "select" && field.options?.length === 2 && field.options.every((o) => o.value === "yes" || o.value === "no")) {
        const word = field.options.find((o) => o.value === value)?.label;
        return (
            <div className="flex items-center justify-between gap-3">
                <Label htmlFor={id}>{field.label}</Label>
                <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    {word === "Allow" || word === "Block" ? word : null}
                    <Switch id={id} checked={value === "yes"} onCheckedChange={(on) => onChange(on ? "yes" : "no")} />
                </span>
            </div>
        );
    }
    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{field.label}</Label>
            {field.type === "select" ? (
                <OptionSelect id={id} value={value} onValueChange={onChange} options={field.options ?? []} />
            ) : field.type === "textarea" ? (
                <Textarea id={id} rows={5} value={value} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
            ) : (
                <Input
                    id={id}
                    type={field.type}
                    className={field.type === "color" ? "p-1" : undefined}
                    step={field.type === "number" ? "any" : undefined}
                    autoComplete={field.type === "password" ? "new-password" : "off"}
                    value={value}
                    placeholder={field.placeholder}
                    onChange={(e) => onChange(e.target.value)}
                />
            )}
        </div>
    );
}

/** The form for one operation, drawn from its registry entry. */
export function ToolForm({
    op,
    values,
    extra,
    busy,
    disabled = false,
    submitLabel,
    onValues,
    onExtra,
    onRun,
}: {
    op: PdfOperation;
    values: Record<string, string>;
    extra: File[];
    busy: boolean;
    disabled?: boolean;
    submitLabel?: string;
    onValues: (values: Record<string, string>) => void;
    onExtra: (files: File[]) => void;
    onRun: () => void;
}) {
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                onRun();
            }}
        >
            {op.extra ? (
                <div className="space-y-2">
                    <FileDropZone
                        accept={op.extra.accept}
                        multiple={op.extra.multiple}
                        className="max-w-none"
                        label={op.extra.label}
                        description="Drop here or click to choose"
                        onFile={(file) => onExtra([file])}
                        onFiles={onExtra}
                    />
                    {extra.length > 1 ? (
                        <ol className="list-decimal pl-5 text-xs text-muted-foreground">
                            {extra.map((file, i) => <li key={`${file.name}-${i}`}>{file.name}</li>)}
                        </ol>
                    ) : null}
                </div>
            ) : null}
            {op.fields?.map((field) => (
                <Field key={field.id} field={field} value={values[field.id] ?? ""} onChange={(value) => onValues({ ...values, [field.id]: value })} />
            ))}
            <Button type="submit" className="w-full" disabled={busy || disabled || Boolean(op.extra && !op.extra.optional && !extra.length)}>
                {busy ? "Working…" : submitLabel ? submitLabel : op.kind === "edit" ? "Apply" : "Run"}
            </Button>
        </form>
    );
}

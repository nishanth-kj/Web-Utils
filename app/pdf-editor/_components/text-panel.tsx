"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { TextItem, TextStyle } from "@/lib/pdf/page-edits";
import { TextStyleFields } from "./text-style-fields";

/** Text waiting to be written into the PDF. Positions are set on the page itself. */
export function TextPanel({
    items,
    style,
    page,
    busy,
    onItems,
    onStyle,
    onAdd,
    onApply,
}: {
    items: TextItem[];
    style: TextStyle;
    page: number;
    busy: boolean;
    onItems: (items: TextItem[]) => void;
    onStyle: (style: TextStyle) => void;
    onAdd: () => void;
    onApply: () => void;
}) {
    return (
        <div className="space-y-4">
            <TextStyleFields style={style} onStyle={onStyle} />
            {items.length ? (
                <ul className="space-y-2">
                    {items.map((item) => (
                        <li key={item.id} className="space-y-1">
                            <Label htmlFor={`pdf-text-${item.id}`} className="text-xs text-muted-foreground">Page {item.page + 1}</Label>
                            <div className="flex gap-2">
                                <Textarea rows={2} id={`pdf-text-${item.id}`} value={item.text} onChange={(e) => onItems(items.map((x) => (x.id === item.id ? { ...x, text: e.target.value } : x)))} />
                                <Button type="button" size="icon" variant="ghost" aria-label={`Remove "${item.text}"`} onClick={() => onItems(items.filter((x) => x.id !== item.id))}>
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-muted-foreground">Click the page where the text should go.</p>
            )}
            <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={busy || !items.some((item) => item.text.trim())} onClick={onApply}>Apply text</Button>
                <Button type="button" variant="outline" onClick={onAdd}>Add to page {page + 1}</Button>
            </div>
        </div>
    );
}

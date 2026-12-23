"use client";

import { Bold, Italic, Underline } from "lucide-react";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";
import type { TextStyle } from "@/lib/pdf/page-edits";

const FONTS = [
    { value: "sans", label: "Helvetica" },
    { value: "serif", label: "Times" },
    { value: "mono", label: "Courier" },
];
const FAMILY: Record<TextStyle["font"], string> = {
    sans: "Helvetica, Arial, sans-serif",
    serif: "'Times New Roman', Times, serif",
    mono: "'Courier New', Courier, monospace",
};

/** CSS that matches how the PDF will draw the text, inside an inline-size container as wide as the page. */
export function fontCss(style: TextStyle, pageWidth: number): React.CSSProperties {
    return {
        color: style.color,
        fontFamily: FAMILY[style.font],
        fontWeight: style.bold ? 700 : 400,
        fontStyle: style.italic ? "italic" : "normal",
        textDecoration: style.underline ? "underline" : "none",
        fontSize: `${(style.size / pageWidth) * 100}cqw`,
    };
}

export function TextStyleFields({ style, onStyle }: { style: TextStyle; onStyle: (style: TextStyle) => void }) {
    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="pdf-font">Font</Label>
                <div className="flex gap-1">
                    <div className="min-w-0 flex-1"><OptionSelect id="pdf-font" value={style.font} options={FONTS} onValueChange={(font) => onStyle({ ...style, font: font as TextStyle["font"] })} /></div>
                    <Toggle aria-label="Bold" pressed={Boolean(style.bold)} onPressedChange={(bold) => onStyle({ ...style, bold })}><Bold className="size-4" /></Toggle>
                    <Toggle aria-label="Italic" pressed={Boolean(style.italic)} onPressedChange={(italic) => onStyle({ ...style, italic })}><Italic className="size-4" /></Toggle>
                    <Toggle aria-label="Underline" pressed={Boolean(style.underline)} onPressedChange={(underline) => onStyle({ ...style, underline })}><Underline className="size-4" /></Toggle>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                    <Label htmlFor="pdf-size">Size (points)</Label>
                    <Input id="pdf-size" type="number" min={1} max={400} step="any" value={style.size} onChange={(e) => onStyle({ ...style, size: Number(e.target.value) })} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="pdf-color">Colour</Label>
                    <Input id="pdf-color" type="color" className="p-1" value={style.color} onChange={(e) => onStyle({ ...style, color: e.target.value })} />
                </div>
            </div>
        </div>
    );
}

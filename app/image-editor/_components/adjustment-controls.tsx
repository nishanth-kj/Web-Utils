"use client";

import { Crop, Download, FlipHorizontal2, FlipVertical2, Lock, RotateCcw, RotateCw, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ExportFormat, ImageAdjustments } from "./types";
import { useText } from "@/components/layout/page-text";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    const tx = useText();
    return (
        <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{tx(label)}</label>
            {children}
        </div>
    );
}

function RowField({ label, children }: { label: string; children: React.ReactNode }) {
    const tx = useText();
    return (
        <div className="flex items-center justify-between gap-3">
            <label className="text-[11px] font-semibold text-foreground">{tx(label)}</label>
            {children}
        </div>
    );
}

export function AdjustmentControls({
    cropMode,
    onToggleCrop,
    onApplyCrop,
    resizeWidth,
    resizeHeight,
    keepAspect,
    onKeepAspectChange,
    onResizeWidthChange,
    onResizeHeightChange,
    onApplyResize,
    onRotate,
    onFlip,
    adjustments,
    onAdjustmentsChange,
    onResetAdjustments,
    onResetAll,
    exportFormat,
    onExportFormatChange,
    exportQuality,
    onExportQualityChange,
    onExport,
    disabled = false,
}: {
    cropMode: boolean;
    onToggleCrop: () => void;
    onApplyCrop: () => void;
    resizeWidth: number;
    resizeHeight: number;
    keepAspect: boolean;
    onKeepAspectChange: (v: boolean) => void;
    onResizeWidthChange: (v: number) => void;
    onResizeHeightChange: (v: number) => void;
    onApplyResize: () => void;
    onRotate: (clockwise: boolean) => void;
    onFlip: (horizontal: boolean) => void;
    adjustments: ImageAdjustments;
    onAdjustmentsChange: (patch: Partial<ImageAdjustments>) => void;
    onResetAdjustments: () => void;
    onResetAll: () => void;
    exportFormat: ExportFormat;
    onExportFormatChange: (f: ExportFormat) => void;
    exportQuality: number;
    onExportQualityChange: (q: number) => void;
    onExport: () => void;
    disabled?: boolean;
}) {
    const tx = useText();
    return (
        <div className={cn("h-full overflow-y-auto custom-scrollbar bg-background", disabled && "pointer-events-none opacity-60")}>
            <div className="flex h-11 items-center justify-between border-b bg-muted/10 px-4">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{tx("Tools & adjustments")}</span>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] font-semibold" onClick={onResetAll}>
                    {tx("Reset all")}
                </Button>
            </div>

            <div className="space-y-5 p-4">
                <Field label={tx("Crop")}>
                    <div className="flex flex-wrap gap-2">
                        <Button variant={cropMode ? "default" : "outline"} size="sm" className="h-8 gap-1.5 text-xs" onClick={onToggleCrop}>
                            <Crop className="size-3.5" /> {cropMode ? tx("Cancel") : tx("Crop")}
                        </Button>
                        {cropMode && (
                            <Button size="sm" className="h-8 text-xs" onClick={onApplyCrop}>
                                {tx("Apply crop")}
                            </Button>
                        )}
                    </div>
                </Field>

                <Field label={tx("Rotate & flip")}>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="icon-sm" title={tx("Rotate left")} onClick={() => onRotate(false)}>
                            <RotateCcw className="size-3.5" />
                        </Button>
                        <Button variant="outline" size="icon-sm" title={tx("Rotate right")} onClick={() => onRotate(true)}>
                            <RotateCw className="size-3.5" />
                        </Button>
                        <Button variant="outline" size="icon-sm" title={tx("Flip horizontal")} onClick={() => onFlip(true)}>
                            <FlipHorizontal2 className="size-3.5" />
                        </Button>
                        <Button variant="outline" size="icon-sm" title={tx("Flip vertical")} onClick={() => onFlip(false)}>
                            <FlipVertical2 className="size-3.5" />
                        </Button>
                    </div>
                </Field>

                <Field label={tx("Resize")}>
                    <div className="flex items-center gap-2">
                        <Input
                            type="number"
                            min={1}
                            value={Math.round(resizeWidth)}
                            onChange={(e) => onResizeWidthChange(Number(e.target.value) || 1)}
                            className="h-8 text-xs"
                        />
                        <Button variant="ghost" size="icon-sm" title={keepAspect ? tx("Aspect ratio locked") : tx("Aspect ratio unlocked")} onClick={() => onKeepAspectChange(!keepAspect)}>
                            {keepAspect ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
                        </Button>
                        <Input
                            type="number"
                            min={1}
                            value={Math.round(resizeHeight)}
                            onChange={(e) => onResizeHeightChange(Number(e.target.value) || 1)}
                            className="h-8 text-xs"
                        />
                    </div>
                    <Button size="sm" className="mt-2 h-8 w-full text-xs" onClick={onApplyResize}>
                        {tx("Apply resize")}
                    </Button>
                </Field>

                <Field label={tx("Brightness — {0}%", adjustments.brightness)}>
                    <Slider value={[adjustments.brightness]} min={0} max={200} step={1} onValueChange={([v]) => onAdjustmentsChange({ brightness: v })} />
                </Field>

                <Field label={tx("Contrast — {0}%", adjustments.contrast)}>
                    <Slider value={[adjustments.contrast]} min={0} max={200} step={1} onValueChange={([v]) => onAdjustmentsChange({ contrast: v })} />
                </Field>

                <Field label={tx("Saturation — {0}%", adjustments.saturation)}>
                    <Slider value={[adjustments.saturation]} min={0} max={200} step={1} onValueChange={([v]) => onAdjustmentsChange({ saturation: v })} />
                </Field>

                <Field label={tx("Blur — {0}px", adjustments.blur)}>
                    <Slider value={[adjustments.blur]} min={0} max={20} step={0.5} onValueChange={([v]) => onAdjustmentsChange({ blur: v })} />
                </Field>

                <div className="space-y-3 pt-1">
                    <RowField label={tx("Grayscale")}>
                        <Switch checked={adjustments.grayscale} onCheckedChange={(v) => onAdjustmentsChange({ grayscale: v })} />
                    </RowField>
                    <RowField label={tx("Sepia")}>
                        <Switch checked={adjustments.sepia} onCheckedChange={(v) => onAdjustmentsChange({ sepia: v })} />
                    </RowField>
                    <RowField label={tx("Invert")}>
                        <Switch checked={adjustments.invert} onCheckedChange={(v) => onAdjustmentsChange({ invert: v })} />
                    </RowField>
                </div>

                <Button variant="ghost" size="sm" className="h-7 w-full text-[11px]" onClick={onResetAdjustments}>
                    {tx("Reset adjustments")}
                </Button>

                <div className="space-y-3 border-t pt-4">
                    <div className="grid grid-cols-2 gap-3">
                        <Field label={tx("Format")}>
                            <Select value={exportFormat} onValueChange={(v) => onExportFormatChange(v as ExportFormat)}>
                                <SelectTrigger size="sm" className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="png">{tx("PNG")}</SelectItem>
                                    <SelectItem value="jpeg">{tx("JPEG")}</SelectItem>
                                </SelectContent>
                            </Select>
                        </Field>
                        {exportFormat === "jpeg" && (
                            <Field label={tx("Quality — {0}%", Math.round(exportQuality * 100))}>
                                <Slider value={[exportQuality * 100]} min={10} max={100} step={1} onValueChange={([v]) => onExportQualityChange(v / 100)} />
                            </Field>
                        )}
                    </div>
                    <Button size="sm" className="h-8 w-full gap-1.5 text-xs font-semibold" onClick={onExport}>
                        <Download className="size-3.5" />{" "}{tx("Download image")}
                    </Button>
                </div>
            </div>
        </div>
    );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Code2, Copy, Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { downloadBytes } from "@/components/offline/download";
import { ToolFrame } from "@/components/tools/_frame";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
    CODE_BACKGROUNDS,
    CODE_EXPORT_FORMATS,
    CODE_EXPORT_SCALES,
    CODE_FONT_FAMILIES,
    CODE_LANGUAGES,
    CODE_THEMES,
    CODE_WIDTH_MODES,
    CODE_WINDOW_STYLES,
    DEFAULT_CODE_SAMPLE,
    DEFAULT_CODE_TO_IMAGE_OPTIONS,
    MAX_BORDER_RADIUS,
    MAX_CODE_LENGTH,
    MAX_FILENAME_LENGTH,
    MAX_FONT_SIZE,
    MAX_PADDING,
    MAX_START_LINE,
    MIN_BORDER_RADIUS,
    MIN_FONT_SIZE,
    MIN_PADDING,
    MIN_START_LINE,
    buildCodeImageFilename,
    computeCodeImageLayout,
    getCodeBackground,
    getCodeFont,
    getCodeTheme,
    parseHighlightLines,
    resolveCodeLanguage,
    validateCodeInput,
    validateCodeToImageOptions,
    type CodeExportFormat,
    type CodeExportScale,
    type CodeTheme,
    type CodeToImageOptions,
    type CodeTokenRun,
    type CodeWidthMode,
    type CodeWindowStyle,
} from "@/lib/code-to-image";
import { exportRasterCodeImage, measureCanvasCharWidth, renderCodeToCanvas } from "@/lib/code-to-image-canvas";

type PrismModule = typeof import("@/lib/code-to-image-prism");

const FORMAT_LABELS: Record<CodeExportFormat, string> = {
    png: "PNG (lossless)",
    svg: "SVG (vector)",
    webp: "WebP (compact)",
    jpeg: "JPEG (opaque)",
};

const WINDOW_STYLE_LABELS: Record<CodeWindowStyle, string> = {
    mac: "macOS dots + title",
    minimal: "Minimal header",
    none: "Frameless",
};

const WIDTH_MODE_LABELS: Record<CodeWidthMode, string> = {
    auto: "Auto fit",
    "640": "640 px",
    "800": "800 px",
    "1024": "1024 px",
};

const MAX_UPLOAD_BYTES = 256 * 1024;

export function CodeToImagePage() {
    const [code, setCode] = useState(DEFAULT_CODE_SAMPLE);
    const [options, setOptions] = useState<CodeToImageOptions>(DEFAULT_CODE_TO_IMAGE_OPTIONS);
    const [prismModule, setPrismModule] = useState<PrismModule | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);
    const [copiedKind, setCopiedKind] = useState<"image" | "svg" | null>(null);

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const copyTimerRef = useRef<number | null>(null);

    useEffect(() => {
        let active = true;
        void import("@/lib/code-to-image-prism")
            .then((mod) => {
                if (active) setPrismModule(mod);
            })
            .catch(() => {
                if (active) {
                    setError("Syntax highlighter failed to load cleanly; falling back to monochrome rendering.");
                }
            });
        return () => {
            active = false;
            if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        };
    }, []);

    const updateOption = useCallback(<K extends keyof CodeToImageOptions>(key: K, value: CodeToImageOptions[K]) => {
        setOptions((prev) => ({ ...prev, [key]: value }));
        setError(null);
        setStatus(null);
        setCopiedKind(null);
    }, []);

    const validationState = useMemo(() => {
        try {
            const normalizedCode = validateCodeInput(code);
            const validOptions = validateCodeToImageOptions(options);
            const resolvedLanguage = resolveCodeLanguage(validOptions.languageId, normalizedCode);
            const theme = getCodeTheme(validOptions.themeId);
            return { ok: true as const, normalizedCode, validOptions, resolvedLanguage, theme };
        } catch (caught) {
            return {
                ok: false as const,
                message: caught instanceof Error ? caught.message : "Invalid code or render settings.",
            };
        }
    }, [code, options]);

    const tokenizedLines: CodeTokenRun[][] | undefined = useMemo(() => {
        if (!validationState.ok || !prismModule) return undefined;
        try {
            return prismModule.tokenizeCodeWithPrism(
                validationState.normalizedCode,
                validationState.resolvedLanguage,
                validationState.theme as CodeTheme,
            );
        } catch {
            return undefined;
        }
    }, [prismModule, validationState]);

    const previewDimensions = useMemo(() => {
        if (!validationState.ok) return null;
        const measured = measureCanvasCharWidth(
            getCodeFont(validationState.validOptions.fontFamilyId).family,
            validationState.validOptions.fontSize,
        );
        const layout = computeCodeImageLayout(
            validationState.normalizedCode,
            validationState.validOptions,
            tokenizedLines,
            measured,
        );
        return {
            width: layout.width,
            height: layout.height,
            lines: layout.lines.length,
            language: layout.resolvedLanguage,
        };
    }, [tokenizedLines, validationState]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !validationState.ok) return;
        renderCodeToCanvas(
            canvas,
            validationState.normalizedCode,
            validationState.validOptions,
            tokenizedLines,
            { pixelScale: 1 },
        );
    }, [tokenizedLines, validationState]);

    const triggerCopyFeedback = (kind: "image" | "svg") => {
        setCopiedKind(kind);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedKind(null), 2000);
    };

    const handleDownload = async () => {
        if (!validationState.ok) {
            setError(validationState.message);
            return;
        }
        setError(null);
        setBusy(true);
        try {
            const { normalizedCode, validOptions } = validationState;
            if (validOptions.format === "svg") {
                const mod = prismModule ?? (await import("@/lib/code-to-image-prism"));
                const { svg, width, height } = mod.renderSyntaxHighlightedSvg(normalizedCode, validOptions);
                const bytes = new TextEncoder().encode(svg);
                const filename = buildCodeImageFilename(validOptions.fileName, "svg");
                downloadBytes(bytes, filename, "image/svg+xml;charset=utf-8");
                setStatus(`Downloaded ${filename} (${width} × ${height} px SVG, ${(bytes.byteLength / 1024).toFixed(1)} KB).`);
            } else {
                const exported = await exportRasterCodeImage(
                    normalizedCode,
                    validOptions,
                    tokenizedLines,
                    validOptions.scale,
                );
                downloadBytes(exported.bytes, exported.fileName, exported.mime);
                const kb = (exported.bytes.byteLength / 1024).toFixed(1);
                setStatus(
                    `Downloaded ${exported.fileName} (${exported.width} × ${exported.height} px @${validOptions.scale}x, ${kb} KB).`,
                );
            }
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : "Could not export the code image.");
        } finally {
            setBusy(false);
        }
    };

    const handleCopyPng = async () => {
        if (!validationState.ok) {
            setError(validationState.message);
            return;
        }
        if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
            setError("Clipboard image copy is not supported in this browser. Use Download instead.");
            return;
        }
        setError(null);
        setBusy(true);
        try {
            const exported = await exportRasterCodeImage(
                validationState.normalizedCode,
                { ...validationState.validOptions, format: "png" },
                tokenizedLines,
                validationState.validOptions.scale,
            );
            const blob = new Blob([exported.bytes.slice().buffer], { type: "image/png" });
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            triggerCopyFeedback("image");
            setStatus(`Copied ${exported.width} × ${exported.height} px PNG to clipboard.`);
        } catch {
            setError("Clipboard image copy was blocked by this browser. Use Download instead.");
        } finally {
            setBusy(false);
        }
    };

    const handleCopySvg = async () => {
        if (!validationState.ok) {
            setError(validationState.message);
            return;
        }
        setError(null);
        setBusy(true);
        try {
            const mod = prismModule ?? (await import("@/lib/code-to-image-prism"));
            const { svg } = mod.renderSyntaxHighlightedSvg(
                validationState.normalizedCode,
                validationState.validOptions,
            );
            await navigator.clipboard.writeText(svg);
            triggerCopyFeedback("svg");
            setStatus("Copied standalone SVG markup to clipboard.");
        } catch {
            setError("Clipboard access was blocked by this browser. Download SVG instead.");
        } finally {
            setBusy(false);
        }
    };

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;
        setError(null);
        if (file.size === 0) {
            setError(`Could not read "${file.name}": file is empty.`);
            return;
        }
        if (file.size > MAX_UPLOAD_BYTES) {
            setError(`"${file.name}" is too large (${Math.round(file.size / 1024)} KB). Choose a source file under 256 KB.`);
            return;
        }
        try {
            const text = await file.text();
            const normalized = validateCodeInput(text);
            setCode(normalized);
            updateOption("fileName", file.name.slice(0, MAX_FILENAME_LENGTH));
            updateOption("languageId", "auto");
            setStatus(`Loaded ${file.name} locally.`);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : `Could not read "${file.name}".`);
        }
    };

    const handleClear = () => {
        setCode("");
        setError(null);
        setStatus("Cleared code editor.");
        setCopiedKind(null);
    };

    const handleReset = () => {
        setCode(DEFAULT_CODE_SAMPLE);
        setOptions(DEFAULT_CODE_TO_IMAGE_OPTIONS);
        setError(null);
        setStatus("Reset snippet and styling options.");
        setCopiedKind(null);
    };

    const activeBg = getCodeBackground(options.backgroundId);
    const activeTheme = getCodeTheme(options.themeId);
    const highlightError = (() => {
        try {
            parseHighlightLines(options.highlightLines, 1);
            return null;
        } catch (caught) {
            return caught instanceof Error ? caught.message : "Invalid highlight line specification.";
        }
    })();

    const displayedError = error ?? (!validationState.ok && code.trim().length > 0 ? validationState.message : highlightError);
    const exportButtonLabel = `Download ${options.format.toUpperCase()}`;

    return (
        <ToolFrame
            name="Code To Image"
            description="Create clean, syntax-highlighted images of your source code in your browser. Files stay on this device."
        >
            <div className="space-y-6">
                {/* Preview surface */}
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-medium">
                            <Code2 className="size-4 text-muted-foreground" aria-hidden="true" />
                            <span>Live preview</span>
                            {previewDimensions ? (
                                <span className="text-xs font-normal text-muted-foreground">
                                    ({previewDimensions.width} × {previewDimensions.height} px · {previewDimensions.language})
                                </span>
                            ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleCopyPng}
                                disabled={busy}
                            >
                                {copiedKind === "image" ? <Check className="mr-1.5 size-3.5" /> : <Copy className="mr-1.5 size-3.5" />}
                                Copy PNG
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleCopySvg}
                                disabled={busy}
                            >
                                {copiedKind === "svg" ? <Check className="mr-1.5 size-3.5" /> : <Copy className="mr-1.5 size-3.5" />}
                                Copy SVG
                            </Button>
                            <Button type="button" size="sm" onClick={handleDownload} disabled={busy}>
                                <Download className="mr-1.5 size-3.5" />
                                {exportButtonLabel}
                            </Button>
                        </div>
                    </div>

                    <div
                        className="relative flex min-h-48 w-full items-center justify-center overflow-auto rounded-lg border p-3"
                        style={{
                            background:
                                activeBg.id === "transparent"
                                    ? "repeating-conic-gradient(rgba(148,163,184,0.22) 0% 25%, transparent 0% 50%) 50% / 16px 16px"
                                    : activeTheme.isDark
                                      ? "rgba(15, 23, 42, 0.25)"
                                      : "rgba(148, 163, 184, 0.12)",
                        }}
                    >
                        {validationState.ok ? (
                            <canvas
                                ref={canvasRef}
                                aria-label="Rendered code image preview"
                                className="max-w-full rounded shadow-sm"
                                style={{ height: "auto" }}
                            />
                        ) : (
                            <div className="py-10 text-center text-sm text-muted-foreground">
                                {code.trim().length === 0
                                    ? "Enter or paste source code below to render a live preview."
                                    : "Fix the input or options below to update the preview."}
                            </div>
                        )}
                    </div>
                </div>

                {displayedError ? (
                    <p
                        role="alert"
                        className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                        {displayedError}
                    </p>
                ) : null}

                {status ? (
                    <p aria-live="polite" className="text-xs text-muted-foreground">
                        {status}
                    </p>
                ) : null}

                {/* Source code input */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label htmlFor="code-to-image-input">Source code</Label>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".js,.jsx,.ts,.tsx,.py,.rs,.go,.java,.c,.cpp,.cs,.rb,.php,.swift,.kt,.sql,.json,.yaml,.yml,.sh,.html,.css,.md,.txt,text/*"
                                className="hidden"
                                onChange={handleFileUpload}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload className="mr-1.5 size-3.5" />
                                Load file
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
                                <RotateCcw className="mr-1.5 size-3.5" />
                                Reset
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={handleClear}>
                                <Trash2 className="mr-1.5 size-3.5" />
                                Clear
                            </Button>
                        </div>
                    </div>
                    <Textarea
                        id="code-to-image-input"
                        value={code}
                        onChange={(event) => {
                            setCode(event.target.value);
                            setError(null);
                            setStatus(null);
                            setCopiedKind(null);
                        }}
                        rows={8}
                        maxLength={MAX_CODE_LENGTH}
                        spellCheck={false}
                        placeholder="Paste your code here..."
                        className="font-mono text-sm leading-relaxed"
                    />
                </div>

                {/* Background swatches */}
                <div className="space-y-2">
                    <Label>Canvas backdrop</Label>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Canvas backdrop presets">
                        {CODE_BACKGROUNDS.map((bg) => {
                            const selected = options.backgroundId === bg.id;
                            return (
                                <button
                                    key={bg.id}
                                    type="button"
                                    aria-label={`Backdrop ${bg.name}`}
                                    aria-pressed={selected}
                                    onClick={() => updateOption("backgroundId", bg.id)}
                                    className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                                        selected
                                            ? "border-primary ring-2 ring-primary/30"
                                            : "border-border hover:border-foreground/40"
                                    }`}
                                >
                                    <span
                                        className="size-4 rounded-sm border border-black/15"
                                        style={{ background: bg.swatch }}
                                        aria-hidden="true"
                                    />
                                    <span>{bg.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Controls grid */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-language">Language</Label>
                        <Select
                            value={options.languageId}
                            onValueChange={(value) => updateOption("languageId", value)}
                        >
                            <SelectTrigger id="code-to-image-language" aria-label="Language" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_LANGUAGES.map((lang) => (
                                    <SelectItem key={lang.id} value={lang.id}>
                                        {lang.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-theme">Syntax theme</Label>
                        <Select
                            value={options.themeId}
                            onValueChange={(value) => updateOption("themeId", value)}
                        >
                            <SelectTrigger id="code-to-image-theme" aria-label="Syntax theme" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_THEMES.map((theme) => (
                                    <SelectItem key={theme.id} value={theme.id}>
                                        {theme.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-window">Window style</Label>
                        <Select
                            value={options.windowStyle}
                            onValueChange={(value) => updateOption("windowStyle", value as CodeWindowStyle)}
                        >
                            <SelectTrigger id="code-to-image-window" aria-label="Window style" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_WINDOW_STYLES.map((style) => (
                                    <SelectItem key={style} value={style}>
                                        {WINDOW_STYLE_LABELS[style]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-filename">Window title</Label>
                        <Input
                            id="code-to-image-filename"
                            value={options.fileName}
                            maxLength={MAX_FILENAME_LENGTH}
                            placeholder="e.g. snippet.ts"
                            onChange={(event) => updateOption("fileName", event.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-font">Font family</Label>
                        <Select
                            value={options.fontFamilyId}
                            onValueChange={(value) => updateOption("fontFamilyId", value)}
                        >
                            <SelectTrigger id="code-to-image-font" aria-label="Font family" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_FONT_FAMILIES.map((font) => (
                                    <SelectItem key={font.id} value={font.id}>
                                        {font.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-width">Width mode</Label>
                        <Select
                            value={options.widthMode}
                            onValueChange={(value) => updateOption("widthMode", value as CodeWidthMode)}
                        >
                            <SelectTrigger id="code-to-image-width" aria-label="Width mode" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_WIDTH_MODES.map((mode) => (
                                    <SelectItem key={mode} value={mode}>
                                        {WIDTH_MODE_LABELS[mode]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-highlight-lines">Highlight lines</Label>
                        <Input
                            id="code-to-image-highlight-lines"
                            value={options.highlightLines}
                            placeholder="e.g. 2, 5-7"
                            onChange={(event) => updateOption("highlightLines", event.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-start-line">Start line</Label>
                        <Input
                            id="code-to-image-start-line"
                            type="number"
                            min={MIN_START_LINE}
                            max={MAX_START_LINE}
                            value={options.startLine}
                            onChange={(event) => {
                                const parsed = Number(event.target.value);
                                updateOption("startLine", Number.isFinite(parsed) ? parsed : 1);
                            }}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="code-to-image-watermark">Footer watermark</Label>
                        <Input
                            id="code-to-image-watermark"
                            value={options.watermark}
                            maxLength={MAX_FILENAME_LENGTH}
                            placeholder="Optional signature"
                            onChange={(event) => updateOption("watermark", event.target.value)}
                        />
                    </div>
                </div>

                {/* Sliders */}
                <div className="grid gap-5 sm:grid-cols-3">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <Label htmlFor="code-to-image-font-size">Font size</Label>
                            <span className="text-muted-foreground">{options.fontSize} px</span>
                        </div>
                        <Slider
                            id="code-to-image-font-size"
                            aria-label="Font size"
                            min={MIN_FONT_SIZE}
                            max={MAX_FONT_SIZE}
                            step={1}
                            value={[options.fontSize]}
                            onValueChange={([value]) => updateOption("fontSize", value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <Label htmlFor="code-to-image-padding">Padding</Label>
                            <span className="text-muted-foreground">{options.padding} px</span>
                        </div>
                        <Slider
                            id="code-to-image-padding"
                            aria-label="Padding"
                            min={MIN_PADDING}
                            max={MAX_PADDING}
                            step={4}
                            value={[options.padding]}
                            onValueChange={([value]) => updateOption("padding", value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <Label htmlFor="code-to-image-radius">Border radius</Label>
                            <span className="text-muted-foreground">{options.borderRadius} px</span>
                        </div>
                        <Slider
                            id="code-to-image-radius"
                            aria-label="Border radius"
                            min={MIN_BORDER_RADIUS}
                            max={MAX_BORDER_RADIUS}
                            step={2}
                            value={[options.borderRadius]}
                            onValueChange={([value]) => updateOption("borderRadius", value)}
                        />
                    </div>
                </div>

                {/* Toggles + export format & scale */}
                <div className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                            id="code-to-image-line-numbers"
                            checked={options.showLineNumbers}
                            onCheckedChange={(checked) => updateOption("showLineNumbers", checked === true)}
                        />
                        <span>Show line numbers</span>
                    </label>

                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <Checkbox
                            id="code-to-image-shadow"
                            checked={options.dropShadow}
                            onCheckedChange={(checked) => updateOption("dropShadow", checked === true)}
                        />
                        <span>Drop shadow</span>
                    </label>

                    <div className="space-y-1.5">
                        <Label htmlFor="code-to-image-format">Export format</Label>
                        <Select
                            value={options.format}
                            onValueChange={(value) => updateOption("format", value as CodeExportFormat)}
                        >
                            <SelectTrigger id="code-to-image-format" aria-label="Export format" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_EXPORT_FORMATS.map((fmt) => (
                                    <SelectItem key={fmt} value={fmt}>
                                        {FORMAT_LABELS[fmt]}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="code-to-image-scale">Export scale</Label>
                        <Select
                            value={String(options.scale)}
                            disabled={options.format === "svg"}
                            onValueChange={(value) => updateOption("scale", Number(value) as CodeExportScale)}
                        >
                            <SelectTrigger id="code-to-image-scale" aria-label="Export scale" className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CODE_EXPORT_SCALES.map((scale) => (
                                    <SelectItem key={scale} value={String(scale)}>
                                        {scale}x ({scale === 1 ? "Standard" : scale === 2 ? "Retina" : "Ultra crisp"})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
        </ToolFrame>
    );
}

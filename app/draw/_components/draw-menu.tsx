"use client";

import { FolderOpen, Grid3x3, EllipsisVertical, ImageDown, Keyboard, Save, Trash2, ClipboardCopy, FileCode2, Maximize, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DrawEditor } from "@/lib/draw/editor";
import { PANEL } from "@/components/tool-kit/canvas-button";
import { useDrawState } from "./use-draw-state";
import { useText } from "@/components/layout/page-text";

export interface DrawActions {
    open: () => void;
    save: () => void;
    png: () => void;
    clearPng: () => void;
    svg: () => void;
    copyPng: () => void;
    clear: () => void;
    help: () => void;
}

export function DrawMenu({ editor, actions }: { editor: DrawEditor; actions: DrawActions }) {
    const tx = useText();
    const { elements, grid } = useDrawState(editor);
    const empty = !elements.length;
    const item = (Icon: LucideIcon, label: string, onSelect: () => void, shortcut?: string, disabled = false) => (
        <DropdownMenuItem onSelect={onSelect} disabled={disabled}>
            <Icon className="size-4" /> {tx(label)}
            {shortcut ? <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut> : null}
        </DropdownMenuItem>
    );
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type="button" variant="ghost" size="icon" aria-label={tx("Menu")} className={`${PANEL} size-10.5 shrink-0`}>
                    <EllipsisVertical className="size-4.5" />
                </Button>
            </DropdownMenuTrigger>
            {/* Focus goes back to the page, so shortcuts keep working. */}
            <DropdownMenuContent align="start" className="w-64" onCloseAutoFocus={(e) => e.preventDefault()}>
                {item(FolderOpen, "Open drawing…", actions.open, "Ctrl O")}
                {item(Save, "Save drawing file", actions.save, "Ctrl S", empty)}
                <DropdownMenuSeparator />
                {item(ImageDown, "Download PNG", actions.png, "Ctrl Shift E", empty)}
                {item(ImageDown, "Download PNG, no background", actions.clearPng, undefined, empty)}
                {item(FileCode2, "Download SVG", actions.svg, undefined, empty)}
                {item(ClipboardCopy, "Copy as picture", actions.copyPng, undefined, empty)}
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem checked={grid} onCheckedChange={editor.toggleGrid}>
                    <Grid3x3 className="size-4" />{" "}{tx("Snap to grid")}
                </DropdownMenuCheckboxItem>
                {item(Maximize, "Show everything", () => editor.fit(), "Shift 1", empty)}
                {item(Keyboard, "Keyboard shortcuts", actions.help, "?")}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={actions.clear} disabled={empty}>
                    <Trash2 className="size-4" />{" "}{tx("Clear the canvas")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

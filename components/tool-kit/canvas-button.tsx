import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useText } from "@/components/layout/page-text";

interface CanvasButtonProps extends ComponentProps<typeof Button> {
    label: string;
    shortcut?: string;
    active?: boolean;
    side?: "top" | "bottom" | "right" | "left";
    children: ReactNode;
}

/** An icon button with a name for screen readers and a tooltip showing its shortcut. */
export function CanvasButton({ label, shortcut, active, side = "bottom", className, children, ...props }: CanvasButtonProps) {
    const tx = useText();
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={tx(label)}
                    aria-pressed={active}
                    className={cn("size-9 shrink-0 rounded-lg", active && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground dark:hover:bg-primary/90", className)}
                    {...props}
                >
                    {children}
                </Button>
            </TooltipTrigger>
            <TooltipContent side={side} sideOffset={6}>
                {tx(label)}
                {shortcut ? <kbd className="ml-2 font-mono opacity-70">{shortcut}</kbd> : null}
            </TooltipContent>
        </Tooltip>
    );
}

/** The floating surface behind the toolbar and panels. */
export const PANEL = "rounded-xl border bg-card/95 shadow-md backdrop-blur";

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Maximize, Minimize } from "lucide-react";
import { useI18n } from "@/components/layout/locale-provider";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { exitFullScreen, useFullScreen } from "@/hooks/use-full-screen";

export function FullScreenToggle() {
    const { t } = useI18n();
    const { on, toggle } = useFullScreen();
    const pathname = usePathname();
    const label = on ? t("nav.exitFullScreen") : t("nav.fullScreen");

    // Opening another page brings the site's navigation back.
    useEffect(() => exitFullScreen, [pathname]);

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={label} aria-pressed={on} onClick={toggle}>
                    {on ? <Minimize className="size-[18px]" /> : <Maximize className="size-[18px]" />}
                </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{label}</TooltipContent>
        </Tooltip>
    );
}

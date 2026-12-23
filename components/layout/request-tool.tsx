"use client";

import { useState } from "react";
import { ExternalLink, Lightbulb } from "lucide-react";
import { useI18n } from "@/components/layout/locale-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { toolRequestUrl } from "@/lib/constants/github";

/** A floating button that opens a short form. It never opens by itself, and GitHub shows the issue before it is posted. */
export function RequestTool() {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [details, setDetails] = useState("");

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button type="button" aria-label={t("home.requestTool")} className="fixed bottom-4 right-4 z-30 h-11 rounded-full px-3.5 shadow-lg sm:bottom-6 sm:right-6 sm:px-4">
                    <Lightbulb className="size-4" aria-hidden />
                    <span className="hidden sm:inline">{t("home.requestTool")}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent side="top" align="end" sideOffset={10} aria-label={t("home.requestTool")} className="w-[min(22rem,calc(100vw-2rem))]">
                <form
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        window.open(toolRequestUrl(name, details), "_blank", "noopener,noreferrer");
                        setOpen(false);
                        setName("");
                        setDetails("");
                    }}
                >
                    <div>
                        <h2 className="font-semibold">{t("home.requestTool")}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">{t("home.requestHint")}</p>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="request-name">{t("home.requestName")}</Label>
                        <Input id="request-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="request-details">{t("home.requestDetails")}</Label>
                        <Textarea id="request-details" rows={3} maxLength={1500} value={details} onChange={(e) => setDetails(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full">
                        {t("home.requestSend")} <ExternalLink className="size-4" aria-hidden />
                    </Button>
                </form>
            </PopoverContent>
        </Popover>
    );
}

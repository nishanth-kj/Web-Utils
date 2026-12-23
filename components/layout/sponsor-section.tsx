"use client";

import { Heart } from "lucide-react";
import { useI18n } from "@/components/layout/locale-provider";
import { Button } from "@/components/ui/button";
import { GITHUB_SPONSORS_URL } from "@/lib/constants/github";
import { cn } from "@/lib/utils";

/** Asks for support: `pill` is one small link, `banner` explains what the money is for. */
export function SponsorSection({ variant = "banner", className }: { variant?: "banner" | "pill"; className?: string }) {
    const { t } = useI18n();
    if (variant === "pill") {
        return (
            <a
                href={GITHUB_SPONSORS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent", className)}
            >
                <Heart className="size-3.5 fill-rose-500 text-rose-500" aria-hidden />
                {t("home.sponsorCta")}
            </a>
        );
    }
    return (
        <section aria-labelledby="sponsor-title" className={cn("flex flex-col gap-5 rounded-2xl border bg-muted/40 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8", className)}>
            <div className="max-w-xl">
                <h2 id="sponsor-title" className="text-xl font-semibold tracking-tight text-foreground">{t("home.sponsorTitle")}</h2>
                <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">{t("home.sponsorText")}</p>
            </div>
            <Button asChild size="lg" className="shrink-0">
                <a href={GITHUB_SPONSORS_URL} target="_blank" rel="noopener noreferrer">
                    <Heart className="size-4" aria-hidden /> {t("home.sponsorCta")}
                </a>
            </Button>
        </section>
    );
}

"use client";

import { reopenConsentBanner } from "@/lib/ads/consent";
import { useI18n } from "@/components/layout/locale-provider";

export function CookieSettingsButton({ className }: { className?: string }) {
    const { t } = useI18n();
    return (
        <button type="button" onClick={reopenConsentBanner} className={className}>
            {t("footer.cookies")}
        </button>
    );
}

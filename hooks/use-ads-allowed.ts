"use client";

import { usePathname } from "next/navigation";
import { isAdsInventoryPath } from "@/lib/catalog";

/** Whether the current page may show ads, from any network. */
export function useAdsAllowed(): boolean {
    return isAdsInventoryPath(usePathname());
}

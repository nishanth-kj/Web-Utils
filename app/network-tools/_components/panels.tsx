"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "subnet-calculator": dynamic(() => import("./subnet-calculator").then((m) => m.SubnetCalculatorPage), { loading }),
    "subnet-splitter": dynamic(() => import("./subnet-splitter").then((m) => m.SubnetSplitterPage), { loading }),
    "ip-range-to-cidr": dynamic(() => import("./ip-range-to-cidr").then((m) => m.IpRangeToCidrPage), { loading }),
    "ip-address-converter": dynamic(() => import("./ip-address-converter").then((m) => m.IpAddressConverterPage), { loading }),
    "ipv6-calculator": dynamic(() => import("./ipv6-calculator").then((m) => m.Ipv6CalculatorPage), { loading }),
    "random-ip-mac-generator": dynamic(() => import("./random-ip-mac-generator").then((m) => m.RandomIpMacGeneratorPage), { loading }),
    "http-status-codes": dynamic(() => import("./http-status-codes").then((m) => m.HttpStatusCodesPage), { loading }),
    "http-headers-reference": dynamic(() => import("./http-headers-reference").then((m) => m.HttpHeadersReferencePage), { loading }),
    "common-ports-reference": dynamic(() => import("./common-ports-reference").then((m) => m.CommonPortsReferencePage), { loading }),
    "user-agent-parser": dynamic(() => import("./user-agent-parser").then((m) => m.UserAgentParserPage), { loading }),
    "browser-info": dynamic(() => import("./browser-info").then((m) => m.BrowserInfoPage), { loading }),
};

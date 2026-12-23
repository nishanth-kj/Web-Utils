"use client";

import { curlCommand } from "@/lib/dev-helpers";
import { RequestGenerator } from "./request-form";

export function CurlGeneratorPage() {
    return <RequestGenerator name="Curl Generator" description="Build a curl command from a method, URL, headers and body." generate={curlCommand} filename="request.sh" />;
}

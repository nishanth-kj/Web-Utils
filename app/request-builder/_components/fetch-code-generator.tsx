"use client";

import { fetchSnippet } from "@/lib/dev-helpers";
import { RequestGenerator } from "./request-form";

export function FetchCodeGeneratorPage() {
    return <RequestGenerator name="Fetch Code Generator" description="Build a JavaScript fetch() request from a URL, method, headers and body." generate={fetchSnippet} filename="request.js" />;
}

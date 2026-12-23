"use client";

import { axiosSnippet } from "@/lib/dev-helpers";
import { RequestGenerator } from "./request-form";

export function AxiosCodeGeneratorPage() {
    return <RequestGenerator name="Axios Code Generator" description="Generate JavaScript axios request code from a method, URL, headers and body." generate={axiosSnippet} filename="request.mjs" />;
}

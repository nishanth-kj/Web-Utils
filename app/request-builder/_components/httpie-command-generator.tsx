"use client";

import { httpieCommand } from "@/lib/dev-helpers";
import { RequestGenerator } from "./request-form";

export function HttpieCommandGeneratorPage() {
    return <RequestGenerator name="HTTPie Command Generator" description="Build an HTTPie command from a method, URL, headers and body." generate={httpieCommand} filename="request.sh" />;
}

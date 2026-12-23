"use client";

import { useId } from "react";
import { ToolFrame } from "@/components/tool-kit/frame";
import { OptionSelect } from "@/components/tool-kit/option-select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { curlToCode } from "@/lib/code-tools";
import { GeneratedCode, useRequestFields } from "./request-form";

const TARGETS = [
    { value: "fetch", label: "JavaScript fetch" },
    { value: "axios", label: "JavaScript axios" },
    { value: "python", label: "Python requests" },
    { value: "go", label: "Go net/http" },
    { value: "php", label: "PHP cURL" },
];

const FILENAMES: Record<string, string> = { fetch: "request.mjs", axios: "request.mjs", python: "request.py", go: "main.go", php: "request.php" };

export function CurlConverterPage() {
    const id = useId();
    const { fields, setField } = useRequestFields();
    return (
        <ToolFrame name="Curl Converter" description="Convert cURL commands to fetch, axios, Python requests, Go or PHP.">
            <div className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor={`${id}-curl`}>cURL command</Label>
                    <Textarea
                        id={`${id}-curl`}
                        rows={6}
                        spellCheck={false}
                        className="font-mono text-sm"
                        placeholder="curl https://api.example.com/items"
                        value={fields.curl}
                        onChange={(event) => setField("curl", event.target.value)}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${id}-target`}>Language</Label>
                    <OptionSelect id={`${id}-target`} value={fields.target} onValueChange={(value) => setField("target", value)} options={TARGETS} />
                </div>
                <GeneratedCode build={() => curlToCode(fields)} filename={FILENAMES[fields.target]} />
            </div>
        </ToolFrame>
    );
}

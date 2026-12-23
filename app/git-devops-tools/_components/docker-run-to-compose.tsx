"use client";

import { LiveTextTool, type LiveTextOption, type LiveTextResult } from "@/components/tool-kit/live-text-tool";
import { dockerRunToCompose } from "@/lib/dev-helpers";

const OPTIONS: LiveTextOption[] = [];

function compute(text: string): LiveTextResult {
    return { kind: "text", text: dockerRunToCompose(text) };
}

export function DockerRunToComposePage() {
    return (
        <LiveTextTool
            name="Docker Run To Compose"
            description="Convert a docker run command to a docker-compose.yml service."
            options={OPTIONS}
            compute={compute}
            placeholder="docker run -d --name web -p 8080:80 nginx:1.27"
            filename="docker-run-to-compose.txt"
        />
    );
}

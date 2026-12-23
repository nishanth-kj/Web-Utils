import { useState } from "react";
import { useSuite } from "@/components/tool-kit/suite-context";

/** Input text that follows the user from one tool in the suite to the next. `sample` shows until they enter their own. */
export function useSharedCode(sample = ""): [string, (next: string) => void] {
    const suite = useSuite();
    const [code, setCode] = useState(() => suite?.readText() || sample);
    const update = (next: string) => {
        suite?.writeText(next);
        setCode(next);
    };
    return [code, update];
}

"use client";

import { useEffect, useRef } from "react";

const STEP_MS = 35;

/** Types its text once. The full text is always in the page, so layout, search engines and screen readers don't wait. */
export function TypedHeading({ text, className }: { text: string; className?: string }) {
    const ref = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const letters = [...(ref.current?.querySelectorAll<HTMLElement>("[data-letter]") ?? [])];
        const caret = ref.current?.querySelector<HTMLElement>("[data-caret]");
        if (!caret || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const animations = letters.map((letter, i) =>
            letter.animate([{ opacity: 0 }, { opacity: 0, offset: 0.999 }, { opacity: 1 }], { duration: (i + 1) * STEP_MS, fill: "backwards" }),
        );
        animations.push(caret.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: 1000, iterations: 6 }));
        return () => animations.forEach((animation) => animation.cancel());
    }, [text]);

    return (
        <h1 className={className} aria-label={text}>
            <span ref={ref} aria-hidden>
                {text.split(/(\s+)/).map((word, i) => {
                    // Joined scripts would break apart letter by letter, so those appear word by word.
                    const parts = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{P}]+$/u.test(word) ? [...word] : [word];
                    return /^\s+$/.test(word) ? " " : <span key={i} className="inline-block">{parts.map((part, j) => <span key={j} data-letter="">{part}</span>)}</span>;
                })}
                <span data-caret="" className="ml-1 inline-block h-[0.8em] w-[0.06em] translate-y-[0.08em] rounded-full bg-current opacity-0" />
            </span>
        </h1>
    );
}

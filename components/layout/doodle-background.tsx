/** Small hand-drawn line drawings, each about 40 units wide: [x, y, turn, paths]. */
const DOODLES: [number, number, number, string][] = [
    // Pencil
    [14, 18, -12, "M4 34 8 24 30 3q4-1 6 3l1 2L15 30 4 34ZM8 24q5 1 7 6M27 6q5 1 7 6"],
    // Page with lines
    [92, 10, 8, "M5 3q11-1 19 0l9 9q1 14 0 26-14 1-28 0Q4 20 5 3ZM24 3q-1 5 0 9 5 1 9 0M11 19q8-1 16 0M11 26q8 1 16 0M11 32q5-1 9 0"],
    // Code brackets
    [168, 22, -6, "M12 4Q5 12 2 18q4 7 11 13M30 4q8 7 11 14-4 7-10 13M25 2q-4 15-8 32"],
    // Heart
    [250, 14, 10, "M18 32Q2 21 3 11 5 2 12 3q5 1 7 7 2-7 8-7 7 1 7 9-1 9-16 20Z"],
    // Picture
    [318, 16, -8, "M3 4q18-2 36 0 1 14 0 27-18 2-36 0-1-14 0-27ZM4 26q6-8 11-11 6 4 10 10 4-5 7-6 4 3 7 8M29 8q4 0 4 4t-4 4-4-4 4-4"],
    // Star
    [402, 18, 14, "M19 2q3 7 5 12 7 0 13 1-5 5-10 9 2 7 3 13-6-3-11-7-6 4-12 7 2-7 4-13-5-4-9-9 6-1 13-1 1-6 4-12Z"],
    // Lock
    [40, 92, 6, "M4 17q14-2 28 0 1 9 0 19-14 1-28 0-1-10 0-19ZM9 17Q8 3 18 3t9 14M18 24q3 0 2 3l1 4h-5l1-4q-2-3 1-3"],
    // Chat bubble
    [118, 84, -7, "M5 4q16-3 33 0 2 11 0 21-10 2-19 1-6 6-11 8 2-5 1-9H5Q2 14 5 4ZM13 14v1M21 14v1M29 14v1"],
    // Magnifier
    [206, 88, 0, "M15 3q12 0 12 12T15 27 3 15 15 3ZM24 24q7 6 12 12M9 12q2-4 6-4"],
    // Calculator
    [284, 82, 9, "M4 4q13-2 26 0 1 17 0 34-13 1-26 0Q3 21 4 4ZM9 9q8-1 16 0v6q-8 1-16 0ZM10 22h1M17 22h1M24 22h1M10 28h1M17 28h1M24 28h1M10 34h1M17 34h1M24 33v2"],
    // Music
    [364, 86, -10, "M13 30Q12 16 14 6q9-3 19-4-1 12 0 23M14 12q9-3 19-4M13 30q0 5-5 5t-5-4 5-4 5 3ZM33 25q0 5-5 5t-5-4 5-4 5 3Z"],
    // Clock
    [12, 164, 0, "M19 3q16 0 16 16T19 35 3 19 19 3ZM19 10q-1 5 0 9 4 2 8 4"],
    // Palette
    [90, 158, -8, "M20 4q17 0 18 13 0 8-9 7-7-1-6 5 1 7-5 7Q3 35 3 21 4 5 20 4ZM12 14q3 0 3 3t-3 2-2-3ZM21 9q3 0 3 3t-3 2-2-3ZM30 14q3 0 2 3t-3 1-1-3ZM10 24q3 0 3 3t-3 2-2-3Z"],
    // QR code
    [172, 162, 5, "M4 4q6-1 12 0v12q-6 1-12 0ZM25 4q6-1 11 0 1 6 0 12-6 1-11 0ZM4 25q6-1 12 0v11q-6 1-12 0ZM9 9h2v2H9ZM30 9h2v2h-2ZM9 30h2v2H9ZM25 25h4v4M36 25v5M26 36h3M34 35h3"],
    // Paper plane
    [246, 160, 0, "M3 18Q20 9 38 3 33 20 25 36q-4-6-8-13Q10 21 3 18ZM17 23Q27 13 38 3"],
    // Lightbulb
    [330, 158, 8, "M12 27Q3 20 4 13 6 3 17 3t13 11q0 6-8 13ZM12 32q5 1 10 0M14 37q3 1 6 0M13 15q4 4 4 12 0-8 5-12"],
    // Table
    [400, 160, -6, "M3 4q17-2 35 0 1 14 0 28-17 2-35 0-1-14 0-28ZM3 13q17-1 35 0M3 22q18 1 35 0M15 4q-1 14 0 28M27 4q1 14 0 28"],
    // Folder
    [44, 234, -5, "M3 8q0-4 4-4h9l5 5h15q4 0 3 4v17q0 4-3 4-15 1-30 0-3 0-3-4ZM3 15q18-1 36 0"],
    // Smile
    [126, 230, 0, "M19 3q16 0 16 16T19 35 3 19 19 3ZM13 14v2M25 14v2M11 22q8 9 16 0"],
    // Scissors
    [202, 234, 12, "M9 23q5 1 5 6t-6 5-5-6 6-5ZM29 23q5 0 6 5t-5 6-6-5 5-6ZM12 24Q20 13 27 3M26 24Q18 13 11 3"],
    // Shapes
    [280, 232, 0, "M13 3q6 9 10 17-10 1-20 0 5-9 10-17ZM33 9q6 0 6 6t-6 6-6-6 6-6ZM12 26q6-1 12 0v11q-6 1-12 0Z"],
    // Play
    [354, 234, -9, "M4 6q17-3 34 0 2 12 0 24-17 2-34 0-2-12 0-24ZM17 12q7 3 12 6-6 4-12 7-1-7 0-13Z"],
];

const WIDTH = 452;
const HEIGHT = 292;
/** Leaves only a hint of the doodles behind the centered 72rem column, where the text is. */
const QUIET_MASK = "linear-gradient(to right, #000, rgb(0 0 0 / 0.2) max(0px, calc(50% - 37rem)), rgb(0 0 0 / 0.2) min(100%, calc(50% + 37rem)), #000)";

/**
 * A chat-style wallpaper of doodles that drifts slowly behind every page. Decoration only.
 * `quiet` keeps it to the sides, away from text. It is one pattern tile larger than its parent and moves by exactly one tile, so the loop has no seam.
 */
export function DoodleBackground({ quiet = false }: { quiet?: boolean }) {
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden print:hidden" style={quiet ? { maskImage: QUIET_MASK } : undefined}>
        <svg
            className="absolute left-0 top-0 animate-[doodle-drift_90s_linear_infinite] text-foreground opacity-[0.07] motion-reduce:animate-none dark:opacity-[0.09]"
            style={{ width: `calc(100% + ${WIDTH}px)`, height: `calc(100% + ${HEIGHT}px)` }}
        >
            <defs>
                <pattern id="doodles" width={WIDTH} height={HEIGHT} patternUnits="userSpaceOnUse">
                    <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        {DOODLES.map(([x, y, turn, path]) => (
                            <path key={`${x}-${y}`} d={path} transform={`translate(${x} ${y}) rotate(${turn} 20 20)`} />
                        ))}
                        <path d="M74 62v8M70 66h8M152 72q3-2 3 1t-3 2-1-3M238 66l6 6M244 66l-6 6M348 66v8M344 70h8M78 140q3-3 6 0t6 0M160 142v8M156 146h8M232 142q3-2 3 1t-3 2-1-3M312 138l6 6M318 138l-6 6M436 136q3-2 3 1t-3 2-1-3M26 214v8M22 218h8M108 212l6 6M114 212l-6 6M186 214q3-3 6 0t6 0M264 214q3-2 3 1t-3 2-1-3M340 212v8M336 216h8M420 228q3-3 6 0t6 0M424 262v8M420 266h8M12 266q3-2 3 1t-3 2-1-3" />
                    </g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#doodles)" />
        </svg>
        </div>
    );
}

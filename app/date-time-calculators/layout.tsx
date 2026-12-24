import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/date-time-calculators",
    title: "Date & Time Calculators",
    description: "Count days between dates, convert time zones and timestamps, and run timers and clocks. Works in your browser.",
    keywords: [
        "date difference calculator",
        "add subtract days",
        "working days calculator",
        "age calculator",
        "day of week finder",
        "week number",
        "weeks in a year",
        "todays date",
        "relative time calculator",
        "date format converter",
    ],
    applicationCategory: "UtilitiesApplication",
    featureList: [
        "Date Difference Calculator",
        "Add Subtract Days",
        "Working Days Calculator",
        "Age Calculator",
        "Day Of Week Finder",
        "Week Number",
        "Weeks In A Year",
        "Todays Date",
        "Relative Time Calculator",
        "Date Format Converter",
        "Duration Calculator",
        "Time Calculator",
        "Time Card Calculator",
        "Time Zone Converter",
        "World Clock",
        "Est Time Now",
        "Cst Time Now",
        "Pst Time Now",
        "Est To UTC",
        "Pst To Cst",
        "Timestamp Converter",
        "Unix Timestamp Converter",
        "Stopwatch",
        "Countdown Timer",
        "Event Countdown",
        "Pomodoro Timer",
        "Printable Calendar",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}

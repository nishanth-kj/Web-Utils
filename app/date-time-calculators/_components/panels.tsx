"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "date-difference-calculator": dynamic(() => import("./date-difference-calculator").then((m) => m.DateDifferenceCalculatorPage), { loading }),
    "add-subtract-days": dynamic(() => import("./add-subtract-days").then((m) => m.AddSubtractDaysPage), { loading }),
    "working-days-calculator": dynamic(() => import("./working-days-calculator").then((m) => m.WorkingDaysCalculatorPage), { loading }),
    "age-calculator": dynamic(() => import("./age-calculator").then((m) => m.AgeCalculatorPage), { loading }),
    "day-of-week-finder": dynamic(() => import("./day-of-week-finder").then((m) => m.DayOfWeekFinderPage), { loading }),
    "week-number": dynamic(() => import("./week-number").then((m) => m.WeekNumberPage), { loading }),
    "weeks-in-a-year": dynamic(() => import("./weeks-in-a-year").then((m) => m.WeeksInAYearPage), { loading }),
    "todays-date": dynamic(() => import("./todays-date").then((m) => m.TodaysDatePage), { loading }),
    "relative-time-calculator": dynamic(() => import("./relative-time-calculator").then((m) => m.RelativeTimeCalculatorPage), { loading }),
    "date-format-converter": dynamic(() => import("./date-format-converter").then((m) => m.DateFormatConverterPage), { loading }),
    "duration-calculator": dynamic(() => import("./duration-calculator").then((m) => m.DurationCalculatorPage), { loading }),
    "time-calculator": dynamic(() => import("./time-calculator").then((m) => m.TimeCalculatorPage), { loading }),
    "time-card-calculator": dynamic(() => import("./time-card-calculator").then((m) => m.TimeCardCalculatorPage), { loading }),
    "time-zone-converter": dynamic(() => import("./time-zone-converter").then((m) => m.TimeZoneConverterPage), { loading }),
    "world-clock": dynamic(() => import("./world-clock").then((m) => m.WorldClockPage), { loading }),
    "est-time-now": dynamic(() => import("./est-time-now").then((m) => m.EstTimeNowPage), { loading }),
    "cst-time-now": dynamic(() => import("./cst-time-now").then((m) => m.CstTimeNowPage), { loading }),
    "pst-time-now": dynamic(() => import("./pst-time-now").then((m) => m.PstTimeNowPage), { loading }),
    "est-to-utc": dynamic(() => import("./est-to-utc").then((m) => m.EstToUtcPage), { loading }),
    "pst-to-cst": dynamic(() => import("./pst-to-cst").then((m) => m.PstToCstPage), { loading }),
    "timestamp-converter": dynamic(() => import("./timestamp-converter").then((m) => m.TimestampConverterPage), { loading }),
    "unix-timestamp-converter": dynamic(() => import("./unix-timestamp-converter").then((m) => m.UnixTimestampConverterPage), { loading }),
    "stopwatch": dynamic(() => import("./stopwatch").then((m) => m.StopwatchPage), { loading }),
    "countdown-timer": dynamic(() => import("./countdown-timer").then((m) => m.CountdownTimerPage), { loading }),
    "event-countdown": dynamic(() => import("./event-countdown").then((m) => m.EventCountdownPage), { loading }),
    "pomodoro-timer": dynamic(() => import("./pomodoro-timer").then((m) => m.PomodoroTimerPage), { loading }),
    "printable-calendar": dynamic(() => import("./printable-calendar").then((m) => m.PrintableCalendarPage), { loading }),
};

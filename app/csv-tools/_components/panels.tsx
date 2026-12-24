"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "csv-cleaner": dynamic(() => import("./csv-cleaner").then((m) => m.CsvCleanerPage), { loading }),
    "csv-formatter": dynamic(() => import("./csv-formatter").then((m) => m.CsvFormatterPage), { loading }),
    "csv-validator": dynamic(() => import("./csv-validator").then((m) => m.CsvValidatorPage), { loading }),
    "csv-analyzer": dynamic(() => import("./csv-analyzer").then((m) => m.CsvAnalyzerPage), { loading }),
    "csv-sort-filter": dynamic(() => import("./csv-sort-filter").then((m) => m.CsvSortFilterPage), { loading }),
    "csv-duplicate-rows": dynamic(() => import("./csv-duplicate-rows").then((m) => m.CsvDuplicateRowsPage), { loading }),
    "csv-missing-values": dynamic(() => import("./csv-missing-values").then((m) => m.CsvMissingValuesPage), { loading }),
    "csv-split-column": dynamic(() => import("./csv-split-column").then((m) => m.CsvSplitColumnPage), { loading }),
    "csv-merge-columns": dynamic(() => import("./csv-merge-columns").then((m) => m.CsvMergeColumnsPage), { loading }),
    "csv-join": dynamic(() => import("./csv-join").then((m) => m.CsvJoinPage), { loading }),
    "csv-diff": dynamic(() => import("./csv-diff").then((m) => m.CsvDiffPage), { loading }),
    "csv-pivot-table": dynamic(() => import("./csv-pivot-table").then((m) => m.CsvPivotTablePage), { loading }),
    "csv-transpose": dynamic(() => import("./csv-transpose").then((m) => m.CsvTransposePage), { loading }),
    "csv-splitter": dynamic(() => import("./csv-splitter").then((m) => m.CsvSplitterPage), { loading }),
    "csv-random-sample": dynamic(() => import("./csv-random-sample").then((m) => m.CsvRandomSamplePage), { loading }),
    "csv-delimiter-converter": dynamic(() => import("./csv-delimiter-converter").then((m) => m.CsvDelimiterConverterPage), { loading }),
    "csv-to-sql": dynamic(() => import("./csv-to-sql").then((m) => m.CsvToSqlPage), { loading }),
    "csv-to-tsv": dynamic(() => import("./csv-to-tsv").then((m) => m.CsvToTsvPage), { loading }),
    "tsv-to-csv": dynamic(() => import("./tsv-to-csv").then((m) => m.TsvToCsvPage), { loading }),
    "table-format-converter": dynamic(() => import("./table-format-converter").then((m) => m.TableFormatConverterPage), { loading }),
    "html-table-to-csv": dynamic(() => import("./html-table-to-csv").then((m) => m.HtmlTableToCsvPage), { loading }),
};

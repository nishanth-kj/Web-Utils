"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "json-diff": dynamic(() => import("./json-diff").then((m) => m.JsonDiffPage), { loading }),
    "json-minifier": dynamic(() => import("./json-minifier").then((m) => m.JsonMinifierPage), { loading }),
    "json-validator": dynamic(() => import("./json-validator").then((m) => m.JsonValidatorPage), { loading }),
    "json-sort-keys": dynamic(() => import("./json-sort-keys").then((m) => m.JsonSortKeysPage), { loading }),
    "json-flatten": dynamic(() => import("./json-flatten").then((m) => m.JsonFlattenPage), { loading }),
    "json-unflatten": dynamic(() => import("./json-unflatten").then((m) => m.JsonUnflattenPage), { loading }),
    "json-schema-generator": dynamic(() => import("./json-schema-generator").then((m) => m.JsonSchemaGeneratorPage), { loading }),
    "jsonpath-tester": dynamic(() => import("./jsonpath-tester").then((m) => m.JsonpathTesterPage), { loading }),
    "json-to-csv": dynamic(() => import("./json-to-csv").then((m) => m.JsonToCsvPage), { loading }),
    "json-to-sql": dynamic(() => import("./json-to-sql").then((m) => m.JsonToSqlPage), { loading }),
    "json-to-xml": dynamic(() => import("./json-to-xml").then((m) => m.JsonToXmlPage), { loading }),
    "json-string-escape": dynamic(() => import("./json-string-escape").then((m) => m.JsonStringEscapePage), { loading }),
    "json-string-unescape": dynamic(() => import("./json-string-unescape").then((m) => m.JsonStringUnescapePage), { loading }),
    "json5-to-json": dynamic(() => import("./json5-to-json").then((m) => m.Json5ToJsonPage), { loading }),
    "ndjson-converter": dynamic(() => import("./ndjson-converter").then((m) => m.NdjsonConverterPage), { loading }),
    "yaml-json-converter": dynamic(() => import("./yaml-json-converter").then((m) => m.YamlJsonConverterPage), { loading }),
    "toml-json-converter": dynamic(() => import("./toml-json-converter").then((m) => m.TomlJsonConverterPage), { loading }),
    "dotenv-ini-converter": dynamic(() => import("./dotenv-ini-converter").then((m) => m.DotenvIniConverterPage), { loading }),
    "xml-to-json": dynamic(() => import("./xml-to-json").then((m) => m.XmlToJsonPage), { loading }),
    "xml-validator": dynamic(() => import("./xml-validator").then((m) => m.XmlValidatorPage), { loading }),
    "xpath-tester": dynamic(() => import("./xpath-tester").then((m) => m.XpathTesterPage), { loading }),
    "sql-insert-generator": dynamic(() => import("./sql-insert-generator").then((m) => m.SqlInsertGeneratorPage), { loading }),
    "sql-in-clause-generator": dynamic(() => import("./sql-in-clause-generator").then((m) => m.SqlInClauseGeneratorPage), { loading }),
    "geojson-viewer": dynamic(() => import("./geojson-viewer").then((m) => m.GeojsonViewerPage), { loading }),
    "gpx-kml-geojson-converter": dynamic(() => import("./gpx-kml-geojson-converter").then((m) => m.GpxKmlGeojsonConverterPage), { loading }),
    "parquet-viewer": dynamic(() => import("./parquet-viewer").then((m) => m.ParquetViewerPage), { loading }),
    "mock-data-generator": dynamic(() => import("./mock-data-generator").then((m) => m.MockDataGeneratorPage), { loading }),
    "mock-json-generator": dynamic(() => import("./mock-json-generator").then((m) => m.MockJsonGeneratorPage), { loading }),
    "mock-csv-generator": dynamic(() => import("./mock-csv-generator").then((m) => m.MockCsvGeneratorPage), { loading }),
};

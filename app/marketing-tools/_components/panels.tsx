"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "meta-tag-generator": dynamic(() => import("./meta-tag-generator").then((m) => m.MetaTagGeneratorPage), { loading }),
    "serp-snippet-preview": dynamic(() => import("./serp-snippet-preview").then((m) => m.SerpSnippetPreviewPage), { loading }),
    "open-graph-preview": dynamic(() => import("./open-graph-preview").then((m) => m.OpenGraphPreviewPage), { loading }),
    "schema-markup-generator": dynamic(() => import("./schema-markup-generator").then((m) => m.SchemaMarkupGeneratorPage), { loading }),
    "robots-txt-generator": dynamic(() => import("./robots-txt-generator").then((m) => m.RobotsTxtGeneratorPage), { loading }),
    "sitemap-xml-generator": dynamic(() => import("./sitemap-xml-generator").then((m) => m.SitemapXmlGeneratorPage), { loading }),
    "rss-feed-viewer": dynamic(() => import("./rss-feed-viewer").then((m) => m.RssFeedViewerPage), { loading }),
    "keyword-density-checker": dynamic(() => import("./keyword-density-checker").then((m) => m.KeywordDensityCheckerPage), { loading }),
    "headline-analyzer": dynamic(() => import("./headline-analyzer").then((m) => m.HeadlineAnalyzerPage), { loading }),
    "email-subject-tester": dynamic(() => import("./email-subject-tester").then((m) => m.EmailSubjectTesterPage), { loading }),
    "social-character-counter": dynamic(() => import("./social-character-counter").then((m) => m.SocialCharacterCounterPage), { loading }),
    "thread-splitter": dynamic(() => import("./thread-splitter").then((m) => m.ThreadSplitterPage), { loading }),
    "caption-formatter": dynamic(() => import("./caption-formatter").then((m) => m.CaptionFormatterPage), { loading }),
    "hashtag-formatter": dynamic(() => import("./hashtag-formatter").then((m) => m.HashtagFormatterPage), { loading }),
    "hashtag-suggester": dynamic(() => import("./hashtag-suggester").then((m) => m.HashtagSuggesterPage), { loading }),
    "youtube-chapters-formatter": dynamic(() => import("./youtube-chapters-formatter").then((m) => m.YoutubeChaptersFormatterPage), { loading }),
    "link-in-bio-builder": dynamic(() => import("./link-in-bio-builder").then((m) => m.LinkInBioBuilderPage), { loading }),
};

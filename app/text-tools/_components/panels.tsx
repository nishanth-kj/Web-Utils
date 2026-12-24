"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "text-cleaner": dynamic(() => import("./text-cleaner").then((m) => m.TextCleanerPage), { loading }),
    "find-and-replace": dynamic(() => import("./find-and-replace").then((m) => m.FindAndReplacePage), { loading }),
    "remove-duplicate-lines": dynamic(() => import("./remove-duplicate-lines").then((m) => m.RemoveDuplicateLinesPage), { loading }),
    "remove-empty-lines": dynamic(() => import("./remove-empty-lines").then((m) => m.RemoveEmptyLinesPage), { loading }),
    "remove-extra-spaces": dynamic(() => import("./remove-extra-spaces").then((m) => m.RemoveExtraSpacesPage), { loading }),
    "trim-whitespace": dynamic(() => import("./trim-whitespace").then((m) => m.TrimWhitespacePage), { loading }),
    "sort-lines": dynamic(() => import("./sort-lines").then((m) => m.SortLinesPage), { loading }),
    "reverse-lines": dynamic(() => import("./reverse-lines").then((m) => m.ReverseLinesPage), { loading }),
    "shuffle-lines": dynamic(() => import("./shuffle-lines").then((m) => m.ShuffleLinesPage), { loading }),
    "join-split-lines": dynamic(() => import("./join-split-lines").then((m) => m.JoinSplitLinesPage), { loading }),
    "line-numbers": dynamic(() => import("./line-numbers").then((m) => m.LineNumbersPage), { loading }),
    "line-break-formatter": dynamic(() => import("./line-break-formatter").then((m) => m.LineBreakFormatterPage), { loading }),
    "word-wrap": dynamic(() => import("./word-wrap").then((m) => m.WordWrapPage), { loading }),
    "add-prefix-suffix": dynamic(() => import("./add-prefix-suffix").then((m) => m.AddPrefixSuffixPage), { loading }),
    "text-repeater": dynamic(() => import("./text-repeater").then((m) => m.TextRepeaterPage), { loading }),
    "reverse-text": dynamic(() => import("./reverse-text").then((m) => m.ReverseTextPage), { loading }),
    "text-diff": dynamic(() => import("./text-diff").then((m) => m.TextDiffPage), { loading }),
    "text-analyzer": dynamic(() => import("./text-analyzer").then((m) => m.TextAnalyzerPage), { loading }),
    "character-counter": dynamic(() => import("./character-counter").then((m) => m.CharacterCounterPage), { loading }),
    "line-counter": dynamic(() => import("./line-counter").then((m) => m.LineCounterPage), { loading }),
    "sentence-counter": dynamic(() => import("./sentence-counter").then((m) => m.SentenceCounterPage), { loading }),
    "paragraph-counter": dynamic(() => import("./paragraph-counter").then((m) => m.ParagraphCounterPage), { loading }),
    "reading-time-calculator": dynamic(() => import("./reading-time-calculator").then((m) => m.ReadingTimeCalculatorPage), { loading }),
    "letter-frequency": dynamic(() => import("./letter-frequency").then((m) => m.LetterFrequencyPage), { loading }),
    "duplicate-word-finder": dynamic(() => import("./duplicate-word-finder").then((m) => m.DuplicateWordFinderPage), { loading }),
    "repeated-phrase-finder": dynamic(() => import("./repeated-phrase-finder").then((m) => m.RepeatedPhraseFinderPage), { loading }),
    "palindrome-checker": dynamic(() => import("./palindrome-checker").then((m) => m.PalindromeCheckerPage), { loading }),
    "extract-emails": dynamic(() => import("./extract-emails").then((m) => m.ExtractEmailsPage), { loading }),
    "extract-urls": dynamic(() => import("./extract-urls").then((m) => m.ExtractUrlsPage), { loading }),
    "extract-numbers": dynamic(() => import("./extract-numbers").then((m) => m.ExtractNumbersPage), { loading }),
    "extract-phone-numbers": dynamic(() => import("./extract-phone-numbers").then((m) => m.ExtractPhoneNumbersPage), { loading }),
    "extract-hashtags": dynamic(() => import("./extract-hashtags").then((m) => m.ExtractHashtagsPage), { loading }),
    "extract-mentions": dynamic(() => import("./extract-mentions").then((m) => m.ExtractMentionsPage), { loading }),
    "email-list-cleaner": dynamic(() => import("./email-list-cleaner").then((m) => m.EmailListCleanerPage), { loading }),
    "mail-merge": dynamic(() => import("./mail-merge").then((m) => m.MailMergePage), { loading }),
    "lorem-ipsum-generator": dynamic(() => import("./lorem-ipsum-generator").then((m) => m.LoremIpsumGeneratorPage), { loading }),
    "slug-generator": dynamic(() => import("./slug-generator").then((m) => m.SlugGeneratorPage), { loading }),
    "word-cloud-generator": dynamic(() => import("./word-cloud-generator").then((m) => m.WordCloudGeneratorPage), { loading }),
};

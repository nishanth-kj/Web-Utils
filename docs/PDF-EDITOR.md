# PDF Editor

`/pdf-editor` is the only PDF tool on the site. Files are read, edited and saved in the browser and are never uploaded.

## How it is built

- `lib/pdf/operations.ts` lists every tool: its name, group, form fields and the function that runs it. The tool browser, search, deep links (`/pdf-editor?tool=<id>`) and forms all come from this list, so adding a tool usually means adding one entry, one icon and a test.
- `lib/pdf/` holds the logic with no React. `open.ts` turns any supported file into a PDF, `html-pages.ts` lays out HTML, text and tables, `page-text.ts` finds lines of text, `markup.ts` and `page-edits.ts` write marks and words, and `upright.ts` places content on rotated or cropped pages.
- `app/pdf-editor/_components/` holds the interface. `pdf-editor-page.tsx` holds the tabs, `document-editor.tsx` one document and its history, and `batch-screen.tsx` a list of files going through one tool. Each edit adds a version, so undo and redo work for every tool. Marks that have not been applied are written in when the reader changes tool, merges, prints or downloads.
- `workspace-store.ts` keeps the state of every tab and saves open documents to IndexedDB through `lib/pdf/saved-work.ts`. After a reload the start screen offers them again. They are deleted when their tab is closed, or on the next visit once a week old, and never leave the browser. Only the current version is saved, so undo starts afresh. A document opened with a password is not saved.
- `any-text.ts` draws all added text. Western European letters use the fonts every PDF reader has. Other Latin, Greek and Cyrillic letters embed the ones they use from Noto (SIL Open Font License, copied from the `@expo-google-fonts` packages at build time and loaded only when needed). Everything else, such as Hindi, Arabic, Chinese and emoji, is drawn by the browser with the fonts on the device, with hidden words from `hidden-text.ts` on top for search and copy.
- `batch.ts` runs one tool over many files, one at a time. A file that fails is reported and the rest carry on.
- Old addresses such as `/merge-pdf` redirect through `public/_redirects`.

## Known limits

| Area | Limit |
| --- | --- |
| Edit text, find and replace | The old words are covered and new ones drawn in the closest standard or Noto font. The old words stay hidden in the file; Redact removes text for good. Find and replace works within one line. |
| Text in Hindi, Arabic, Chinese and similar scripts | Drawn as a sharp picture with searchable hidden words, so Edit text cannot restyle it later. It looks as it does on the device that made it. |
| Redact | Every page becomes an image. |
| Sign | A picture of a signature, not a certificate-based digital signature. |
| Word, PowerPoint, HTML, Markdown, text and table import | Pages are pictures with selectable words on top. Word layout is simplified, and PowerPoint keeps text only. |
| Word and PowerPoint export | Text and structure or page images, not the exact layout. |
| Form fields | Cannot be added to rotated pages. Values can use Latin, Greek and Cyrillic letters. |
| Many files at once | Tools drawn on the page, such as Add text, are left out. Results are held in memory until downloaded. |
| Saved signatures | Kept unencrypted in the browser, up to 10. |
| Merge, insert, replace pages, remove attachments | Bookmarks and form fields are not kept. |

## Not built yet

These can be done in the browser:

- Reading view with two pages side by side and search highlights on the page
- Radio buttons, signature fields, importing form data
- Moving and replacing pictures that are already in the PDF
- RTF, ODT, ODS and XLS import
- Translated labels; the editor is in English only

## Out of scope

The editor stays fully in the browser. These need a server, or an outside service that receives the document, so they are not planned:

- Asking questions about, summarising or translating a document with a hosted AI model
- Certificate signatures with a trusted timestamp
- Exact Word, Excel and PowerPoint layout, linearized files, PDF/A conversion and deep repair with native tools
- Accounts, cloud storage, sharing and signature requests

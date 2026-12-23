# PDF Editor

`/pdf-editor` is the only PDF tool on the site. Files are read, edited and saved in the browser and are never uploaded.

## How it is built

- `lib/pdf/operations.ts` lists every tool: its name, group, form fields and the function that runs it. The tool browser, search, deep links (`/pdf-editor?tool=<id>`) and forms all come from this list, so adding a tool usually means adding one entry, one icon and a test.
- `lib/pdf/` holds the logic with no React. `open.ts` turns any supported file into a PDF, `html-pages.ts` lays out HTML, text and tables, `page-text.ts` finds lines of text, `markup.ts` and `page-edits.ts` write marks and words, and `upright.ts` places content on rotated or cropped pages.
- `app/pdf-editor/_components/` holds the interface. `pdf-editor-page.tsx` keeps the document history; each edit adds a version, so undo and redo work for every tool. Marks that have not been applied are written in when the reader changes tool, merges, prints or downloads.
- Old addresses such as `/merge-pdf` redirect through `public/_redirects`.

## Known limits

| Area | Limit |
| --- | --- |
| Edit text, find and replace | The old words are covered and new ones drawn in the closest built-in font. The old words stay hidden in the file; Redact removes text for good. Only letters in the built-in fonts (Western European) can be typed. Find and replace works within one line. |
| Redact | Every page becomes an image. |
| Sign | A picture of a signature, not a certificate-based digital signature. |
| Word, PowerPoint, HTML, Markdown, text and table import | Pages are pictures with selectable words on top. Word layout is simplified, PowerPoint keeps text only, and words outside Western European letters show correctly but cannot be selected. |
| Word and PowerPoint export | Text and structure or page images, not the exact layout. |
| Form fields | Cannot be added to rotated pages. |
| Merge, insert, replace pages, remove attachments | Bookmarks and form fields are not kept. |

## Not built yet

These can be done in the browser:

- Several documents open in tabs, and restoring work after a reload
- Batch processing of many files
- Reading view with two pages side by side and search highlights on the page
- Saved signatures, radio buttons, signature fields, importing form data
- Moving and replacing pictures that are already in the PDF
- RTF, ODT, ODS and XLS import
- Embedding fonts, so any language can be typed
- Translated labels; the editor is in English only

## Out of scope

The editor stays fully in the browser. These need a server, or an outside service that receives the document, so they are not planned:

- Asking questions about, summarising or translating a document with a hosted AI model
- Certificate signatures with a trusted timestamp
- Exact Word, Excel and PowerPoint layout, linearized files, PDF/A conversion and deep repair with native tools
- Accounts, cloud storage, sharing and signature requests

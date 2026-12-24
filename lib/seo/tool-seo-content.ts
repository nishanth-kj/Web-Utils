export interface ToolFaqEntry {
    question: string;
    answer: string;
}

export interface ToolErrorEntry {
    title: string;
    description: string;
}

export interface ToolExample {
    title: string;
    body: string;
}

export interface ToolSeoContent {
    /** Human name used in headings, e.g. "JSON Formatter". */
    toolName: string;
    /** Canonical path this content describes, e.g. "/view/json". Used for the FAQPage schema URL. */
    pagePath: string;
    /** 2-4 sentence answer to "what is this and who is it for". */
    what: string;
    /** 3-6 short imperative steps. */
    steps: string[];
    /** Worked examples with real input and results. */
    examples?: ToolExample[];
    /** What the tool cannot do, so visitors know before they rely on it. */
    limits?: string[];
    errors: ToolErrorEntry[];
    faqs: ToolFaqEntry[];
    /** hrefs from lib/constants/tools.ts to cross-link. */
    relatedHrefs: string[];
    /** Overrides the default "stays in the browser" note for tools that do talk to a server. */
    privacy?: string;
}

// Below-the-fold SEO/how-to content for each tool page, keyed by its canonical
// path. Kept separate from the page components so the copy can be reviewed
// and updated without touching the tool UI itself.
export const TOOL_SEO_CONTENT: Record<string, ToolSeoContent> = {
    "/json-formatter": {
        toolName: "JSON Formatter",
        pagePath: "/json-formatter",
        what: "Paste JSON to format, validate and explore it. The formatted text sits next to a collapsible tree or table, so you can check both the syntax and the shape of the data. It suits API responses, config files and log lines that arrive as one long row.",
        steps: [
            "Paste JSON or open a file. A status line says whether it is valid and, if not, where it breaks.",
            "Choose 2 spaces, 4 spaces or tabs, then format. Minify does the reverse for the smallest text.",
            "Use Repair for JSON copied from code, or sort the keys before comparing two versions.",
            "Filter the tree by key or value, and copy a value or the path to it.",
            "Copy the result, download it, or convert it to YAML or CSV.",
        ],
        examples: [
            { title: "Repairing a JavaScript object", body: "{name: 'Ana', tags: ['a','b',], ok: True} is not valid JSON. Repair adds the double quotes, drops the trailing comma and turns True into true, giving {\"name\": \"Ana\", \"tags\": [\"a\", \"b\"], \"ok\": true}." },
            { title: "Reading JSON Lines", body: "Two objects on separate lines, as many log exports write them, are formatted as two documents instead of being rejected." },
        ],
        limits: [
            "Whole numbers beyond 9,007,199,254,740,991 lose their last digits: 12345678901234567890 becomes 12345678901234567000. Keep long IDs in quotes.",
            "Repair makes a best guess. Read the result before you use it, above all when the text was cut off.",
        ],
        errors: [
            { title: "Expected double-quoted property name", description: "Usually a comma after the last item, as in {\"a\":1,}, or a key without quotes. The message gives the line and column; remove the comma or use Repair." },
            { title: "Unexpected token < at the start", description: "You pasted an HTML page, often an error or sign-in page the server sent in place of JSON. Check the request's address and login." },
        ],
        faqs: [
            { question: "What is the difference between formatting and validating?", answer: "Formatting changes only spaces and line breaks. Validating checks that the text follows the JSON rules. Text has to be valid before it can be formatted." },
            { question: "Can JSON contain comments?", answer: "No. Standard JSON has no comments, though some config files allow them. Repair removes them so that strict parsers accept the file." },
            { question: "Is my JSON uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/yaml-formatter", "/xml-formatter", "/csv-json-converter", "/jwt-decoder"],
    },
    "/xml-formatter": {
        toolName: "XML Formatter",
        pagePath: "/xml-formatter",
        what: "Turn XML on a single line into an indented document you can read, and find the tag that breaks it. Use it for SOAP responses, RSS feeds, sitemaps, Maven files and exports from older business software.",
        steps: [
            "Paste XML or open a file.",
            "Press Format. The structure is checked first, so a broken document is reported and left unchanged.",
            "Read the highlighted copy beside the source.",
            "Copy the result or download it.",
        ],
        examples: [
            { title: "One line to a readable tree", body: "<a><b>1</b><c/></a> becomes four lines, with <b>1</b> and <c/> indented by two spaces inside <a>. Short text stays on the same line as its tag." },
            { title: "Finding an unclosed tag", body: "For <a><b></a> the tool reports: Expected </b> but found </a> on line 1. The fix is to close b before a." },
        ],
        limits: [
            "It checks that the XML is well formed, not that it matches an XSD schema or DTD.",
            "Spaces between tags change. That matters only for formats where white space is part of the content.",
        ],
        errors: [
            { title: "Expected one closing tag but found another", description: "Tags must close in the reverse order they were opened. XML is also case-sensitive, so <Item> does not match </item>." },
            { title: "A bare & in the text", description: "Write &amp; for an ampersand and &lt; for a less-than sign, or wrap the text in a CDATA section." },
        ],
        faqs: [
            { question: "What does well formed mean?", answer: "There is one root element, every tag is closed and nested correctly, and attribute values are in quotes. Any XML parser refuses a file that breaks these rules." },
            { question: "Are comments and CDATA kept?", answer: "Yes. Comments, CDATA sections and the XML declaration stay in the formatted result." },
            { question: "Is my XML uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/json-formatter", "/yaml-formatter", "/svg-viewer", "/android-xml-viewer"],
    },
    "/yaml-formatter": {
        toolName: "YAML Formatter",
        pagePath: "/yaml-formatter",
        what: "Tidy YAML and check that it parses before it reaches a deployment. Formatting reads the file and writes it back with consistent indentation, which quickly shows a key that sits at the wrong level in a Kubernetes manifest, Docker Compose file or CI workflow.",
        steps: [
            "Paste YAML or open a .yml file.",
            "Press Format. If the file cannot be read, the message shows the line and column.",
            "Check that nested keys still sit under the parent you expect.",
            "Convert it to JSON to see exactly which types each value became, or copy the result.",
        ],
        examples: [
            { title: "Values that change type", body: "version: 1.10 is read as the number 1.1, and zip: 01234 as 1234. Write version: \"1.10\" and zip: \"01234\" to keep them as text. Converting to JSON makes this visible." },
            { title: "Several documents in one file", body: "Files with documents separated by --- are formatted one document at a time and stay separated." },
        ],
        limits: [
            "Formatting removes comments, because they are not part of the data. Keep your original if the comments matter.",
            "It checks YAML syntax only. It does not know whether a key is valid for Kubernetes, GitHub Actions or another product.",
        ],
        errors: [
            { title: "Tab characters must not be used in indentation", description: "YAML allows only spaces for indentation. Replace each tab with two spaces; the message points at the first one." },
            { title: "A key ends up under the wrong parent", description: "The file is valid but the indentation is off by a level. Items that belong together must start in the same column." },
        ],
        faqs: [
            { question: "Is \"no\" read as false?", answer: "Not here: no stays the text \"no\". Older YAML 1.1 parsers read it as false, so quote yes, no, on and off if other software also reads the file." },
            { question: "Should I use two or four spaces?", answer: "Either works as long as each level is consistent. Two is the common choice for Kubernetes and CI files." },
            { question: "Is my file uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded. Even so, avoid pasting live passwords into any web page." },
        ],
        relatedHrefs: ["/json-formatter", "/xml-formatter", "/csv-json-converter"],
    },
    "/markdown-preview": {
        toolName: "Markdown Preview",
        pagePath: "/markdown-preview",
        what: "Write Markdown and see the finished page next to it. It supports GitHub-style tables, task lists, strikethrough and automatic links, so you can check a README, issue or documentation page before you publish it.",
        steps: [
            "Paste Markdown or open an .md file.",
            "Edit on one side and read the result on the other.",
            "Press Format to tidy spacing, lists and tables.",
            "Copy the source or download it as a file.",
        ],
        examples: [
            { title: "A table", body: "Write | Plan | Price | on one line, | --- | ---: | on the next and | Basic | $5 | below. The colon after the dashes aligns the price column to the right." },
            { title: "A task list", body: "- [ ] Write tests and - [x] Fix the bug show an empty and a ticked box, as they do in a GitHub issue." },
        ],
        limits: [
            "Raw HTML inside the Markdown is not rendered, which keeps pasted text from running anything in the page.",
            "GitHub extras such as @mentions, alert boxes and Mermaid diagrams are not drawn.",
        ],
        errors: [
            { title: "A table shows as plain text", description: "It needs a row of dashes under the header, such as | --- | --- |, and usually a blank line above the table." },
            { title: "A list or heading does not start", description: "Leave a space after the marker: write # Title and - item, not #Title or -item." },
        ],
        faqs: [
            { question: "Will it look the same on GitHub?", answer: "The structure will match, since both follow GitHub Flavored Markdown. Fonts, spacing and colors depend on the site that shows it." },
            { question: "How do I start a new line without a new paragraph?", answer: "End the line with two spaces or a backslash. A single line break on its own joins the lines." },
            { question: "Is my text uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/html-preview", "/word-counter", "/diff-checker", "/editor"],
    },
    "/svg-viewer": {
        toolName: "SVG Viewer",
        pagePath: "/svg-viewer",
        what: "See an SVG drawing and its code side by side. Edit a color, path or size in the source and the picture updates as you type, which is quicker than saving a file and reloading a page for every change to an icon or logo.",
        steps: [
            "Paste SVG code or open an .svg file.",
            "Change the source and watch the preview.",
            "Press Format to indent the markup so shapes and groups are easy to find.",
            "Copy the code or download the file.",
        ],
        examples: [
            { title: "Recoloring an icon", body: "Many icons use fill=\"currentColor\", which previews as black. Replace it with fill=\"#2563eb\" to see it in blue, or leave it so that the icon follows the text color on your site." },
            { title: "Making an icon scale", body: "An SVG with width and height but no viewBox gets cropped instead of resized. Add viewBox=\"0 0 24 24\", using its own width and height, and it scales cleanly." },
        ],
        limits: [
            "The preview shows the SVG as an image, so scripts inside it do not run and linked fonts or pictures do not load.",
            "It is a viewer and code editor, not a drawing program.",
        ],
        errors: [
            { title: "This SVG could not be rendered", description: "Check that the code starts with an <svg> element, that every tag is closed and that it includes xmlns=\"http://www.w3.org/2000/svg\"." },
            { title: "The preview is empty but there is no error", description: "The shapes may lie outside the viewBox, or be white on a white page. Compare the path coordinates with the viewBox numbers." },
        ],
        faqs: [
            { question: "Is it safe to open an SVG from someone else?", answer: "SVG files can contain scripts. Here the file is shown as an image, where browsers do not run them. Clean an untrusted file before you put it on your own site." },
            { question: "When is SVG better than PNG?", answer: "For logos, icons and charts, because they stay sharp at any size. Photos belong in JPG or WebP." },
            { question: "Is my file uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/image-converter", "/xml-formatter", "/css-gradient-generator"],
    },
    "/pdf-editor": {
        toolName: "PDF Editor",
        pagePath: "/pdf-editor",
        what: "The PDF Editor is one place for everything you do with a PDF. Open a PDF, image, Word, PowerPoint, HTML, text, CSV or Excel file and it becomes a document you can reorder, write on, sign, merge, compress, redact, convert and protect. Edits build on each other and can be undone, and the file is never uploaded.",
        steps: [
            "Open one or more files. Several files are joined into one PDF.",
            "Pick a tool on the right, or search for one.",
            "Set its options and apply it. The preview updates, and Undo takes you back.",
            "Download the finished PDF, or export pages as images, text, Word and more.",
        ],
        errors: [
            { title: "The PDF asks for a password", description: "Enter the password you normally open it with. The editor works on an unlocked copy; use Protect with password to save an encrypted one." },
            { title: "Converting finds no text", description: "Scanned PDFs hold pictures of pages. Run OCR first, then convert." },
            { title: "Text can no longer be selected", description: "Redact, grayscale, invert, flatten and the stronger compression levels turn pages into images. Use Undo to go back." },
        ],
        faqs: [
            { question: "Are my files uploaded?", answer: "No. Opening, editing and exporting all happen in this browser tab." },
            { question: "Can I change text that is already in the PDF?", answer: "Yes. Choose Edit text and click a line to change, restyle or remove it. The old words are covered and stay hidden in the file, so use Redact when text must be gone for good." },
            { question: "Where did the separate PDF tools go?", answer: "They are all in this editor now. Old links open the matching tool here." },
            { question: "Is Sign a legal digital signature?", answer: "It places a picture of your signature. It does not add a certificate-based digital signature." },
        ],
        relatedHrefs: ["/invoice-generator", "/image-editor", "/markdown-tools"],
    },
    "/image-to-text": {
        toolName: "Image To Text",
        pagePath: "/image-to-text",
        what: "Pull the words out of a screenshot, scan or photo so you can edit, search or quote them. Text recognition (OCR) runs on your own device, which makes it suitable for letters and forms you would not want to send to a website.",
        steps: [
            "Choose one image or several.",
            "Leave Layout on Automatic for a normal page. Use Single block for one paragraph and Scattered text for signs, labels and diagrams.",
            "Keep Enhance contrast on for photos. Try it off if light text disappears.",
            "Run it, check the confidence score, then copy the text or download it as a .txt file.",
        ],
        examples: [
            { title: "A screenshot of an error message", body: "Crop it to the message first. Buttons and icons around the text are often read as stray letters." },
            { title: "Several scanned pages", body: "Choose all the pages together. The result starts each one with its file name and confidence, and the download holds them in one text file." },
        ],
        limits: [
            "It reads printed English. Other languages, handwriting and decorative lettering give poor results.",
            "Columns and tables come out as plain lines of text.",
            "The first run downloads the recognition engine and English data, so it takes longer.",
        ],
        errors: [
            { title: "(no text found)", description: "The letters may be too small, tilted or faint. Take the photo straight on in even light, or try the Scattered text layout." },
            { title: "0 and O, or 1 and l, are mixed up", description: "These shapes look alike. Check codes, prices and phone numbers by eye, whatever the confidence score says." },
        ],
        faqs: [
            { question: "What does the confidence score mean?", answer: "It is the engine's own estimate of how well it read the page. Above 90% usually needs few corrections; below 70%, a sharper image helps more than editing." },
            { question: "Can it read a PDF?", answer: "Not on this page. Use the text recognition tool in the PDF Editor for scanned PDFs." },
            { question: "Is my image uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/pdf-editor", "/image-converter", "/word-counter", "/image-editor"],
    },
    "/social-image-maker": {
        toolName: "Social Image Maker",
        pagePath: "/social-image-maker",
        what: "Design Open Graph, Instagram, X, LinkedIn and YouTube images with a headline and brand.",
        steps: [
            "Fill in the text and pick the colours.",
            "Watch the live preview.",
            "Download the image."
        ],
        errors: [
            { title: "Check your input", description: "Paste or type your input; the message under the form explains what to fix." },
        ],
        faqs: [
            { question: "How does it work?", answer: "The image is drawn on a canvas at the exact pixel size of the chosen platform, with the headline sized to fit." },
            { question: "Does my data leave my device?", answer: "No. Everything runs locally in your browser." },
        ],
        relatedHrefs: ["/social-image-maker", "/invoice-generator"],
    },
    "/invoice-generator": {
        toolName: "Invoice Generator",
        pagePath: "/invoice-generator",
        what: "Create a professional invoice with line items, discount and tax, ready to print or download.",
        steps: [
            "Enter your business and the client.",
            "Add line items, tax and discount.",
            "Print or download the invoice."
        ],
        errors: [
            { title: "Check your input", description: "Paste or type your input; the message under the form explains what to fix." },
        ],
        faqs: [
            { question: "How does it work?", answer: "Totals are computed with exact decimal maths in the browser, and the invoice is rendered as a printable page." },
            { question: "Does my data leave my device?", answer: "No. Everything runs locally in your browser." },
        ],
        relatedHrefs: ["/pdf-editor", "/invoice-generator"],
    },
    "/typing-speed-test": {
        toolName: "Typing Speed Test",
        pagePath: "/typing-speed-test",
        what: "Find out how fast and how accurately you type. Copy the text on screen for 30, 60 or 120 seconds and get your words per minute, accuracy and number of errors. Your best score is saved in this browser so you can follow your progress.",
        steps: [
            "Choose 30, 60 or 120 seconds.",
            "Start typing. The timer begins with your first key.",
            "Watch the colors: green is correct and red is a mistake. You can go back and fix it.",
            "Read your score when the time runs out, then try again with a new text.",
        ],
        examples: [
            { title: "How the score is worked out", body: "A word counts as five characters, including spaces. If you type 300 correct characters in one minute, that is 300 ÷ 5 = 60 WPM." },
            { title: "Raw speed and speed", body: "Raw WPM counts every character, while WPM counts only the correct ones. If you type 320 characters in a minute and 300 are right, the raw score is 64 and the score is 60." },
        ],
        limits: [
            "Texts are in English.",
            "If you skip a letter, everything after it is out of step and counts as wrong until you go back and fix it.",
            "Phone keyboards that suggest or replace words change the result. Use a real keyboard for a fair score.",
        ],
        errors: [
            { title: "Everything suddenly turns red", description: "You missed or added a character. Press Backspace to the first red letter and carry on from there." },
            { title: "My best score disappeared", description: "It is stored in this browser only. Clearing site data, private windows and other devices start from zero." },
        ],
        faqs: [
            { question: "What is a good typing speed?", answer: "Around 40 WPM is a common average for adults. Many office jobs are comfortable at 50 to 70, and experienced typists go beyond 80." },
            { question: "How do I get faster?", answer: "Practice for ten minutes a day, keep your eyes on the screen and aim for at least 95% accuracy before you push for speed. Fixing mistakes costs more time than typing a little slower." },
            { question: "Is what I type sent anywhere?", answer: "No. The score is worked out in this tab, and only your best result is saved on this device." },
        ],
        relatedHrefs: ["/word-counter", "/time", "/editor"],
    },
    "/hearing-test": {
        toolName: "Hearing Test",
        pagePath: "/hearing-test",
        what: "Check which frequencies you can hear in each ear, using headphones.",
        steps: [
            "Put on headphones and set a comfortable volume.",
            "Answer whether you hear each tone.",
            "Read your results for both ears."
        ],
        errors: [
            { title: "Check your input", description: "Paste or type your input; the message under the form explains what to fix." },
        ],
        faqs: [
            { question: "How does it work?", answer: "Pure tones from 250 Hz to 15 kHz are played to one ear at a time, getting louder until you hear them." },
            { question: "Does my data leave my device?", answer: "No. Everything runs locally in your browser." },
        ],
        relatedHrefs: ["/audio-analyzer"],
    },
    "/passport-photo-maker": {
        toolName: "Passport Photo Maker",
        pagePath: "/passport-photo-maker",
        what: "Crop a portrait to a passport or visa size and get two files: a single photo and a 6 × 4 inch sheet filled with copies. A photo shop or home printer can print the sheet as an ordinary photo, and you cut the copies out.",
        steps: [
            "Choose a portrait taken straight on, with some space around the head.",
            "Select the size your application asks for.",
            "Show the face guide, then use zoom and the move settings to center the face.",
            "Turn the face guide off, run it again and download the photo and the print sheet.",
            "Print the sheet at 100% size, with \"fit to page\" switched off.",
        ],
        examples: [
            { title: "35 × 45 mm", body: "The single photo is 827 × 1063 pixels at 600 DPI, which prints at exactly 35 × 45 mm. This size is used in the EU, the UK, India and many other countries." },
            { title: "2 × 2 inches", body: "Used for US passports and visas. Choose US and leave more space above the head than you would for the taller 35 × 45 mm format." },
        ],
        limits: [
            "It does not check your photo against official rules on head size, expression, glasses or lighting. Read your government's current instructions.",
            "It does not remove the background. The background color only fills empty space, for example when you zoom out, so take the photo against a plain wall.",
            "Some online applications need a certain pixel or file size. Resize or compress the single photo for those.",
        ],
        errors: [
            { title: "A dashed red box appears in the photo", description: "The face guide is saved into the image. Set Face guide to No and run the tool again before you download." },
            { title: "The printed photo is the wrong size", description: "The printer scaled the page. Print the 6 × 4 sheet at 100% on 6 × 4 inch paper and measure one photo with a ruler." },
        ],
        faqs: [
            { question: "Can I use a phone photo?", answer: "Yes, if it is sharp and evenly lit. Ask someone else to take it from about 1.5 meters away; close selfies distort the face." },
            { question: "Is acceptance guaranteed?", answer: "No tool can promise that. The office that handles your application decides." },
            { question: "Is my photo uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/image-converter", "/image-editor"],
    },
    "/compress-video": {
        toolName: "Compress Video",
        pagePath: "/compress-video",
        what: "Shrink a video so it fits an email, chat app or upload form. Choose a resolution and quality, or type the size you need in megabytes and let the tool work out the bitrate from the length of the video.",
        steps: [
            "Choose a video.",
            "Pick a resolution. 720p suits most phones and messages.",
            "Choose a quality, or enter a target size in MB, which replaces the quality setting.",
            "Press Render video and keep this tab visible until it finishes.",
            "Play the result, then download it.",
        ],
        examples: [
            { title: "A one-minute clip under 10 MB", body: "Enter 10 as the target. The tool sets aside room for sound and uses about 1.16 Mbps for the picture, which is reasonable at 720p with little movement. Choose 480p for sport or games." },
            { title: "When the target is too small", body: "Twenty minutes in 10 MB leaves too little data for each second. The tool stops at a minimum bitrate, so the file ends up larger than you asked for. Trim the video or split it." },
        ],
        limits: [
            "Rendering happens in real time: a five-minute video takes about five minutes.",
            "The output can be at most 4K.",
            "A target size is an aim, not a promise. Ask for slightly less than the real limit.",
        ],
        errors: [
            { title: "The result stutters or stops", description: "Browsers slow down hidden tabs. Keep the tab in front, close heavy programs and render again." },
            { title: "I chose MP4 but got WebM", description: "This browser cannot record MP4, so the tool saved WebM instead. Try a current version of Chrome, Edge or Safari if you need MP4." },
        ],
        faqs: [
            { question: "Which setting saves the most?", answer: "Resolution. Going from 1080p to 720p removes more than half of the pixels, and the difference is hard to see on a phone." },
            { question: "Why is my file larger than before?", answer: "The original was already compressed well. Choose Small or Tiny, a lower resolution or a target size." },
            { question: "Is my video uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/video-to-gif", "/video-editor", "/screen-recorder", "/audio-trimmer"],
    },
    "/audio-trimmer": {
        toolName: "Audio Trimmer",
        pagePath: "/audio-trimmer",
        what: "Keep one part of a recording and drop the rest. Type a start and end time in seconds, listen to the cut and save it as WAV or MP3. It is handy for removing silence before a voice note, taking a quote from an interview or shortening a song intro.",
        steps: [
            "Choose an audio file. The sound from a video file works too if your browser can read it.",
            "Play it and note the times you want.",
            "Enter Start and End in seconds. Leave End at 0 to keep everything to the finish.",
            "Listen to the result and adjust by a tenth of a second if a word is clipped.",
            "Choose WAV or MP3 and download.",
        ],
        examples: [
            { title: "Cutting from 1:15 to 2:05", body: "Enter 75 for Start and 125 for End. Multiply the minutes by 60 and add the seconds. The result is 50 seconds long." },
            { title: "Removing only the beginning", body: "Set Start to 4.5 and leave End at 0. The first four and a half seconds go and the rest stays." },
        ],
        limits: [
            "Files can be up to 300 MB, and a long recording needs a lot of memory on a phone.",
            "It keeps one section at a time. To remove a middle part, export both sides and join them.",
            "The cut is exact, with no fade.",
        ],
        errors: [
            { title: "The end must be after the start", description: "The message also shows how long the audio is. Check that you typed seconds, not minutes: 1:30 is 90." },
            { title: "This browser cannot decode the file", description: "Protected music and rare formats cannot be opened. Convert the file to MP3, WAV, M4A, OGG or FLAC first." },
        ],
        faqs: [
            { question: "WAV or MP3?", answer: "WAV keeps the decoded sound as it is and suits further editing. MP3 is much smaller for sharing; 192 kbps is a good choice for most uses." },
            { question: "Does trimming reduce the quality?", answer: "Not when you save as WAV. Saving an MP3 as MP3 again loses a little, which is rarely heard at 192 kbps or more." },
            { question: "Is my recording uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/voice-recorder", "/subtitle-converter", "/compress-video", "/video-editor"],
    },
    "/image-converter": {
        toolName: "Image Converter, Compressor & Resizer",
        pagePath: "/image-converter",
        what: "Change an image's format, file size or dimensions without switching between websites. Convert between PNG, JPG and WebP, lower the quality to save space, resize to exact pixels, crop and rotate, or process many pictures in one go.",
        steps: [
            "Pick a tool from the list: Image Converter for the format, Image Compressor for the file size, Image Resizer for the width and height.",
            "Drop an image onto the page.",
            "Choose the format, quality or size. For JPG, also pick the color that replaces transparent areas.",
            "Download the result. For many pictures, use one of the batch tools.",
        ],
        examples: [
            { title: "Which format to choose", body: "JPG for photos that must open anywhere, PNG for screenshots, logos and anything with sharp edges or transparency, and WebP for images on your own website." },
            { title: "Fitting a phone photo in an email", body: "A 4032 × 3024 photo with a maximum side of 1600 becomes 1600 × 1200. It still fills a laptop screen but has about one sixth of the pixels." },
            { title: "A photo for a web page", body: "Save it as WebP at about 0.8. Look at skies, skin and other smooth areas first, because blocky patches show there before anywhere else." },
            { title: "A photo that is still too big", body: "A 4000-pixel-wide phone photo has far more detail than most pages show. Resize it to 1600 pixels first, then compress it; that usually saves more than quality alone." },
        ],
        limits: [
            "Choosing PNG does not shrink a photo, because PNG keeps every pixel. Pick WebP or JPG instead.",
            "An animated GIF is saved as a still picture of its first frame.",
            "Enlarging cannot add detail: 200% makes a small photo bigger and softer.",
            "Most tools here refuse images over 40 megapixels.",
        ],
        errors: [
            { title: "This browser cannot read the file", description: "The file may be damaged, have the wrong extension or be a type the browser does not know. Try opening it in a new tab; if that fails too, export it again from the original program." },
            { title: "The compressed file is larger", description: "The original was already compressed harder. Lower the quality, or keep the original. Saving the same photo again and again also makes it look worse." },
            { title: "This browser cannot encode WebP", description: "Some browsers can open WebP but not create it. Choose JPG, or try a current version of Chrome, Edge or Firefox." },
            { title: "My height is ignored", description: "With Keep aspect ratio on, the width decides the height. Turn it off to set both sides yourself." },
        ],
        faqs: [
            { question: "What is the difference between resizing and compressing?", answer: "Resizing changes how many pixels there are. Compressing keeps the pixels and stores them with less detail. For the smallest file, resize first and then compress." },
            { question: "Does converting lower the quality?", answer: "Saving as PNG does not. JPG and WebP discard some detail, less at higher quality settings." },
            { question: "Why did my file get bigger?", answer: "A photo saved as PNG is often several times larger than the same photo as JPG. That is normal; use JPG or WebP for photos." },
            { question: "What happens to a transparent background?", answer: "WebP keeps it. JPG cannot, so transparent areas are filled with the background color you choose." },
            { question: "Are my images uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/image-combiner", "/image-to-text", "/passport-photo-maker", "/image-editor"],
    },
    "/diff-checker": {
        toolName: "Diff Checker",
        pagePath: "/diff-checker",
        what: "Paste two versions of a text to see which lines were added and removed. It answers questions such as what changed in this config file, contract or script, without setting up version control.",
        steps: [
            "Paste the older version under Original and the newer one under Modified.",
            "Read the summary, then the lines: - was removed and + was added.",
            "Turn on Ignore case or Ignore whitespace if formatting hides the real changes.",
            "Turn on Show word changes for long sentences, and set how many unchanged lines appear around each change.",
        ],
        examples: [
            { title: "One changed setting", body: "If port=8080 becomes port=9090 in a three-line file, the result says 1 line added, 1 removed. It shows - port=8080 and + port=9090, with both line numbers and the unchanged lines around them." },
            { title: "Word changes", body: "Below the lines, removed words appear as [-old-] and added words as {+new+}. This makes a small edit in a long paragraph easy to spot." },
        ],
        limits: [
            "A line that moved shows as removed in one place and added in another.",
            "It compares text only. Save a Word or PDF document as text first.",
            "Very long files take longer, because every line is compared in this tab.",
        ],
        errors: [
            { title: "Every line is marked as changed", description: "The indentation probably differs, for example tabs in one version and spaces in the other. Turn on Ignore whitespace." },
            { title: "Two lines look the same but are marked", description: "There may be a space at the end, or curly quotes in place of straight ones. Turn on Show word changes to find it." },
        ],
        faqs: [
            { question: "Why is an edited line shown twice?", answer: "A line diff treats an edit as the old line removed and the new one added. Git shows changes the same way." },
            { question: "Can I compare JSON files?", answer: "Yes. Format both with the same indentation and sort their keys first, so that order and spacing do not show as changes." },
            { question: "Is my text uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/json-formatter", "/code-formatter", "/word-counter", "/editor"],
    },
    "/encrypted-share-link": {
        toolName: "Encrypted Share Link",
        pagePath: "/encrypted-share-link",
        what: "Create a link that carries an encrypted message only the passphrase can open.",
        steps: [
            "Write a message and passphrase, then Run to get a link.",
            "Share the link and the passphrase separately.",
            "To read one, switch to Open link and paste it."
        ],
        errors: [
            { title: "Check your input", description: "Check the fields; the message under the form explains what to fix." },
        ],
        faqs: [
            { question: "How does it work?", answer: "The message is encrypted with AES-256-GCM and placed after # in the URL, which browsers never send to a server." },
            { question: "Does my data leave my device?", answer: "No. Everything runs locally in your browser." },
        ],
        relatedHrefs: ["/security-tools"],
    },
    "/css-gradient-generator": {
        toolName: "CSS Gradient Generator",
        pagePath: "/css-gradient-generator",
        what: "Design a CSS background gradient by eye and copy the finished code. It makes linear, radial and conic gradients with two to four colors, each at the position you choose.",
        steps: [
            "Choose linear, radial or conic.",
            "Pick at least two colors. The third and fourth are optional.",
            "Set each stop from 0 to 100%, which is where that color is at full strength.",
            "For linear and conic gradients, set the angle and check the preview.",
            "Copy the CSS into your stylesheet.",
        ],
        examples: [
            { title: "A diagonal button background", body: "Linear, 135 degrees, #6366f1 at 0% and #ec4899 at 100% gives: background: linear-gradient(135deg, #6366f1 0%, #ec4899 100%); It runs from the top left to the bottom right." },
            { title: "A hard edge", body: "Give two colors the same stop, for example both at 50%, and the blend becomes a sharp line. This is how stripes and two-tone panels are made." },
        ],
        limits: [
            "Radial and conic gradients start from the center.",
            "It writes one gradient. For layers, add more in your CSS, separated by commas.",
        ],
        errors: [
            { title: "Use at least two colors", description: "One color cannot blend into anything. Fill in Color 2, or use a plain background-color." },
            { title: "The middle looks grey or muddy", description: "Opposite colors pass through grey when they mix. Add a third color between them, such as purple between blue and orange." },
        ],
        faqs: [
            { question: "Which way does the angle point?", answer: "0deg goes up, 90deg goes right and 180deg goes down. In a conic gradient the angle sets where the first color starts." },
            { question: "Do all browsers support this?", answer: "Every current browser supports all three types. Add a plain background-color first as a fallback for very old ones." },
            { question: "How do I keep text on a gradient readable?", answer: "Check the text color against both the lightest and the darkest part with the Contrast Checker, and aim for at least 4.5:1." },
        ],
        relatedHrefs: ["/contrast-checker", "/html-preview", "/svg-viewer"],
    },
    "/jwt-decoder": {
        toolName: "JWT Decoder",
        pagePath: "/jwt-decoder",
        what: "See what is inside a JSON Web Token: its algorithm, its claims and when it was issued and expires. Developers use it to find out why an API answers 401, or to check which user, role or audience a token was made for.",
        steps: [
            "Paste the token. A leading \"Bearer \" is removed for you.",
            "Read the header for the algorithm and key ID.",
            "Read the payload for claims such as sub, aud, iss and roles.",
            "Check the readable times for iat, nbf and exp. They are in UTC.",
        ],
        examples: [
            { title: "Reading a time claim", body: "\"iat\": 1516239022 is a count of seconds since 1970. The tool shows it as 2018-01-18T01:30:22.000Z, so you can compare it with the clock." },
            { title: "Tracking down a 401", body: "Look at exp first. If it is still in the future, compare aud and iss with what the API expects; a token made for another environment is a common cause." },
        ],
        limits: [
            "The signature is not checked. Decoding shows what a token says, not that it is genuine. Your server must verify it with the right key.",
            "Encrypted tokens (JWE) cannot be read without their key.",
        ],
        errors: [
            { title: "A JWT has three parts separated by dots", description: "Part of the token is missing, often because a terminal or log cut it short. Copy it again, including everything after the second dot." },
            { title: "The header is not valid Base64URL", description: "The text has extra characters such as quotes or line breaks, or it is another kind of token. Some services use random strings that hold nothing to decode." },
        ],
        faqs: [
            { question: "Is a JWT encrypted?", answer: "Usually not. Anyone who has the token can read its claims, so never put passwords or private data in one." },
            { question: "Is it safe to paste a real token?", answer: "It is decoded in this tab and not sent anywhere. A live token still works like a password, so use an expired or test token when you can." },
            { question: "What do iat, nbf and exp mean?", answer: "Issued at, not valid before and expires at. All three are in seconds; a value in milliseconds is a common bug." },
        ],
        relatedHrefs: ["/json-formatter", "/encoder-decoder", "/api-client", "/time"],
    },
    "/contrast-checker": {
        toolName: "Contrast Checker",
        pagePath: "/contrast-checker",
        what: "Check whether text is easy to read on its background. Enter two colors to get their contrast ratio and a pass or fail for each WCAG level, the accessibility standard that many laws and company policies refer to.",
        steps: [
            "Enter the text color as hex, rgb(), hsl() or a CSS name.",
            "Enter the background color the same way.",
            "Read the ratio. It runs from 1:1, which is invisible, to 21:1, which is black on white.",
            "Compare it with the level you need. AA is the usual target.",
        ],
        examples: [
            { title: "The lightest safe grey on white", body: "#767676 on white gives 4.54:1, which just passes AA for normal text. The slightly lighter #999999 gives 2.85:1 and fails every level, even for large text." },
            { title: "A comfortable dark grey", body: "#1f2937 on white gives 14.68:1. It passes AAA and looks softer than pure black." },
        ],
        limits: [
            "Transparency is ignored, so enter the color as it finally appears on the page.",
            "For gradients and photos, test the text against the lightest and the darkest area behind it.",
            "A pass covers contrast only, not font size, spacing or color blindness.",
        ],
        errors: [
            { title: "A color is not understood", description: "Check for a missing digit in the hex code. Use forms such as #1e90ff, rgb(30 144 255) or hsl(210 100% 56%)." },
            { title: "My brand color fails", description: "Darken it for text and keep the original for large areas or decoration. A small drop in lightness is often enough." },
        ],
        faqs: [
            { question: "What ratio do I need?", answer: "AA asks for 4.5:1 for normal text and 3:1 for large text, icons and form borders. AAA asks for 7:1 and 4.5:1." },
            { question: "What counts as large text?", answer: "24 pixels and up, or 18.66 pixels and up in bold." },
            { question: "Do disabled buttons and logos have to pass?", answer: "No. WCAG makes an exception for inactive controls, logos and pure decoration." },
        ],
        relatedHrefs: ["/css-gradient-generator", "/html-preview", "/image-editor"],
    },
    "/resistor-color-code": {
        toolName: "Resistor Color Code",
        pagePath: "/resistor-color-code",
        what: "Work out a resistor's value from its colored bands. Choose the colors of a 4-band or 5-band resistor to get the resistance, the tolerance and the lowest and highest value it may really have.",
        steps: [
            "Count the bands and choose 4 or 5.",
            "Turn the resistor so the tolerance band, often gold or silver, is on the right.",
            "Choose the digit colors from left to right, then the multiplier.",
            "Choose the tolerance and read the value and range.",
        ],
        examples: [
            { title: "Yellow, violet, red, gold", body: "Yellow is 4, violet is 7 and red multiplies by 100, so 47 × 100 = 4,700 Ω, or 4.7 kΩ. Gold means ±5%, so a good part measures between 4.465 and 4.935 kΩ." },
            { title: "Brown, black, black, brown, brown", body: "This is a 5-band part. The digits 1, 0, 0 times 10 make 1,000 Ω. The last brown band means ±1%, or 990 Ω to 1.01 kΩ." },
        ],
        limits: [
            "Six-band resistors add a temperature band. Read the first five here and ignore the sixth.",
            "Small surface-mount parts use printed numbers instead: 472 means 47 × 100 = 4.7 kΩ.",
            "Colors do not show the power rating. Judge that from the size or the datasheet.",
        ],
        errors: [
            { title: "The value is not one you can buy", description: "You may be reading it backwards. Turn the resistor around: the gap before the tolerance band is often slightly wider." },
            { title: "Red, orange and brown look alike", description: "Use bright white light, and check with a multimeter with the resistor out of the circuit." },
        ],
        faqs: [
            { question: "What do the colors stand for?", answer: "Black 0, brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7, grey 8 and white 9. As a multiplier, each number is how many zeros to add." },
            { question: "What do gold and silver mean?", answer: "As the last band they are tolerances of ±5% and ±10%. As a multiplier, gold means × 0.1 and silver × 0.01, for values below 10 Ω." },
            { question: "Does the direction matter in a circuit?", answer: "No. A resistor works the same either way round. Direction matters only when you read the bands." },
        ],
        relatedHrefs: ["/circuit", "/unit-converter", "/percentage-calculator"],
    },
    "/csv-json-converter": {
        toolName: "CSV JSON Converter",
        pagePath: "/csv-json-converter",
        what: "Move table data between spreadsheets and code. CSV rows become JSON objects named after the header row, or plain arrays, and a list of JSON objects becomes a CSV file you can open in Excel or Google Sheets.",
        steps: [
            "Choose a direction: CSV to JSON objects, CSV to JSON arrays, or JSON to CSV.",
            "Paste your data. For CSV, the first row must hold the column names.",
            "Leave the delimiter on Detect, or choose comma, tab, semicolon or pipe.",
            "Turn on type detection if you want real numbers and true or false instead of text.",
            "Copy or download the result.",
        ],
        examples: [
            { title: "IDs with leading zeros", body: "With type detection on, the row 007,\"Lee, Ana\",true becomes {\"id\": \"007\", \"name\": \"Lee, Ana\", \"active\": true}. The ID stays text so its zeros survive, the quoted comma stays in the name, and true becomes a real boolean." },
            { title: "Objects with different fields", body: "[{\"a\":1},{\"a\":3,\"d\":4}] becomes a table with the columns a and d. The first row has an empty cell under d." },
        ],
        limits: [
            "Nested objects are written as JSON text inside one cell. They are not spread over several columns.",
            "Dates stay text, because CSV does not say which format they use.",
            "Without type detection, every CSV value becomes a string.",
        ],
        errors: [
            { title: "Unterminated quoted field", description: "A value opens with a double quote that never closes. To include a quote inside a value, double it: \"5\"\" pipe\"." },
            { title: "Enter a JSON object or an array of objects", description: "JSON to CSV needs a list such as [{...}, {...}]. If your list sits inside another object, copy only the part between the square brackets." },
        ],
        faqs: [
            { question: "Objects or arrays?", answer: "Objects are easier to read and use in code, since each value has a name. Arrays are shorter, which helps with large tables." },
            { question: "Why does everything land in one column in Excel?", answer: "In many regions Excel expects semicolons. Use Data, From Text/CSV and choose comma when you import the file." },
            { question: "Is my data uploaded?", answer: "No. The work happens in this browser tab, and nothing is uploaded." },
        ],
        relatedHrefs: ["/csv-viewer", "/excel-viewer", "/json-formatter", "/sql-visualization"],
    },
    "/percentage-calculator": {
        toolName: "Percentage Calculator",
        pagePath: "/percentage-calculator",
        what: "Answer the six everyday percentage questions: X% of a number, what percent one number is of another, the change between two values, adding or taking off a percentage, and the difference between two values. Each answer comes with the formula, so you can check it.",
        steps: [
            "Choose the question that matches yours.",
            "Fill in the two numbers.",
            "Read the answer and the working below it.",
        ],
        examples: [
            { title: "Up and back down are not the same", body: "From 80 to 100 is an increase of 25%. From 100 back to 80 is a decrease of only 20%, because the starting number is now larger." },
            { title: "A discount and tax", body: "Take 20% off 250 to get 200. Then increase 200 by 10% tax to get 220. You cannot simply take 10% off 250, which would give 225." },
            { title: "Comparing two prices", body: "For 40 and 60, the percentage difference is 40%. It compares the gap of 20 with the average of 50 and gives the same answer whichever number comes first." },
        ],
        limits: [
            "Results are rounded for display, so add up money from the original amounts, not from rounded percentages.",
            "Percentage change needs a starting value other than 0.",
        ],
        errors: [
            { title: "The original value can't be 0", description: "Growth from zero has no percentage, because you would divide by zero. Give the plain change instead, such as from 0 to 15 sales." },
            { title: "The answer looks 100 times too small", description: "Type 15 for 15%, not 0.15." },
        ],
        faqs: [
            { question: "What is the difference between percent and percentage points?", answer: "If a rate goes from 4% to 5%, it rose by 1 percentage point but by 25 percent. News reports often mix up the two." },
            { question: "How do I find the price before a discount?", answer: "Divide by what is left. If 200 is the price after 20% off, the original was 200 ÷ 0.8 = 250." },
            { question: "When should I use difference instead of change?", answer: "Use change when one value came first, such as last year and this year. Use difference when neither is the starting point, such as prices in two shops." },
        ],
        relatedHrefs: ["/unit-converter", "/time", "/word-counter"],
    },

    "/html-preview": {
        toolName: "HTML Live Preview",
        pagePath: "/html-preview",
        what: "The HTML Live Preview renders your markup in a sandboxed iframe as you type, with one-click toggles for Bootstrap 5.3 and the Tailwind CDN so you can prototype against either framework without a build step. JavaScript inside your HTML runs too, so interactive snippets behave like they would in a real page.",
        steps: [
            "Paste or write your HTML in the source panel.",
            "Toggle \"BS\" for Bootstrap 5 or \"TW\" for Tailwind if your markup depends on either framework's classes.",
            "Watch the preview pane update as you type.",
            "Use \"Full Page\" to open the rendered result in its own browser tab.",
            "Download the HTML file or copy it to your clipboard when you're done.",
        ],
        errors: [
            { title: "Styles from Bootstrap/Tailwind aren't applying", description: "Make sure the matching toggle (BS or TW) is switched on — without it, only your own inline styles and <style> tags are used." },
            { title: "My script tag doesn't run as expected", description: "The preview loads your HTML into a fresh, sandboxed iframe document. Scripts run, but they can't reach the parent page, and cookies and localStorage are unavailable because the frame has its own isolated origin." },
        ],
        faqs: [
            { question: "Is the preview sandboxed?", answer: "Yes. Your HTML renders in an iframe sandboxed with a unique, opaque origin, so scripts in it can't read this site's cookies, storage, or page content. The Full Page view uses the same sandbox." },
            { question: "Can I preview Bootstrap and Tailwind together?", answer: "Yes, both toggles can be enabled at once, though the two frameworks' default styles may conflict as they would on any real page." },
            { question: "Does it support live reload for external files?", answer: "No — this is a single-document previewer; it doesn't fetch or watch external HTML/CSS/JS files." },
            { question: "Is my HTML sent to a server to render?", answer: "No, everything renders locally in your browser via an iframe." },
        ],
        relatedHrefs: ["/xml-formatter", "/svg-viewer", "/editor"],
    },

    "/csv-viewer": {
        toolName: "CSV Viewer",
        pagePath: "/csv-viewer",
        what: "The CSV Viewer turns comma-separated text into an editable spreadsheet-style table, using the first row as column headers. Edit cells directly in the table and the underlying CSV text updates automatically.",
        steps: [
            "Paste your CSV data into the source panel, with the header row first.",
            "Switch to the table view to see it as a spreadsheet.",
            "Click any cell to edit its value directly.",
            "Copy the CSV text or download it as a .csv file when you're done.",
        ],
        errors: [
            { title: "Unterminated quoted field", description: "A value opens with a double quote but never closes it, so the rest of the file is read as one cell. Close the quote, and write a literal quote inside a quoted value as two quotes (\"\")." },
            { title: "First row is treated as data instead of headers", description: "The table always uses row 1 as column names; if your file doesn't have a header row, add one before pasting." },
        ],
        faqs: [
            { question: "Does it handle quoted fields with commas inside them?", answer: "Yes. Parsing follows RFC 4180, so quoted fields can contain commas, line breaks and escaped quotes (\"\"), and they are quoted again correctly when you edit the table and export." },
            { question: "Can I convert CSV to JSON?", answer: "Yes. Choose Convert → CSV to JSON in the source toolbar; each row becomes an object keyed by the header row." },
            { question: "Can I edit cells and export the changes?", answer: "Yes, editing a cell in the table updates the CSV text immediately, which you can then copy or download." },
            { question: "What delimiter does it expect?", answer: "Comma-separated values; semicolon- or tab-separated files will need to be converted first." },
            { question: "Is my CSV uploaded anywhere?", answer: "No, parsing and editing happen entirely in your browser." },
        ],
        relatedHrefs: ["/json-formatter", "/dummy", "/editor"],
    },

    "/android-xml-viewer": {
        toolName: "Android XML Viewer",
        pagePath: "/android-xml-viewer",
        what: "The Android XML Viewer adds attribute-aware syntax highlighting for Android layout and resource files — the XML that defines Views, dimensions, and styles in native Android projects.",
        steps: [
            "Paste your layout or resource XML (e.g. activity_main.xml) into the source panel.",
            "Review the highlighted attributes and structure in the viewer.",
            "Fix any unclosed tags or malformed attribute values.",
            "Copy the XML or download it.",
        ],
        errors: [
            { title: "Unclosed tag", description: "Every View or resource element needs a matching close (or self-closing /) — the same rule as any XML document." },
            { title: "Namespace prefix not recognized", description: "Attributes like android:layout_width rely on the xmlns:android declaration on the root element; make sure it's present if you're pasting a fragment." },
        ],
        faqs: [
            { question: "Is this different from the generic XML formatter?", answer: "Yes, it highlights Android-specific attributes and structure; use the plain XML Formatter for other kinds of XML." },
            { question: "Can I preview the actual layout visually?", answer: "No, this shows the XML source with highlighting, not a rendered Android UI." },
            { question: "Does it validate against Android's attribute schema?", answer: "No, it checks that the XML itself is well-formed, not that every attribute value is valid for its View type." },
        ],
        relatedHrefs: ["/xml-formatter", "/json-formatter", "/editor"],
    },

    "/react-preview": {
        toolName: "React (JSX) Viewer",
        pagePath: "/react-preview",
        what: "The React (JSX/TSX) viewer gives you syntax-highlighted, formatted code for React components — useful for cleaning up minified or oddly-indented JSX before pasting it into a project. It formats and highlights code; it does not execute or render the component live.",
        steps: [
            "Paste your JSX or TSX code into the source panel.",
            "Run the format action to apply Prettier's formatting rules.",
            "Read the syntax-highlighted result in the code viewer.",
            "Copy the formatted code or download it as a file.",
        ],
        errors: [
            { title: "Format action does nothing or throws a parse error", description: "The formatter expects valid JSX/TSX syntax; an unclosed tag or mismatched bracket stops it from formatting the file." },
        ],
        faqs: [
            { question: "Does this render my component live?", answer: "No — it formats and highlights the code only. Use a sandbox like CodeSandbox or your own dev server to render components." },
            { question: "Does it support TypeScript syntax (TSX)?", answer: "Yes, formatting uses Prettier's Babel-TS parser, which understands both JSX and TypeScript." },
            { question: "Is my code uploaded anywhere?", answer: "No, formatting happens locally using Prettier compiled to run in the browser." },
        ],
        relatedHrefs: ["/editor", "/json-formatter", "/html-preview"],
    },

    "/time": {
        toolName: "Epoch Converter",
        pagePath: "/time",
        what: "The Epoch Converter turns Unix timestamps (seconds or milliseconds) into human-readable dates and back, with a searchable timezone picker and a 12/24-hour display toggle — built for debugging logs, JWTs, and API responses that use epoch time.",
        steps: [
            "Type a Unix timestamp, or a date string, into the input field.",
            "The converter detects whether you entered seconds or milliseconds and shows the parsed date instantly.",
            "Search for and select a timezone from the picker to see the same instant in a different region.",
            "Switch between 12-hour and 24-hour display using the clock format toggle.",
            "Use the +/- second controls to nudge the timestamp, or the date picker to jump to a specific day.",
        ],
        errors: [
            { title: "Invalid date format", description: "Shown when the input isn't a recognizable timestamp or date string; double-check for stray characters or an incomplete number." },
            { title: "Timezone not found", description: "Search using the city or region name (e.g. America/New_York) rather than an abbreviation like EST, since abbreviations are ambiguous across regions." },
        ],
        faqs: [
            { question: "Does it know whether I typed seconds or milliseconds?", answer: "Yes, it inspects the length/magnitude of the number you enter and parses it as seconds or milliseconds accordingly." },
            { question: "Can I convert a date to epoch time instead of the other way around?", answer: "Yes, the same input field accepts a human-readable date and shows its epoch value." },
            { question: "Does it support timezones other than UTC?", answer: "Yes, use the timezone picker to see the same moment displayed in any IANA timezone." },
            { question: "Is 'epoch time' the same as 'Unix time'?", answer: "Yes, both refer to the number of seconds (or milliseconds) since 00:00:00 UTC on January 1, 1970." },
            { question: "Is my timestamp sent anywhere?", answer: "No, all conversion happens locally in JavaScript using your browser's Date and Intl APIs." },
        ],
        relatedHrefs: ["/crypto", "/dummy", "/editor"],
    },

    "/crypto": {
        toolName: "UUID Generator",
        pagePath: "/crypto",
        what: "The UUID Generator creates unique 128-bit identifiers for databases, APIs and tests. Choose version 4 for fully random IDs or version 7 for IDs that sort by the time they were made. The random part comes from your browser's secure random number generator.",
        steps: [
            "Choose v4 for random IDs, or v7 for IDs that sort by creation time.",
            "Pick how many you need, from 1 to 1,000, and press Generate.",
            "Turn hyphens, uppercase or braces on or off. The list changes straight away without making new IDs.",
            "Copy one ID, copy the whole list, or download it as a text file.",
        ],
        errors: [
            { title: "My database rejects the UUID", description: "Check the format it expects. Most accept the standard form with hyphens; some want 32 characters without hyphens, and some Windows tools want uppercase with braces." },
        ],
        faqs: [
            { question: "Should I use v4 or v7?", answer: "Use v7 for database primary keys: new rows are added at the end of the index, which keeps inserts fast. Use v4 when an ID should not reveal when it was created." },
            { question: "Can two generated UUIDs be the same?", answer: "In practice, no. A v4 UUID has 122 random bits, so a repeat is extremely unlikely even across billions of IDs." },
            { question: "Can I use a UUID as a password or secret token?", answer: "It is better not to. UUIDs are made to be unique, not secret, and a v7 UUID shows its creation time. Use the Password Tool for secrets." },
            { question: "Are the UUIDs sent anywhere or logged?", answer: "No. They are made in your browser and disappear when you leave the page." },
        ],
        relatedHrefs: ["/password", "/time", "/dummy"],
    },

    "/password": {
        toolName: "Password Tool",
        pagePath: "/password",
        what: "The Password Tool has two parts: a generator that creates strong random passwords with configurable length and character sets, and a hash cracker that checks a password against a list of 10,000 common leaked passwords — entirely offline, using WebAssembly.",
        steps: [
            "Open the Generator tab to create a new password, adjusting length and character options as needed.",
            "Review the strength assessment shown alongside the generated password.",
            "Switch to the Hash Cracker tab to test a password against the leaked-password database.",
            "Wait for the WebAssembly engine and database to finish loading (shown by the \"Initializing\" indicator) before running a check.",
            "Copy the result you need.",
        ],
        errors: [
            { title: "\"Initializing engine and loading databases...\" never finishes", description: "This step downloads a WebAssembly module and a list of 10,000 passwords; a slow connection or blocked request can leave it stuck. Try refreshing the page." },
            { title: "Password not found in database", description: "This means the password wasn't among the 10,000 common leaked passwords in the list, not that it's necessarily strong — always check the strength meter as well." },
        ],
        faqs: [
            { question: "Does the hash cracker send my password to a server?", answer: "No, the comparison runs locally in your browser via WebAssembly against a downloaded password list — nothing you type is transmitted." },
            { question: "How is password strength calculated?", answer: "It's based on length and character variety (uppercase, lowercase, numbers, symbols), shown alongside each generated password." },
            { question: "What does it mean if my password isn't found in the cracker?", answer: "It means it isn't one of the 10,000 common leaked passwords in the list, which is a good sign, but strength still depends on length and randomness." },
            { question: "Can I generate a password without symbols?", answer: "Yes, character set options (letters, numbers, symbols) are configurable in the Generator tab." },
        ],
        relatedHrefs: ["/crypto", "/time"],
    },

    "/dummy": {
        toolName: "Dummy File Generator",
        pagePath: "/dummy",
        what: "The Dummy File Generator creates placeholder files of an exact size and extension entirely in your browser — useful for testing upload limits, storage handling, or slow-network behavior without needing a real file lying around.",
        steps: [
            "Enter a file name and extension (e.g. test-file.bin).",
            "Set the target size and choose its unit — KB, MB, or GB.",
            "Click generate and watch the progress indicator.",
            "Cancel generation at any time if you change your mind.",
            "Save the generated file once it's ready.",
        ],
        errors: [
            { title: "Generation is slow or the tab feels unresponsive for large sizes", description: "Very large files (multiple GB) are built and held in browser memory before saving, so size is limited by your device's available RAM." },
            { title: "The downloaded file won't open in the target application", description: "The contents are placeholder bytes, not a valid file of that format — use it to test size and handling, not to open as real media." },
        ],
        faqs: [
            { question: "What's actually inside the generated file?", answer: "Placeholder byte content sized to exactly match your target size — it isn't a valid image, video, or document internally, just the right number of bytes." },
            { question: "Is there a maximum file size?", answer: "It's limited by your browser's available memory rather than a fixed cap — very large sizes (multiple GB) may be slow or fail on lower-memory devices." },
            { question: "Is the file uploaded anywhere during generation?", answer: "No, it's generated and saved locally; nothing is sent to a server." },
            { question: "Why would I need a fake file like this?", answer: "Common uses are testing upload size limits, verifying progress bars, or checking how an app handles large attachments without using real data." },
        ],
        relatedHrefs: ["/json-formatter", "/editor", "/crypto"],
    },

    "/editor": {
        toolName: "Text Editor",
        pagePath: "/editor",
        what: "The Text Editor works like Notepad++ in your browser: open several documents in tabs, switch between them with a click, and give each tab its own language for syntax highlighting. It runs on Monaco, the engine behind VS Code, starts as plain text, and saves your tabs automatically on your device.",
        steps: [
            "Type or paste into the first tab, or click + to open a new one.",
            "Click a tab to switch to it; double-click it to rename it.",
            "Pick the tab's language in the bottom-right corner for syntax highlighting (Plain Text by default).",
            "Use full screen for distraction-free writing; press Esc to leave it.",
            "Copy the tab's text or download it as a file when you're done.",
        ],
        errors: [
            { title: "My tabs disappeared", description: "Tabs are saved in your browser's local storage, which is cleared if you clear site data or use a private/incognito window." },
            { title: "No colours in my code", description: "New tabs start as Plain Text. Choose the language for that tab in the bottom-right corner of the editor." },
        ],
        faqs: [
            { question: "Which languages does the editor support?", answer: "Plain text, Markdown, JSON, YAML, XML, HTML, CSS, JavaScript, TypeScript, SQL, Python, Java, C++, Go, Rust and shell scripts, chosen per tab." },
            { question: "Is my text saved anywhere besides my browser?", answer: "No, tabs are saved in local storage on your device — nothing is uploaded." },
            { question: "Can I use this for large files?", answer: "Monaco handles reasonably large files well, but very large files (tens of thousands of lines) may feel slower in the browser." },
        ],
        relatedHrefs: ["/json-formatter", "/draw", "/sql-visualization", "/code-video"],
    },

    "/draw": {
        toolName: "Quick Draw",
        pagePath: "/draw",
        what: "Quick Draw is a whiteboard for flowcharts, diagrams and sketches. Draw shapes, connect them with arrows that follow when you move things, write labels, draw freehand and add pictures, in a hand-drawn or clean style. It works with a mouse, a pen or your fingers, and your drawing is kept in this browser as you work.",
        steps: [
            "Pick a shape from the toolbar and drag on the canvas, or click once to place one at a normal size.",
            "Double-click a shape to write in it. Drag a corner to resize it, or the round handle above it to rotate it.",
            "Choose the arrow and drag from one shape to another to connect them.",
            "Select one thing, or draw around several with the lasso, then change colours, lines, text and layers in the style panel.",
            "Press Layers at the bottom to see everything in the drawing, and drag a row to change what is in front.",
            "Open the menu to download a PNG or SVG, copy the drawing as a picture, or save it as a file you can open again later.",
        ],
        errors: [
            { title: "An arrow sticks to a shape when you don't want it to", description: "Hold Ctrl (Cmd on a Mac) while you drag the end of the arrow. It then stays exactly where you drop it." },
            { title: "Something can't be selected or moved", description: "It is probably locked. Right-click it and choose Unlock." },
            { title: "You can't find your drawing", description: "You may have moved away from it. Press Shift 1, or choose Show everything in the menu, to bring it all back into view." },
        ],
        faqs: [
            { question: "Is my drawing saved?", answer: "Yes, in this browser on this device, a moment after each change. It is still there after you reload or close the tab. Clearing your browser data removes it, so save it as a file if you want to keep it or move it to another device." },
            { question: "Is my drawing uploaded anywhere?", answer: "No. Drawing, saving and exporting all happen in your browser." },
            { question: "Which formats can I export?", answer: "PNG with or without a background, SVG, and a drawing file (JSON) that you can open here again and keep editing." },
            { question: "Does it work on a phone or tablet?", answer: "Yes. Draw with one finger or a pen, and use two fingers to zoom and move around." },
            { question: "Are there keyboard shortcuts?", answer: "Yes. Press ? to see them all. The most useful are V to select, R for a rectangle, A for an arrow, P for the pen, T for text and Ctrl Z to undo." },
        ],
        relatedHrefs: ["/editor", "/sql-visualization", "/code-video"],
    },

    "/sql-visualization": {
        toolName: "SQL Visualizer",
        pagePath: "/sql-visualization",
        what: "The SQL Visualizer turns CREATE TABLE statements into an ER diagram showing tables, columns, and foreign-key relationships, and turns SELECT queries into a readable step-by-step execution pipeline — useful for understanding schemas and queries you didn't write.",
        steps: [
            "Paste one or more CREATE TABLE statements into the ER tab to generate a relationship diagram.",
            "Switch to the Query tab and paste a SELECT statement to see its execution steps laid out visually.",
            "Use the Format tab to clean up and re-indent SQL you paste in.",
            "Pan and zoom the generated diagram to explore larger schemas.",
        ],
        errors: [
            { title: "No relationships shown between tables", description: "Foreign keys need to be declared explicitly (e.g. REFERENCES other_table(id)) in the CREATE TABLE statement for the parser to draw a connection." },
            { title: "Query fails to visualize", description: "The parser expects standard SQL syntax; database-specific extensions or syntax errors can prevent it from building the pipeline." },
        ],
        faqs: [
            { question: "What SQL dialect does it expect?", answer: "Standard SQL is best supported; some database-specific syntax may not parse correctly." },
            { question: "Does it run my SQL against a real database?", answer: "No, it only parses the SQL text to build a diagram — nothing is executed against any database." },
            { question: "Can I visualize a query without also defining its tables?", answer: "Yes, the Query tab visualizes SELECT statements independently of the ER diagram." },
        ],
        relatedHrefs: ["/editor", "/draw", "/code-video"],
    },

    "/code-video": {
        toolName: "Code Typing Video Generator",
        pagePath: "/code-video",
        what: "The Code Typing Video Generator turns a pasted code snippet into a typing-animation clip — a syntax-highlighted, macOS-style code window that types itself out with a realistic human rhythm. Pick a syntax theme, background, typing speed, resolution, and frame rate, scrub through the animation with playback controls, then export it as an MP4 (up to 4K at 120fps) or grab a PNG of the finished code block. Rendering happens with WebCodecs and canvas directly in your browser, so the code never leaves your machine.",
        steps: [
            "Paste your code into the source editor on the left and pick its language.",
            "Choose a syntax theme, background, window style, and typing speed from the settings panel.",
            "Pick an export resolution (up to 4K, landscape or vertical) and frame rate (up to 120fps).",
            "Use the play/pause button and scrubber under the preview to check the animation before exporting.",
            "Click Export Video to render and download an MP4 (or WebM, on browsers without WebCodecs), or Download PNG to save the fully-typed code block as an image.",
        ],
        errors: [
            { title: "Export video is grayed out", description: "It's disabled until the video font finishes loading — this only takes a moment on first load." },
            { title: "Export failed at 4K/120fps", description: "Some browsers can't hardware-encode that exact resolution/frame-rate combination. Try a lower frame rate (60fps) or resolution (1080p), or use an up-to-date Chrome/Edge build." },
            { title: "Video exported as WebM instead of MP4", description: "Your browser doesn't support the WebCodecs video encoder used for fast MP4 export, so it fell back to a real-time WebM recording — the output is still a valid, playable video." },
        ],
        faqs: [
            { question: "Does my code get uploaded anywhere to render the video?", answer: "No. Tokenizing, animating, and encoding all happen locally in your browser using Canvas and the WebCodecs API — nothing is sent to a server." },
            { question: "What's the maximum resolution and frame rate?", answer: "Up to 4K (3840×2160, or 2160×3840 vertical) at up to 120fps, limited by what your browser's video encoder supports at that combination." },
            { question: "Can I export a still image instead of a video?", answer: "Yes — Download PNG renders the fully-typed code block, auto-sized to fit every line, as a shareable image." },
            { question: "Which languages are supported for syntax highlighting?", answer: "JavaScript, TypeScript (including JSX/TSX), Python, Java, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, SQL, JSON, YAML, Bash, HTML, CSS, and Markdown." },
            { question: "Why does the typing look human instead of a robotic constant speed?", answer: "Each character's delay is randomized within a range around your chosen typing speed, with pauses after newlines and faster spacing on whitespace, so the animation reads like a real person typing." },
        ],
        relatedHrefs: ["/editor", "/draw", "/sql-visualization"],
    },

    "/uml": {
        toolName: "UML Diagram Editor",
        pagePath: "/uml",
        what: "The UML Diagram Editor turns plain-text diagram descriptions into UML diagrams as you type: class, sequence, activity, state and use case diagrams. It uses Mermaid syntax, so the same text works in GitHub, GitLab and many documentation tools, and the diagram is rendered in your browser without uploading anything. Diagrams-as-text are easy to review in pull requests and keep in version control next to the code they describe.",
        steps: [
            "Pick a starting point from Examples, or start typing your own diagram in the editor.",
            "The preview re-renders shortly after you stop typing.",
            "If the text has a mistake, the error message names the line, and the last working diagram stays visible.",
            "Download the result as an SVG for documents and wikis, or as a PNG for slides and chat.",
            "Use Copy to put the diagram source on your clipboard and paste it into a README or pull request.",
        ],
        errors: [
            { title: "Parse error on line N", description: "The line named in the message doesn't match the diagram's syntax, often a missing arrow, an unclosed bracket or brace, or a keyword written differently (for example sequenceDiagram is one word)." },
            { title: "No diagram type detected", description: "The first line must name the diagram type: classDiagram, sequenceDiagram, flowchart TD (activity), stateDiagram-v2 or usecase-beta." },
            { title: "Labels with special characters break the diagram", description: "Wrap labels that contain brackets, colons or quotes in double quotes, for example A[\"Total: $10 (incl. tax)\"]." },
        ],
        faqs: [
            { question: "Which UML diagrams are supported?", answer: "Class, sequence, activity (flowchart), state and use case diagrams. Use case diagrams use Mermaid's newer usecase-beta syntax, which may still change." },
            { question: "Is my diagram uploaded to a server?", answer: "No. Mermaid parses and renders the diagram in your browser, and the text is only kept in this browser tab's session storage." },
            { question: "Can I use the same text on GitHub?", answer: "Yes. GitHub, GitLab and many Markdown tools render Mermaid code blocks, so you can paste the source into a fenced block marked mermaid. Very new diagram types such as usecase-beta may need a recent Mermaid version on those sites." },
            { question: "Does it support PlantUML syntax?", answer: "No. PlantUML needs a server to render, while Mermaid runs entirely in the browser. Most PlantUML class and sequence diagrams translate to Mermaid with small syntax changes." },
            { question: "Can I export a high-resolution image?", answer: "SVG export is vector, so it stays sharp at any size. PNG export is rendered at twice the on-screen size." },
        ],
        relatedHrefs: ["/draw", "/sql-visualization", "/code-visualizer", "/editor"],
    },

    "/code-visualizer": {
        toolName: "Code Visualizer",
        pagePath: "/code-visualizer",
        what: "The Code Visualizer runs a short JavaScript or Python program one step at a time and draws what happens: the line being executed, the call stack with each frame's local variables, and the objects and arrays on the heap with arrows for references. It is built for understanding recursion, closures, and aliasing bugs, and for teaching how code actually executes. JavaScript runs in a sandboxed interpreter and Python runs on Pyodide (CPython compiled to WebAssembly), both inside your browser.",
        steps: [
            "Pick JavaScript or Python, then write code in the editor or load the sample program.",
            "The program is traced automatically shortly after you stop typing.",
            "Step forward and backward through execution, or drag the step slider to jump anywhere in the run.",
            "Watch the highlighted line, the call stack frames, and the heap diagram change at each step.",
            "Read printed output in the output panel; runtime errors are reported with their message below it.",
        ],
        errors: [
            { title: "Trace stopped early", description: "Tracing records at most 2,000 steps so infinite loops can't freeze the tab. Shrink the input (for example a smaller n for a recursive function) to see the whole run." },
            { title: "Python takes a few seconds the first time", description: "The Python runtime (Pyodide, several megabytes) downloads once and is then cached by the browser. Your code still runs locally; only the runtime is fetched." },
            { title: "Import or module not found", description: "Only the standard library is available. Third-party packages, network access, and file system access are not supported in the visualizer." },
        ],
        faqs: [
            { question: "Is my code sent to a server to run?", answer: "No. JavaScript is interpreted in the browser and Python runs on Pyodide, a WebAssembly build of CPython, in your browser tab." },
            { question: "Which languages are supported?", answer: "JavaScript and Python. Stick to standard-library code; DOM APIs, network calls and third-party packages aren't available while tracing." },
            { question: "How is this different from a normal debugger?", answer: "A debugger pauses a running program; the visualizer records every step first, so you can move backward as well as forward and see references between objects drawn as arrows." },
            { question: "Why is there a step limit?", answer: "Recording every step of a long-running program would use a lot of memory, so traces stop after 2,000 steps. That is enough for typical teaching examples and interview-style problems." },
        ],
        relatedHrefs: ["/editor", "/code-video", "/sql-visualization"],
    },

    "/video-editor": {
        toolName: "Video Editor",
        pagePath: "/video-editor",
        what: "The Video Editor trims a clip and applies simple corrections (brightness, contrast, saturation, grayscale, sepia, invert, rotation, and flips), then exports the result as a WebM video. The video is decoded, filtered on a canvas, and re-encoded with your browser's built-in MediaRecorder, so the file is never uploaded.",
        steps: [
            "Open a video file from your device.",
            "Set the trim start and end points on the timeline.",
            "Adjust color, rotation, flip, and volume; the preview updates live.",
            "Export the clip and wait while it records in real time.",
            "Download the finished WebM file.",
        ],
        errors: [
            { title: "Export button is unavailable", description: "Exporting needs MediaRecorder and canvas capture support. Current Chrome, Edge, and Firefox support both; some older or embedded browsers do not." },
            { title: "Export takes as long as the clip", description: "Encoding happens by playing the trimmed section in real time, so a 30-second clip takes about 30 seconds. Keep the tab in the foreground while it runs." },
            { title: "The video won't open", description: "The browser has to be able to play the file natively. If a codec isn't supported (some HEVC/H.265 or ProRes files), convert it to MP4 (H.264) or WebM first." },
        ],
        faqs: [
            { question: "Is my video uploaded?", answer: "No. Decoding, filtering, and encoding all happen in your browser tab; nothing leaves your device." },
            { question: "What format does it export?", answer: "WebM (VP9 or VP8 video with Opus audio, depending on what your browser supports). WebM plays in all modern browsers and in VLC." },
            { question: "Is there a file size limit?", answer: "There is no fixed limit, but the whole clip is processed in memory, so very long or very high-resolution videos may be slow on low-memory devices." },
            { question: "Can I add text, music, or join multiple clips?", answer: "Not currently. The editor handles one clip at a time with trimming, color adjustments, rotation, flips, and volume." },
        ],
        relatedHrefs: ["/image-editor", "/code-video", "/draw"],
    },

    "/image-editor": {
        toolName: "Image Editor",
        pagePath: "/image-editor",
        what: "The Image Editor crops, resizes, and rotates images and adjusts brightness, contrast, saturation, and blur, with grayscale, sepia, and invert filters. Edits are applied on an HTML canvas in your browser and exported as PNG or JPEG with an adjustable quality setting.",
        steps: [
            "Open an image from your device.",
            "Crop by dragging the crop box, or resize by entering new dimensions.",
            "Rotate or flip the image and adjust the color sliders.",
            "Choose PNG for lossless output or JPEG with a quality level for smaller files.",
            "Export and download the edited image.",
        ],
        errors: [
            { title: "Exported JPEG has a black background", description: "JPEG has no transparency, so transparent areas are flattened. Export as PNG to keep transparency." },
            { title: "The image won't open", description: "The file must be an image format your browser can display, such as PNG, JPEG, WebP, GIF, or AVIF. HEIC photos from iPhones may need converting first in some browsers." },
        ],
        faqs: [
            { question: "Are my images uploaded?", answer: "No. Every edit happens on a canvas in your browser and the export is generated locally." },
            { question: "Does exporting keep the photo's EXIF metadata?", answer: "No. Canvas exports contain only pixel data, so camera details and GPS location are removed, which is useful before sharing a photo publicly." },
            { question: "PNG or JPEG: which should I choose?", answer: "PNG is lossless and keeps transparency, which suits screenshots and graphics. JPEG produces much smaller files for photos; lower the quality setting to shrink them further." },
            { question: "Can I undo an edit?", answer: "Use Reset adjustments to clear the color sliders, or Reset all to return to the image as it was opened. The original file on your device is never modified." },
        ],
        relatedHrefs: ["/video-editor", "/draw", "/code-video"],
    },
    "/qr": {
        toolName: "QR Code Generator",
        pagePath: "/qr",
        what: "The QR Code Generator turns a link, plain text, an email address, a phone number or Wi-Fi login details into a QR code you can print or share. You pick the colors, see a live preview as you type, and download the code as a PNG (up to 4096 pixels) or as a scalable SVG for print. The code is drawn in your browser, so the Wi-Fi password or link you enter is never sent anywhere.",
        steps: [
            "Choose what the code should hold: Text or URL, Email, Phone, or Wi-Fi.",
            "For a list, choose One per line to get a code for every line. For very long text, choose Split long text.",
            "Pick how much damage the code should survive. Higher levels still scan with a scratch or logo on top, but hold less.",
            "Pick the colors and the PNG size, up to 4096 pixels. Keep strong contrast so phones can scan it.",
            "Download PNG or SVG. Several codes arrive together in one ZIP file.",
        ],
        errors: [
            { title: "One QR code at this setting holds up to 2331 UTF-8 bytes", description: "Choose the Low damage level to fit up to 2,953 bytes, or split the text into several codes. Non-English characters take 2 to 4 bytes each." },
            { title: "The code does not scan", description: "Use a dark color on a light background and keep the empty border. Codes with a lot of text have tiny squares, so print them larger or split the text." },
        ],
        faqs: [
            { question: "How much can one QR code hold?", answer: "Up to 7,089 digits, 4,296 capital letters and digits, or 2,953 other characters. Those are the limits of the QR standard itself, not of this tool." },
            { question: "Can I make many QR codes at once?", answer: "Yes. Choose One per line and paste your list. You can make up to 200 codes at a time and download them all as a ZIP file." },
            { question: "Do these QR codes expire?", answer: "No. The data is stored in the code itself, not on a server, so the code works for as long as the link or text inside it is valid." },
            { question: "PNG or SVG: which should I download?", answer: "PNG is easiest for documents, chats and websites. SVG is a vector file that stays sharp at any size, so use it for posters and print." },
        ],
        relatedHrefs: ["/crypto", "/password", "/encoder-decoder", "/image-editor"],
    },

    "/api-client": {
        toolName: "API Client",
        pagePath: "/api-client",
        privacy: "Requests go straight from your browser to the API you call. Web Utils does not proxy, log or store them. Your request history is kept only in this browser's local storage.",
        what: "The API Client is a lightweight Postman-style tool for testing HTTP APIs from the browser. Send GET, POST, PUT, PATCH, DELETE, HEAD and OPTIONS requests with query parameters, headers and a JSON or plain-text body, then inspect the status, headers and response body. It can also copy any request as a cURL command.",
        steps: [
            "Pick the HTTP method and enter the request URL.",
            "Add query parameters and headers in the Params and Headers tabs.",
            "For POST, PUT or PATCH, choose JSON or Plain text in the Body tab and enter the payload.",
            "Press Send, or Ctrl+Enter, and read the status, response headers and body.",
            "Copy the request as cURL to run it in a terminal, or reopen it later from the history list.",
        ],
        errors: [
            { title: "The request failed before a response arrived", description: "Usually the server does not allow cross-origin (CORS) requests from a browser, or it is unreachable. The same request can still work from cURL, which does not enforce CORS. Copy it as cURL to check." },
            { title: "Mixed content blocked", description: "An https page cannot call a plain http API. Use the https URL of the API, or test it with the copied cURL command." },
        ],
        faqs: [
            { question: "Do my requests go through a Web Utils server?", answer: "No. The browser sends them directly to the URL you enter. That is also why some APIs fail here: they do not send the CORS headers browsers require." },
            { question: "Where is my request history stored?", answer: "In your browser's local storage on this device. Use Clear history to remove it." },
            { question: "Can I export a request to use elsewhere?", answer: "Yes. Copy it as a cURL command and paste it into a terminal, a script or another API tool." },
            { question: "Is it safe to use API keys here?", answer: "Keys are sent only to the API you call and kept only in this browser's history. Avoid production secrets on a shared computer, and clear the history when you are done." },
        ],
        relatedHrefs: ["/json-formatter", "/encoder-decoder", "/signature"],
    },

    "/signature": {
        toolName: "Digital Signature Tool",
        pagePath: "/signature",
        what: "The Digital Signature Tool creates a key pair, signs text or a file, and verifies signatures with the Web Crypto API built into your browser. It supports ECDSA P-256 with SHA-256, ECDSA P-384 with SHA-384, Ed25519 and RSA-PSS 2048 with SHA-256. Use it to learn how signatures work, test signature code, or check that a message or file has not been changed.",
        steps: [
            "Choose an algorithm and click Generate new key pair, or paste an existing private key in PEM format.",
            "Enter the text to sign, or choose a file. Files are read in this tab and never uploaded.",
            "Sign it and copy the base64 signature.",
            "To verify, paste the public key, the same text or file, and the signature, then run Verify.",
            "Copy or download the keys if you want to reuse them.",
        ],
        errors: [
            { title: "Generate a key pair or paste a private key first", description: "Signing needs a private key. Generate one, or paste a PEM private key that matches the selected algorithm." },
            { title: "The signature is not valid base64", description: "The pasted signature has characters outside base64, often from a line break or a URL-safe encoding. Paste it exactly as produced." },
            { title: "Verification fails for data you just signed", description: "One changed character, a trailing newline or a different algorithm makes the check fail. Use the same algorithm and the exact same input." },
        ],
        faqs: [
            { question: "Are my private keys sent anywhere?", answer: "No. Keys are generated and used by your browser's Web Crypto API and stay on this page. Copy them somewhere safe if you need them later." },
            { question: "Which algorithm should I pick?", answer: "Ed25519 gives short keys and fast signatures. ECDSA P-256 is the most widely supported. RSA-PSS suits systems that require RSA." },
            { question: "What does a valid result prove?", answer: "That this exact data was signed by whoever holds the private key matching the public key. It does not prove who that person is; that needs a certificate or another trusted way to share the public key." },
        ],
        relatedHrefs: ["/hash-generator", "/crypto", "/password", "/encoder-decoder"],
    },

    "/ai-image-checker": {
        toolName: "AI Image Checker",
        pagePath: "/ai-image-checker",
        what: "The AI Image Checker reads the labels that AI generators and editing apps write into image files. It looks for C2PA Content Credentials, the IPTC digital source type in XMP (which marks media created by a generative AI model), generator settings stored in PNG text chunks, and generator names such as DALL·E, Midjourney or Stable Diffusion in EXIF. It does not analyse the pixels, so it shows what a file says about itself.",
        steps: [
            "Drop a PNG, JPEG or WebP image, paste it, or click to choose one.",
            "Read the result: each marker found, where it was found, and what it means.",
            "Look at the raw metadata text to see exactly what the verdict is based on.",
            "If a C2PA manifest is found, open the file in a Content Credentials verifier for the signed edit history.",
        ],
        errors: [
            { title: "No markers found", description: "Screenshots, re-saving and most social networks strip metadata, so a missing marker does not prove the image is real. It only means the file carries no label." },
            { title: "The file is not read", description: "Only PNG, JPEG and WebP are supported. Convert other formats first, keeping the metadata." },
        ],
        faqs: [
            { question: "Can this prove an image was made by AI?", answer: "No tool can prove it from metadata alone. A marker shows the file says it came from a generator. The lack of one is not evidence either way." },
            { question: "Does it detect invisible watermarks like SynthID?", answer: "No. Watermarks hidden in the pixels need the vendor's own detector and cannot be read in a browser." },
            { question: "Is my image uploaded?", answer: "No. The file is read in your browser tab." },
            { question: "What is C2PA?", answer: "C2PA (Content Credentials) is an open standard for signed provenance data. Cameras, Adobe tools and some AI generators attach it to record how an image was made and edited." },
        ],
        relatedHrefs: ["/image-editor", "/signature", "/hash-generator"],
    },

    "/system-design": {
        toolName: "System Design Diagram Tool",
        pagePath: "/system-design",
        what: "The System Design Diagram Tool helps you sketch software architecture: clients, DNS, CDNs, load balancers, API gateways, services, workers, databases, caches, queues, event streams and more. Start from a template (three-tier web app, URL shortener, chat or media upload pipeline) or a blank canvas, connect the boxes, and export the result as SVG for docs or JSON to edit later. It is handy for interview practice and design reviews.",
        steps: [
            "Pick a template or start from a blank canvas.",
            "Drag components from the palette onto the canvas.",
            "Drag between the edges of two boxes to connect them. Select a box or a connection and press Delete to remove it.",
            "Your diagram is saved in this browser automatically, so you can come back to it.",
            "Export SVG for documents and slides, or Save JSON to keep an editable copy you can open again.",
        ],
        errors: [
            { title: "A diagram needs \"nodes\" and \"edges\" arrays", description: "The JSON file you opened was not saved by this tool, or was edited by hand. Open a file created with Save JSON." },
            { title: "My diagram is gone on another device", description: "Autosave uses this browser's local storage. Save JSON to move a diagram between devices or browsers." },
        ],
        faqs: [
            { question: "Is this good for system design interview practice?", answer: "Yes. The palette covers the building blocks interviews expect, and the templates show common patterns such as a URL shortener and a chat service." },
            { question: "Can I put the diagram in a document?", answer: "Export SVG. It stays sharp at any size and works in Google Docs, Notion, Confluence and slide decks." },
            { question: "Is my diagram stored online?", answer: "No. It is kept in this browser's local storage, plus any JSON or SVG files you download." },
        ],
        relatedHrefs: ["/draw", "/uml", "/code-visualizer"],
    },

    "/circuit": {
        toolName: "Circuit Simulator",
        pagePath: "/circuit",
        what: "The Circuit Simulator lets you build and run electronic circuits in the browser. The analog mode has batteries, AC sources, resistors, capacitors, inductors, diodes, LEDs, NPN and PNP transistors, potentiometers, bulbs, motors, buzzers and fuses, plus voltmeters, ammeters and an oscilloscope. The logic mode has gates, flip-flops, clocks and a timing diagram. Ready-made examples, from an LED with a resistor to a 4-bit counter with a 7-segment display, help students see how circuits behave.",
        steps: [
            "Choose the analog or logic simulator.",
            "Start from an example circuit, or click parts in the list to add them.",
            "Drag from the dot on one part to the dot on another to add a wire. Drop a wire on another wire to join them, or double-click a wire to bend it.",
            "Select a part to change its values, such as resistance or capacitance.",
            "Open Results for every part's voltage, current and power, or the truth table and timing diagram in logic mode.",
        ],
        errors: [
            { title: "Nothing happens when the circuit runs", description: "Analog circuits need a closed loop back to the source. Open Results: it lists parts with loose ends and points out an open switch or a backwards diode." },
        ],
        faqs: [
            { question: "Is this suitable for learning electronics?", answer: "Yes. The examples cover series and parallel bulbs, RC charging, rectifiers, transistors, adders and counters, and you can change values and watch the effect." },
            { question: "Is my circuit saved?", answer: "Yes, in this browser on this device as you work. Use Save file to keep a copy or move it to another device, and Download PNG for a picture." },
            { question: "Can it simulate digital logic?", answer: "Yes. The logic mode has gates, D and JK flip-flops, clocks and outputs, with a timing diagram of the signals." },
            { question: "Do I need to install anything?", answer: "No. The simulator runs in the browser tab." },
        ],
        relatedHrefs: ["/code-visualizer", "/draw", "/system-design"],
    },

    "/network-simulator": {
        toolName: "Network Simulator",
        pagePath: "/network-simulator",
        what: "The Network Simulator lets you build a small computer network and see how data crosses it. Add PCs, laptops, servers, printers, switches, hubs, routers and Wi-Fi access points, connect them, and give them IP addresses. Then send a ping, run a traceroute, open a web page or request an address with DHCP, and follow each packet from device to device. When something doesn't arrive, the page says where it stopped and why. It suits students learning IP addressing, subnets and routing, and teachers who want to show them.",
        steps: [
            "Open an example, or click devices in the list to add them.",
            "Drag from the dot under one device to another device to connect them with a cable.",
            "Select a device to set its IP address, default gateway and DNS server. Fill in suggests a free address that fits the network it is connected to.",
            "Choose ping, traceroute, web page or DHCP, pick the sender and the target, and press Send.",
            "Watch the packets move, and select a row in the packet log to go back to that moment. On wide screens each row also shows the IP addresses, MAC addresses and TTL.",
            "Select a switch, router or computer again to see what it has learned in its MAC address, ARP and routing tables.",
        ],
        examples: [
            { title: "Seeing ARP in the office network", body: "Open the Office network example and ping 192.168.1.20 from PC1. PC1 first asks \"Who has 192.168.1.20?\", the switch passes the question to every other device, and only the printer answers. Send the ping again and the question is gone, because PC1 now has the printer's MAC address in its ARP table." },
            { title: "Following a traceroute through three routers", body: "In the Three routers example, a traceroute from PC1 to 192.168.2.10 lists 192.168.1.1, 10.1.0.2, 10.2.0.2 and then 192.168.2.10. Each try starts with a TTL one higher than the last, so it gets one router further before it runs out." },
        ],
        limits: [
            "This is a simplified model for learning. It has no VLANs, NAT, firewalls, IPv6, spanning tree or routing protocols such as OSPF; routes between routers are entered by hand.",
            "Nothing touches your real network. The simulator can't ping real devices, open real websites or test your internet connection.",
            "Every cable takes one step, so there is no bandwidth, delay or random packet loss. Opening a TCP connection is shown as a request and an answer, not the full three-way handshake.",
            "A Wi-Fi access point works like a switch. Signal strength, passwords and interference are left out.",
        ],
        errors: [
            { title: "A device asked who has an address, and nobody answered", description: "No device on that network uses the address, or the one that does is switched off or not connected. If the address is the default gateway, compare it with the router's port: a gateway of 192.168.1.254 fails when the router is 192.168.1.1." },
            { title: "The other device is on another network", description: "A computer needs a default gateway to send anything outside its own network. Set it to the address of the router port on the computer's side, and do the same for the computer at the other end so its reply can come back." },
            { title: "A router has no route", description: "A router only knows the networks on its own ports. Select it and add a static route with the far network, such as 192.168.2.0/24, and the address of the next router. The routers on the way back need a route too." },
            { title: "The switches are cabled in a circle", description: "Two paths between the same switches make a broadcast go round without end, because there is no spanning tree here to block one of them. Remove one cable. Check settings names a switch in the circle." },
        ],
        faqs: [
            { question: "What is the difference between a switch, a hub and a router?", answer: "A hub repeats everything to every port. A switch learns which device is on which port and sends packets only there. A router joins different networks and picks the way from its routing table. Send the same ping through each one to see the difference." },
            { question: "How do I give a device an address automatically?", answer: "Give a router or server an IP address, switch on its DHCP server, then select the computer and choose Use DHCP. The computer asks the whole network and takes the first free address offered. Without a DHCP server, use Fill in." },
            { question: "How do I open a web page by name?", answer: "You need a server with the web server switched on, and a DNS server that lists the name with that server's address. Set the DNS server on the computer, then open the name. The Opening a website example has all of this ready." },
            { question: "Can I type router commands?", answer: "No. Addresses, routes and services are set in the panel of each device, so you can learn the ideas without a vendor's command line." },
            { question: "Is my network saved?", answer: "Yes, in this browser on this device as you work. Use Save file to keep a copy or move it to another device, and Download PNG for a picture." },
        ],
        relatedHrefs: ["/circuit", "/network-tools", "/draw"],
    },

    "/word-counter": {
        toolName: "Word Counter",
        pagePath: "/word-counter",
        what: "Word Counter counts words, characters (with and without spaces), lines, sentences and paragraphs as you type, and estimates reading time at about 238 words per minute. It helps with essays, articles, SEO titles and descriptions, and social posts that have length limits. Text is counted in your browser and is never sent anywhere.",
        steps: [
            "Type or paste your text into the box.",
            "Read the counts below it; they update as you type.",
            "Edit until you hit the word or character limit you need.",
        ],
        errors: [
            { title: "Sentence count looks too low", description: "A sentence is counted when it ends with ., ! or ?. Headings and bullet points without end punctuation are not counted as sentences." },
            { title: "Character count differs from another tool", description: "Characters are counted as Unicode code points, so most emoji and accented letters count as one. Some tools count UTF-16 units instead, which counts many emoji as two." },
        ],
        faqs: [
            { question: "How is a word counted?", answer: "Any run of characters between spaces or line breaks counts as one word, so hyphenated words and URLs count as one." },
            { question: "How is reading time calculated?", answer: "Word count divided by 238, a common average adult reading speed, rounded to whole minutes." },
            { question: "Is my text stored or uploaded?", answer: "No. Counting happens in your browser and nothing is saved." },
        ],
        relatedHrefs: ["/case-converter", "/markdown-preview", "/text-tools"],
    },

    "/case-converter": {
        toolName: "Case Converter",
        pagePath: "/case-converter",
        what: "Case Converter changes text between UPPER CASE, lower case, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case and CONSTANT_CASE. Writers use it to fix headings, and developers use it to rename variables, keys and file names between naming conventions. Conversion happens in your browser.",
        steps: [
            "Paste your text into the input box.",
            "Choose the target case from the list.",
            "Copy the converted text from the result box.",
        ],
        errors: [
            { title: "camelCase merges words I wanted apart", description: "Code cases join words and drop spaces and punctuation by design. Use Title or Sentence case for normal text." },
        ],
        faqs: [
            { question: "What is the difference between camelCase and PascalCase?", answer: "camelCase starts with a lowercase letter (userName); PascalCase capitalises the first word too (UserName)." },
            { question: "When should I use snake_case or kebab-case?", answer: "snake_case is common for Python variables and database columns; kebab-case for URLs, CSS classes and file names. CONSTANT_CASE is used for constants and environment variables." },
            { question: "Is my text uploaded?", answer: "No. It is converted in your browser tab." },
        ],
        relatedHrefs: ["/word-counter", "/encoder-decoder"],
    },

    "/hash-generator": {
        toolName: "Hash Generator",
        pagePath: "/hash-generator",
        what: "The Hash Generator computes SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text with the Web Crypto API built into your browser, shown as a lowercase hexadecimal string. Use it to check a checksum, compare two pieces of text, or create a test value for code. The text is UTF-8 encoded and never leaves your device.",
        steps: [
            "Paste or type the text to hash.",
            "Choose the algorithm: SHA-1, SHA-256 (default), SHA-384 or SHA-512.",
            "Click Hash.",
            "Copy the hexadecimal hash from the result box.",
        ],
        errors: [
            { title: "The hash does not match another tool", description: "Any difference in the input changes the hash completely, including a trailing newline or space, Windows line endings, or a different text encoding. Check that the input is byte-for-byte identical." },
        ],
        faqs: [
            { question: "Which algorithm should I use?", answer: "SHA-256 for almost everything. SHA-1 is broken for security uses and is only here for legacy checksums." },
            { question: "Can I hash a file?", answer: "This tool hashes text. To verify a download, use your operating system's command, for example sha256sum on Linux or Get-FileHash in PowerShell." },
            { question: "Can I hash passwords with SHA-256?", answer: "Not for storage. Passwords need a slow, salted algorithm such as bcrypt, scrypt or Argon2. Plain SHA hashes are too fast to resist guessing." },
            { question: "Is MD5 supported?", answer: "No. MD5 is not in the browser's Web Crypto API and is unsafe for security. Use SHA-256." },
        ],
        relatedHrefs: ["/encoder-decoder", "/signature", "/password", "/crypto"],
    },

    "/zip-extractor": {
        toolName: "ZIP Extractor",
        pagePath: "/zip-extractor",
        what: "The ZIP Extractor opens a .zip archive in your browser and downloads each file inside it. It is handy on a computer where you cannot install software, or for a quick look at an archive. The archive is unpacked with fflate on your device and is never uploaded.",
        steps: [
            "Drop a .zip file on the page or click Choose file.",
            "Click Extract.",
            "Allow multiple downloads if your browser asks; each file in the archive downloads separately.",
        ],
        errors: [
            { title: "The browser blocks some downloads", description: "Browsers ask before a page downloads many files at once. Allow multiple downloads for this site and try again." },
            { title: "The archive cannot be read", description: "Password-protected zips and other formats such as RAR or 7z are not supported." },
        ],
        faqs: [
            { question: "Are my files uploaded?", answer: "No. The zip is unpacked in your browser tab." },
            { question: "Can I create a zip too?", answer: "Yes, with the ZIP Maker tool." },
        ],
        relatedHrefs: ["/zip-maker", "/pdf-editor"],
    },

    "/code-to-image": {
        toolName: "Code To Image",
        pagePath: "/code-to-image",
        what: "Code To Image turns source code into a polished, syntax-highlighted image for slides, documentation and social posts. It detects the language automatically, offers 8 colour themes, gradient or transparent backdrops, macOS, minimal or frameless window styles, line numbers and highlighted lines, and exports PNG, SVG, WebP or JPEG at 1×, 2× or 3× scale.",
        steps: [
            "Paste your code into the editor; the language is detected automatically, or choose it yourself.",
            "Pick a theme, backdrop and window style.",
            "Turn on line numbers and list any lines to highlight, such as 3-5,8.",
            "Choose the export format and scale.",
            "Download the image, or copy it straight to the clipboard.",
        ],
        errors: [
            { title: "Code exceeds the character limit", description: "Very long snippets make large, slow images. Trim the code to the part you want to show." },
            { title: "Copy image is not available", description: "Copying images needs clipboard support that some browsers lack. Download the PNG instead." },
        ],
        faqs: [
            { question: "Which format should I choose?", answer: "PNG for crisp sharing, SVG for documents that need to scale, WebP for smaller files on the web, and JPEG when a tool doesn't accept the others." },
            { question: "Why use 2× or 3× scale?", answer: "Higher scales render more pixels, so text stays sharp on high-resolution screens and in slides." },
            { question: "Can I make the background transparent?", answer: "Yes. Choose the transparent backdrop and export as PNG, SVG or WebP. JPEG doesn't support transparency." },
            { question: "Is my code uploaded?", answer: "No. Highlighting and rendering happen in your browser." },
        ],
        relatedHrefs: ["/code-formatter", "/json-formatter", "/editor"],
    },

    "/csv-to-xlsx": {
        toolName: "CSV to Excel",
        pagePath: "/csv-to-xlsx",
        what: "CSV to Excel converts comma-separated text into a real Excel workbook (.xlsx) that opens in Excel, Google Sheets, Numbers and LibreOffice. Paste the CSV and download the workbook; quoted fields that contain commas or line breaks are kept intact.",
        steps: [
            "Paste your CSV into the input box; the first row is usually the column headings.",
            "Check that each row has the same number of fields.",
            "Press the convert button to download table.xlsx.",
            "Open the workbook in Excel or upload it to Google Sheets.",
        ],
        errors: [
            { title: "Everything lands in one column", description: "The data is separated by semicolons or tabs, not commas. Convert the delimiter first, then paste it again." },
            { title: "Rows are misaligned", description: "A field contains a comma or line break without quotes around it. Wrap such fields in double quotes." },
        ],
        faqs: [
            { question: "Are leading zeros kept?", answer: "Values are written as they appear in the CSV; check columns like ZIP codes or IDs after opening, since spreadsheet apps may reformat numbers." },
            { question: "Can I convert Excel back to CSV?", answer: "Yes, with the Excel to CSV tool." },
            { question: "Is my data uploaded?", answer: "No. The workbook is built in your browser tab." },
        ],
        relatedHrefs: ["/xlsx-to-csv", "/excel-viewer", "/csv-viewer", "/json-formatter"],
    },

    "/xlsx-to-csv": {
        toolName: "Excel to CSV",
        pagePath: "/xlsx-to-csv",
        what: "Excel to CSV exports the sheets of an .xlsx workbook as CSV files. A workbook with one sheet downloads as a single CSV named after the sheet; a workbook with several sheets downloads as a zip containing one CSV per sheet, so no data is left behind.",
        steps: [
            "Choose the .xlsx workbook you want to convert.",
            "Press the convert button.",
            "Get the CSV for a single-sheet workbook, or sheets.zip with one CSV per sheet.",
            "Open the CSV in any spreadsheet app or import it into a database.",
        ],
        errors: [
            { title: "The file can't be read", description: "Only modern .xlsx workbooks are supported. Re-save older .xls files as .xlsx in Excel or LibreOffice first." },
            { title: "Formulas show values, not formulas", description: "CSV stores plain values, so each cell holds the last calculated result of its formula." },
        ],
        faqs: [
            { question: "What happens to formatting?", answer: "CSV has no formatting, colours, merged cells or charts; only cell values are exported." },
            { question: "Why did I get a zip file?", answer: "Your workbook has more than one sheet, and CSV can only hold one table, so each sheet becomes its own CSV." },
            { question: "Is my workbook uploaded?", answer: "No. It is read and converted in your browser tab." },
        ],
        relatedHrefs: ["/csv-to-xlsx", "/excel-viewer", "/pdf-editor", "/csv-viewer"],
    },

    "/excel-viewer": {
        toolName: "Excel Viewer",
        pagePath: "/excel-viewer",
        what: "The Excel Viewer opens an .xlsx workbook in your browser and shows each sheet as a table, without Excel or an account. Switch between sheets to read their contents, which is useful on a computer without Office or for a quick look at a file someone sent you.",
        steps: [
            "Choose the .xlsx workbook you want to open.",
            "Wait a moment while the workbook is read.",
            "Switch between sheets with the buttons above the table.",
            "Scroll the table to read the rows.",
        ],
        errors: [
            { title: "The workbook can't be opened", description: "The file may be an older .xls file, password-protected or damaged. Save it as .xlsx without a password and try again." },
            { title: "Formulas show results only", description: "The viewer displays the stored value of each cell, not the formula behind it." },
        ],
        faqs: [
            { question: "Can I edit the workbook?", answer: "No, the viewer is read-only. Use Excel to CSV to get editable data." },
            { question: "Are charts and images shown?", answer: "No. Only cell values are displayed." },
            { question: "Is the file uploaded?", answer: "No. The workbook is opened in your browser tab and nothing is sent to a server." },
        ],
        relatedHrefs: ["/xlsx-to-csv", "/pdf-editor", "/csv-to-xlsx", "/csv-viewer"],
    },

    "/zip-maker": {
        toolName: "Zip Maker",
        pagePath: "/zip-maker",
        what: "Zip Maker packs files into a single .zip archive in your browser. Add as many files as you like and download archive.zip, which every operating system can open without extra software. It is a quick way to bundle files for email or upload without installing an archiver.",
        steps: [
            "Add the files you want to include.",
            "Check the list of files to be archived.",
            "Press the button to create and download archive.zip.",
            "Send or upload the zip; the recipient can open it with the built-in tools on Windows, macOS or Linux.",
        ],
        errors: [
            { title: "Add a file first", description: "The archive needs at least one file. Choose or drop files, then create the zip again." },
            { title: "The browser runs out of memory", description: "Very large files are held in memory while zipping. Split the job into several smaller archives." },
        ],
        faqs: [
            { question: "Can I password-protect the zip?", answer: "Not with this tool. Archives are created without encryption." },
            { question: "Can I add folders?", answer: "Add the files themselves; they are stored at the top level of the archive." },
            { question: "Are my files uploaded?", answer: "No. The archive is built in your browser tab and downloaded straight to your device." },
            { question: "How do I open a zip?", answer: "Double-click it on most systems, or use the Zip Extractor tool." },
        ],
        relatedHrefs: ["/zip-extractor", "/pdf-editor"],
    },

    "/image-combiner": {
        toolName: "Image Combiner",
        pagePath: "/image-combiner",
        what: "Image Combiner joins two images into one PNG: side by side, stacked top to bottom, or with the second image laid over the first. Use it for before-and-after comparisons, joining two screenshots, or a simple watermark. The images are combined in your browser and never uploaded.",
        steps: [
            "Drop two images on the page or click Choose images. The first goes on the left or on top.",
            "Choose a Layout: Side by side, Stacked (top to bottom) or Overlay.",
            "Set the gap between images in pixels, or the second image's opacity for Overlay.",
            "Click Combine images, check the preview, then download the PNG.",
        ],
        errors: [
            { title: "Image Combiner joins two images", description: "It takes exactly two images. Remove one to add another." },
            { title: "Only image files can be combined", description: "Other file types were skipped. Use PNG, JPEG or WebP." },
            { title: "These settings cannot be used", description: "Use a whole-number gap from 0 to 1000 pixels and an opacity from 0 to 100." },
        ],
        faqs: [
            { question: "What if the images are different sizes?", answer: "Each image keeps its own size. The canvas grows to fit both, the smaller image is centred, and any empty space stays transparent in the PNG." },
            { question: "Can I combine more than two images?", answer: "Not here. Use the Sprite Sheet Generator to arrange many images in a grid." },
            { question: "Are my images uploaded?", answer: "No. They are combined in this tab only." },
        ],
        relatedHrefs: ["/image-layouts", "/image-editor", "/pdf-editor"],
    },

    "/screen-recorder": {
        toolName: "Screen Recorder",
        pagePath: "/screen-recorder",
        what: "Screen Recorder captures a screen, window or browser tab straight from your browser, with no app or extension to install. It is handy for short bug reports, demos and walkthroughs. Recordings stop after 60 seconds, are previewed on the page, and download as a WebM video. Nothing is uploaded.",
        steps: [
            "Click Start Recording.",
            "In the browser's picker, choose a screen, window or tab. To include sound, tick the option to share audio if your browser shows one.",
            "Do what you want to record, then click Stop recording or stop sharing from the browser bar. It stops on its own after 60 seconds.",
            "Watch the preview, then click Download to save the WebM file.",
        ],
        errors: [
            { title: "Permission denied", description: "Screen sharing was blocked or cancelled. Click Start Recording again and allow sharing in the browser's picker." },
            { title: "Unsupported", description: "This browser cannot record the screen as WebM. Use a recent Chrome, Edge or Firefox on a desktop computer." },
            { title: "Screen could not be read", description: "The capture was interrupted. Close other screen-capture apps and try again." },
        ],
        faqs: [
            { question: "Is there a time limit?", answer: "Yes. Each recording stops automatically after 60 seconds." },
            { question: "Does it record sound?", answer: "Only audio the browser agrees to share. Chrome and Edge can share a tab's audio, and on Windows the whole system's audio. The microphone is not recorded." },
            { question: "Why WebM and not MP4?", answer: "WebM is the format browsers record natively. Use the Video Converter to turn it into MP4 if your browser supports that." },
            { question: "Does it work on phones?", answer: "Mobile browsers generally do not allow screen capture from a web page, so use a desktop browser." },
        ],
        relatedHrefs: ["/video-tools", "/video-to-gif", "/video-editor"],
    },

    "/subtitle-sync-shifter": {
        toolName: "Subtitle Sync Shifter",
        pagePath: "/subtitle-sync-shifter",
        what: "Subtitle Sync Shifter fixes subtitles that appear too early or too late. Shift every cue by a fixed offset, or set when the first cue should start and the rest follow. It reads SRT, VTT, ASS and SSA files and keeps the same format. Everything runs in your browser.",
        steps: [
            "Drop a subtitle file on the page, click Choose subtitle, or paste the text into the box.",
            "Choose a shift mode: a fixed offset, or align so the first cue starts at a time you set.",
            "Enter the time in seconds (for example -2.5) or as a timecode (00:00:01.500).",
            "Click Shift subtitles or Align subtitles, then download the result.",
        ],
        errors: [
            { title: "The offset moves a cue before 0:00", description: "A negative offset pushed a cue before the start. Use a smaller offset, or tick Clamp at 0:00. Cues that end before 0:00 are then dropped." },
            { title: "A cue is missing a valid timing line", description: "The file has a block without a line like 00:00:01,000 --> 00:00:04,000. Fix that block in a text editor." },
            { title: "VTT files must start with WEBVTT", description: "Add WEBVTT as the first line of the file." },
            { title: "No subtitle cues found", description: "The text is not an SRT, VTT, ASS or SSA subtitle file." },
        ],
        faqs: [
            { question: "Should I use a positive or negative offset?", answer: "Positive makes subtitles appear later. Negative makes them appear earlier." },
            { question: "What if the subtitles drift more over time?", answer: "That is a frame-rate mismatch, not a fixed offset. This tool shifts all cues by the same amount, so it fixes constant delays only." },
            { question: "Is my file uploaded?", answer: "No. The file is read and rewritten in this tab only." },
        ],
        relatedHrefs: ["/video-tools", "/marketing-tools", "/text-tools"],
    },

    "/video-to-gif": {
        toolName: "Video to GIF",
        pagePath: "/video-to-gif",
        what: "Video to GIF turns a clip from a video into an animated GIF. Pick the start and end time, frame rate and width, and choose whether it loops. GIFs are useful for short demos, reactions and documentation where video does not autoplay. The video is processed in your browser and never uploaded.",
        steps: [
            "Drop an MP4, WebM, MOV or OGV video on the page, or click Choose video.",
            "Set Start and End in seconds. Clips can be up to 60 seconds.",
            "Set the frame rate (1 to 30 fps) and the width (16 to 960 pixels), and tick Loop forever if you want it to repeat.",
            "Click Convert to GIF, then preview and download it.",
        ],
        errors: [
            { title: "This browser could not decode the video", description: "The codec is not supported by your browser. Convert the video to MP4 or WebM with the Video Converter first." },
            { title: "Seeking the video timed out", description: "The browser took too long to jump through the video. Try a shorter clip." },
            { title: "This selection needs too many frames", description: "A GIF can have at most 300 frames. Lower the frame rate or shorten the clip." },
        ],
        faqs: [
            { question: "Why is my GIF so large?", answer: "GIF is an old format with no modern compression. Lower the width, the frame rate or the clip length to shrink it." },
            { question: "Why do colours look banded?", answer: "GIF allows at most 256 colours per frame, so smooth gradients get steps." },
            { question: "What is the maximum video size?", answer: "512 MB." },
            { question: "Is my video uploaded?", answer: "No. Frames are captured and encoded in this tab only." },
        ],
        relatedHrefs: ["/video-tools", "/image-layouts", "/screen-recorder"],
    },

    "/photo-effects": {
        toolName: "Photo Effects & Filters",
        pagePath: "/photo-effects",
        what: "Change how a photo looks: correct its color and light, soften or sharpen it, or restyle it as a sketch, pixel art or ASCII characters.",
        steps: [
            "Pick an effect from the list.",
            "Drop in a photo.",
            "Adjust the settings, compare with the original, then download the result.",
        ],
        errors: [
            { title: "The background is only partly removed", description: "The background removers here work by color. They suit plain, evenly lit backdrops; shadows or a subject of the same color need a hand-drawn mask." },
        ],
        faqs: [
            { question: "Which order should I edit in?", answer: "Fix white balance and brightness first, then color, then sharpen last. Sharpening early also sharpens noise that later steps make more visible." },
            { question: "Why does a halftone or dithered image look wrong when it is shrunk?", answer: "Both use tiny dots to imitate shades. Resizing blends the dots into gray, so resize first and apply the effect afterwards." },
        ],
        relatedHrefs: ["/image-converter", "/image-layouts", "/image-editor"],
    },
    "/image-layouts": {
        toolName: "Image Collage, Split & Text Tools",
        pagePath: "/image-layouts",
        what: "Join several pictures into one, cut one picture into parts, or add text, logos, borders and watermarks. GIF tools are here too.",
        steps: [
            "Pick a layout or text tool from the list.",
            "Add your images in the order you want them.",
            "Set the spacing, position or text, then download.",
        ],
        errors: [
            { title: "Joined images have uneven edges", description: "The pictures have different sizes. Resize or crop them to a matching height for a row, or a matching width for a column, before joining." },
        ],
        faqs: [
            { question: "Why is my GIF so large?", answer: "A GIF stores every frame with at most 256 colors and has weak compression. Fewer frames and smaller dimensions cut the size most." },
            { question: "Where should a watermark go?", answer: "A corner mark is easy to crop out. A faint mark across the main subject is harder to remove." },
        ],
        relatedHrefs: ["/image-converter", "/image-combiner", "/social-image-maker"],
    },
    "/image-inspector": {
        toolName: "Image Inspector & Metadata Tools",
        pagePath: "/image-inspector",
        what: "See what an image file contains: its size, colors and histogram, and the camera details stored inside it. You can also remove those details.",
        steps: [
            "Pick a viewer or a remover from the list.",
            "Drop in the original image file.",
            "Read the details, or download a copy without them.",
        ],
        errors: [
            { title: "No camera data was found", description: "Many chat apps and social networks strip it when a photo is sent. Use the original file from the camera or phone." },
        ],
        faqs: [
            { question: "What can a photo reveal about me?", answer: "Photos taken on a phone can hold the date, the phone model and the GPS position where the picture was taken." },
            { question: "Does removing metadata lower the picture quality?", answer: "The metadata sits beside the picture data, so taking it out does not need to change the picture. Quality can drop slightly only if a tool saves the image again as JPG." },
        ],
        relatedHrefs: ["/image-converter", "/privacy-checkers", "/image-to-text"],
    },
    "/mockup-maker": {
        toolName: "Mockup & Screenshot Maker",
        pagePath: "/mockup-maker",
        what: "Place a screenshot inside a browser, phone, laptop or window frame, or make app icons, favicons and placeholder images.",
        steps: [
            "Pick a frame or icon tool from the list.",
            "Add your screenshot or logo.",
            "Choose the background and size, then download.",
        ],
        errors: [
            { title: "The screenshot looks blurry in the frame", description: "It was enlarged to fit. Take the screenshot at full size on a high-resolution screen, and avoid zooming it up." },
        ],
        faqs: [
            { question: "What size should an app icon start at?", answer: "Start from a square picture of at least 1024 by 1024 pixels. Smaller sizes can be made from it, but not the other way round." },
            { question: "What makes a good favicon?", answer: "It is often shown at 16 by 16 pixels, so use one letter or one simple shape with strong contrast." },
        ],
        relatedHrefs: ["/image-layouts", "/code-to-image", "/image-converter"],
    },
    "/audio-tools": {
        toolName: "Audio Converter & Editor",
        pagePath: "/audio-tools",
        what: "Convert sound files, or change their speed, pitch, volume and length. You can also take the sound out of a video.",
        steps: [
            "Pick a tool from the list, such as Audio to MP3.",
            "Choose your audio or video file.",
            "Set the options, listen to the result, then download it.",
        ],
        errors: [
            { title: "The file cannot be opened", description: "Your browser has to be able to decode the format. Try the current version of Chrome or Edge, and check that the file plays there. Copy-protected music cannot be decoded." },
        ],
        faqs: [
            { question: "Does converting MP3 to WAV improve the sound?", answer: "No. MP3 has already thrown away some detail, and WAV cannot bring it back. The file only gets larger." },
            { question: "What is the difference between speed, tempo and pitch?", answer: "Changing speed alters both the length and the pitch, like a record. Changing tempo keeps the pitch, and changing pitch keeps the length." },
            { question: "Which MP3 bitrate should I pick?", answer: "128 kbps is usually fine for speech. For music, 192 kbps or more keeps more detail." },
        ],
        relatedHrefs: ["/audio-trimmer", "/audio-analyzer", "/voice-recorder"],
    },
    "/audio-analyzer": {
        toolName: "Audio Analyzer & Sound Generator",
        pagePath: "/audio-analyzer",
        what: "Measure a recording's loudness, tempo and frequencies, or make sounds: test tones, noise, a metronome and a simple piano.",
        steps: [
            "Pick a tool from the list.",
            "Choose a file, allow the microphone, or press play, depending on the tool.",
            "Turn your volume down before you play a test tone.",
        ],
        errors: [
            { title: "The microphone gives no reading", description: "Allow microphone access for this site in the browser, and check that the right input is selected in your system settings." },
        ],
        faqs: [
            { question: "Is the sound level meter accurate?", answer: "Treat it as a rough guide. Phones and laptops are not calibrated, so use a certified meter for safety or legal measurements." },
            { question: "Why is the detected BPM double or half?", answer: "A steady beat can be counted at either rate. If 70 feels right and the tool says 140, both describe the same rhythm." },
        ],
        relatedHrefs: ["/audio-tools", "/mic-camera-test", "/audio-trimmer"],
    },
    "/video-tools": {
        toolName: "Video Converter & Editor Tools",
        pagePath: "/video-tools",
        what: "Convert, trim, crop, join or resize a video, change its speed or sound, and save still frames from it.",
        steps: [
            "Pick a tool from the list.",
            "Choose a video file.",
            "Set the options and wait for it to finish, keeping the tab open. Then download the result.",
        ],
        errors: [
            { title: "It stops or runs out of memory", description: "The whole job runs on your device. Trim the video first, choose a lower resolution, or close other tabs. Phones manage much less than computers." },
        ],
        faqs: [
            { question: "Should I choose MP4 or WebM?", answer: "MP4 plays almost everywhere, including older phones and TVs. WebM is often smaller and suits websites." },
            { question: "Does cropping make a video smaller?", answer: "Usually, because fewer pixels are stored. Lowering the bitrate has a more direct effect on file size." },
        ],
        relatedHrefs: ["/compress-video", "/video-to-gif", "/screen-recorder"],
    },
    "/color-tools": {
        toolName: "Color Tools",
        pagePath: "/color-tools",
        what: "Convert colors between formats, mix them, build palettes, and see how a design looks to people with color blindness.",
        steps: [
            "Pick a tool from the list.",
            "Enter a color, for example #3366cc.",
            "Copy the value or the palette you need.",
        ],
        errors: [
            { title: "The color is not accepted", description: "Use a hash and 3 or 6 digits, such as #36c or #3366cc. Hex digits go from 0 to 9 and a to f." },
        ],
        faqs: [
            { question: "What is #3366cc in RGB?", answer: "rgb(51, 102, 204). Each pair of hex digits is one channel: 33 is 51, 66 is 102 and cc is 204." },
            { question: "Why does a color look different in print?", answer: "Screens mix light and printers mix ink. Bright blues and greens on screen often have no matching ink color." },
        ],
        relatedHrefs: ["/contrast-checker", "/css-gradient-generator", "/css-generators"],
    },
    "/css-generators": {
        toolName: "CSS Generators",
        pagePath: "/css-generators",
        what: "Build shadows, borders, buttons, grids, animations and patterns with sliders, and copy the CSS into your site.",
        steps: [
            "Pick a generator from the list.",
            "Move the controls until the preview looks right.",
            "Copy the CSS and paste it into your stylesheet.",
        ],
        errors: [
            { title: "The style has no effect on my page", description: "Another rule may be overriding it. Open the browser's inspector and look for the property crossed out." },
        ],
        faqs: [
            { question: "How many pixels is 1.5rem?", answer: "24 pixels at the usual root size of 16, because 1.5 times 16 is 24. It grows if the visitor picks a larger font size." },
            { question: "Flexbox or grid?", answer: "Use flexbox for one row or one column. Use grid when rows and columns must line up together." },
        ],
        relatedHrefs: ["/css-gradient-generator", "/contrast-checker", "/color-tools"],
    },
    "/svg-tools": {
        toolName: "SVG & Pattern Tools",
        pagePath: "/svg-tools",
        what: "Make SVG files smaller, check and edit their paths, turn them into React components, or draw blobs, waves and patterns.",
        steps: [
            "Pick a tool from the list.",
            "Paste the SVG code, open a file, or adjust the generator.",
            "Copy the code or download the file.",
        ],
        errors: [
            { title: "The SVG does not show", description: "It needs the attribute xmlns=\"http://www.w3.org/2000/svg\" when it is used as a file, and a viewBox so that it can scale." },
        ],
        faqs: [
            { question: "Is it safe to open any SVG?", answer: "An SVG is code and may contain scripts. Be careful with files from people you do not know, especially before putting them on your own site." },
            { question: "When is PNG better than SVG?", answer: "For photos and detailed pictures. SVG suits logos, icons and simple shapes, which stay sharp at any size." },
        ],
        relatedHrefs: ["/svg-viewer", "/css-generators", "/code-formatter"],
    },
    "/csv-tools": {
        toolName: "CSV Tools",
        pagePath: "/csv-tools",
        what: "Clean, sort, split, join and check CSV files, and turn them into SQL, TSV or tables.",
        steps: [
            "Pick a tool from the list.",
            "Paste your rows or open a CSV file.",
            "Check the result, then copy or download it.",
        ],
        errors: [
            { title: "Columns do not line up", description: "A value that contains a comma must be in double quotes, as in \"Paris, France\". Also check whether the file uses semicolons instead of commas." },
        ],
        faqs: [
            { question: "Why do leading zeros disappear in a spreadsheet?", answer: "The spreadsheet program reads 00123 as the number 123. The CSV file itself still has the zeros; import that column as text." },
            { question: "How do I put a quote mark inside a value?", answer: "Double it and quote the whole value: \"She said \"\"hi\"\"\"." },
        ],
        relatedHrefs: ["/csv-json-converter", "/csv-viewer", "/excel-viewer"],
    },
    "/json-tools": {
        toolName: "JSON, YAML & Data Converters",
        pagePath: "/json-tools",
        what: "Compare, check, flatten and query JSON, and convert between JSON, XML, YAML, TOML and SQL.",
        steps: [
            "Pick a tool from the list.",
            "Paste your data or open a file.",
            "Copy or download the result.",
        ],
        errors: [
            { title: "The JSON is not valid", description: "The usual causes are a comma after the last item, single quotes instead of double quotes, and comments. JSON allows none of these." },
        ],
        faqs: [
            { question: "What does flattening do?", answer: "It turns nested data into one level. {\"user\":{\"name\":\"Ana\"}} becomes {\"user.name\":\"Ana\"}, which is easier to put in a table." },
            { question: "Why can converting to YAML and back change my file?", answer: "YAML comments have no place in JSON, so they are lost. The data itself should stay the same." },
        ],
        relatedHrefs: ["/json-formatter", "/yaml-formatter", "/csv-json-converter"],
    },
    "/text-tools": {
        toolName: "Text Cleaner & Line Tools",
        pagePath: "/text-tools",
        what: "Clean up, sort, search and count text, or pull out email addresses, links and numbers. Your text stays when you switch tools.",
        steps: [
            "Pick a tool from the list.",
            "Type or paste your text.",
            "Copy the result, or switch to another tool to keep working on the same text.",
        ],
        errors: [
            { title: "Duplicate lines are still there", description: "Lines that look the same can differ by a space at the end or by capital letters. Trim the spaces first." },
        ],
        faqs: [
            { question: "Why does 10 come before 2 when I sort?", answer: "In alphabetical order the text is compared one character at a time, and 1 comes before 2. A numeric sort compares the whole numbers." },
            { question: "Can I trust extracted email addresses?", answer: "They are only text that is shaped like an address. The tool cannot tell whether the mailbox exists." },
        ],
        relatedHrefs: ["/word-counter", "/case-converter", "/diff-checker"],
    },
    "/text-converters": {
        toolName: "Text Encoding & Style Converters",
        pagePath: "/text-converters",
        what: "Turn plain text into fancy Unicode letters, Morse code, braille or simple ciphers, and find hidden characters.",
        steps: [
            "Pick a converter from the list.",
            "Type or paste your text.",
            "Copy the result.",
        ],
        errors: [
            { title: "Some letters show as boxes", description: "The font on that device has no such character. Try another style, or use plain letters where everyone must be able to read it." },
        ],
        faqs: [
            { question: "Are fancy letters a font?", answer: "No. They are different Unicode characters that look like bold or cursive letters, which is why they survive pasting into apps without formatting." },
            { question: "Are they good for accessibility?", answer: "Not for long text. Screen readers may skip them or read each letter's full name." },
            { question: "Is ROT13 encryption?", answer: "No. It moves each letter 13 places and doing it twice gives the original, so it only hides spoilers." },
        ],
        relatedHrefs: ["/text-tools", "/encoder-decoder", "/letter-case-tools"],
    },
    "/letter-case-tools": {
        toolName: "Letter Case Tools",
        pagePath: "/letter-case-tools",
        what: "Change text to one letter case: sentence styles for writing, and joined styles for code.",
        steps: [
            "Pick a case from the list.",
            "Paste your text.",
            "Copy the result.",
        ],
        errors: [
            { title: "Names lost their capital letters", description: "Sentence case cannot know which words are names. Check people, places and brands by hand." },
        ],
        faqs: [
            { question: "What do the code styles look like?", answer: "For \"user first name\": userFirstName is camel case, UserFirstName is Pascal case, user_first_name is snake case and user-first-name is kebab case." },
            { question: "Which style should I use where?", answer: "Follow the project you are in. JavaScript variables usually use camel case, Python uses snake case, and web addresses and CSS classes use kebab case." },
        ],
        relatedHrefs: ["/case-converter", "/text-tools", "/text-converters"],
    },
    "/markdown-tools": {
        toolName: "Markdown & HTML Text Tools",
        pagePath: "/markdown-tools",
        what: "Write, format and compare Markdown, convert it to and from HTML, and turn Word or EPUB files into text.",
        steps: [
            "Pick a tool from the list.",
            "Paste your text or open a file.",
            "Copy or download the result.",
        ],
        errors: [
            { title: "A list or table does not render", description: "Leave an empty line before it. A table also needs a row of dashes under its header, such as | --- | --- |." },
        ],
        faqs: [
            { question: "Why does my line break disappear?", answer: "Markdown joins single line breaks into one paragraph. Leave an empty line for a new paragraph, or end the line with two spaces." },
            { question: "What is lost when a Word file becomes Markdown?", answer: "Page layout, fonts, colors and columns, because Markdown has no way to describe them." },
        ],
        relatedHrefs: ["/markdown-preview", "/text-tools", "/html-preview"],
    },
    "/math-calculators": {
        toolName: "Math Calculators",
        pagePath: "/math-calculators",
        what: "Solve everyday and school maths: fractions, ratios, equations, matrices, statistics, shapes and grades.",
        steps: [
            "Pick a calculator from the list.",
            "Enter your numbers.",
            "Read the result, and check the units of what you entered.",
        ],
        errors: [
            { title: "The result is undefined", description: "Some sums have no answer, such as dividing by zero or the square root of a negative number among real numbers." },
        ],
        faqs: [
            { question: "Why can 0.1 + 0.2 show as 0.30000000000000004?", answer: "Computers store decimals in binary, where 0.1 has no exact form. Round the result to the digits you need." },
            { question: "Sample or population standard deviation?", answer: "Use population when you have every value, and sample when your values stand for a larger group. For 2, 4, 4, 4, 5, 5, 7, 9 the population value is exactly 2." },
        ],
        relatedHrefs: ["/percentage-calculator", "/number-tools", "/unit-converter"],
    },
    "/number-tools": {
        toolName: "Number & Random Generators",
        pagePath: "/number-tools",
        what: "Convert numbers between bases, Roman numerals and words, or generate random numbers, names, teams and dice rolls.",
        steps: [
            "Pick a tool from the list.",
            "Enter the number or your list.",
            "Copy the result, or run it again for a new random pick.",
        ],
        errors: [
            { title: "The number is not accepted in this base", description: "Each base has its own digits. Binary uses only 0 and 1, and octal stops at 7, so 128 is not an octal number." },
        ],
        faqs: [
            { question: "What is 255 in other bases?", answer: "11111111 in binary, 377 in octal and FF in hexadecimal." },
            { question: "What is 2026 in Roman numerals?", answer: "MMXXVI: two thousands, two tens, a five and a one." },
            { question: "Can I use the picker for an official draw?", answer: "It is fine for games and classrooms. A regulated prize draw may need a certified method and a witness." },
        ],
        relatedHrefs: ["/math-calculators", "/percentage-calculator", "/security-tools"],
    },
    "/date-time-calculators": {
        toolName: "Date & Time Calculators",
        pagePath: "/date-time-calculators",
        what: "Count days, add working days, convert time zones and timestamps, total a time card, or run a timer.",
        steps: [
            "Pick a tool from the list.",
            "Enter the dates or times.",
            "Check whether the first and last day should both count, then read the result.",
        ],
        errors: [
            { title: "A time is one hour off", description: "Daylight saving is the usual reason. New York is on EDT, four hours behind UTC, in summer and on EST, five hours behind, in winter." },
        ],
        faqs: [
            { question: "How many days are there from 1 March to 31 March?", answer: "30 days between them, or 31 if you count both the first and the last day." },
            { question: "What is a Unix timestamp?", answer: "The number of seconds since 1 January 1970 in UTC. Timestamp 1000000000 was 9 September 2001 at 01:46:40 UTC. A 13-digit value is in milliseconds." },
            { question: "Which years are leap years?", answer: "Years divisible by 4, except century years that are not divisible by 400. So 2000 was one and 2100 will not be." },
        ],
        relatedHrefs: ["/time", "/percentage-calculator", "/unit-converter"],
    },
    "/health-calculators": {
        toolName: "Health & Fitness Calculators",
        pagePath: "/health-calculators",
        what: "Estimate body mass index, body fat, daily calories, running pace, sleep times and a pregnancy due date. These are general estimates, not medical advice.",
        steps: [
            "Pick a calculator from the list.",
            "Enter your details in the units shown.",
            "Read the estimate, and ask a doctor or midwife about anything that worries you.",
        ],
        errors: [
            { title: "The result looks far off", description: "Check the units first. Height in metres instead of centimetres, or pounds instead of kilograms, changes the result completely." },
        ],
        faqs: [
            { question: "How is BMI worked out?", answer: "Weight in kilograms divided by height in metres squared. For 70 kg and 1.75 m that is 70 / 3.0625 = 22.9." },
            { question: "Is BMI right for everyone?", answer: "No. It cannot tell muscle from fat, and it is not meant for children or pregnancy without other guidance." },
            { question: "Are my entries saved?", answer: "The calculators work on your device, and what you type is not sent to us." },
        ],
        relatedHrefs: ["/unit-converter", "/date-time-calculators", "/percentage-calculator"],
    },
    "/finance-calculators": {
        toolName: "Finance Calculators",
        pagePath: "/finance-calculators",
        what: "Work out loan payments, savings growth, tax, tips, discounts and salaries before you make a decision.",
        steps: [
            "Pick a calculator from the list.",
            "Enter the amount, the yearly rate and the time.",
            "Compare the total cost as well as the monthly payment.",
        ],
        errors: [
            { title: "The payment does not match my bank", description: "Banks add fees and insurance, may round differently, and may count interest daily. Use the figure in your contract." },
        ],
        faqs: [
            { question: "How fast do savings grow?", answer: "1,000 at 5% a year becomes 1,628.89 after 10 years with yearly compounding. Simple interest would give 1,500." },
            { question: "What is the rule of 72?", answer: "Divide 72 by the yearly rate to estimate how long money takes to double. At 6% it is about 12 years." },
            { question: "Is this financial advice?", answer: "No. The results only follow from the numbers you enter. Rates and rules differ by country and change over time." },
        ],
        relatedHrefs: ["/percentage-calculator", "/business-calculators", "/date-time-calculators"],
    },
    "/business-calculators": {
        toolName: "Business & Marketing Calculators",
        pagePath: "/business-calculators",
        what: "Check prices, profit, cash flow and advertising costs for a small business or a project.",
        steps: [
            "Pick a calculator from the list.",
            "Enter your costs, prices or traffic for one time period.",
            "Change one number at a time to see what matters most.",
        ],
        errors: [
            { title: "Margin and markup give different percentages", description: "They use different bases. Margin divides profit by the price, and markup divides it by the cost." },
        ],
        faqs: [
            { question: "What is the margin on a 50 cost sold for 80?", answer: "The profit is 30. Margin is 30 / 80 = 37.5%, and markup is 30 / 50 = 60%." },
            { question: "How do I find the break-even point?", answer: "Divide fixed costs by the profit per item. With 1,200 in fixed costs and 30 per item, you need 40 sales." },
            { question: "What does CPM mean?", answer: "The cost of 1,000 ad views. Paying 20 for 8,000 views is a CPM of 2.50." },
        ],
        relatedHrefs: ["/finance-calculators", "/invoice-generator", "/percentage-calculator"],
    },
    "/code-and-id-validators": {
        toolName: "Barcode, QR & Number Validators",
        pagePath: "/code-and-id-validators",
        what: "Make retail barcodes and QR codes for Wi-Fi or contacts, scan QR codes, and check IBAN, VAT and card numbers for typing mistakes.",
        steps: [
            "Pick a tool from the list.",
            "Enter the number or details, or open a picture to scan.",
            "Test every printed code with a phone before you print many copies.",
        ],
        errors: [
            { title: "The check digit is wrong", description: "One digit is mistyped or two are swapped. For EAN-13 the 13th digit is calculated from the first 12." },
        ],
        faqs: [
            { question: "Does a valid number mean the account or card exists?", answer: "No. The check only proves that the digits fit the formula. Only the bank or the tax office can confirm a real account." },
            { question: "Can I sell products with a barcode I make here?", answer: "The picture is fine, but shops need a number that is registered to you. Those come from GS1." },
            { question: "Is it safe to share a Wi-Fi QR code?", answer: "Anyone who scans it gets the password, so use a guest network for visitors." },
        ],
        relatedHrefs: ["/qr", "/barcode-generator", "/barcode-scanner"],
    },
    "/security-tools": {
        toolName: "Password, Key & Encryption Tools",
        pagePath: "/security-tools",
        what: "Create passwords, PINs, keys and tokens, encrypt text, and read certificates and login tokens on your own device.",
        steps: [
            "Pick a tool from the list.",
            "Choose the length or paste your text.",
            "Save the secret in a password manager before you leave the page. We cannot recover it.",
        ],
        errors: [
            { title: "Text will not decrypt", description: "The password must match exactly, including capitals and spaces, and the encrypted text must be complete. There is no way around a lost password." },
        ],
        faqs: [
            { question: "How strong is a random password?", answer: "A random 16-character password from letters and digits has 62 to the power of 16 possibilities, about 95 bits. Length helps more than symbols." },
            { question: "Should I use bcrypt or Argon2?", answer: "Argon2id is the usual first choice for new systems. bcrypt is still accepted, but it only reads the first 72 bytes of a password." },
            { question: "Can I share a private key?", answer: "No. Share only the public key. If a private key has been seen by someone else, replace it." },
        ],
        relatedHrefs: ["/password", "/encrypt-file", "/jwt-decoder"],
    },
    "/privacy-checkers": {
        toolName: "Security & Privacy Checkers",
        pagePath: "/privacy-checkers",
        what: "Look for warning signs in links and email headers, review a site's security headers, and hide private details in text.",
        steps: [
            "Pick a checker from the list.",
            "Paste the link, headers or text.",
            "Treat the result as one clue, and do not open a link you doubt.",
        ],
        errors: [
            { title: "A dangerous link was not flagged", description: "A checker looks for known patterns and cannot prove that a link is safe. Go to the site by typing its address yourself." },
        ],
        faqs: [
            { question: "How do fake web addresses work?", answer: "Some swap in letters that look alike, such as a Cyrillic letter for the Latin a. Others put the real name first, as in bank.example.evil-site.com, where evil-site.com is the true owner." },
            { question: "What should an email header show?", answer: "Look for spf, dkim and dmarc results. A fail is a warning sign, but a pass only proves which domain sent it, not that it is honest." },
        ],
        relatedHrefs: ["/security-tools", "/jwt-decoder", "/image-inspector"],
    },
    "/marketing-tools": {
        toolName: "SEO & Social Text Tools",
        pagePath: "/marketing-tools",
        what: "Preview how a page looks in Google and on social media, write its tags and sitemap, and check headlines, captions and hashtags.",
        steps: [
            "Pick a tool from the list.",
            "Enter your page details or your text.",
            "Copy the tags or text, then check them on the live page.",
        ],
        errors: [
            { title: "The old preview still shows after a change", description: "Social networks keep a copy of each link. Use the network's own link debugger to fetch the page again." },
        ],
        faqs: [
            { question: "How long should a page title be?", answer: "Google sets no limit but cuts long titles to fit the screen, often near 60 characters. Put the important words first." },
            { question: "Does robots.txt hide a page from Google?", answer: "No. It only asks crawlers not to read the page, and the address can still appear. Use a noindex tag to keep a page out of results." },
            { question: "What size should a link preview image be?", answer: "1200 by 630 pixels is a common choice, a ratio of about 1.91 to 1." },
        ],
        relatedHrefs: ["/social-image-maker", "/html-preview", "/text-tools"],
    },
    "/file-tools": {
        toolName: "File Viewer & Utility Tools",
        pagePath: "/file-tools",
        what: "Open unusual files, find out what a file really is, compare or split files, and check that a download is complete.",
        steps: [
            "Pick a tool from the list.",
            "Choose your file or folder.",
            "Read the details or download the result.",
        ],
        errors: [
            { title: "The checksum does not match", description: "The download may be incomplete or changed, or you are comparing different methods. A SHA-256 value has 64 hex characters and an MD5 value has 32." },
        ],
        faqs: [
            { question: "Can I trust the file extension?", answer: "Not always. Anyone can rename a file. Many formats start with fixed bytes: a PNG starts with 89 50 4E 47 and a PDF with %PDF." },
            { question: "Does a clean result here mean a file has no virus?", answer: "No. These tools only read a file's structure. Scan programs with antivirus software before you run them." },
        ],
        relatedHrefs: ["/zip-extractor", "/hash-generator", "/excel-viewer"],
    },
    "/unit-converter": {
        toolName: "Unit Converter",
        pagePath: "/unit-converter",
        what: "Unit Converter converts between units of length, mass, temperature, volume, area, speed, time and data size, showing the value in every unit of the category at once. Results update as you type. It is useful for recipes, travel, engineering and storage sizes. Everything runs in your browser.",
        steps: [
            "Choose a category, such as Length or Temperature.",
            "Enter a value and pick the unit it is in.",
            "Read the converted values for every other unit in the category.",
            "Use Swap units to reverse a pair.",
        ],
        errors: [
            { title: "Could not convert this value", description: "The value is not a number. Use digits with a dot for decimals, such as 12.5." },
        ],
        faqs: [
            { question: "Are data sizes in 1000s or 1024s?", answer: "Both are offered. kB, MB and GB use 1000; KiB, MiB and GiB use 1024." },
            { question: "How is temperature converted?", answer: "With the exact formulas, not a fixed ratio. For example, °F = °C × 9/5 + 32." },
        ],
        relatedHrefs: ["/date-time-calculators", "/case-converter", "/word-counter"],
    },

    "/passphrase-generator": {
        toolName: "Passphrase Generator",
        pagePath: "/passphrase-generator",
        what: "Passphrase Generator creates strong, memorable multi-word Diceware passphrases locally in your browser using Web Crypto (crypto.getRandomValues). It draws words with unbiased rejection sampling from a curated 512-word dictionary (9.0 bits per word), lets you customize word count (3 to 15), separators, word casing, unique-word sampling, numbers, and symbols, and exports batches to .txt, .csv, or .json.",
        steps: [
            "Pick a word count from 3 to 15 words using the slider, number box, or quick chips.",
            "Choose a separator (hyphen, underscore, period, space, comma, or none) and word casing style.",
            "Optionally enable No repeated words, Add 2-digit number, or Add symbol for stronger passphrase variety.",
            "Click Generate for fresh passphrases, copy one or all, or download as .txt, .csv, or .json.",
        ],
        errors: [
            { title: "Word count must be between 3 and 15", description: "Choose a whole number of words between 3 and 15 to balance memorability and security." },
            { title: "Batch quantity must be between 1 and 50", description: "Generate between 1 and 50 passphrases in a single batch." },
        ],
        faqs: [
            { question: "How many words should I use for high security?", answer: "At 9.0 bits per word on a 512-word list, 5 words gives 45 bits (good with rate limiting), 6 words gives 54 bits, and 7–8 words (63–72+ bits) or adding a number and symbol resists fast offline GPU attacks." },
            { question: "Does Passphrase Generator upload generated passphrases?", answer: "No. Everything is sampled in memory via browser crypto.getRandomValues() and cleared when you close or reload the tab." },
        ],
        relatedHrefs: ["/security-tools", "/password"],
    },

    "/voice-recorder": {
        toolName: "Voice Recorder",
        pagePath: "/voice-recorder",
        what: "Voice Recorder records audio directly from any microphone connected to your device inside your browser. Watch live input waveforms as you speak, pause and resume at any time, preview the finished waveform, and download as lossless 16-bit WAV or WebM/OGG without uploading anything.",
        steps: [
            "Choose your microphone, optional audio processing flags, and export format (WAV or Browser Native).",
            "Click Start Recording and grant microphone access when prompted.",
            "Use Pause / Resume as needed, then click Stop & Save.",
            "Play back your clip and click Download to save it locally.",
        ],
        errors: [
            { title: "Permission denied", description: "Allow microphone access in your browser site permissions and try again." },
            { title: "Microphone is busy", description: "Close video conferencing apps or other browser tabs using your microphone." },
        ],
        faqs: [
            { question: "Should I export as WAV or Browser Native?", answer: "Choose WAV for universal compatibility in audio editors and phones. Choose Browser Native (WebM/OGG Opus) for much smaller files on long recordings." },
            { question: "Are voice recordings sent to any server?", answer: "No. Recording, waveform rendering, and WAV encoding run completely offline inside your browser tab." },
        ],
        relatedHrefs: ["/mic-camera-test", "/audio-tools"],
    },

    "/mic-camera-test": {
        toolName: "Mic Camera Test",
        pagePath: "/mic-camera-test",
        what: "Mic Camera Test lets you verify every webcam and microphone connected to your computer or phone in one place. After granting browser permission, it displays each device's hardware name, tests live video resolution and frame rate, measures real-time microphone volume in dBFS, and lets you record a short playback check — all locally in your browser tab.",
        steps: [
            "Click Test Camera, Test Microphone, or Test Both and allow browser permission when prompted.",
            "Review the All Detected Devices section to see every camera, microphone, and speaker name found on your system.",
            "Switch cameras, microphones, or target resolutions (480p to 4K) to compare hardware settings.",
            "Record a short microphone playback clip or copy/download the diagnostic report.",
        ],
        errors: [
            { title: "Permission denied", description: "Click the lock or camera icon in your browser address bar, allow Camera and Microphone access, and retry." },
            { title: "Camera or microphone is busy", description: "Close video call apps (Zoom, Meet, Teams) or other tabs holding exclusive hardware access." },
            { title: "Device names show as Camera 1 / Microphone 1", description: "Browsers hide exact hardware labels until you grant permission at least once." },
        ],
        faqs: [
            { question: "Are my video feed or mic recordings uploaded?", answer: "No. Everything runs locally via WebRTC getUserMedia, Web Audio API, and MediaRecorder inside your browser tab." },
            { question: "Why does 4K or 1080p fall back to a lower resolution?", answer: "Browsers pick the closest resolution your webcam sensor and USB bandwidth actually support." },
        ],
        relatedHrefs: ["/screen-recorder", "/video-tools", "/audio-tools"],
    },

    "/encrypt-file": {
        toolName: "Encrypt File",
        pagePath: "/encrypt-file",
        what: "Encrypt File protects any binary or text file up to 100 MB inside your browser using authenticated AES-256-GCM encryption and a key derived from your passphrase with PBKDF2-HMAC-SHA-256 (300,000 or 600,000 iterations). It authenticates the header and optional filename/MIME metadata using AEAD associated data, computes plaintext SHA-256 checksums, and includes a built-in Verify / Decrypt .enc tab so you can test recovery locally before sharing.",
        steps: [
            "Drop or choose any non-empty file up to 100 MB.",
            "Enter a passphrase of at least 8 characters (or generate a strong passphrase) and confirm it.",
            "Choose PBKDF2 iterations (600,000 recommended or 300,000 faster) and whether to preserve the original filename in the header.",
            "Click Encrypt & Download (.enc), or test decryption anytime on the Verify / Decrypt .enc tab.",
        ],
        errors: [
            { title: "Passphrase must be at least 8 characters", description: "Choose a longer passphrase and confirm both inputs match before encrypting." },
            { title: "File is empty or exceeds 100 MB", description: "Select a non-empty file up to 100 MB to keep browser Web Crypto encryption responsive." },
            { title: "Wrong passphrase or modified encrypted file", description: "AES-256-GCM rejects decryption if the passphrase is incorrect or if any byte of the header or ciphertext was changed." },
        ],
        faqs: [
            { question: "Can Web Utils recover my encrypted file if I forget the passphrase?", answer: "No. Keys are derived locally in your browser via PBKDF2-HMAC-SHA-256 and never leave your device." },
            { question: "What format are encrypted files saved in?", answer: "Files use the WUEF v1 binary envelope (.enc) containing version, PBKDF2 iterations, 16-byte salt, 12-byte IV, AAD-protected metadata JSON, and AES-256-GCM ciphertext." },
            { question: "Are files or passphrases uploaded?", answer: "Never. All encryption, hashing, and decryption execute locally in browser memory." },
        ],
        relatedHrefs: ["/security-tools", "/passphrase-generator"],
    },

    "/barcode-scanner": {
        toolName: "Barcode Scanner",
        pagePath: "/barcode-scanner",
        what: "Barcode Scanner decodes 1D retail and inventory barcodes (EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, and Codabar) directly inside your browser from your camera, uploaded PNG/JPEG/WebP files, or clipboard screenshots. It feature-detects the native BarcodeDetector API and lazy-loads ZXing locally when needed, validating GS1 Mod-10 check digits without uploading a single frame.",
        steps: [
            "Upload or drop a PNG, JPEG, or WebP barcode image, press Ctrl+V to paste a screenshot, or switch to Live Camera and click Start Camera.",
            "Optionally filter which of the 8 supported 1D barcode formats to detect.",
            "Inspect the decoded value, detected symbology, decoder engine, and GS1 check-digit validation status.",
            "Copy the decoded result, review optional in-memory session history, or click Scan Again / Stop Camera.",
        ],
        errors: [
            { title: "No 1D barcode found in image", description: "Ensure the bars and white quiet zones are crisp, evenly lit, and unobscured, and check that the target format is enabled below." },
            { title: "Unsupported or oversized image file", description: "Choose or paste a non-empty PNG, JPEG, or WebP image under 20 MB." },
            { title: "Camera permission or context error", description: "Allow camera permissions in browser site settings, verify a camera is connected, and ensure the page runs on HTTPS or localhost." },
        ],
        faqs: [
            { question: "Which barcode formats are supported?", answer: "EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF (including GTIN-14 check-digit validation), and Codabar." },
            { question: "How does decoding work offline without a server?", answer: "The scanner uses the browser BarcodeDetector API when all selected formats are supported, or lazy-loads the ZXing 1D decoder in memory on your device." },
            { question: "Are camera frames or uploaded images stored anywhere?", answer: "No. Frames and images are processed purely in browser memory and released immediately on stop, reset, or tab close." },
        ],
        relatedHrefs: ["/barcode-generator", "/qr", "/video-tools"],
    },
  

    "/barcode-generator": {
        toolName: "Barcode Generator",
        pagePath: "/barcode-generator",
        what: "Barcode Generator creates scannable 1D barcodes in Code 128, EAN-13, EAN-8, UPC-A, Code 39, and ITF-14 right in your browser. It validates characters and lengths per standard, automatically computes or verifies GS1 Mod-10 check digits (and optional Code 39 Mod-43), and exports sharp vector SVG plus 2x PNG and WebP images without uploading your product or asset data.",
        steps: [
            "Pick a symbology (Code 128, EAN-13, EAN-8, UPC-A, Code 39, or ITF-14) or click a format pill to load its sample.",
            "Enter the text or digits to encode. For GS1 formats you can omit the final check digit and it is added automatically.",
            "Adjust bar width, height, quiet zone, font size, colors, or transparent background.",
            "Copy the SVG markup or download SVG, PNG (2x), or WebP (2x).",
        ],
        errors: [
            { title: "Invalid check digit on EAN-13, EAN-8, UPC-A, or ITF-14", description: "When entering the full digit count (for example 13 digits for EAN-13), the final digit must match the GS1 Mod-10 check digit. Remove the last digit to calculate it automatically." },
            { title: "Unsupported character for selected symbology", description: "EAN, UPC, and ITF-14 accept digits 0–9 only. Code 39 accepts uppercase A–Z, digits 0–9, space, and - . $ / + %. Use Code 128 for mixed-case ASCII text." },
            { title: "Quiet zone or size out of range", description: "Use whole numbers within the shown bounds (bar width 1–6 px, height 30–240 px, quiet zone 0–20 modules, font size 10–28 px)." },
        ],
        faqs: [
            { question: "Which barcode format should I choose for internal SKUs vs retail products?", answer: "Use Code 128 for internal SKUs, warehouse labels, and general ASCII codes. Use EAN-13, EAN-8, or UPC-A for retail point-of-sale GTINs, and ITF-14 for outer shipping cartons." },
            { question: "Do I have to calculate the EAN or UPC check digit myself?", answer: "No. Enter 12 digits for EAN-13, 7 for EAN-8, 11 for UPC-A, or 13 for ITF-14 and the tool appends the valid GS1 check digit automatically." },
            { question: "Is my product data uploaded?", answer: "No. Every bar pattern, SVG, and PNG/WebP raster image is generated in memory inside your browser tab." },
        ],
        relatedHrefs: ["/qr", "/date-time-calculators", "/invoice-generator"],
    },

    "/subtitle-converter": {
        toolName: "Subtitle Converter",
        pagePath: "/subtitle-converter",
        what: "Subtitle Converter translates subtitle files and pasted caption cues between SRT, WebVTT (.vtt), ASS/SSA, YouTube SBV, and plain-text transcripts directly in your browser. It auto-detects the input format (or accepts an explicit override), translates ASS \\N line breaks across formats, optionally strips ASS {...} override blocks and inline HTML/WebVTT styling tags, and lets you copy or download the converted file locally.",
        steps: [
            "Drop an .srt, .vtt, .ass, .ssa, or .sbv file onto the page or paste subtitle text into the editor.",
            "Keep Auto-detect selected or choose the exact input format if needed.",
            "Pick your target output format (SRT, WebVTT, ASS/SSA, SBV, or Plain Text).",
            "Optionally strip inline styling tags or include timestamps when exporting Plain Text.",
            "Click Convert, inspect the cue preview, then copy to clipboard or download the converted file.",
        ],
        errors: [
            { title: "Unsupported subtitle format", description: "Raised when the pasted text lacks SRT/VTT arrow timings (-->), ASS [Events] Dialogue lines, or SBV comma-separated timestamps. Choose the input format explicitly or check that timings match a supported layout." },
            { title: "Cue ends before it starts", description: "Raised when a cue's end timestamp is earlier than its start timestamp, or when minutes/seconds exceed 59. Fix the offending cue timing and convert again." },
        ],
        faqs: [
            { question: "Which subtitle formats can I convert between?", answer: "SubRip (.srt), WebVTT (.vtt), SubStation Alpha (.ass / .ssa), YouTube SubViewer (.sbv), and Plain Text (.txt) transcripts." },
            { question: "Does it strip ASS styling blocks like {\\pos(...)} or italic tags?", answer: "Yes. Check 'Strip styling tags' to remove ASS {...} override tags as well as inline HTML/WebVTT tags such as <i>, <b>, and <c>." },
            { question: "Are my subtitle files uploaded to a server?", answer: "No. Parsing, conversion, and file export all run inside your browser tab with zero network uploads." },
        ],
        relatedHrefs: ["/subtitle-sync-shifter", "/marketing-tools", "/audio-tools"],
    },
    "/encoder-decoder": {
        "toolName": "Encoder & Decoder",
        "pagePath": "/encoder-decoder",
        "what": "These 18 tools change how text is written without changing what it says. Base64, Base32, Base58 and Ascii85 turn text into a limited set of characters that can pass through email, URLs and config files. URL encoding, HTML entities, Punycode and the string escaper protect characters that have a special meaning in a web address, a page, a domain name or source code. The hex, binary, octal and code point tools show the numbers behind each character, which helps when text looks right but does not match. All of them treat text as UTF-8, so accented letters and emoji work. The result updates as you type, and your input stays in place when you switch tools, so you can compare several encodings of the same text.",
        "steps": [
            "Pick a tool from the list, or type part of its name in the search box.",
            "Paste or type your text in the input box.",
            "If the tool has a Mode option, choose whether to encode or decode, then set any other options.",
            "Read the result below. If the input cannot be read, a message says why.",
            "Select Copy, or Download to save the result as a text file."
        ],
        "errors": [
            {
                "title": "That is not valid Base64",
                "description": "The input has a character outside A-Z, a-z, 0-9, + and / (or - and _), or an = sign in the middle. Check that you copied only the Base64 part."
            },
            {
                "title": "That Base64 or Base32 is incomplete",
                "description": "The number of characters cannot come from whole bytes, so part of the text was probably cut off when it was copied."
            },
            {
                "title": "Those bytes are not valid UTF-8 text",
                "description": "The input decoded correctly, but the result is not text. It may be an image, compressed or encrypted data, or text in another encoding."
            },
            {
                "title": "The text has a broken percent escape",
                "description": "A % must be followed by two hex digits. A plain percent sign in the text has to be written as %25 before the text can be decoded."
            },
            {
                "title": "Hex input needs an even number of digits",
                "description": "Each byte is two hex digits. Add a leading zero to single digits, for example 0a instead of a."
            }
        ],
        "faqs": [
            {
                "question": "Is Base64 a form of encryption?",
                "answer": "No. Anyone can decode Base64 without a key. Do not use it to hide passwords or other secrets."
            },
            {
                "question": "What is the difference between standard and URL-safe Base64?",
                "answer": "Standard Base64 uses + and / and ends with = padding. The URL-safe form uses - and _ and leaves the padding out, so it can go in a web address or file name. Decoding accepts both."
            },
            {
                "question": "Should I encode one value or a whole URL?",
                "answer": "Choose One value for text that goes inside a URL, such as a search term. It also encodes / ? & = and #. Choose Whole URL when the address is complete and only spaces and non-English letters need fixing."
            },
            {
                "question": "Why did a + turn into a space?",
                "answer": "HTML forms write a space as +, so the URL Decoder reads it that way by default. Turn off \"Treat + as a space\" if your + signs are real plus signs."
            },
            {
                "question": "Which entities does the HTML Entity Decoder know?",
                "answer": "It knows the named entities of HTML 4, a set of common HTML5 names such as &check; and &lbrace;, and every decimal or hex number. A name it does not know stays as it is. Upper and lower case matter: &Eacute; is É and &eacute; is é."
            },
            {
                "question": "Why does one letter produce two or more bytes?",
                "answer": "UTF-8 uses one byte for English letters and digits, two for most accented, Greek and Cyrillic letters, three for most Asian scripts and four for most emoji. The hex, binary and octal tools show bytes. Text to ASCII Codes shows one number per character."
            },
            {
                "question": "Can the Punycode tool read a full web address?",
                "answer": "Yes. Only the domain name is converted. The https:// part, port and path stay as you typed them. Put each address on its own line."
            },
            {
                "question": "Does SQL escaping protect against SQL injection?",
                "answer": "Not by itself. The String Escaper only doubles single quotes. In code that runs queries, use parameters instead of building SQL from text."
            }
        ],
        "relatedHrefs": [
            "/code-formatter",
            "/regex-tools",
            "/network-tools",
            "/url-tools"
        ]
    },
    "/code-formatter": {
        "toolName": "Code Formatter & Converter",
        "pagePath": "/code-formatter",
        "what": "This page holds 16 tools for web code and SQL. Formatters add line breaks and indentation so code is easier to read. Minifiers do the opposite and make a file smaller before you publish it. The HTML validator reports tags that do not match or are never closed. Converters turn HTML into JSX, TypeScript into JavaScript, a JSON sample into TypeScript types, and spreadsheet rows into an HTML table. There is also a CSS specificity calculator and a small CSS playground. Most tools share one input, so you can format a stylesheet, open the CSS minifier, and find the same code already there. JavaScript and TypeScript are formatted with Prettier. Strings, comments and patterns inside your code are recognised, so a brace or an apostrophe in a comment does not break the result.",
        "steps": [
            "Pick a tool from the list, or type part of its name in the search box.",
            "Paste your code into the input box.",
            "Set the options you need, such as indent size, quote style or keyword case.",
            "Read the output. The CSS, SQL, GraphQL, JSON and table tools update as you type. The HTML and JavaScript formatters, the HTML validator, the JavaScript minifier, HTML to JSX and TypeScript to JavaScript have a button to press.",
            "Copy the result or download it as a file."
        ],
        "errors": [
            {
                "title": "Could not format or Could not parse",
                "description": "The JavaScript has a syntax error. The message ends with the line and column where reading stopped. For TypeScript in the JavaScript formatter, set Language to TypeScript."
            },
            {
                "title": "The CSS has an unclosed { block",
                "description": "A rule or @media block has no closing brace. If the message says there is a } without a matching {, there is one brace too many."
            },
            {
                "title": "The SQL has a quote that is not closed",
                "description": "A string or quoted name starts but never ends. Inside a SQL string, write an apostrophe as two single quotes, as in 'it''s'."
            },
            {
                "title": "Invalid JSON",
                "description": "JSON to TypeScript needs strict JSON: double quotes around names and text, no comma after the last item, and no comments."
            },
            {
                "title": "Closing tag does not match",
                "description": "The validator met a closing tag while another tag was still open. Close the inner tag first, for example <b><i>text</i></b>."
            }
        ],
        "faqs": [
            {
                "question": "Does the JavaScript minifier rename variables?",
                "answer": "No. It removes white space and comments and keeps every name. That makes the output larger than a build tool such as Terser would give, but the code still works with scripts that use those names."
            },
            {
                "question": "Are licence comments kept when I minify?",
                "answer": "The JavaScript minifier removes all comments unless you set Comments to Keep. The CSS minifier always removes them, so add the licence line back if you need it."
            },
            {
                "question": "Why did the HTML minifier leave some spaces?",
                "answer": "A space between two inline tags, such as a link followed by bold text, is visible on the page. The minifier keeps one space there and removes the spaces around block tags such as div, p and li."
            },
            {
                "question": "Does TypeScript to JavaScript check my types?",
                "answer": "No. It only removes them. Type errors are not reported, and an ordinary import that is used only for types stays in the output. Write it as import type to have it removed. Decorators are not supported."
            },
            {
                "question": "Is the HTML validator the same as the W3C validator?",
                "answer": "No. It checks that tags match and are closed, and that the doctype, html, head and body are present. It does not check attribute names, nesting rules or accessibility. It also reports an open p or li tag, although HTML allows some of those."
            },
            {
                "question": "Which SQL dialects can I use?",
                "answer": "The formatter works on common SQL keywords instead of one dialect. It understands MySQL backticks and backslash escapes, SQL Server brackets and PostgreSQL dollar quotes. It does not check that the query is valid."
            },
            {
                "question": "How does the specificity calculator count :is() and :where()?",
                "answer": "As browsers do: :is(), :not() and :has() count as their strongest argument, and :where() counts as zero. You can paste single selectors or a whole stylesheet."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/regex-tools",
            "/network-tools",
            "/url-tools"
        ]
    },
    "/regex-tools": {
        "toolName": "Regex Tools",
        "pagePath": "/regex-tools",
        "what": "A regular expression, or regex, is a short pattern that describes text, such as \\d{4} for four digits in a row. These six tools cover the usual work with one. The tester lists each match with its position and capture groups. The explainer reads a pattern piece by piece. The match extractor and the splitter use a pattern to turn messy text into a clean list. The escape tool prepares plain text so that characters like . and ( are matched as themselves, and the pattern library gives you tested starting points. All of them use the regular expression engine of your browser, so results are the same as in JavaScript code. Other languages, such as Python or PHP, differ in some details. Your sample text stays in place when you move between the tester, extractor, splitter and escape tool.",
        "steps": [
            "Pick a tool, for example Regex Tester.",
            "Paste the text you want to search. In the explainer, paste the pattern instead.",
            "Type the pattern without slashes around it, and put flags such as i or m in the Flags box.",
            "Read the result, which updates as you type.",
            "Select Copy or Download to keep the result."
        ],
        "errors": [
            {
                "title": "Invalid pattern",
                "description": "The pattern is not valid in JavaScript. The message gives the reason, most often a bracket that is not closed or a quantifier such as * with nothing before it."
            },
            {
                "title": "No matches, but the text looks right",
                "description": "Check for slashes around the pattern, and for ^ and $, which mean the start and end of the whole text. Add the m flag to match them on every line, or the i flag to ignore letter case."
            },
            {
                "title": "The pattern has no such group",
                "description": "The match extractor was asked for a capture group that is not in the pattern. Groups are numbered from 1 by their opening bracket. Groups that start with (?: are not counted."
            },
            {
                "title": "The page stops responding",
                "description": "Nested repeats such as (a+)+ can take an extremely long time on text that almost matches. Close the tab, then rewrite the pattern so that only one part can repeat over the same text."
            }
        ],
        "faqs": [
            {
                "question": "Which flags can I use?",
                "answer": "i ignores case, m makes ^ and $ work on each line, s lets . match line breaks, u and v turn on Unicode features, and y only matches where the last match ended. Letters that are not flags are ignored."
            },
            {
                "question": "Why do I see every match without the g flag?",
                "answer": "The tester and the extractor always search the whole text. In your own code, you need the g flag to get all matches."
            },
            {
                "question": "How do I extract only part of each match?",
                "answer": "Put round brackets around the part you want and enter its number in Capture group. With (\\w+)@(\\w+), group 1 is the name and group 2 is what follows the @. A named group such as (?<user>\\w+) works by name."
            },
            {
                "question": "Is there a limit on the number of matches?",
                "answer": "The tester stops counting at 5,000 matches and shows the details of the first 500. The extractor returns up to 100,000."
            },
            {
                "question": "Why does splitting also return my separators?",
                "answer": "JavaScript adds captured text to the result when the pattern has a capture group. Use (?:...) instead of (...) to leave the separators out."
            },
            {
                "question": "Does the email pattern prove that an address is real?",
                "answer": "No. The patterns in the library only check the form of the text. The date pattern accepts 2025-02-31, and the card pattern accepts any 13 to 19 digits."
            },
            {
                "question": "Can I use an escaped pattern with the u flag?",
                "answer": "Yes, unless it contains a hyphen. Regex Escape writes a hyphen as \\-, which JavaScript rejects outside square brackets when the u or v flag is on. Remove that backslash in this case."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/code-formatter",
            "/network-tools",
            "/url-tools"
        ]
    },
    "/network-tools": {
        "toolName": "Network & HTTP Tools",
        "pagePath": "/network-tools",
        "what": "This page holds eleven tools for network addresses and HTTP. The subnet calculator and splitter work with IPv4 networks written as 192.168.1.0/24 or as an address followed by a netmask. IP Range to CIDR produces the blocks that firewalls and cloud security groups expect, and the IPv6 calculator does the same kind of sums on 128-bit addresses. The address converter shows one address in every common notation, including its reverse DNS name. For HTTP work there are searchable lists of 62 status codes and 75 headers, plus a checker for pasted header blocks. A port list, a user agent parser, a random address generator and a report on your own browser complete the set. None of these tools contacts the addresses you type, so they cannot tell you whether a host is online.",
        "steps": [
            "Choose a tool from the list, or type a word such as port or subnet in the search box.",
            "Enter an address, range, code or header. Each tool shows an example of the format it accepts.",
            "Read the result. Most tools update as you type; the range, IPv6 and random address tools have a button to press.",
            "Copy the result, or download it as a text file where the tool offers that."
        ],
        "errors": [
            {
                "title": "\"300.1.1.1\" is not a valid IPv4 address",
                "description": "An IPv4 address needs four numbers from 0 to 255 separated by dots. Check for a missing part or a number above 255."
            },
            {
                "title": "That subnet mask is not contiguous",
                "description": "A netmask must be a run of 1 bits followed by 0 bits, such as 255.255.255.0. A value like 255.0.255.0 is not a mask."
            },
            {
                "title": "The new prefix must be from /24 to /32",
                "description": "The splitter can only make a network smaller, so the new prefix has to be at least as long as the one you entered. It also stops at 4,096 subnets."
            },
            {
                "title": "Start IP must be less than or equal to end IP",
                "description": "The two ends of the range are the wrong way round. Use the swap button between the two fields."
            },
            {
                "title": "Ambiguous leading zero in octet",
                "description": "Some systems read 010 as octal 8 and others as 10. In the address converter, remove the zero or choose the octal input format."
            }
        ],
        "faqs": [
            {
                "question": "Why does a /24 have 254 usable hosts and not 256?",
                "answer": "The first address names the network and the last one is the broadcast address, so neither is given to a host. The calculator subtracts both for every prefix up to /30."
            },
            {
                "question": "How are /31 and /32 handled?",
                "answer": "A /31 counts as two usable addresses, because point-to-point links use both (RFC 3021). A /32 is a single host. Neither has a broadcast address."
            },
            {
                "question": "Why does one IP range give several CIDR blocks?",
                "answer": "A block must start on a multiple of its own size. The range 10.0.0.5 to 10.0.0.20 therefore needs five blocks: a /32, a /31, a /29, a /30 and another /32."
            },
            {
                "question": "What does the address type Mixed mean?",
                "answer": "The block covers public addresses together with a private or reserved range. For example, 192.0.0.0/8 contains 192.168.0.0/16 but most of it is public."
            },
            {
                "question": "What happens if I enter an address without a prefix?",
                "answer": "It is treated as a single host: /32 in the IPv4 calculator and /128 in the IPv6 calculator."
            },
            {
                "question": "How is an IPv6 address shortened?",
                "answer": "Leading zeros are dropped, letters are lower case, and the longest run of two or more zero groups becomes ::. If two runs are equally long, the first one is shortened, as RFC 5952 requires."
            },
            {
                "question": "Can generated MAC addresses clash with real hardware?",
                "answer": "They should not match factory addresses. Each one has the locally administered bit set and the multicast bit cleared, which marks it as assigned by software."
            },
            {
                "question": "Why does an iPad show up as a Mac?",
                "answer": "Safari on iPad sends a desktop Mac user agent by default. The text contains nothing that identifies the iPad, so a parser cannot tell the difference."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/code-formatter",
            "/regex-tools",
            "/url-tools"
        ]
    },
    "/url-tools": {
        "toolName": "URL Tools",
        "pagePath": "/url-tools",
        "what": "These eight tools read, build and clean web addresses. The URL parser shows each part of a link in its own box and lets you delete single query parameters. The query string tools convert in both directions between encoded text and readable data. For campaigns, the UTM builder adds tags to a landing page. The two cleaning tools take tags away again, and they accept whole paragraphs or lists as well as single links. The redirect generator reads one old and new address per line and writes the matching configuration for your server or host. The GitHub parser splits repository, issue, pull request, commit, release and file links. The tools only work on the text of a link. They never open it, so they do not follow short links or check that a page exists.",
        "steps": [
            "Pick the tool you need. Text you enter stays in place when you move between tools that use the large input box.",
            "Paste a link, a list of links, key=value lines or old and new addresses, depending on the tool.",
            "Set the options, such as the redirect status, how to encode spaces or which tracking tags to remove.",
            "Check the result, then copy it into your site, campaign or configuration file."
        ],
        "errors": [
            {
                "title": "Enter the full landing page URL, including https://",
                "description": "The UTM builder needs a complete address. Type https://example.com/pricing rather than example.com/pricing."
            },
            {
                "title": "Line 2 needs a source and a destination",
                "description": "Every redirect line needs two addresses separated by a space, a comma, a tab or an arrow, for example /old-page /new-page. Lines that start with # are skipped."
            },
            {
                "title": "The source must be a path that starts with /",
                "description": "Nginx, Apache, Vercel and Next.js match the path only. Remove the domain from the old address. Cloudflare bulk redirects are the opposite and need the full address."
            },
            {
                "title": "URLs cannot contain spaces or line breaks",
                "description": "The URL parser reads one link at a time. Replace spaces with %20 and remove line breaks inside the link."
            },
            {
                "title": "Paste a Github URL",
                "description": "The link must be on github.com and include both an owner and a repository. Profile pages and GitHub Enterprise domains are not supported."
            }
        ],
        "faqs": [
            {
                "question": "What is the difference between UTM Remover and Tracking Link Cleaner?",
                "answer": "They are the same cleaner with a different starting choice. UTM Remover deletes only utm_ tags. Tracking Link Cleaner also deletes click IDs from Google, Meta, Microsoft, TikTok, Mailchimp, HubSpot and others."
            },
            {
                "question": "Will cleaning a link break it?",
                "answer": "Parameters that are not on the tracking list are kept exactly as written and in the same order. A page can still depend on a removed tag, so test important links after cleaning."
            },
            {
                "question": "Are links without https:// cleaned too?",
                "answer": "No. The cleaner looks for addresses that start with http:// or https://, so example.com/?utm_source=x is left as it is."
            },
            {
                "question": "How are repeated query parameters handled?",
                "answer": "The query string parser groups them, so tag=a&tag=b becomes an array with a and b. In the builder, write the key on two lines or use a JSON array to get the same result."
            },
            {
                "question": "Should spaces be + or %20?",
                "answer": "Both mean a space in most query strings. Use %20 if the receiving system does not treat + as a space. A real plus sign is always written as %2B."
            },
            {
                "question": "Which redirect status should I choose?",
                "answer": "Use 301 or 308 for a permanent move and 302 or 307 for a temporary one. With 307 and 308 the browser must keep the request method, so a POST stays a POST."
            },
            {
                "question": "Do the redirect rules match query strings?",
                "answer": "No. The Nginx, Apache, Vercel and Next.js rules match the path. An old address such as /page?id=5 needs a rule written by hand."
            },
            {
                "question": "Why are UTM values changed to lower case?",
                "answer": "Analytics tools treat Email and email as two different sources. The builder lowercases values and turns spaces into underscores unless you choose Keep as typed."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/code-formatter",
            "/regex-tools",
            "/network-tools"
        ]
    },
    "/request-builder": {
        "toolName": "HTTP Request Code Generator",
        "pagePath": "/request-builder",
        "what": "Fill in a method, URL, headers and body once, then open any of the four generators to see the same request as a cURL command, a JavaScript fetch() call, an Axios call or an HTTPie command. What you typed stays in the form when you switch. The fifth tool works the other way: paste a cURL command and get JavaScript fetch, Axios, Python requests, Go net/http or PHP cURL code. The generated shell commands put every value in single quotes, so dollar signs, backticks, quotes and line breaks reach the server as you typed them. If you add a body without a Content-Type header, one is added to match it: JSON, form data or plain text. No request is sent from this page. It only writes the code, and you run it yourself.",
        "steps": [
            "Open the generator for the client you use, or cURL Converter if you already have a command.",
            "Choose the method and enter the full URL, including https://.",
            "Write one header per line, such as Authorization: Bearer token.",
            "Add a body if the request needs one. The code below the form changes as you type.",
            "Copy or download the code, or open another generator to see the same request there."
        ],
        "errors": [
            {
                "title": "The URL is not valid",
                "description": "The URL needs http:// or https:// at the start. Write http://localhost:3000/items, not localhost:3000/items."
            },
            {
                "title": "Header must look like Name: value",
                "description": "A header line has no colon, or its name has a space in it. Put each header on its own line."
            },
            {
                "title": "fetch() cannot send a body with GET",
                "description": "Browsers refuse a body on GET. Choose POST or another method, or move the data into the URL. The cURL and HTTPie generators accept this request."
            },
            {
                "title": "Reads the body from a file",
                "description": "The cURL command uses -d @file.json. The page cannot open that file, so replace @file.json with the file's contents in single quotes."
            },
            {
                "title": "Multipart -F forms are not supported",
                "description": "The converter does not handle -F form uploads or -T file uploads. It reads bodies given with -d, --data-raw, --data-urlencode and --json."
            }
        ],
        "faqs": [
            {
                "question": "Can I paste a command from Copy as cURL in Chrome?",
                "answer": "Yes. Both forms work: Copy as cURL (bash), including the $'...' strings it sometimes uses, and Copy as cURL (cmd) from Windows."
            },
            {
                "question": "Will the generated cURL command work on Windows?",
                "answer": "It is written for bash, zsh and similar shells, so it works in Git Bash and WSL. Command Prompt and PowerShell use other quoting rules, and the command will not work there without changes."
            },
            {
                "question": "Which cURL options does the converter use?",
                "answer": "The method, URL, headers, body, query options (-G and --url-query), basic login (-u), bearer token, cookies, user agent, referer and range. Options such as -L, -k, --compressed, --proxy and timeouts are read but not added to the code."
            },
            {
                "question": "Why is my cookie or user agent header missing when I run the fetch code?",
                "answer": "Browsers do not let page scripts set headers such as Cookie. The generated code still lists them, because fetch in Node.js can send them."
            },
            {
                "question": "Why does the cURL command contain --globoff?",
                "answer": "cURL treats [ ] and { } in a URL as patterns to expand. The option is added when your URL contains them, so the address is used as written."
            },
            {
                "question": "What happens to very large numbers in a JSON body?",
                "answer": "JavaScript cannot hold whole numbers of more than about 16 digits exactly. When the body has one, the code sends the JSON as text instead of an object, so the number does not change."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/code-formatter",
            "/regex-tools",
            "/network-tools"
        ]
    },
    "/git-devops-tools": {
        "toolName": "Git & DevOps Tools",
        "pagePath": "/git-devops-tools",
        "what": "This page collects ten small jobs that come up around a Git repository and a server. Four tools write text for a project: a .gitignore built from templates, a Conventional Commits message, branch names made from issue titles, and a starter README. The Git command list explains 28 everyday commands with an example of each. The SemVer tools sort versions, test them against npm-style ranges and show the next release numbers. The cron helper describes a schedule and lists its next five run times in your local time zone. The chmod calculator converts permissions both ways, and the Docker converter turns one docker run command into a Compose file. Nothing here runs a command or connects to a repository or server. You copy the result and use it yourself.",
        "steps": [
            "Open a tool from the list, or search for a word such as cron or branch.",
            "Fill in the form, choose templates, or paste your expression, versions or command.",
            "Read the result and any note in it, such as Docker options that could not be converted.",
            "Copy the result into your terminal, editor or commit."
        ],
        "errors": [
            {
                "title": "A cron expression has 5 fields",
                "description": "Write minute, hour, day of month, month and day of week, separated by spaces. If you paste six fields, the first is read as seconds."
            },
            {
                "title": "\"61\" is not a valid value for the minute field",
                "description": "Minutes run from 0 to 59, hours from 0 to 23, days from 1 to 31, months from 1 to 12 and weekdays from 0 to 7. Special letters such as L, W and # are not supported."
            },
            {
                "title": "\"1.2\" is not a valid semantic version",
                "description": "The SemVer parser needs all three numbers, without leading zeros. Write 1.2.0. The calculator is less strict and reads 1.2 as 1.2.0."
            },
            {
                "title": "Enter an octal mode like 755 or a symbolic mode like rwxr-xr-x",
                "description": "Use three or four digits from 0 to 7, or nine rwx characters. Relative modes such as u+x are not supported."
            },
            {
                "title": "No image name found after the options",
                "description": "The docker run command stops before the image. Check that the whole command was pasted, including lines after a backslash."
            }
        ],
        "faqs": [
            {
                "question": "What happens when a cron line sets both day of month and day of week?",
                "answer": "Standard cron runs when either one matches, so 0 0 13 * 1 runs on the 13th and on every Monday. If one of the two fields starts with *, both must match. The helper follows this rule."
            },
            {
                "question": "Is Sunday 0 or 7 in cron?",
                "answer": "Both work here, and so does a range such as 5-7 for Friday to Sunday. Some schedulers, such as Quartz, number the days differently, so check the documentation of the one you use."
            },
            {
                "question": "Why is 1.0.0-beta older than 1.0.0?",
                "answer": "In SemVer a pre-release always comes before its final version. Pre-release parts that are numbers are compared as numbers, so beta.2 comes before beta.11."
            },
            {
                "question": "Why does ^1.2.0 not match 1.3.0-beta?",
                "answer": "The calculator follows npm. A pre-release only matches when the range itself names a pre-release of the same version, as ^1.3.0-alpha does."
            },
            {
                "question": "What does the first digit in chmod 4755 do?",
                "answer": "It sets the special bits: 4 is setuid, 2 is setgid and 1 is the sticky bit. In symbolic form they appear as s or t. A capital S or T means the execute bit below it is off."
            },
            {
                "question": "Which docker run options are converted?",
                "answer": "The common ones, including ports, volumes, mounts, environment, networks, restart, user, labels, capabilities, memory and CPU limits. Anything else, such as --gpus, is listed in a Not converted comment at the end."
            },
            {
                "question": "Why does the Compose file mark my network as external?",
                "answer": "docker run only joins a network that already exists. Marking it external tells Compose to use that network and not to create a new one."
            },
            {
                "question": "Why is a file still tracked after I add it to .gitignore?",
                "answer": "The file was already committed. Run git rm --cached with the file name, then commit. The file stays on your disk, but Git stops tracking it."
            }
        ],
        "relatedHrefs": [
            "/encoder-decoder",
            "/code-formatter",
            "/regex-tools",
            "/network-tools"
        ]
    },
};

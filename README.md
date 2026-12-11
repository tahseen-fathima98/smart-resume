# Resumyth

A resume builder that walks you through eight steps: import, design, profile, experience, education, skills, ATS check and download.
Your work is saved automatically, and the downloaded PDF matches the on-screen preview exactly.

## Features
- **Import** a PDF, DOCX or TXT resume (or a scan or picture of one: scanned PDFs, PNG and JPG are read in the browser with the open-source Tesseract OCR, which downloads its English data the first time and so needs an internet connection), including LinkedIn exports and two-column designs. The import is applied immediately and a summary shows exactly what was found (contact details, summary, experience,
  education, skills, projects, certifications, languages) and the imported content replaces the current resume completely.
  The importer rebuilds text from the position of every word in the PDF (so two-column and sidebar layouts, letter-spaced headings and wrapped lines read correctly), and PDFs exported from this app import back with every field intact. Headings it does not recognise ("Volunteer Work") become their own custom sections instead of being merged into the section above.
- **Ten ready-made templates** (including a plain ATS layout, a double-ruled "Structured" ATS layout and a spacious "Airy" layout), filterable by category and layout, with colour swatches under every template. Dates read "Jan 2021 — Present", and **double asterisks** make words bold in any description.
- **Design your own** gives full control of the layout: A4 or US Letter paper, one column or a sidebar on either side (width, gap, background), header style and alignment, photo position, size and shape, separate side and top/bottom margins, spacing between sections and entries, heading and body fonts, text size, line spacing, justified or left text, heading style, size and alignment, date, bullet and skills styles, and independent colors for the accent, header band, sidebar, headings and text. Sections can be dragged between the main column, the sidebar and a hidden list, reordered, and renamed. Everything is validated, saved with the resume and printed identically.
- **Freeform canvas**: a design tool inside the builder. Every part of the resume (name, contact, photo, each section) is a block you can drag to any position, resize by its edges, nudge with the arrow keys, align, layer and duplicate. Add your own shapes, divider lines, text boxes and photo frames; use up to four pages; style each block (text size and alignment, colors, background, padding, corner radius, opacity). Guides and snapping line blocks up with the page, the margins and each other, and warnings catch overlapping blocks, blocks cut by a page break, content past the last page, and sections that would silently be missing. It starts from your Build-your-own design and prints exactly as it looks.
- **Custom sections** (Awards, Volunteering, Publications...) that every template can show. Sections the importer has no field for are kept as custom sections instead of being dropped.
- **Design controls**: accent color, font, text size and spacing, plus an optional profile photo that is resized in the browser.
- **ATS check**: a live checklist (parsing, content, impact) plus a job-description keyword matcher that shows what your resume is missing.
- **AI writing help (optional, powered by OpenAI).** Improve the wording of a job's achievements, fix grammar, make them shorter, turn rough notes into bullets, write or improve your summary, and tailor your summary to a job description. It never changes your resume by itself: every suggestion is shown next to your text, can be edited, and only applies when you press the button. The AI is told never to invent employers, dates, tools or numbers; where a figure would help it leaves a clear `[number]` placeholder, and the ATS check flags any that are left. Without an API key the feature is switched off and says so.
- **My resumes**: keep a different resume per job. Switch, create, duplicate, clear or delete from the menu beside the logo; each has its own autosave and share link.
- **Skill levels** (1 to 5) shown as meters in templates that support them, and extra profile links (GitHub, portfolio...).
- **Autosave** to the browser immediately and to the server shortly after, so a refresh, a crash or a closed tab never loses work.
- **Download as PDF, Word (.docx) or plain text.** The Word and plain-text versions use standard section names so they parse cleanly in applicant tracking systems.
- **Download PDF** prints a dedicated, print-only copy of the same A4 document shown on screen. Templates are full-bleed (sidebars and bands run to the page edge), use self-hosted web fonts, and keep each role together across page breaks.
- **Share link** to a read-only page that always shows your latest saved version.
- **Start over** wipes the resume from the browser and the server, including its share link.
- Light and dark themes.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Any port or host works; nothing in the app is tied to 3000:

```bash
npm run dev -- -p 4000               # http://localhost:4000
npm run dev -- -p 4000 -H 0.0.0.0    # also reachable from other devices on your network
npm run build && npm start -- -p 8080
```

`npm run dev` goes through `scripts/dev.js`, which forces `NODE_ENV=development`. Some machines export
`NODE_ENV=production` globally, which breaks the Tailwind pipeline in dev mode.

## AI writing help

AI help works with any OpenAI-compatible API, including free, open-source models. Pick one and put it in `.env.local` (see `.env.example`), then restart the dev server:

| Provider | Cost | Setup |
| --- | --- | --- |
| **Ollama** (recommended for free, private use) | Free, runs on your computer, no account or key | Install from https://ollama.com, run `ollama pull llama3.2`, then set `OPENAI_BASE_URL=http://localhost:11434/v1` and `OPENAI_MODEL=llama3.2` |
| **Groq** | Free tier with rate limits, hosted Llama models | Get a key at https://console.groq.com/keys, set `OPENAI_BASE_URL=https://api.groq.com/openai/v1`, `OPENAI_API_KEY` and `OPENAI_MODEL=llama-3.3-70b-versatile` |
| **OpenRouter** | Several `:free` models | Key at https://openrouter.ai/keys, `OPENAI_BASE_URL=https://openrouter.ai/api/v1`, a model ending in `:free` |
| **OpenAI** | Paid | `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`) |

Free tiers and model names change; check the provider's site if a model is rejected. Small local models write plainer text than large ones, which is why every suggestion is shown for review before it is applied.

- The key stays on the server and is never sent to the browser. The browser only sends the text to work on; the instructions are
  built on the server, so a page cannot change the rules the model follows.
- The first time someone uses it they are told their text is sent to the configured AI provider. This app does not store it.
- Requests are limited per browser session (20 every 10 minutes) and size-limited.
- Newer OpenAI models (the `gpt-5` and `o` series) are supported: the request uses `max_completion_tokens`, leaves out the custom temperature they refuse, and if a provider rejects an option the app drops it and retries. Provider problems are reported plainly (invalid key, out of credit, unknown model, busy) and the details are logged on the server.
- Without a key the AI buttons are replaced by a short notice and the API answers 503.

## Project structure

```
app/                     Routes and API handlers (thin; logic lives in lib/ and components/)
  api/resumes/           List, create, save, duplicate and delete the session's resumes; per-resume share links
  api/export/            Word (.docx) export
  api/ai/                AI writing help (OpenAI), with validation and rate limiting
  api/upload/            Resume file import
  shared/[shareId]/      Public read-only resume page
components/
  builder/               The wizard: one component per step plus layout and progress bar
  resume/                ResumeDocument (A4 pages), ResumeViewer (scaling), PrintRoot (print-only copy) and the templates
  resume/custom/         Section renderers shared by the Custom template and the canvas
  resume/canvas/         How each canvas block is drawn (preview, PDF and editor share it)
  builder/canvas/        The canvas editor and its inspector
  ui/                    Small shared pieces: fields, alerts, icons, theme toggle
hooks/
  useResumeDraft.ts      Local-first autosave and server sync for one resume
  useResumeList.ts       The browser's resumes and which one is open
lib/
  types.ts               The single ResumeData shape used everywhere
  resumeData.ts          Defaults, sample content and normalizeResume (validates all untrusted input)
  templates.ts           Template registry and gallery filters
  customLayout.ts        Custom template options, presets, validation and section placement
  canvas.ts              Freeform canvas blocks, validation, snapping, overlap and page-break fixing
  ats.ts                 ATS checklist and job-description keyword matching
  skillsCatalog.ts       Known skills used by the importer and the matcher
  ai.ts                  AI task types and limits shared with the browser
  server/                SQLite storage, session cookie and the resume file parser (server only)
```

## How saving works

1. Every edit is written to `localStorage` after 250 ms.
2. After 900 ms of quiet it is sent to `PUT /api/resumes`. Only one request is in flight at a time and it always sends the latest state.
3. If the tab is hidden or closed, any unsent change is flushed with a keepalive request.
4. On load the newer of the local and server copies wins. If the server is unreachable the header says
   "Saved on this device only" and syncing is retried on reconnect.

The server stores one resume per anonymous session cookie in `.data/resumes.sqlite` (git-ignored).
All input is passed through `normalizeResume` before it is stored or rendered.

## Scripts

| Command             | What it does                    |
| ------------------- | ------------------------------- |
| `npm run dev`       | Start the dev server            |
| `npm run build`     | Production build                |
| `npm start`         | Serve the production build      |
| `npm run typecheck` | Type-check the whole project    |

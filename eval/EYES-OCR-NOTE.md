# Four eyes on one low-resolution page: a first look (2026-11-28, EXPLORATORY)

`eval/eyes-ocr.cjs` on 3 FCIC staff memoranda (born-digital PDFs; the text layer is the answer key), 3 pages each, rendered grey at 65 dpi, each eye read by tesseract 5.3.4 (`eng`). These are DEVELOPMENT documents of khora `eval/ocr-reread` (already seen there): in sample, not a result. Words are compared as whitespace tokens without edge punctuation, aligned in order to the page's own (khora `tokensOf`); counted by a scratch script, not committed.

| eye | page words found (of 4,253) |
|---|---|
| raw (the render as it is) | 3,012 |
| otsu (`binarizeData`) | 2,163 |
| up3 (enlarged 3x, bilinear) | 4,218 |
| up3otsu | 4,145 |
| found by at least one eye | 4,239 |
| found by two or more eyes | 4,188 |

What it suggests, to be tested before it is believed:
- Looking again differently recovers far more than rereading the first look's letters: the enlarged eye alone finds 4,218 where the raw eye finds 3,012 (khora's rereading of the raw eye's text repaired about one error in four on fresh pages, `eval/ocr-reread/RESULTS-2.md`). This agrees with the README's measured upscale.
- Binarizing at this resolution HURTS (2,163 against 3,012): Otsu on a 65 dpi grey render destroys strokes. The README's gain from Otsu was on a faded form, a different fault. An eye is good for a fault, not in general.
- Two or more eyes agree on 4,188 of 4,253 words: "accept what two senses agree on" (khora `organs/hard-read.js`) would cover almost all of the page here, and the 65 words no two eyes share are where the dissent is.

Not measured: fresh documents; any other resolution, engine, language or kind of damage (these pages are clean pages rendered small, not scans of worn paper); which words the agreeing eyes agree WRONGLY on (two eyes sharing a misreading); the token-level reconcile itself, which is khora's to build (reading text is not this repo's).

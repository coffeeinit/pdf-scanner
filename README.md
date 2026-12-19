# pdf-scanner

Make a PDF look like a real scan.
Upload a PDF, get a scanned-look PDF back.
All processing runs in the browser.
No file leaves the computer.

Scan effect: grayscale, contrast, noise, dust specks,
and a slight page rotation.

## Run

Needs Node 26.

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Origin and license

Based on pdf-scanner by Adam Jones
(https://adamjones.me/pdf-scanner/).
License: MIT. See LICENSE and NOTICE.md.

CoffeeInit changes: Vite + React 19 + TypeScript,
pdf.js render, canvas scan effect, pdf-lib output.
CRA, craco, jimp, mupdf-js, pdfkit, and 1 MB of
texture images removed.

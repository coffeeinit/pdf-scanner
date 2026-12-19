import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { PDFDocument } from "pdf-lib";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export type StatusFn = (msg: string) => void;

/** Render one PDF page to a canvas at the given DPI. */
async function renderPage(
  doc: pdfjs.PDFDocumentProxy,
  pageNo: number,
  dpi: number,
): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNo);
  const viewport = page.getViewport({ scale: dpi / 72 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return canvas;
}

/** Grayscale, contrast, noise, specks, and a slight rotation. */
function scanEffect(src: HTMLCanvasElement): HTMLCanvasElement {
  const { width, height } = src;
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, height / 2);
  ctx.rotate(((Math.random() * 1.5 - 0.75) * Math.PI) / 180);
  ctx.drawImage(src, -width / 2, -height / 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const img = ctx.getImageData(0, 0, width, height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    v = (v - 128) * 1.08 + 128; // contrast
    v += Math.floor(Math.random() * 20) - 10; // noise
    v = Math.min(255, Math.max(0, v));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);

  // Random dark specks, like scanner dust.
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  const specks = Math.floor(Math.random() * 40);
  for (let i = 0; i < specks; i++) {
    const r = Math.random() * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(Math.random() * width, Math.random() * height, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return out;
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) return reject(new Error("JPEG encode failed"));
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      "image/jpeg",
      0.85,
    );
  });
}

/**
 * Turn a PDF file into a scanned-look PDF.
 * All work runs in the browser. No file leaves the computer.
 * Returns a blob URL for the result.
 */
export async function processPdf(
  file: File,
  onStatus: StatusFn = () => {},
  dpi = 150,
): Promise<string> {
  onStatus("Opening PDF...");
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const out = await PDFDocument.create();
  out.setProducer("Xerox AltaLink C8045");
  out.setCreator("Xerox AltaLink C8045");

  for (let i = 1; i <= doc.numPages; i++) {
    onStatus(`Scanning page ${i}/${doc.numPages}...`);
    await new Promise((r) => setTimeout(r, 10));
    const page = await renderPage(doc, i, dpi);
    const scanned = scanEffect(page);
    const jpg = await canvasToJpeg(scanned);
    const image = await out.embedJpg(jpg);
    const pdfPage = out.addPage([scanned.width, scanned.height]);
    pdfPage.drawImage(image, {
      x: 0,
      y: 0,
      width: scanned.width,
      height: scanned.height,
    });
  }

  onStatus("Rendering PDF...");
  const bytes = await out.save();
  return URL.createObjectURL(
    new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" }),
  );
}

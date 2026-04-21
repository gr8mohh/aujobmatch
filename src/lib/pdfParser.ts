// Browser-side PDF text extraction using pdf.js legacy build.
// The legacy build avoids top-level await, which esbuild cannot inline.

import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

// Use the CDN worker to keep the bundle slim and avoid Vite worker config.
pdfjsLib.GlobalWorkerOptions.workerSrc =
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js`;

export async function extractTextFromPdf(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((item: any) => item.str).join(" ") + "\n";
  }
  return text.trim();
}

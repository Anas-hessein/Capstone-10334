/**
 * Minimal pure-TypeScript single-page PDF wrapper around a high-resolution JPEG
 * raster stream (/DCTDecode) with exact page dimensions.
 */
export const A4_LANDSCAPE_WIDTH_PT = 842.25;
export const A4_LANDSCAPE_HEIGHT_PT = 595.5;
export const A4_PORTRAIT_WIDTH_PT = 595.5;
export const A4_PORTRAIT_HEIGHT_PT = 842.25;
export const WIDESCREEN_16_9_WIDTH_PT = 1440;
export const WIDESCREEN_16_9_HEIGHT_PT = 810;
export const ID_CARD_WIDTH_PT = 198.75;
export const ID_CARD_HEIGHT_PT = 283.5;

export interface PdfPageInput {
  jpegBytes: Uint8Array;
  imgWidth: number;
  imgHeight: number;
  pageWidthPt: number;
  pageHeightPt: number;
}

function asciiBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    out[i] = text.charCodeAt(i) & 0xff;
  }
  return out;
}

export function buildMultiPagePdf(pages: PdfPageInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('At least one page is required to build a PDF');
  }

  for (const page of pages) {
    if (
      page.jpegBytes.length < 4 ||
      page.jpegBytes[0] !== 0xff ||
      page.jpegBytes[1] !== 0xd8
    ) {
      throw new Error('Expected valid JPEG byte stream starting with 0xFF 0xD8');
    }
    if (page.imgWidth <= 0 || page.imgHeight <= 0) {
      throw new Error('Image dimensions must be positive');
    }
    if (page.pageWidthPt <= 0 || page.pageHeightPt <= 0) {
      throw new Error('Page dimensions must be positive');
    }
  }

  const header = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, // %PDF-1.4\n
    0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, // binary comment
  ]);

  const kidRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ');
  const obj1 = asciiBytes('1 0 obj\n<</Type /Catalog /Pages 2 0 R>>\nendobj\n');
  const obj2 = asciiBytes(
    `2 0 obj\n<</Type /Pages /Count ${pages.length} /Kids [${kidRefs}]>>\nendobj\n`
  );

  const chunks: Uint8Array[] = [header, obj1, obj2];
  const offsets: number[] = [0, header.length, header.length + obj1.length];
  let cursor = header.length + obj1.length + obj2.length;

  pages.forEach((page, idx) => {
    const pageObjNum = 3 + idx * 3;
    const contentObjNum = pageObjNum + 1;
    const imageObjNum = pageObjNum + 2;

    const contentStream = `q ${page.pageWidthPt} 0 0 ${page.pageHeightPt} 0 0 cm /Im1 Do Q\n`;

    const pageObj = asciiBytes(
      `${pageObjNum} 0 obj\n<</Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.pageWidthPt} ${page.pageHeightPt}] /Resources <</XObject <</Im1 ${imageObjNum} 0 R>>>> /Contents ${contentObjNum} 0 R>>\nendobj\n`
    );
    const contentObj = asciiBytes(
      `${contentObjNum} 0 obj\n<</Length ${contentStream.length}>>\nstream\n${contentStream}endstream\nendobj\n`
    );
    const imageHead = asciiBytes(
      `${imageObjNum} 0 obj\n<</Type /XObject /Subtype /Image /Width ${Math.round(page.imgWidth)} /Height ${Math.round(page.imgHeight)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length}>>\nstream\n`
    );
    const imageTail = asciiBytes('\nendstream\nendobj\n');

    offsets.push(cursor);
    cursor += pageObj.length;
    offsets.push(cursor);
    cursor += contentObj.length;
    offsets.push(cursor);
    cursor += imageHead.length + page.jpegBytes.length + imageTail.length;

    chunks.push(pageObj, contentObj, imageHead, page.jpegBytes, imageTail);
  });

  const xrefOffset = cursor;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<</Size ${offsets.length} /Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const xrefBytes = asciiBytes(xref);
  chunks.push(xrefBytes);

  const totalSize = cursor + xrefBytes.length;
  const pdf = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of chunks) {
    pdf.set(chunk, pos);
    pos += chunk.length;
  }
  return pdf;
}

export function buildSinglePagePdf(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number,
  pageWidthPt: number,
  pageHeightPt: number
): Uint8Array {
  return buildMultiPagePdf([
    { jpegBytes, imgWidth, imgHeight, pageWidthPt, pageHeightPt },
  ]);
}

export function buildSinglePageA4LandscapePdf(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Uint8Array {
  return buildSinglePagePdf(
    jpegBytes,
    imgWidth,
    imgHeight,
    A4_LANDSCAPE_WIDTH_PT,
    A4_LANDSCAPE_HEIGHT_PT
  );
}

export function buildSinglePageA4PortraitPdf(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Uint8Array {
  return buildSinglePagePdf(
    jpegBytes,
    imgWidth,
    imgHeight,
    A4_PORTRAIT_WIDTH_PT,
    A4_PORTRAIT_HEIGHT_PT
  );
}

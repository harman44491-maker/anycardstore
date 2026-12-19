import { PDFDocument } from 'pdf-lib';

export const A4_PAGE_MM = { width: 210, height: 297 };

export const A4_CARD_LAYOUT = {
  setsPerPage: 5,
  gapMm: 0.5,
  topPaddingMm: 1,
};

// PDF page coordinates are points (1 inch = 72 points), not 300-DPI pixels.
// Keep the embedded PNGs at 300 DPI, but place them at their true physical
// millimetre dimensions on a standard A4 PDF page.
const MM_TO_PDF_POINTS = 72 / 25.4;

function dataUrlToBytes(dataUrl) {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Build a standard A4 portrait PDF with card sets (front + back side by side).
 * Each row = 90mm front, 2mm gap, 90mm back, centered horizontally. Five
 * 58.5mm rows fit on A4 with 0.5mm row gaps and 1mm top padding.
 */
export async function createA4CardsPdf(cards, cardSpec, layout = {}) {
  if (!cards || cards.length === 0) {
    throw new Error('At least one card is required.');
  }

  const { setsPerPage, gapMm, topPaddingMm } = { ...A4_CARD_LAYOUT, ...layout };
  const pdf = await PDFDocument.create();

  const pageWidth = A4_PAGE_MM.width * MM_TO_PDF_POINTS;
  const pageHeight = A4_PAGE_MM.height * MM_TO_PDF_POINTS;
  const cardWidth = cardSpec.widthMm * MM_TO_PDF_POINTS;
  const cardHeight = cardSpec.heightMm * MM_TO_PDF_POINTS;
  const gap = gapMm * MM_TO_PDF_POINTS;
  const setWidth = cardWidth * 2 + gap;
  const startX = (pageWidth - setWidth) / 2;
  const topPadding = topPaddingMm * MM_TO_PDF_POINTS;
  const rowStep = cardHeight + gap;

  for (let pageStart = 0; pageStart < cards.length; pageStart += setsPerPage) {
    const pageCards = cards.slice(pageStart, pageStart + setsPerPage);
    const page = pdf.addPage([pageWidth, pageHeight]);

    for (let row = 0; row < pageCards.length; row += 1) {
      const card = pageCards[row];
      const [frontImage, backImage] = await Promise.all([
        pdf.embedPng(dataUrlToBytes(card.frontDataUrl)),
        pdf.embedPng(dataUrlToBytes(card.backDataUrl)),
      ]);
      const y = pageHeight - topPadding - cardHeight - row * rowStep;
      page.drawImage(frontImage, { x: startX, y, width: cardWidth, height: cardHeight });
      page.drawImage(backImage, {
        x: startX + cardWidth + gap,
        y,
        width: cardWidth,
        height: cardHeight,
      });
    }
  }

  return pdf.save();
}

export async function createA4CardPdf(card, cardSpec) {
  return createA4CardsPdf([card], cardSpec);
}

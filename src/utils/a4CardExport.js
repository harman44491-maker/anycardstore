import { PDFDocument } from 'pdf-lib';

export const A4_PAGE_MM = { width: 210, height: 297 };

export const A4_CARD_LAYOUT = {
  setsPerPage: 4,
  gapMm: 2,
  topPaddingMm: 4,
};

const A4_OUTPUT_DPI = 300;
// 300 DPI: 1 mm = 11.811 PDF units. The page is 2480 x 3508 units (A4 at
// 300 DPI), matching idcard.store's A4 PDF so viewers open it at ~25% zoom.
const MM_TO_PDF_UNITS = A4_OUTPUT_DPI / 25.4;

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
 * Build an A4 portrait PDF with card sets (front + back side by side).
 * Each row = 90mm front, 2mm gap, 90mm back, centered horizontally, starting
 * 4mm from the top. Up to 4 sets fit on one A4 page.
 */
export async function createA4CardsPdf(cards, cardSpec, layout = {}) {
  if (!cards || cards.length === 0) {
    throw new Error('At least one card is required.');
  }

  const { setsPerPage, gapMm, topPaddingMm } = { ...A4_CARD_LAYOUT, ...layout };
  const pdf = await PDFDocument.create();

  const pageWidth = Math.round(A4_PAGE_MM.width * MM_TO_PDF_UNITS);
  const pageHeight = Math.round(A4_PAGE_MM.height * MM_TO_PDF_UNITS);
  const cardWidth = cardSpec.widthMm * MM_TO_PDF_UNITS;
  const cardHeight = cardSpec.heightMm * MM_TO_PDF_UNITS;
  const gap = gapMm * MM_TO_PDF_UNITS;
  const setWidth = cardWidth * 2 + gap;
  const startX = (pageWidth - setWidth) / 2;
  const topPadding = topPaddingMm * MM_TO_PDF_UNITS;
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

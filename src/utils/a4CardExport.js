import { PDFDocument } from 'pdf-lib';

export const A4_PAGE_MM = { width: 210, height: 297 };

export const A4_CARD_LAYOUT = {
  setsPerPage: 4,
  gapMm: 2,
  topPaddingMm: 4,
};

const MM_TO_PT = 72 / 25.4;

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

  const pageWidth = A4_PAGE_MM.width * MM_TO_PT;
  const pageHeight = A4_PAGE_MM.height * MM_TO_PT;
  const cardWidth = cardSpec.widthMm * MM_TO_PT;
  const cardHeight = cardSpec.heightMm * MM_TO_PT;
  const gap = gapMm * MM_TO_PT;
  const setWidth = cardWidth * 2 + gap;
  const startX = (pageWidth - setWidth) / 2;

  for (let pageStart = 0; pageStart < cards.length; pageStart += setsPerPage) {
    const pageCards = cards.slice(pageStart, pageStart + setsPerPage);
    const page = pdf.addPage([pageWidth, pageHeight]);

    for (let row = 0; row < pageCards.length; row += 1) {
      const card = pageCards[row];
      const [frontImage, backImage] = await Promise.all([
        pdf.embedPng(dataUrlToBytes(card.frontDataUrl)),
        pdf.embedPng(dataUrlToBytes(card.backDataUrl)),
      ]);
      const y = pageHeight - topPaddingMm * MM_TO_PT - cardHeight - row * (cardHeight + gap);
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

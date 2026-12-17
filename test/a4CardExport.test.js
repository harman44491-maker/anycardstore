import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import { createA4CardsPdf, createA4CardPdf, A4_PAGE_MM } from '../src/utils/a4CardExport.js';

const ONE_PIXEL_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=';

const CARD_SPEC = { widthMm: 90, heightMm: 60 };
const makeCard = (index) => ({
  id: `card-${index}`,
  name: `card-${index}`,
  frontDataUrl: ONE_PIXEL_PNG_DATA_URL,
  backDataUrl: ONE_PIXEL_PNG_DATA_URL,
});

test('A4 card PDF uses A4 portrait pages with 4 sets per page', async () => {
  const bytes = await createA4CardsPdf([1, 2, 3, 4, 5].map(makeCard), CARD_SPEC);
  const pdf = await PDFDocument.load(bytes);
  const pages = pdf.getPages();
  const expectedWidth = (A4_PAGE_MM.width * 72) / 25.4;
  const expectedHeight = (A4_PAGE_MM.height * 72) / 25.4;

  assert.equal(pages.length, 2);
  for (const page of pages) {
    assert.ok(Math.abs(page.getWidth() - expectedWidth) < 0.01);
    assert.ok(Math.abs(page.getHeight() - expectedHeight) < 0.01);
  }
});

test('single card A4 PDF has one page', async () => {
  const bytes = await createA4CardPdf(makeCard(0), CARD_SPEC);
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getPageCount(), 1);
});

test('A4 card PDF requires at least one card', async () => {
  await assert.rejects(() => createA4CardsPdf([], CARD_SPEC));
});

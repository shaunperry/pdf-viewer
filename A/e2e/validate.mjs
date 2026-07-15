// End-to-end correctness check with export round-trip verification.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';

const SAMPLE = new URL('../apps/demo-host/public/samples/appendix.pdf', import.meta.url).pathname;
const errors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
page.on('console', (m) => m.type() === 'error' && !/scale-factor|favicon|404/.test(m.text()) && errors.push(m.text()));
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const ok = (c, m) => console.log(`${c ? 'PASS' : 'FAIL'}  ${m}`);

try {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /AUXILIARYWATERLAW/ }).click();
  await page.waitForFunction(() => {
    const c = document.querySelector('.pv-canvas');
    return c && c.width > 0;
  }, { timeout: 15000 });
  ok((await page.locator('.pv-page-count').innerText()).includes('29'), 'opens 29-page document');

  // Edit mode → merge a 4-page appendix → expect 33
  await page.getByTitle('Edit document').click();
  await page.waitForSelector('.pv-grid-item');
  await page.setInputFiles('input[type=file]', SAMPLE);
  await page.waitForFunction(() => document.querySelectorAll('.pv-grid-item').length === 33, { timeout: 10000 });
  ok(true, 'import/merge appends pages (29 + 4 = 33)');

  // Rotate page 1 right (→90°)
  await page.locator('.pv-grid-item').first().getByTitle('Rotate right').click();

  // Select pages 1 and 3, extract → 2 pages remain
  await page.locator('.pv-grid-item').nth(0).locator('input[type=checkbox]').check();
  await page.locator('.pv-grid-item').nth(2).locator('input[type=checkbox]').check();
  await page.getByRole('button', { name: /Extract/ }).click();
  await page.waitForFunction(() => document.querySelectorAll('.pv-grid-item').length === 2, { timeout: 5000 });
  ok(true, 'extract keeps only the 2 selected pages');

  // Export → capture download → verify with pdf-lib
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Export/ }).click(),
  ]);
  const bytes = readFileSync(await download.path());
  const out = await PDFDocument.load(bytes);
  ok(out.getPageCount() === 2, `exported PDF has 2 pages (got ${out.getPageCount()})`);
  const rot = out.getPage(0).getRotation().angle;
  ok(rot === 90, `exported page 1 rotation persisted = 90° (got ${rot}°)`);
  ok(download.suggestedFilename().endsWith('.pdf'), `saved as file: ${download.suggestedFilename()}`);

  ok(errors.length === 0, `no runtime console/page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) {
  ok(false, 'threw: ' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}

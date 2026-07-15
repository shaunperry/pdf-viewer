import { chromium } from 'playwright';

const OUT = new URL('.', import.meta.url).pathname;
const errors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.on('console', (m) => m.type() === 'error' && errors.push(`console.error: ${m.text()}`));
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const log = (s) => console.log(s);
const canvasPainted = async () =>
  page.evaluate(() => {
    const c = document.querySelector('.pv-canvas');
    return c ? { w: c.width, h: c.height } : null;
  });

try {
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  log('1. host loaded: ' + (await page.title()));

  // Open the first PDF (AUXILIARYWATERLAW, 29 pages)
  await page.getByRole('button', { name: /AUXILIARYWATERLAW/ }).click();
  await page.waitForSelector('.pv-toolbar', { timeout: 15000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('.pv-canvas');
    return c && c.width > 0 && c.height > 0;
  }, { timeout: 15000 });
  log('2. viewer + first page rendered: ' + JSON.stringify(await canvasPainted()));

  const count = await page.locator('.pv-page-count').innerText();
  log('3. page count shown: ' + count);

  // Zoom in, then fit-width
  const zoomBefore = await page.locator('.pv-zoom').innerText();
  await page.getByTitle('Zoom in').click();
  const zoomAfter = await page.locator('.pv-zoom').innerText();
  await page.getByTitle('Fit to width').click();
  await page.waitForTimeout(400);
  const zoomFit = await page.locator('.pv-zoom').innerText();
  log(`4. zoom: ${zoomBefore} -> in ${zoomAfter} -> fit-width ${zoomFit}`);

  // Next page
  await page.getByTitle('Next page').click();
  await page.waitForTimeout(500);
  log('5. current page after Next: ' + (await page.locator('.pv-page-input').inputValue()));

  // Switch to Edit mode, verify grid renders thumbnails
  await page.getByTitle('Edit document').click();
  await page.waitForSelector('.pv-grid-item', { timeout: 10000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('.pv-grid-item .pv-thumb-canvas');
    return c && c.width > 0;
  }, { timeout: 10000 });
  const tiles = await page.locator('.pv-grid-item').count();
  log('6. edit mode grid tiles: ' + tiles);

  // Rotate first page, select two pages, extract
  await page.locator('.pv-grid-item').first().getByTitle('Rotate right').click();
  await page.locator('.pv-grid-item').nth(0).locator('input[type=checkbox]').check();
  await page.locator('.pv-grid-item').nth(2).locator('input[type=checkbox]').check();
  await page.getByRole('button', { name: /Extract/ }).click();
  await page.waitForTimeout(300);
  const afterExtract = await page.locator('.pv-grid-item').count();
  log('7. tiles after extracting 2 selected: ' + afterExtract);

  // Export via onExport (capture download-less: hook console)
  await page.evaluate(() => {
    window.__exported = 0;
  });
  // trigger export button; it also fires onExport -> host console.log
  await page.getByRole('button', { name: /Export/ }).click();
  await page.waitForTimeout(800);

  await page.screenshot({ path: OUT + 'shot-edit.png', fullPage: false });
  await page.getByTitle('Exit editor').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + 'shot-view.png', fullPage: false });
  log('8. screenshots written');

  log('\nERRORS: ' + (errors.length ? '\n' + errors.join('\n') : 'none'));
} catch (e) {
  console.error('SMOKE FAILED:', e.message);
  console.error('collected errors:\n' + errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
}

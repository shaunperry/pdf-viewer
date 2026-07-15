// Generates sample PDFs into apps/demo-host/public/samples so the demo works
// out of the box after `npm install`. Skips generation if files already exist.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'apps', 'demo-host', 'public', 'samples');
mkdirSync(outDir, { recursive: true });

const lorem = [
  'AUXILIARY WATER LAWS',
  'CHAPTER 1. USE OF STATE WATER',
  '',
  'Any water power control district heretofore organized or hereafter',
  'organized is authorized to enter into contracts with any person, firm',
  'or corporation, for the sale or disposal of either, for one or more of',
  'salt water. Provided, no such contract shall be entered into unless it',
  'is determined by the Board of Directors of such District that such',
  'contract is needed for the purpose of pollution control and unless any',
  'such contract in the opinion of such Board of Directors is reasonably',
  'calculated to achieve such purpose.',
];

async function makeDoc({ title, pages, color = rgb(0.1, 0.1, 0.1) }) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const font = await pdf.embedFont(StandardFonts.Courier);
  const bold = await pdf.embedFont(StandardFonts.CourierBold);
  for (let i = 0; i < pages; i++) {
    const page = pdf.addPage([612, 792]); // US Letter
    const { width, height } = page.getSize();
    page.drawText(title, { x: 40, y: height - 50, size: 10, font: bold, color });
    page.drawText(`Page ${i + 1} of ${pages}`, {
      x: width - 140, y: height - 50, size: 10, font, color,
    });
    let y = height - 110;
    page.drawText(`${title.toUpperCase()} — SECTION ${i + 1}`, {
      x: 40, y, size: 14, font: bold, color,
    });
    y -= 34;
    for (const line of lorem) {
      page.drawText(line, { x: 40, y, size: 11, font, color });
      y -= 18;
    }
    // a colored band so rotation/reorder is visually obvious
    page.drawRectangle({
      x: 40, y: y - 30, width: width - 80, height: 24,
      color: rgb(0.95, 0.85 - (i % 5) * 0.12, 0.2),
    });
    page.drawText(`marker #${i + 1}`, { x: 48, y: y - 24, size: 12, font: bold, color });
  }
  return pdf.save();
}

const targets = [
  { file: 'auxiliary-water-law.pdf', title: 'AUXILIARYWATERLAW (1)', pages: 29 },
  { file: 'appendix.pdf', title: 'Appendix — Exhibits', pages: 4 },
  { file: 'big.pdf', title: 'Large Document', pages: 120 },
];

let wrote = 0;
for (const t of targets) {
  const path = join(outDir, t.file);
  if (existsSync(path)) continue;
  const bytes = await makeDoc(t);
  writeFileSync(path, bytes);
  wrote++;
  console.log(`[gen-samples] wrote ${t.file} (${t.pages} pages)`);
}
if (wrote === 0) console.log('[gen-samples] samples already present, skipping.');

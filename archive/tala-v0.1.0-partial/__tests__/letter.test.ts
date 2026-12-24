import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, pdf, unprintable, PT } from '../../src/server/letter.ts';
import type { LetterContent } from '../../src/server/model.ts';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const c: LetterContent = { reference: 'LS-2026-0001', date: '2026-12-23', subject: 'Request of Bahía Niña for ₱5,000', recipients: [{ officeId: 'x', name: 'Ms. Sample Addressee' }], header: [{ text: 'SAMPLE OFFICE (FICTIONAL)', size: 13, bold: true }], title: '', showRecipient: true, closing: 'Very truly yours,', signatory: { name: 'Teresa Villamor', title: 'Manager', position: 'manager', userId: 'u' }, letterType: 'Response letter',
  profile: { name: 's', marginTop: 20, marginRight: 25.4, marginBottom: 20, marginLeft: 25.4, fontSize: 12, lineHeight: 1.35, signatureSpace: 18, keepLines: 2, continuationHeader: true, pageNumbers: true } };
const bodies: Record<string, string> = { short: 'One line.', long: Array.from({ length: 90 }, (_, i) => `Paragraph ${i} of a fictional letter with enough words to wrap across more than one printed line on either paper size.`).join('\n\n'), unbroken: 'x'.repeat(4000), blanks: 'Start\n\n\n\nEnd\n\n\n\n\n\n' };
for (let n = 20; n < 45; n++) bodies[`edge${n}`] = Array.from({ length: n }, (_, i) => `Line ${i}`).join('\n');

test('T16 no clipped text, no blank page, signature stays with closing text (A4 and Long)', () => {
  for (const paper of ['A4', 'LONG'] as const) for (const [name, body] of Object.entries(bodies)) {
    const l = layout(c, body, paper), p = c.profile, last = l.pages.at(-1)!;
    for (const pg of l.pages) { assert.ok(pg.lines.some(x => x.part === 'body'), `${paper} ${name}: page has text`); for (const t of pg.lines) { assert.ok(t.x >= p.marginLeft - 0.01 && t.x + t.w <= l.w - p.marginRight + 0.01, `${name} fits the width`); if (t.part !== 'footer') assert.ok(t.y <= l.h - p.marginBottom + 0.01, `${paper} ${name} fits the height`); } }
    assert.equal(last.lines.filter(x => x.part === 'sign').length, 3, 'closing, name and title together'); assert.ok(l.pages.slice(0, -1).every(pg => !pg.lines.some(x => x.part === 'sign')));
    assert.ok(last.lines.filter(x => x.part === 'body').length >= Math.min(2, body.trim().split(/\n+/).length), `${paper} ${name}: text travels with the signature`);
    assert.equal(l.pages.flatMap(pg => pg.lines).filter(x => x.part === 'body').map(x => x.text).join('').replace(/\s/g, ''), body.replace(/\s/g, ''), `${name}: nothing lost`);
  }
});
test('T16 the PDF has the exact paper size and the same text positions as the preview', async () => {
  for (const [paper, w, h] of [['A4', 210, 297], ['LONG', 215.9, 330.2]] as const) {
    const l = layout(c, bodies.long, paper), d = await getDocument({ data: new Uint8Array(await pdf(l, 'test', new Date(0))), verbosity: 0 }).promise;
    assert.equal(d.numPages, l.pages.length);
    for (let i = 1; i <= d.numPages; i++) {
      const page = await d.getPage(i), v = page.view; assert.ok(Math.abs((v[2] * PT) - w) < 0.05 && Math.abs((v[3] * PT) - h) < 0.05, `${paper} size`);
      const text = (await page.getTextContent()).items.filter((x): x is any => 'str' in x && !!x.str.trim());
      for (const line of l.pages[i - 1].lines) assert.ok(text.some(t => Math.abs(t.transform[4] * PT - line.x) < 0.3 && Math.abs(h - t.transform[5] * PT - line.y) < 0.3 && line.text.startsWith(t.str.trim().slice(0, 5))), `${paper} page ${i}: "${line.text.slice(0, 30)}"`);
    }
  }
});
test('characters the font cannot print are reported', () => { assert.deepEqual(unprintable('Niña ₱5 “ok” – 😀'), ['😀']); });

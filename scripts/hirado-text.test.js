import assert from 'node:assert/strict';
import test from 'node:test';
import { extractPageText, hasLegacyEncoding } from './hirado-text.js';

const item = (str, fontName, hasEOL = false) => ({ str, fontName, hasEOL });

test('repairs legacy Hungarian fonts and joins accented glyphs', () => {
  const items = [
    item('H\u00ccrad\u00db: t\u00c8m\u00b7k, k\u02c6z\u00b8l ', 'legacy'),
    item('gy', 'legacy'), item('\u0171', 'accent'), item('jt', 'legacy'),
    item('\u0151', 'accent'), item(' ', 'accent'), item('szab\u00b7ly', 'legacy'),
    item(' ELS\u00d5 K\u00c9ZB\u00d5L', 'heading')
  ];
  assert.equal(hasLegacyEncoding(items), true);
  assert.equal(extractPageText(items, { heading: 'Swis721BlkBT-Black' }),
    'H\u00edrad\u00f3: t\u00e9m\u00e1k, k\u00f6z\u00fcl gy\u0171jt\u0151 szab\u00e1ly ELS\u0150 K\u00c9ZB\u0150L');
});

test('leaves correct Hungarian and OCR font text intact on a legacy page', () => {
  const items = [
    item('t\u00c8m\u00b7k k\u02c6z\u00b8l ', 'legacy'),
    item('\u0151 \u0171 \u00c1r\n', 'correct'),
    item('A\u2026 \u201d \u00b7 \u00b7 \u00b7', 'ocr')
  ];
  assert.equal(extractPageText(items, { ocr: 'ABC+GlyphLessFont' }),
    't\u00e9m\u00e1k k\u00f6z\u00fcl \u0151 \u0171 \u00c1r A\u2026 \u201d \u00b7 \u00b7 \u00b7');
  assert.equal(extractPageText([item('K\u00f6z\u00e9let \u00e9s \u0171r\u0151 \u2026', 'normal')]),
    'K\u00f6z\u00e9let \u00e9s \u0171r\u0151 \u2026');
});

test('joins wrapped words without dropping numeric suffix hyphens', () => {
  const items = [
    item('hullad\u00e9k-', 'normal', true),
    item('gy\u0171jt\u00e9s 1993-', 'normal', true),
    item('t\u00f3l', 'normal')
  ];
  assert.equal(extractPageText(items), 'hullad\u00e9kgy\u0171jt\u00e9s 1993-t\u00f3l');
});

test('separates distant text items without splitting adjacent glyphs', () => {
  const positioned = (str, x, y, width) => ({
    str, fontName: 'normal', transform: [1, 0, 0, 1, x, y], width, height: 10
  });
  const items = [
    positioned('gy', 10, 100, 8), positioned('\u0171', 18, 100, 5),
    positioned('jt\u00e9s', 23, 100, 17), positioned('m\u00e1jus', 10, 80, 25)
  ];
  assert.equal(extractPageText(items), 'gy\u0171jt\u00e9s m\u00e1jus');
});

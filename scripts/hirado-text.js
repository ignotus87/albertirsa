const legacyCharacters = {
  '\u00a1': '\u00c1', '\u2026': '\u00c9', '\u00d5': '\u00cd',
  '\u201d': '\u00d3', '\u00f7': '\u00d6', '\u2044': '\u00da',
  '\u2039': '\u00dc', '\u00b7': '\u00e1', '\u00c8': '\u00e9',
  '\u00cc': '\u00ed', '\u00db': '\u00f3', '\u02c6': '\u00f6',
  '\u02d9': '\u00fa', '\u00b8': '\u00fc', '\u0131': '\u0151'
};

// These characters are distinctive enough to identify the misdecoded legacy fonts.
const legacySignature = /[\u00a1\u00d5\u2044\u00b7\u00c8\u00cc\u00db\u02c6\u02d9\u00b8\u0131]/g;

export function hasLegacyEncoding(items) {
  const text = items.map(item => item.str || '').join('');
  return (text.match(legacySignature) || []).length >= 3;
}

export function extractPageText(items, fontNames = {}) {
  const legacyPage = hasLegacyEncoding(items);
  const textByFont = new Map();
  for (const item of items) {
    if (item.fontName && item.str) {
      textByFont.set(item.fontName, (textByFont.get(item.fontName) || '') + item.str);
    }
  }

  const legacyFonts = new Set();
  if (legacyPage) {
    for (const [font, text] of textByFont) {
      if (!/GlyphLessFont/i.test(fontNames[font] || '') && legacySignature.test(text)) {
        legacyFonts.add(font);
      }
      legacySignature.lastIndex = 0;
    }
  }

  let text = '';
  let lineEnded = false;
  let previousItem;
  for (const item of items) {
    if (!('str' in item)) continue;
    let part = item.str;
    if (legacyFonts.has(item.fontName)) {
      const specialHeading = /Swis721BlkBT-Black/i.test(fontNames[item.fontName] || '');
      part = part.replace(/[\u00a1\u2026\u00d5\u201d\u00f7\u2044\u2039\u00b7\u00c8\u00cc\u00db\u02c6\u02d9\u00b8\u0131]/g,
        character => specialHeading && character === '\u00d5'
          ? '\u0150'
          : legacyCharacters[character]);
    }
    if (part && lineEnded) {
      if (/\p{L}-$/u.test(text) && /^\p{Ll}/u.test(part)) {
        text = text.slice(0, -1);
      } else if (/\p{N}-$/u.test(text) && /^\p{Ll}/u.test(part)) {
        // Keep suffix hyphens after numbers, such as 1993-tól.
      } else {
        text += ' ';
      }
      lineEnded = false;
    } else if (part && previousItem?.transform && item.transform && !/^\s/.test(part) && !/\s$/.test(text)) {
      const previousX = previousItem.transform[4];
      const previousY = previousItem.transform[5];
      const x = item.transform[4];
      const y = item.transform[5];
      const height = Math.max(previousItem.height || 0, item.height || 0);
      if (Math.abs(y - previousY) > height * 0.5 ||
          x < previousX - height * 0.2 ||
          x - (previousX + previousItem.width) > height * 0.3) {
        text += ' ';
      }
    }
    text += part;
    if (part) previousItem = item;
    if (item.hasEOL) lineEnded = true;
  }
  return text.replace(/\s+/g, ' ').trim().normalize('NFC');
}

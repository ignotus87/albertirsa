import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { extractPageText, hasLegacyEncoding } from './hirado-text.js';

const extractionVersion = 2;
const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(scriptDirectory, '..');
const pdfDirectory = path.join(rootDirectory, 'albertirsai-hirado');
const textDirectory = path.join(rootDirectory, 'albertirsai-hirado-text');
const indexPath = path.join(textDirectory, 'search-index.json');
const force = process.argv.includes('--force');

await fs.mkdir(textDirectory, { recursive: true });

let previousIndex = { documents: [] };
try {
  previousIndex = JSON.parse(await fs.readFile(indexPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const previousDocuments = new Map(
  (previousIndex.documents || []).map(document => [document.fileName, document])
);
const pdfFiles = (await fs.readdir(pdfDirectory))
  .filter(fileName => fileName.toLowerCase().endsWith('.pdf'))
  .sort((a, b) => b.localeCompare(a));

async function sha256(filePath) {
  const bytes = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

const documents = [];
let processed = 0;

for (const fileName of pdfFiles) {
  const pdfPath = path.join(pdfDirectory, fileName);
  const hash = await sha256(pdfPath);
  const textPath = path.join(textDirectory, fileName.replace(/\.pdf$/i, '.txt'));
  const previous = previousDocuments.get(fileName);

  if (!force && previousIndex.extractionVersion === extractionVersion && previous?.sha256 === hash &&
      await fs.stat(textPath).then(() => true, error => {
        if (error.code === 'ENOENT') return false;
        throw error;
      })) {
    documents.push(previous);
    continue;
  }

  const loadingTask = pdfjsLib.getDocument({ url: pdfPath, useSystemFonts: true });
  const pages = [];

  try {
    const pdf = await loadingTask.promise;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const fontNames = {};
      if (hasLegacyEncoding(content.items)) {
        await page.getOperatorList();
        for (const font of Object.keys(content.styles)) {
          if (page.commonObjs.has(font)) fontNames[font] = page.commonObjs.get(font).name;
        }
      }
      const text = extractPageText(content.items, fontNames);
      pages.push({ page: pageNumber, text });
    }
  } finally {
    await loadingTask.destroy();
  }

  const issueMatch = fileName.match(/(?:^|[^0-9])(20[0-9]{2})[-_]?([0-9]{2})(?:[^0-9]|$)/i);
  const year = issueMatch?.[1] || '';
  const number = issueMatch?.[2] || '';
  const textDump = pages.map(page => `=== Page ${page.page} ===\n${page.text}`).join('\n\n');

  await fs.writeFile(textPath, textDump, 'utf8');
  documents.push({
    fileName,
    pdfPath: `albertirsai-hirado/${fileName}`,
    textPath: `albertirsai-hirado-text/${path.basename(textPath)}`,
    sha256: hash,
    year,
    issue: number,
    pageCount: pages.length,
    pages
  });
  processed += 1;
  console.log(`Indexed ${fileName} (${pages.length} pages)`);
}

for (const [fileName, document] of previousDocuments) {
  if (!pdfFiles.includes(fileName)) {
    await fs.rm(path.join(textDirectory, document.textPath.split('/').pop()), { force: true });
  }
}

documents.sort((a, b) => {
  const yearComparison = b.year.localeCompare(a.year);
  return yearComparison || b.issue.localeCompare(a.issue);
});

await fs.writeFile(indexPath, JSON.stringify({ generatedAt: new Date().toISOString(), extractionVersion, documents }, null, 2), 'utf8');
console.log(`Done. ${processed} PDF(s) indexed; ${documents.length} PDF(s) available.`);

-----------------------
# Albertirsa website
-----------------------

## Adding a new Albertirsai Híradó PDF

Place the new OCR-ed PDF in:

  albertirsai-hirado/

Use the filename format:

  albertirsai-hirado-YYYY-MM.pdf

First-time setup, from the project root:

  npm install

Then add a PDF and generate or update its text index:

  npm run index-hirado

The command creates a text dump for every new or changed PDF in:

  albertirsai-hirado-text/

It also creates the search index:

  albertirsai-hirado-text/search-index.json

Existing unchanged PDFs are skipped automatically; a change to the extraction version
rebuilds them. The indexer repairs the legacy Hungarian font encoding and joins
words split across PDF text items or line breaks. It uses the PDF's existing text
and OCR layers, so it cannot correct recognition errors in those layers.

To rebuild all text dumps and the entire index, run:

  npm run index-hirado -- --force

## Searching

The search box on hirado.html searches the generated index. Results show the issue year and number, the matching PDF page, and a link directly to that PDF page.

For local testing:

  npx --yes http-server . -p 8080

Then open:

  http://localhost:8080/hirado.html

# Preparation of new pdfs

1. Scan pages in color
2. Rotate pages if necessary
3. Merge pages to single pdf (Windows: PDF24, Linux Mint: Stirling-PDF)
4. OCRize pdf (Windows: PDF24, Linux Mint: gImageReader)
5. Web optimize pdf (Windows: PDF24, Linux Mint: ?)
6. Save pdf to Drive, add article and link to new issue
7. Run index-hirado to make it searchable
8. Commit and push

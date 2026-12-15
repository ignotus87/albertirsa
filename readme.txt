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

1. Scan pages in color (NAPS2)
2. Rotate pages if necessary (Windows: IrfanView, Linux Mint: gimgv)
3. Merge pages to single pdf (Windows: PDF24, Linux Mint: img2pdf *.png -o combined.pdf)
4. OCRize pdf (Windows: PDF24, Linux Mint: OcrMyPdf [*1])
5. Web optimize pdf (Windows: PDF24, Linux Mint: ?)
6. Compress pdf, if needed (Windows: PDF24, Linux Mint: Ghostscript [*2])
7. Save pdf to Drive, add article and link to new issue
8. Run index-hirado to make it searchable
9. Commit and push

## *1 OcrMyPdf

Install:

  sudo apt update && sudo apt install ocrmypdf tesseract-ocr-hun

Add HU OCR layer:

  ocrmypdf -l hun albertirsai-hirado-2015-01.pdf albertirsai-hirado-2015-01-ocr.pdf 

## *2 Ghostscript

  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dNOPAUSE -dQUIET -dBATCH -sOutputFile=compressed.pdf input.pdf

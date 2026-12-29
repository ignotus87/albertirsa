const normalize = value => value
  .toLocaleLowerCase('hu')
  .normalize('NFD')
  .replace(/\p{M}/gu, '')
  .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
  .trim();

let documents = [];

fetch('../../albertirsai-hirado-text/search-index.json')
  .then(response => {
    if (!response.ok) throw new Error('A keresési index még nem készült el.');
    return response.json();
  })
  .then(index => {
    documents = index.documents || [];
    for (const document of documents) {
      for (const page of document.pages) {
        page.normalizedText = normalize(page.text);
      }
    }
    postMessage({ type: 'ready', documentCount: documents.length });
  })
  .catch(error => {
    postMessage({ type: 'error', message: error.message });
  });

self.addEventListener('message', event => {
  const { type, requestId, terms } = event.data;
  if (type !== 'search' || !Array.isArray(terms)) return;

  const matches = [];
  let count = 0;
  for (const document of documents) {
    for (const page of document.pages) {
      if (terms.every(term => page.normalizedText.includes(term))) {
        count += 1;
        if (matches.length < 100) {
          matches.push({
            document: {
              fileName: document.fileName,
              pdfPath: document.pdfPath,
              year: document.year,
              issue: document.issue
            },
            page: { page: page.page, text: page.text }
          });
        }
      }
    }
  }

  postMessage({ type: 'results', requestId, count, matches });
});

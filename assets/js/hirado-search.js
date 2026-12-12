(() => {
  const input = document.querySelector('#hirado-search');
  const status = document.querySelector('#search-status');
  const results = document.querySelector('#search-results');

  if (!input || !status || !results) return;

  const pdfUrls = new Map(
    Array.from(document.querySelectorAll('.issue h3[data-pdf-url]'))
      .map(heading => [heading.querySelector('time')?.dateTime, heading.dataset.pdfUrl])
      .filter(([dateTime, url]) => dateTime && url)
  );
  let documents = [];

  const normalize = value => value
    .toLocaleLowerCase('hu')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim();

  const makeSnippet = (text, terms) => {
    const normalizedText = normalize(text);
    const firstTerm = terms.find(term => normalizedText.includes(term));
    if (!firstTerm) return text.slice(0, 220);

    const position = normalizedText.indexOf(firstTerm);
    const start = Math.max(0, position - 90);
    const end = Math.min(text.length, position + 220);
    return `${start > 0 ? '...' : ''}${text.slice(start, end).trim()}${end < text.length ? '...' : ''}`;
  };

  const escapeHtml = value => value.replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' 
  })[character]);

  fetch('albertirsai-hirado-text/search-index.json')
    .then(response => {
      if (!response.ok) throw new Error('A keresési index még nem készült el.');
      return response.json();
    })
    .then(index => {
      documents = index.documents || [];
      status.textContent = `${documents.length} lapszám kész a kereséshez.`;
    })
    .catch(error => {
      status.textContent = error.message;
    });

  input.addEventListener('input', () => {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    if (!terms.length) {
      status.textContent = documents.length ? `${documents.length} lapszám kész a kereséshez.` : '';
      results.replaceChildren();
      return;
    }

    const matches = [];
    for (const document of documents) {
      for (const page of document.pages) {
        const normalizedPage = normalize(page.text);
        if (terms.every(term => normalizedPage.includes(term))) {
          matches.push({ document, page });
        }
      }
    }

    status.textContent = `${matches.length} találat`;
    results.innerHTML = matches.slice(0, 100).map(({ document, page }) => {
      const issue = document.year && document.issue
        ? `${document.year}.${document.issue}`
        : document.fileName;
      const pdfUrl = pdfUrls.get(`${document.year}-${document.issue}`) || document.pdfPath;
      const url = new URL(pdfUrl, window.location.href);
      url.hash = `page=${page.page}`;
      const snippet = escapeHtml(makeSnippet(page.text, terms));
      return `<article class="search-result"><a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(issue)} - ${page.page}. oldal</a><p>${snippet}</p></article>`;
    }).join('');
  });
})();

(() => {
  const input = document.querySelector('#hirado-search');
  const status = document.querySelector('#search-status');
  const results = document.querySelector('#search-results');

  if (!input || !status || !results) return;

  const worker = new Worker('assets/js/hirado-search-worker.js?v=20261229');
  let documentCount = 0;
  let ready = false;
  let requestId = 0;
  let debounceTimer;

  const pdfUrls = new Map(
    Array.from(document.querySelectorAll('.issue h3[data-pdf-url]'))
      .map(heading => [heading.querySelector('time')?.dateTime, heading.dataset.pdfUrl])
      .filter(([dateTime, url]) => dateTime && url)
  );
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

  const renderResults = (matches, count) => {
    status.textContent = `${count} találat`;
    results.innerHTML = matches.map(({ document, page }) => {
      const issue = document.year && document.issue
        ? `${document.year}.${document.issue}`
        : document.fileName;
      const pdfUrl = pdfUrls.get(`${document.year}-${document.issue}`) || document.pdfPath;
      const url = new URL(pdfUrl, window.location.href);
      url.hash = `page=${page.page}`;
      const snippet = escapeHtml(makeSnippet(page.text, normalize(input.value).split(/\s+/).filter(Boolean)));
      return `<article class="search-result"><a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(issue)} - ${page.page}. oldal</a><p>${snippet}</p></article>`;
    }).join('');
  };

  const runSearch = () => {
    const terms = normalize(input.value).split(/\s+/).filter(Boolean);
    if (!terms.length) {
      status.textContent = ready ? `${documentCount} lapszám kész a kereséshez.` : '';
      results.replaceChildren();
      return;
    }

    if (!ready) {
      status.textContent = 'Keresési index betöltése...';
      return;
    }

    status.textContent = 'Keresés...';
    worker.postMessage({ type: 'search', requestId, terms });
  };

  worker.addEventListener('message', event => {
    const message = event.data;
    if (message.type === 'ready') {
      ready = true;
      documentCount = message.documentCount;
      status.textContent = `${documentCount} lapszám kész a kereséshez.`;
      if (normalize(input.value).split(/\s+/).filter(Boolean).length) runSearch();
      return;
    }
    if (message.type === 'results' && message.requestId === requestId) {
      renderResults(message.matches, message.count);
      return;
    }
    if (message.type === 'error') {
      status.textContent = message.message;
    }
  });

  worker.addEventListener('error', () => {
    status.textContent = 'A keresési munkaszál nem indult el.';
  });

  status.textContent = 'Keresési index betöltése...';
  input.addEventListener('input', () => {
    requestId += 1;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runSearch, 180);
  });
})();

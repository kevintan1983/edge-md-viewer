(function () {
  'use strict';

  if (window.__edgeMdViewerMounted) return;

  // Only render raw plain-text / markdown responses — never hijack HTML pages
  // (e.g. https://github.com/user/repo/blob/main/README.md has contentType "text/html").
  const contentType = (document.contentType || '').toLowerCase().split(';')[0].trim();
  const allowedTypes = new Set([
    'text/plain',
    'text/markdown',
    'text/x-markdown',
    'application/octet-stream',
    ''
  ]);
  if (!allowedTypes.has(contentType)) return;

  if (!document.body) return;

  // Chromium wraps raw text files in <body><pre>...</pre></body>
  const pre = document.body.querySelector('pre');
  if (!pre && contentType === '') return;

  const rawMarkdown = pre ? pre.textContent : document.body.textContent || '';
  window.__edgeMdViewerMounted = true;

  // Decode file name from URL
  let fileName = 'document.md';
  try {
    const seg = location.pathname.split('/').pop();
    if (seg) fileName = decodeURIComponent(seg);
  } catch (_e) {
    const seg = location.pathname.split('/').pop();
    if (seg) fileName = seg;
  }

  // Ensure <head> has viewport & stylesheet
  if (!document.head) {
    const head = document.createElement('head');
    document.documentElement.insertBefore(head, document.body);
  }

  if (!document.querySelector('meta[name="viewport"]')) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1.0';
    document.head.appendChild(meta);
  }

  // Defense-in-depth: block all page-context scripts and referrer leakage
  const cspMeta = document.createElement('meta');
  cspMeta.httpEquiv = 'Content-Security-Policy';
  cspMeta.content =
    "default-src 'none'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self' chrome-extension:; img-src * data: blob:; font-src 'self' data:;";
  document.head.appendChild(cspMeta);

  const refMeta = document.createElement('meta');
  refMeta.name = 'referrer';
  refMeta.content = 'no-referrer';
  document.head.appendChild(refMeta);

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = chrome.runtime.getURL('styles/viewer.css');
  document.head.appendChild(link);

  // Clean up default browser styles on body
  document.body.removeAttribute('style');
  document.body.className = '';

  const isLocalFile = location.protocol === 'file:';
  const isLocalHost =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1' ||
    location.hostname === '[::1]';

  function fetchLocalFileViaXHR(url) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.overrideMimeType('text/plain; charset=utf-8');
      xhr.onload = () => {
        if (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300)) {
          resolve(xhr.responseText);
        } else {
          reject(new Error('Status ' + xhr.status));
        }
      };
      xhr.onerror = () => reject(new Error('XHR error'));
      xhr.send();
    });
  }

  async function fetchWebFile(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  const sourceUrl = location.href;
  const fetchSource = isLocalFile
    ? () => fetchLocalFileViaXHR(sourceUrl)
    : () => fetchWebFile(sourceUrl);

  window.EdgeMDViewer.mount({
    mode: 'page',
    initialContent: rawMarkdown,
    initialFileName: fileName,
    sourceUrl: sourceUrl,
    autoWatch: isLocalFile || isLocalHost,
    pollIntervalMs: 1500,
    fetchSource: fetchSource
  });
})();

(function () {
  'use strict';

  const MAX_RENDER_LENGTH = 5 * 1024 * 1024; // 5 MB soft guard
  const MAX_POLL_ERRORS = 5;

  const PURIFY_CONFIG = {
    USE_PROFILES: { html: true },
    FORBID_TAGS: [
      'style',
      'form',
      'iframe',
      'object',
      'embed',
      'base',
      'meta',
      'link',
      'math',
      'svg',
      'script',
      'textarea',
      'select',
      'button'
    ],
    FORBID_ATTR: ['style'],
    ALLOW_DATA_ATTR: false
  };

  let purifyHookInstalled = false;
  function ensurePurifyHook() {
    if (purifyHookInstalled || typeof DOMPurify === 'undefined') return;
    purifyHookInstalled = true;
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      if (node.tagName === 'A' && node.hasAttribute('href')) {
        const href = (node.getAttribute('href') || '').trim();
        const lower = href.toLowerCase();
        // Block file:// links on http(s) pages
        if (
          (location.protocol === 'http:' || location.protocol === 'https:') &&
          lower.startsWith('file:')
        ) {
          node.removeAttribute('href');
          return;
        }
        if (lower.startsWith('http://') || lower.startsWith('https://')) {
          node.setAttribute('rel', 'noopener noreferrer');
          node.setAttribute('target', '_blank');
        }
      }
      if (node.tagName === 'INPUT') {
        if ((node.getAttribute('type') || '').toLowerCase() === 'checkbox') {
          node.setAttribute('disabled', '');
        } else if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      }
    });
  }

  function sanitizeMarkdown(md) {
    ensurePurifyHook();
    return DOMPurify.sanitize(marked.parse(md), PURIFY_CONFIG);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeDownloadName(name, fallback) {
    const cleaned = String(name || fallback || 'document')
      .replace(/[\\/:*?"<>|\x00-\x1F]/g, '_')
      .trim();
    return cleaned || fallback || 'document';
  }

  function buildShellHTML(options) {
    const showWatch = Boolean(options.fetchSource);
    const showOpen = options.mode === 'standalone';
    return `
<div class="toolbar" id="toolbar">
  <button class="btn" id="btnToc" style="display:none" title="Toggle outline (Ctrl+Shift+O)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
    目錄
  </button>
  ${showOpen ? `
  <button class="btn" id="btnOpen" title="Open .md file (Ctrl+O)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2 2h4a2 2 0 0 1 2 2v1"/><path d="M20.27 10.73A2 2 0 0 0 18.88 10H5.12a2 2 0 0 0-1.95 2.44l1.35 6A2 2 0 0 0 6.47 20h11.06a2 2 0 0 0 1.95-1.56l1.35-6a2 2 0 0 0-.56-1.71Z"/></svg>
    Open
  </button>` : ''}
  <span class="filename" id="filename"></span>
  <div class="spacer"></div>
  ${showWatch ? `
  <button class="btn" id="btnWatch" title="Toggle auto-reload on file change">
    <span class="watch-dot"></span>
    Auto
  </button>` : ''}
  <button class="btn" id="btnRaw" style="display:none" title="Toggle raw Markdown source">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
    Raw
  </button>
  <button class="btn" id="btnEdit" style="display:none" title="Edit source (Ctrl+E)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
    Edit
  </button>
  <button class="btn" id="btnSave" style="display:none" title="Save to file (Ctrl+S)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
    Save
  </button>
  <button class="btn" id="btnExport" style="display:none" title="Export as standalone HTML">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
    Export HTML
  </button>
  <button class="btn" id="btnZen" title="Toggle zen mode (hide toolbar)">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>
  </button>
</div>

<div class="update-banner" id="updateBanner">
  <span>檔案已在外部變更</span>
  <button class="btn" id="btnApplyExternal">載入最新版本</button>
  <button class="btn" id="btnDismissExternal">忽略</button>
</div>

<div class="toc-backdrop" id="tocBackdrop"></div>
<aside class="toc-panel" id="tocPanel" aria-label="Document outline">
  <div class="toc-header">
    <span>目錄大綱</span>
    <button class="toc-close" id="btnCloseToc" title="關閉目錄">&times;</button>
  </div>
  <nav class="toc-list" id="tocList"></nav>
</aside>

<div class="reading-view" id="readingView">
  <div class="empty-state" id="emptyState">
    <div class="icon">📄</div>
    <div class="title">EdgeMD Viewer</div>
    <div class="hint">Drag &amp; drop a .md file here, or click Open</div>
  </div>
</div>

<div class="raw-view" id="rawView">
  <pre id="rawPre"></pre>
</div>

<div class="editor-overlay" id="editorOverlay">
  <div class="editor-backdrop" id="editorBackdrop"></div>
  <div class="editor-panel">
    <div class="editor-header">
      <span>Markdown Source</span>
      <div class="spacer"></div>
      <button class="btn" id="btnCloseEditor">Done</button>
    </div>
    <textarea class="editor-textarea" id="editorTextarea" spellcheck="false"></textarea>
  </div>
</div>

<div class="drop-overlay" id="dropOverlay">
  <div class="icon">📥</div>
  <div class="label">Drop .md file here</div>
</div>

<div class="toast" id="toast"></div>
`;
  }

  function mount(options) {
    const opts = Object.assign(
      {
        mode: 'standalone',
        initialContent: '',
        initialFileName: '',
        sourceUrl: null,
        autoWatch: false,
        pollIntervalMs: 1500,
        fetchSource: null
      },
      options || {}
    );

    document.body.innerHTML = buildShellHTML(opts);

    // State
    let mdContent = opts.initialContent || '';
    let lastLoadedContent = opts.initialContent || '';
    let pendingExternalContent = null;
    let fileHandle = null;
    let fileName = opts.initialFileName || '';
    let zenMode = false;
    let rawMode = false;
    let tocOpen = false;
    let tocUserToggled = false;
    let headingNodes = [];
    let dirty = false;
    let watchEnabled = Boolean(opts.autoWatch && opts.fetchSource);
    let pollTimer = null;
    let isPolling = false;
    let consecutivePollErrors = 0;
    let toastTimer = null;

    // Elements
    const toolbar = document.getElementById('toolbar');
    const readingView = document.getElementById('readingView');
    const rawView = document.getElementById('rawView');
    const rawPre = document.getElementById('rawPre');
    const emptyState = document.getElementById('emptyState');
    const editorOverlay = document.getElementById('editorOverlay');
    const editorBackdrop = document.getElementById('editorBackdrop');
    const editorTextarea = document.getElementById('editorTextarea');
    const dropOverlay = document.getElementById('dropOverlay');
    const toastEl = document.getElementById('toast');
    const filenameEl = document.getElementById('filename');
    const updateBanner = document.getElementById('updateBanner');
    const btnApplyExternal = document.getElementById('btnApplyExternal');
    const btnDismissExternal = document.getElementById('btnDismissExternal');
    const btnToc = document.getElementById('btnToc');
    const tocPanel = document.getElementById('tocPanel');
    const tocBackdrop = document.getElementById('tocBackdrop');
    const tocList = document.getElementById('tocList');
    const btnCloseToc = document.getElementById('btnCloseToc');
    const btnOpen = document.getElementById('btnOpen');
    const btnWatch = document.getElementById('btnWatch');
    const btnRaw = document.getElementById('btnRaw');
    const btnEdit = document.getElementById('btnEdit');
    const btnSave = document.getElementById('btnSave');
    const btnExport = document.getElementById('btnExport');
    const btnZen = document.getElementById('btnZen');
    const btnCloseEditor = document.getElementById('btnCloseEditor');

    // Configure marked
    marked.setOptions({ breaks: true, gfm: true });

    function toast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
    }

    function updateTitle() {
      document.title = fileName
        ? (dirty ? '● ' : '') + fileName + ' — EdgeMD Viewer'
        : 'EdgeMD Viewer';
      filenameEl.textContent = fileName || '';
      filenameEl.title = opts.sourceUrl || fileName || '';
    }

    function updateWatchButton() {
      if (!btnWatch) return;
      btnWatch.classList.toggle('active', watchEnabled);
      btnWatch.title = watchEnabled
        ? 'Auto-reload ON (click to pause)'
        : 'Auto-reload OFF (click to enable)';
    }

    function updateSaveVisibility() {
      // Show Save when we have a fileHandle OR when user has edited content
      btnSave.style.display = fileHandle || dirty ? '' : 'none';
    }

    function render(preserveScroll) {
      const prevScrollY = preserveScroll ? window.scrollY : null;

      if (!mdContent && opts.mode === 'standalone') {
        emptyState.style.display = '';
        readingView.style.display = '';
        rawView.style.display = 'none';
        btnToc.style.display = 'none';
        btnRaw.style.display = 'none';
        btnEdit.style.display = 'none';
        btnSave.style.display = 'none';
        btnExport.style.display = 'none';
        setTocOpen(false, false);
        return;
      }

      emptyState.style.display = 'none';
      rawPre.textContent = mdContent;

      if (!rawMode && mdContent.length > MAX_RENDER_LENGTH) {
        rawMode = true;
        toast('檔案超過 5 MB，已自動切換為 Raw 模式');
      }

      if (!rawMode) {
        readingView.innerHTML = sanitizeMarkdown(mdContent);
        buildToc();
      } else {
        setTocOpen(false, false);
      }

      readingView.style.display = rawMode ? 'none' : '';
      rawView.style.display = rawMode ? 'block' : 'none';
      btnRaw.classList.toggle('active', rawMode);

      btnToc.style.display = !rawMode && headingNodes.length > 0 ? '' : 'none';
      btnRaw.style.display = '';
      btnEdit.style.display = '';
      btnExport.style.display = '';
      updateSaveVisibility();

      if (prevScrollY !== null) {
        window.scrollTo(0, prevScrollY);
      }
      if (!rawMode) {
        updateActiveHeading();
      }
    }

    // ── Table of Contents (Outline) ──
    function setTocOpen(open, isUserAction) {
      if (isUserAction) tocUserToggled = true;
      tocOpen = Boolean(open);
      tocPanel.classList.toggle('open', tocOpen);
      tocBackdrop.classList.toggle('open', tocOpen);
      btnToc.classList.toggle('active', tocOpen);
    }

    function toggleToc() {
      if (headingNodes.length === 0) return;
      setTocOpen(!tocOpen, true);
    }

    function buildToc() {
      headingNodes = Array.from(readingView.querySelectorAll('h1, h2, h3, h4'));
      tocList.textContent = '';

      if (headingNodes.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'toc-empty';
        empty.textContent = '此文件沒有標題';
        tocList.appendChild(empty);
        setTocOpen(false, false);
        return;
      }

      const frag = document.createDocumentFragment();
      headingNodes.forEach((h, idx) => {
        const id = 'md-h-' + idx;
        h.id = id;
        const level = h.tagName.toLowerCase();
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toc-item toc-' + level;
        btn.dataset.targetId = id;
        const label = (h.textContent || '').trim() || '(未命名標題)';
        btn.textContent = label;
        btn.title = label;
        btn.addEventListener('click', () => {
          h.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (window.innerWidth < 1240) {
            setTocOpen(false, true);
          }
        });
        frag.appendChild(btn);
      });
      tocList.appendChild(frag);

      // Auto-open on wide screens when document has multiple headings
      if (!tocUserToggled && !zenMode && window.innerWidth >= 1240 && headingNodes.length >= 2) {
        setTocOpen(true, false);
      }
    }

    function updateActiveHeading() {
      if (headingNodes.length === 0 || rawMode) return;
      const offset = 90;
      let activeIdx = 0;
      for (let i = 0; i < headingNodes.length; i++) {
        if (headingNodes[i].getBoundingClientRect().top <= offset) {
          activeIdx = i;
        } else {
          break;
        }
      }
      const items = tocList.querySelectorAll('.toc-item');
      items.forEach((el, idx) => {
        const isActive = idx === activeIdx;
        el.classList.toggle('active', isActive);
        if (isActive && tocOpen) {
          el.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    // ── Open file (File System Access API) ──
    async function openFile() {
      if (!window.showOpenFilePicker) {
        toast('File picker not available on this page');
        return;
      }
      try {
        const [handle] = await window.showOpenFilePicker({
          types: [
            {
              description: 'Markdown',
              accept: { 'text/markdown': ['.md', '.markdown', '.mdown', '.mkd', '.txt'] }
            }
          ]
        });
        fileHandle = handle;
        const file = await handle.getFile();
        fileName = file.name;
        mdContent = await file.text();
        lastLoadedContent = mdContent;
        dirty = false;
        stopWatching();
        updateTitle();
        render(false);
      } catch (e) {
        if (e.name !== 'AbortError') console.error(e);
      }
    }

    // ── Save file ──
    async function saveFile() {
      if (editorOverlay.classList.contains('open')) {
        const currentEditorVal = editorTextarea.value;
        if (currentEditorVal !== mdContent) {
          mdContent = currentEditorVal;
          render(true);
        }
      }

      if (fileHandle) {
        try {
          const writable = await fileHandle.createWritable();
          await writable.write(mdContent);
          await writable.close();
          lastLoadedContent = mdContent;
          dirty = false;
          updateTitle();
          updateSaveVisibility();
          toast('Saved ✓');
          return;
        } catch (e) {
          // Fall through to Save As
        }
      }

      if (window.showSaveFilePicker) {
        try {
          fileHandle = await window.showSaveFilePicker({
            suggestedName: fileName || 'document.md',
            types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md'] } }]
          });
          const writable = await fileHandle.createWritable();
          await writable.write(mdContent);
          await writable.close();
          lastLoadedContent = mdContent;
          dirty = false;
          updateTitle();
          updateSaveVisibility();
          toast('Saved ✓');
          return;
        } catch (e2) {
          if (e2.name === 'AbortError') return;
        }
      }

      // Fallback: download .md file
      const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = fileName || 'document.md';
      a.click();
      URL.revokeObjectURL(a.href);
      dirty = false;
      updateTitle();
      updateSaveVisibility();
      toast('Downloaded ✓');
    }

    // ── Export HTML ──
    function exportHTML() {
      const safeTitle = escapeHtml(fileName || 'Document');
      const html = `<!DOCTYPE html>
<html lang="zh-TW">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src https: http: data: file:;">
<title>${safeTitle}</title>
<style>
body{font-family:'Noto Sans TC',-apple-system,sans-serif;max-width:720px;margin:0 auto;padding:40px 24px;line-height:1.75;color:#1C1917;background:#fff}
h1{font-size:24px;font-weight:700;margin:32px 0 16px}h2{font-size:20px;font-weight:700;margin:28px 0 12px}h3{font-size:16px;font-weight:600;margin:20px 0 8px}
p{margin:0 0 12px}ul,ol{margin:0 0 12px;padding-left:24px}li{margin-bottom:4px}
blockquote{border-left:3px solid #D6D3D1;padding:8px 16px;margin:8px 0;background:#FAFAF9;color:#44403C;font-style:normal}
table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border:1px solid #E7E5E4;padding:8px 12px;text-align:left}th{background:#F5F5F4;font-weight:600}
hr{border:none;border-top:1px solid #E7E5E4;margin:24px 0}strong{font-weight:600}a{color:#2563EB;text-decoration:none}a:hover{text-decoration:underline}
img{max-width:100%;border-radius:4px;margin:8px 0}
pre{background:#1E1E1E;color:#D4D4D4;padding:16px;border-radius:6px;overflow-x:auto;margin:12px 0;font-size:13px;line-height:1.5}
code{font-family:'SF Mono','Fira Code','Consolas',monospace;font-size:0.9em}p code,li code{background:#F5F5F4;padding:2px 6px;border-radius:3px;color:#B91C1C}pre code{background:none;padding:0;color:inherit}
</style>
</head>
<body>
${sanitizeMarkdown(mdContent)}
</body>
</html>`;
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const baseName = sanitizeDownloadName(
        (fileName || 'document').replace(/\.(md|markdown|mdown|mkd|txt)$/i, ''),
        'document'
      );
      a.download = baseName + '.html';
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Exported ✓');
    }

    // ── Editor ──
    function openEditor() {
      editorTextarea.value = mdContent;
      editorOverlay.classList.add('open');
      editorTextarea.focus();
    }

    function closeEditor() {
      const newContent = editorTextarea.value;
      if (newContent !== mdContent) {
        mdContent = newContent;
        dirty = true;
        updateTitle();
        render(true);
      }
      editorOverlay.classList.remove('open');
    }

    // ── Zen mode & Raw mode ──
    function toggleZen() {
      zenMode = !zenMode;
      toolbar.classList.toggle('hidden', zenMode);
      readingView.classList.toggle('zen', zenMode);
      rawView.classList.toggle('zen', zenMode);
      tocPanel.classList.toggle('zen-top', zenMode);
      if (zenMode && tocOpen) {
        setTocOpen(false, false);
      }
    }

    function toggleRaw() {
      rawMode = !rawMode;
      render(false);
    }

    // ── Auto-reload watcher ──
    async function checkForUpdates() {
      if (!watchEnabled || !opts.fetchSource || isPolling || document.hidden) return;
      isPolling = true;
      try {
        const latest = await opts.fetchSource();
        consecutivePollErrors = 0;
        if (typeof latest === 'string' && latest !== lastLoadedContent) {
          lastLoadedContent = latest;
          if (!dirty && !editorOverlay.classList.contains('open')) {
            mdContent = latest;
            pendingExternalContent = null;
            updateBanner.classList.remove('show');
            render(true);
            toast('檔案已更新 ✓');
          } else {
            pendingExternalContent = latest;
            updateBanner.classList.add('show');
          }
        }
      } catch (_err) {
        consecutivePollErrors++;
        if (consecutivePollErrors >= MAX_POLL_ERRORS) {
          stopWatching();
          toast('無法讀取檔案，已暫停自動重整');
        }
      } finally {
        isPolling = false;
      }
    }

    function startWatching() {
      if (!opts.fetchSource) return;
      watchEnabled = true;
      consecutivePollErrors = 0;
      updateWatchButton();
      clearInterval(pollTimer);
      pollTimer = setInterval(checkForUpdates, opts.pollIntervalMs);
    }

    function stopWatching() {
      watchEnabled = false;
      updateWatchButton();
      clearInterval(pollTimer);
      pollTimer = null;
    }

    function toggleWatch() {
      if (watchEnabled) {
        stopWatching();
        toast('自動重整已暫停');
      } else {
        startWatching();
        checkForUpdates();
        toast('自動重整已開啟 ✓');
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && watchEnabled) {
        checkForUpdates();
      }
    });

    btnApplyExternal.addEventListener('click', () => {
      if (pendingExternalContent !== null) {
        mdContent = pendingExternalContent;
        pendingExternalContent = null;
        dirty = false;
        updateBanner.classList.remove('show');
        if (editorOverlay.classList.contains('open')) {
          editorTextarea.value = mdContent;
        }
        updateTitle();
        render(true);
        toast('已載入最新版本 ✓');
      }
    });

    btnDismissExternal.addEventListener('click', () => {
      pendingExternalContent = null;
      updateBanner.classList.remove('show');
    });

    // ── Drag & drop ──
    let dragCounter = 0;
    document.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      dropOverlay.classList.add('active');
    });
    document.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        dropOverlay.classList.remove('active');
      }
    });
    document.addEventListener('dragover', (e) => e.preventDefault());
    document.addEventListener('drop', async (e) => {
      e.preventDefault();
      dragCounter = 0;
      dropOverlay.classList.remove('active');
      const items = [...(e.dataTransfer ? e.dataTransfer.items : [])];
      for (const item of items) {
        if (item.kind === 'file') {
          if (item.getAsFileSystemHandle) {
            try {
              const handle = await item.getAsFileSystemHandle();
              if (handle && handle.kind === 'file') {
                fileHandle = handle;
                const file = await handle.getFile();
                fileName = file.name;
                mdContent = await file.text();
                lastLoadedContent = mdContent;
                dirty = false;
                stopWatching();
                updateTitle();
                render(false);
                return;
              }
            } catch (_err) {
              // fallback below
            }
          }
          const file = item.getAsFile();
          if (file) {
            fileName = file.name;
            fileHandle = null;
            mdContent = await file.text();
            lastLoadedContent = mdContent;
            dirty = false;
            stopWatching();
            updateTitle();
            render(false);
            return;
          }
        }
      }
    });

    // ── Keyboard shortcuts ──
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (fileHandle || dirty || editorOverlay.classList.contains('open')) {
          saveFile();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        if (!rawMode && headingNodes.length > 0) {
          e.preventDefault();
          toggleToc();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        if (opts.mode === 'standalone') {
          e.preventDefault();
          openFile();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (mdContent || opts.mode === 'page') {
          if (editorOverlay.classList.contains('open')) closeEditor();
          else openEditor();
        }
      }
      if (e.key === 'Escape') {
        if (editorOverlay.classList.contains('open')) closeEditor();
        else if (tocOpen && window.innerWidth < 1240) setTocOpen(false, true);
        else if (zenMode) toggleZen();
      }
    });

    // ── Auto-hide toolbar on scroll & TOC scrollspy ──
    let scrollTimer;
    window.addEventListener('scroll', () => {
      updateActiveHeading();
      if (!zenMode && (mdContent || opts.mode === 'page')) {
        if (window.scrollY > 120) {
          toolbar.classList.add('hidden');
          readingView.classList.add('zen');
          rawView.classList.add('zen');
          tocPanel.classList.add('zen-top');
        }
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          if (window.scrollY < 60) {
            toolbar.classList.remove('hidden');
            readingView.classList.remove('zen');
            rawView.classList.remove('zen');
            tocPanel.classList.remove('zen-top');
          }
        }, 150);
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (e.clientY < 60 && (mdContent || opts.mode === 'page')) {
        toolbar.classList.remove('hidden');
        readingView.classList.remove('zen');
        rawView.classList.remove('zen');
        tocPanel.classList.remove('zen-top');
      }
    });

    // ── Button events ──
    btnToc.addEventListener('click', toggleToc);
    btnCloseToc.addEventListener('click', () => setTocOpen(false, true));
    tocBackdrop.addEventListener('click', () => setTocOpen(false, true));
    if (btnOpen) btnOpen.addEventListener('click', openFile);
    if (btnWatch) btnWatch.addEventListener('click', toggleWatch);
    btnRaw.addEventListener('click', toggleRaw);
    btnEdit.addEventListener('click', openEditor);
    btnSave.addEventListener('click', saveFile);
    btnExport.addEventListener('click', exportHTML);
    btnZen.addEventListener('click', toggleZen);
    btnCloseEditor.addEventListener('click', closeEditor);
    editorBackdrop.addEventListener('click', closeEditor);

    // Initial render
    updateTitle();
    updateWatchButton();
    render(false);
    if (watchEnabled) {
      startWatching();
    }
  }

  window.EdgeMDViewer = { mount };
})();

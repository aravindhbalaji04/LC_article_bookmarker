function el(id) { return document.getElementById(id); }

function renderList(bookmarks) {
  const list = el('list');
  list.innerHTML = '';
  if (!bookmarks || bookmarks.length === 0) {
    el('empty').style.display = 'block';
    return;
  }
  el('empty').style.display = 'none';

  bookmarks.forEach(b => {
    const item = document.createElement('div');
    item.className = 'item';

    const title = document.createElement('h3');
    title.textContent = b.title || b.url;

    const meta = document.createElement('div');
    meta.className = 'meta';
    const date = new Date(b.savedAt).toLocaleString();
    meta.innerHTML = `<span>${new URL(b.url).hostname}</span><span>${date}</span>`;

    const excerpt = document.createElement('div');
    excerpt.style.fontSize = '12px';
    excerpt.style.marginTop = '6px';
    excerpt.style.color = '#333';
    excerpt.textContent = b.excerpt || '';

    const actions = document.createElement('div');
    actions.className = 'actions';
    const openBtn = document.createElement('button');
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', () => chrome.tabs.create({ url: b.url }));

    const delBtn = document.createElement('button');
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => removeBookmark(b.id));

    actions.appendChild(openBtn);
    actions.appendChild(delBtn);

    item.appendChild(title);
    item.appendChild(meta);
    item.appendChild(excerpt);
    item.appendChild(actions);
    list.appendChild(item);
  });
}

function loadBookmarks() {
  chrome.storage.local.get({ bookmarks: [] }, (res) => {
    const bookmarks = res.bookmarks || [];
    renderList(bookmarks);
  });
}

function removeBookmark(id) {
  chrome.storage.local.get({ bookmarks: [] }, (res) => {
    const bookmarks = (res.bookmarks || []).filter(b => b.id !== id);
    chrome.storage.local.set({ bookmarks }, () => loadBookmarks());
  });
}

function clearAll() {
  if (!confirm('Clear all bookmarks?')) return;
  chrome.storage.local.set({ bookmarks: [] }, () => loadBookmarks());
}

function exportBookmarks() {
  chrome.storage.local.get({ bookmarks: [] }, (res) => {
    const data = JSON.stringify(res.bookmarks || [], null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'leetcode-bookmarks.json';
    a.click();
    URL.revokeObjectURL(url);
  });
}

function importBookmarksFile(file) {
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const imported = JSON.parse(e.target.result);
      if (!Array.isArray(imported)) throw new Error('Invalid file');
      chrome.storage.local.get({ bookmarks: [] }, (res) => {
        const existing = res.bookmarks || [];
        const merged = [...imported, ...existing];
        // optional dedupe by url
        const seen = new Map();
        const dedup = [];
        for (const b of merged) {
          if (!seen.has(b.url)) { seen.set(b.url, true); dedup.push(b); }
        }
        chrome.storage.local.set({ bookmarks: dedup }, () => loadBookmarks());
      });
    } catch (err) {
      alert('Failed to import: ' + err.message);
    }
  };
  reader.readAsText(file);
}

document.addEventListener('DOMContentLoaded', () => {
  loadBookmarks();
  el('exportBtn').addEventListener('click', exportBookmarks);
  el('clearBtn').addEventListener('click', clearAll);
  el('importBtn').addEventListener('click', () => el('importInput').click());
  el('importInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) importBookmarksFile(f);
    e.target.value = '';
  });
});

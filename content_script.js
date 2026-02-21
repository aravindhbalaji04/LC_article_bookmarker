(function () {
  function isDiscussOrArticlePath(path) {
    try {
      return path.startsWith('/discuss') || path.startsWith('/articles') || path.includes('/discuss/post/');
    } catch (e) {
      return false;
    }
  }

  function detectArticle() {
    if (!location.hostname.includes('leetcode.com')) return false;
    const path = location.pathname || '';
    if (path.includes('/discuss/post/')) return true;

    const postContent = document.querySelector('[data-cy="post-content"], .post-content, article');
    if (!postContent) return false;

    const title = document.querySelector('h1, [data-cy="post-title"], .post-title, .discuss-title');
    const paragraphs = Array.from(postContent.querySelectorAll('p')).map(p => (p.innerText || '').trim());
    const hasLongParagraph = paragraphs.some(t => t.length > 40);
    if (title && (hasLongParagraph || paragraphs.length > 0)) return true;

    return false;
  }

  const BUTTON_ID = 'lc-bookmark-save-btn';

  function createButton() {
    if (document.getElementById(BUTTON_ID)) return null;
    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.textContent = 'Save Article';
    Object.assign(btn.style, {
      position: 'fixed',
      right: '16px',
      bottom: '80px',
      zIndex: 2147483647,
      padding: '8px 12px',
      background: '#0b66c3',
      color: '#fff',
      border: 'none',
      borderRadius: '6px',
      cursor: 'pointer',
      boxShadow: '0 2px 6px rgba(0,0,0,.2)',
      fontSize: '13px'
    });
    return btn;
  }

  function removeButton() {
    const existing = document.getElementById(BUTTON_ID);
    if (existing) existing.remove();
  }

  function flash(msg) {
    const el = document.createElement('div');
    el.textContent = msg;
    Object.assign(el.style, {
      position: 'fixed',
      right: '16px',
      bottom: '140px',
      zIndex: 2147483647,
      background: 'rgba(0,0,0,0.8)',
      color: '#fff',
      padding: '8px 12px',
      borderRadius: '6px',
      fontSize: '13px'
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1600);
  }

  function getExcerpt() {
    const selectors = ['article p', '[data-cy="post-content"] p', '.post-content p', 'main p', 'p'];
    for (const sel of selectors) {
      const p = document.querySelector(sel);
      if (p && p.innerText && p.innerText.trim()) return p.innerText.trim().slice(0, 400);
    }
    return '';
  }

  function getTitle() {
    const selectors = ['h1', '[data-cy="post-title"]', '.post-title', '.discuss-title'];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText && el.innerText.trim()) return el.innerText.trim();
    }
    return document.title || '';
  }

  function saveArticle() {
    const title = getTitle();
    const url = location.href;
    const excerpt = getExcerpt();
    const savedAt = new Date().toISOString();
    const id = 'bm_' + Date.now();

    const item = { id, title, url, excerpt, savedAt };

    chrome.storage.local.get({ bookmarks: [] }, function (res) {
      const bookmarks = res.bookmarks || [];
      if (bookmarks.find(b => b.url === url)) {
        flash('Already saved');
        return;
      }
      bookmarks.unshift(item);
      chrome.storage.local.set({ bookmarks }, function () {
        flash('Saved');
      });
    });
  }

  let lastUrl = location.href;
  let lastIsArticle = false;
  let mo = null;
  let checkTimeout = null;

  function updateState() {
    const isArticle = detectArticle();
    if (isArticle && !lastIsArticle) {
      if (!document.getElementById(BUTTON_ID)) {
        const btn = createButton();
        if (btn) {
          btn.addEventListener('click', saveArticle);
          document.body.appendChild(btn);
        }
      }
    } else if (!isArticle && lastIsArticle) {
      removeButton();
    } else if (isArticle && !document.getElementById(BUTTON_ID)) {
      const btn = createButton();
      if (btn) {
        btn.addEventListener('click', saveArticle);
        document.body.appendChild(btn);
      }
    }
    lastIsArticle = isArticle;
    lastUrl = location.href;
  }

  function scheduleCheck(delay) {
    clearTimeout(checkTimeout);
    checkTimeout = setTimeout(() => updateState(), delay || 250);
  }

  function startObservers() {
    if (!mo) {
      mo = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.addedNodes && m.addedNodes.length) {
            scheduleCheck(200);
            break;
          }
        }
      });
      mo.observe(document.documentElement || document.body, { childList: true, subtree: true });
    }

    const wrap = (type) => {
      const orig = history[type];
      return function () {
        const rv = orig.apply(this, arguments);
        window.dispatchEvent(new Event('locationchange'));
        return rv;
      };
    };
    history.pushState = wrap('pushState');
    history.replaceState = wrap('replaceState');
    window.addEventListener('popstate', () => window.dispatchEvent(new Event('locationchange')));
    window.addEventListener('locationchange', () => scheduleCheck(300));

    setInterval(() => {
      if (location.href !== lastUrl) scheduleCheck(120);
    }, 500);
  }

  updateState();
  startObservers();

})();

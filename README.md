# LeetCode Article Bookmarks (Chrome Extension)

This lightweight Chrome extension lets you save LeetCode articles (or discussion posts) to read later.

Installation (Load unpacked):

1. Open Chrome and go to `chrome://extensions/`.
2. Enable "Developer mode" (top-right).
3. Click "Load unpacked" and select the `bookmark_extension` folder in this workspace.

How it works:

- When you visit an article or a discussion post on `leetcode.com`, a small "Save Article" button will appear in the bottom-right.
- Click it to save the article's title, URL, excerpt, and timestamp.
- Use the extension popup (click the extension icon) to list, open, delete, import, or export bookmarks.

Notes & Next steps:

- Currently bookmarks are stored locally using `chrome.storage.local`.
- Possible improvements: add sync via user account, tagging, full-text search, keyboard shortcuts, and nicer UI.

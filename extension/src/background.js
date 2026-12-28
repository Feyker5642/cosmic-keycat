// Cosmic KeyCat MV3 背景 Service Worker：僅註冊右鍵快速去敏與本機知識庫查詢選單（零外部連線）。
// 誰呼叫：Chrome 擴充背景常駐事件；點擊選單後轉發給當前分頁的 content.js 執行本機掃描或查庫。

const MENU_REDACT = "keycat-redact-selection";
const MENU_LOOKUP = "keycat-lookup-kb";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_REDACT,
      title: "Cosmic KeyCat：本機去敏選取文字（0 上傳）",
      contexts: ["selection"],
    });
    chrome.contextMenus.create({
      id: MENU_LOOKUP,
      title: "Cosmic KeyCat：查本機知識庫（附頁碼）",
      contexts: ["selection"],
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id || !info.selectionText) return;
  const action = info.menuItemId === MENU_REDACT ? "redact" : info.menuItemId === MENU_LOOKUP ? "lookup" : null;
  if (!action) return;
  chrome.tabs.sendMessage(tab.id, {
    type: "KEYCAT_CTX_ACTION",
    action,
    text: info.selectionText,
  }).catch(() => {});
});

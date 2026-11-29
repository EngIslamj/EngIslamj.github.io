// العارض الآمن - إضافة كروم
// زرار في شريط الإضافات + قايمة كليك يمين: بيفتح العارض والرابط جاهز، والعارض بيعمل الرابط الآمن على طول.
// الإضافة ما بتقراش أي صفحة ولا بتحفظ أي حاجة: بتاخد رابط الصفحة (أو الرابط اللي عملت عليه كليك يمين) بس لما تدوس.

const VIEWER = "https://engislamj.github.io/safe-viewer.html?url=";

const SUPPORTED = [
  "*://*.youtube.com/*", "*://youtu.be/*", "*://*.youtube-nocookie.com/*",
  "*://*.facebook.com/*", "*://fb.watch/*",
  "*://*.x.com/*", "*://x.com/*", "*://*.twitter.com/*", "*://twitter.com/*", "*://t.co/*",
  "*://*.instagram.com/*", "*://instagram.com/*"
];

function openViewer(url) {
  if (!url || !/^https?:\/\//i.test(url)) url = "";
  chrome.tabs.create({ url: url ? VIEWER + encodeURIComponent(url) : "https://engislamj.github.io/safe-viewer.html" });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "safe-link",
      title: "🛡️ اعمل رابط آمن للرابط ده",
      contexts: ["link"],
      targetUrlPatterns: SUPPORTED
    });
    chrome.contextMenus.create({
      id: "safe-page",
      title: "🛡️ اعمل رابط آمن للصفحة دي",
      contexts: ["page", "video", "image"],
      documentUrlPatterns: SUPPORTED
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "safe-link") openViewer(info.linkUrl);
  else if (info.menuItemId === "safe-page") openViewer(info.pageUrl || (tab && tab.url));
});

// زرار الإضافة: رابط الصفحة المفتوحة (صلاحية activeTab بتدّي الرابط لحظة الضغط بس)
chrome.action.onClicked.addListener((tab) => openViewer(tab && tab.url));

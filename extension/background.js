// العارض الآمن - إضافة كروم
// زرار في شريط الإضافات + قايمة كليك يمين: بيفتح العارض والرابط جاهز، والعارض بيعمل الرابط الآمن على طول.
// الإضافة ما بتحفظش أي حاجة. لما تدوس بس (صلاحية activeTab)، بتاخد رابط الصفحة،
// ولو الصفحة دي الرئيسية (فيسبوك مثلًا) بتدوّر فيها على رابط الفيديو أو المنشور اللي قدامك.

importScripts("finder.js");

const VIEWER = "https://engislamj.github.io/safe-viewer.html";

const SUPPORTED = [
  "*://*.youtube.com/*", "*://youtu.be/*", "*://*.youtube-nocookie.com/*",
  "*://*.facebook.com/*", "*://fb.watch/*",
  "*://*.x.com/*", "*://x.com/*", "*://*.twitter.com/*", "*://twitter.com/*", "*://t.co/*",
  "*://*.instagram.com/*", "*://instagram.com/*",
  "*://t.me/*", "*://telegram.me/*"
];

function openViewer(url, fromPage) {
  if (!url || !/^https?:\/\//i.test(url)) url = "";
  let target = VIEWER;
  if (url) target += "?url=" + encodeURIComponent(url) + (fromPage ? "&from=ext" : "");
  chrome.tabs.create({ url: target });
}

// رابط الصفحة لو هو نفسه فيديو أو منشور، وإلا بندوّر جوه الصفحة على اللي المستخدم بيبص عليه
async function pickUrl(tab, mode) {
  const pageUrl = (tab && tab.url) || "";
  if (findSafeTarget("check", pageUrl)) return { url: pageUrl, found: true };
  if (tab && tab.id >= 0) {
    try {
      const res = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: findSafeTarget,
        args: [mode]
      });
      const found = res && res[0] && res[0].result;
      if (found) return { url: found, found: true };
    } catch (e) {}
  }
  return { url: pageUrl, found: false };
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "safe-link",
      title: chrome.i18n.getMessage("menuLink"),
      contexts: ["link"],
      targetUrlPatterns: SUPPORTED
    });
    chrome.contextMenus.create({
      id: "safe-page",
      title: chrome.i18n.getMessage("menuPage"),
      contexts: ["page", "video", "image", "frame"],
      documentUrlPatterns: SUPPORTED
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  // روابط مختصرة (youtu.be و fb.watch وروابط المشاركة): العارض بيحوّلها بنفسه
  const SHORT = /^https?:\/\/(youtu\.be|fb\.watch|t\.co)\/|^https?:\/\/[^\/]*(facebook|instagram)\.com\/(share|s)\//i;
  if (info.menuItemId === "safe-link" && (findSafeTarget("check", info.linkUrl) || SHORT.test(info.linkUrl || ""))) {
    openViewer(info.linkUrl);
    return;
  }
  // كليك يمين على الفيديو نفسه، أو على رابط مش واضح: بنجيب رابط المنشور اللي الماوس كان عليه
  const p = await pickUrl(tab, "context");
  openViewer(p.found ? p.url : (info.linkUrl || p.url), !p.found);
});

// زرار الإضافة: الفيديو أو المنشور الظاهر في الشاشة
chrome.action.onClicked.addListener(async (tab) => {
  const p = await pickUrl(tab, "toolbar");
  openViewer(p.url, !p.found);
});

// العارض الآمن - بيدوّر في الصفحة على رابط الفيديو أو المنشور اللي المستخدم بيبص عليه.
// الدالة دي بتتحقن في الصفحة لحظة الضغط بس (صلاحية activeTab)، وبترجّع رابط واحد أو "" ومش بتغيّر حاجة.
// نفس الملف بيتحمّل في الخلفية والـ Popup: findSafeTarget("check", url) بترجّع url لو هو نفسه رابط فيديو أو منشور.
function findSafeTarget(mode, testUrl) {
  var here;
  try { here = new URL(mode === "check" ? testUrl : location.href); } catch (e) { return ""; }
  var normHost = function (h) {
    return String(h || "").toLowerCase().replace(/^(www|m|web|mobile|music|mbasic)\./, "");
  };
  var host = normHost(here.hostname);
  var PATTERNS = {
    "facebook.com": [
      /\/reel\/\d+/, /\/videos\/(?:[^\/?#]+\/)?\d+/, /\/watch(?:\/live)?\/?\?(?:.*&)?v=\d+/, /\/video\.php\?(?:.*&)?v=\d+/,
      /\/(?:posts|permalink|photos)\/[^\/?#]+/, /\/(?:permalink|story)\.php\?(?:.*&)?story_fbid=/, /pfbid/, /\/photo(?:\.php)?\/?\?(?:.*&)?fbid=/
    ],
    "youtube.com": [/\/watch\/?\?(?:.*&)?v=[\w-]{6,}/, /\/shorts\/[\w-]{6,}/, /\/live\/[\w-]{6,}/, /\/playlist\/?\?(?:.*&)?list=(?!RD)[\w-]{10,}/],
    "youtu.be": [/^\/[\w-]{6,}/],
    "youtube-nocookie.com": [/\/embed\/[\w-]{6,}/],
    "x.com": [/\/(?:[A-Za-z0-9_]{1,30}|i(?:\/web)?)\/status(?:es)?\/\d{5,}/],
    "twitter.com": [/\/(?:[A-Za-z0-9_]{1,30}|i(?:\/web)?)\/status(?:es)?\/\d{5,}/],
    "instagram.com": [/\/(?:[A-Za-z0-9_.]{1,30}\/)?(?:p|reel|reels|tv)\/[\w-]{5,}/],
    "instagr.am": [/\/(?:p|reel|reels|tv)\/[\w-]{5,}/],
    "t.me": [/^\/(?:s\/)?[A-Za-z][A-Za-z0-9_]{3,31}\/[1-9]\d{0,9}\/?$/],
    "telegram.me": [/^\/(?:s\/)?[A-Za-z][A-Za-z0-9_]{3,31}\/[1-9]\d{0,9}\/?$/],
    "telegram.dog": [/^\/(?:s\/)?[A-Za-z][A-Za-z0-9_]{3,31}\/[1-9]\d{0,9}\/?$/]
  };
  var pats = PATTERNS[host];
  if (!pats) return "";
  // ترتيب الأفضلية: الفيديو الأول، وبعده المنشور
  function score(href) {
    for (var i = 0; i < pats.length; i++) if (pats[i].test(href)) return i + 1;
    return 0;
  }
  if (mode === "check") return score(here.pathname + here.search) ? here.href : "";
  function abs(a) {
    try { return new URL(a.getAttribute("href"), location.href).href; } catch (e) { return ""; }
  }
  function bestLinkIn(root) {
    var best = "", bestS = 99;
    var links = root.querySelectorAll ? root.querySelectorAll("a[href]") : [];
    for (var i = 0; i < links.length; i++) {
      var h = abs(links[i]);
      if (!h || h.indexOf("/hashtag/") >= 0) continue;
      var u; try { u = new URL(h); } catch (e) { continue; }
      if (normHost(u.hostname) !== host) continue;
      var s = score(u.pathname + u.search);
      if (s && s < bestS) { best = h; bestS = s; }
    }
    return best;
  }
  // المنشور الواحد في فيسبوك وإكس وإنستجرام = article، وفي تليجرام = .tgme_widget_message، وفي يوتيوب = بطاقة الفيديو
  var BOUNDARY = "[role=article],[aria-posinset],article,.tgme_widget_message,ytd-rich-item-renderer,ytd-video-renderer," +
                 "ytd-compact-video-renderer,ytd-reel-item-renderer,ytd-playlist-video-renderer,ytm-shorts-lockup-view-model";
  function fromElement(el) {
    for (var k = 0; el && k < 60; k++, el = el.parentElement) {
      if (el.tagName === "A") {
        var h = abs(el);
        try { var u = new URL(h); if (score(u.pathname + u.search)) return h; } catch (e) {}
      }
      if (el.matches && el.matches(BOUNDARY)) { var b = bestLinkIn(el); if (b) return b; }
    }
    return "";
  }
  // 1) كليك يمين: العنصر اللي الماوس كان عليه
  if (mode === "context") {
    var hov = document.querySelectorAll(":hover");
    if (hov.length) {
      var r = fromElement(hov[hov.length - 1]);
      if (r) return r;
    }
  }
  // 2) المنشور الظاهر أكتر حاجة في الشاشة (فيسبوك وإكس وإنستجرام وتليجرام)، ولو فيه فيديو بنفضّل رابطه
  var vw = window.innerWidth, vh = window.innerHeight;
  function visible(el) {
    var b = el.getBoundingClientRect();
    var w = Math.min(b.right, vw) - Math.max(b.left, 0), h = Math.min(b.bottom, vh) - Math.max(b.top, 0);
    return (w > 0 && h > 0) ? w * h : 0;
  }
  if (host === "youtube.com") {
    // يوتيوب: الفيديو اللي شغال قدامك بس (الصفحة الرئيسية فيها عشرات الفيديوهات، فما نخمّنش)
    var pick = null, area = 0, vids = document.querySelectorAll("video");
    for (var i = 0; i < vids.length; i++) {
      var a = visible(vids[i]);
      if (a > area && a > 20000) { area = a; pick = vids[i]; }
    }
    return pick ? fromElement(pick) : "";
  }
  // المنشور اللي في نص الشاشة، ولو مفيش: اللي ظاهر منه أكبر حتة
  var cards = document.querySelectorAll(BOUNDARY), card = null, mid = null, best = 0, cy = vh / 2;
  for (var j = 0; j < cards.length; j++) {
    var p = cards[j].parentElement;
    if (p && p.closest(BOUNDARY)) continue;   // جوه منشور تاني (تعليق مثلًا)
    var rc = cards[j].getBoundingClientRect();
    if (!mid && rc.top <= cy && rc.bottom >= cy && rc.width > 0) mid = cards[j];
    var ca = visible(cards[j]);
    if (ca > best) { best = ca; card = cards[j]; }
  }
  card = mid || card;
  if (!card) return "";
  var v = card.querySelector("video");
  return (v && fromElement(v)) || bestLinkIn(card);
}

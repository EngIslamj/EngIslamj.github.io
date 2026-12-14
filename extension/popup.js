// العارض الآمن - Popup سريع لنسخ الرابط الآمن بضغطة واحدة بدون فتح تبويب جديد
(function () {
  "use strict";

  const VIEWER = "https://engislamj.github.io/safe-viewer.html";
  const SHORT_API = "https://fb-link-resolver.eng-eslam-2006.workers.dev/s";
  const SHORT_ORIGIN = "https://engislamj.github.io";

  const msg = (k, fallback) => (chrome.i18n && chrome.i18n.getMessage(k)) || fallback;
  const isEn = (chrome.i18n && chrome.i18n.getUILanguage && !chrome.i18n.getUILanguage().toLowerCase().startsWith("ar"));
  if (isEn) {
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  }

  document.getElementById("tName").textContent = msg("name", "العارض الآمن");
  document.getElementById("tTag").textContent = msg("tagline", "يفتح لأطفالك المحتوى ده وبس");
  document.getElementById("tReady").textContent = "✅ " + msg("ready", "الرابط الآمن جاهز");
  document.getElementById("shortPill").textContent = msg("shortening", "جاري تقصير الرابط...");
  document.getElementById("copyBtn").textContent = msg("copyBtn", "📋 انسخ الرابط الآمن");
  document.getElementById("editBtn").textContent = msg("editBtn", "🎚️ عدّل الفيديو أو شاركه");
  document.getElementById("tNoTitle").textContent = msg("noTargetTitle", "مفيش فيديو واضح هنا");
  document.getElementById("tNoDesc").textContent = msg("noTargetDesc", "اعمل كليك يمين على أي فيديو أو منشور واختار «🛡️ اعمل رابط آمن»، أو الزق الرابط تحت:");
  document.getElementById("manualInput").placeholder = msg("pastePlaceholder", "الزق رابط يوتيوب، فيسبوك، إنستجرام، إكس، تليجرام...");
  document.getElementById("manualBtn").textContent = msg("makeBtn", "اعمل الرابط");
  document.getElementById("openSiteBtn").textContent = msg("openViewerBtn", "افتح العارض الآمن");

  const readyView = document.getElementById("readyView");
  const emptyView = document.getElementById("emptyView");
  const platBadge = document.getElementById("platBadge");
  const linkBox = document.getElementById("linkBox");
  const shortPill = document.getElementById("shortPill");
  const copyBtn = document.getElementById("copyBtn");
  const editBtn = document.getElementById("editBtn");
  const manualInput = document.getElementById("manualInput");
  const manualBtn = document.getElementById("manualBtn");
  const openSiteBtn = document.getElementById("openSiteBtn");
  const errBox = document.getElementById("errBox");

  let currentSafeLink = "";
  let currentSourceUrl = "";
  let shortSeq = 0;

  function encodePayload(p) {
    return btoa(JSON.stringify(p)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function validYtId(id) { return typeof id === "string" && /^[A-Za-z0-9_-]{6,20}$/.test(id); }
  function validList(l) { return typeof l === "string" && /^[A-Za-z0-9_-]{10,64}$/.test(l) && !/^RD/.test(l); }
  function parseStart(t) {
    if (!t) return 0;
    t = String(t).trim();
    if (/^\d+s?$/.test(t)) return Math.min(86400, parseInt(t, 10));
    const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (!m || !(m[1] || m[2] || m[3])) return 0;
    return Math.min(86400, (parseInt(m[1] || 0, 10)) * 3600 + (parseInt(m[2] || 0, 10)) * 60 + parseInt(m[3] || 0, 10));
  }

  function parseLink(raw) {
    raw = (raw || "").trim();
    if (!raw) return null;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) raw = "https://" + raw;
    let u;
    try { u = new URL(raw); } catch (e) { return null; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = u.pathname.split("/")[1] || "";
      if (!validYtId(id)) return null;
      const p = { v: 1, s: "yt", id };
      const list = u.searchParams.get("list"); if (validList(list)) p.list = list;
      const st = parseStart(u.searchParams.get("t") || u.searchParams.get("start")); if (st) p.st = st;
      return p;
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
      let id = null, vert = false;
      if (u.pathname === "/watch" || u.pathname === "/watch/") id = u.searchParams.get("v");
      else {
        const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([A-Za-z0-9_-]{6,20})/);
        if (m) { id = m[2]; vert = m[1] === "shorts"; }
      }
      if (validYtId(id)) {
        const p = { v: 1, s: "yt", id };
        if (vert) p.vert = 1;
        const list = u.searchParams.get("list"); if (validList(list)) p.list = list;
        const st = parseStart(u.searchParams.get("t") || u.searchParams.get("start")); if (st) p.st = st;
        return p;
      }
      if (u.pathname === "/playlist" || u.pathname === "/playlist/") {
        const pl = u.searchParams.get("list");
        if (validList(pl)) return { v: 1, s: "yt", list: pl };
      }
      return null;
    }

    if (host === "fb.watch") return { short: true };
    if (host === "facebook.com" || host === "m.facebook.com" || host === "web.facebook.com" || host === "mbasic.facebook.com") {
      const path = u.pathname, q = u.searchParams;
      if (/^\/share\//.test(path)) return { short: true };
      let clean = null, isVideo = false;
      const vid = q.get("v"), fbid = q.get("fbid");
      if ((/^\/watch(\/live)?\/?$/.test(path) || path === "/video.php") && /^[0-9]+$/.test(vid || "")) {
        clean = "https://www.facebook.com/watch/?v=" + vid; isVideo = true;
      } else if (/^\/(photo\/?|photo\.php)$/.test(path) && /^[A-Za-z0-9]+$/.test(fbid || "")) {
        clean = "https://www.facebook.com/photo.php?fbid=" + fbid;
      } else if (/^\/(permalink|story)\.php$/.test(path) && q.get("story_fbid")) {
        const keep = [];
        ["story_fbid", "id"].forEach((k) => { const val = q.get(k); if (val) keep.push(k + "=" + encodeURIComponent(val)); });
        clean = "https://www.facebook.com" + path + "?" + keep.join("&");
      } else if (/\/(videos|reel)\/[^\/]+/.test(path)) {
        clean = "https://www.facebook.com" + path; isVideo = true;
      } else if (/\/(posts|photos|permalink)\/[^\/]+/.test(path) || /pfbid/.test(path)) {
        clean = "https://www.facebook.com" + path;
      }
      if (!clean) return null;
      return { v: 1, s: "fb", k: isVideo ? "video" : "post", u: clean };
    }

    if (host === "x.com" || host === "twitter.com" || host === "mobile.twitter.com" || host === "mobile.x.com" || host === "m.twitter.com") {
      const tm = u.pathname.match(/^\/(?:[A-Za-z0-9_]{1,30}|i(?:\/web)?)\/status(?:es)?\/([0-9]{5,25})/);
      return tm ? { v: 1, s: "tw", id: tm[1] } : null;
    }

    if (host === "instagram.com" || host === "m.instagram.com" || host === "instagr.am") {
      const im = u.pathname.match(/^\/(?:[A-Za-z0-9_.]{1,30}\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]{5,40})/);
      return im ? { v: 1, s: "ig", k: im[1] === "p" ? "p" : "reel", id: im[2] } : null;
    }

    if (host === "t.me" || host === "telegram.me" || host === "telegram.dog") {
      const tgm = u.pathname.match(/^\/(?:s\/)?([A-Za-z][A-Za-z0-9_]{3,31})\/([1-9][0-9]{0,9})\/?$/);
      if (!tgm) return null;
      const tgp = { v: 1, s: "tg", c: tgm[1], m: tgm[2] };
      if (u.searchParams.has("single")) tgp.one = 1;
      return tgp;
    }

    return null;
  }

  const PLAT_NAMES = {
    yt: isEn ? "YouTube" : "يوتيوب",
    fb: isEn ? "Facebook" : "فيسبوك",
    ig: isEn ? "Instagram" : "إنستجرام",
    tw: isEn ? "X (Twitter)" : "إكس (تويتر)",
    tg: isEn ? "Telegram" : "تليجرام"
  };

  function showReady(sourceUrl, payload) {
    currentSourceUrl = sourceUrl;
    if (isEn) payload.l = "en";
    const enc = encodePayload(payload);
    currentSafeLink = VIEWER + "#" + enc;

    platBadge.className = "badge " + payload.s;
    platBadge.textContent = PLAT_NAMES[payload.s] || "";
    linkBox.textContent = currentSafeLink;
    readyView.hidden = false;
    emptyView.hidden = true;
    errBox.classList.remove("show");

    const seq = ++shortSeq;
    shortPill.hidden = false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    fetch(SHORT_API, {
      method: "POST",
      body: enc,
      headers: { "Content-Type": "text/plain" },
      signal: ctrl.signal
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        clearTimeout(timer);
        if (seq !== shortSeq) return;
        shortPill.hidden = true;
        if (j && /^[0-9A-Za-z]{8}$/.test(j.id || "")) {
          currentSafeLink = SHORT_ORIGIN + "/s#" + j.id;
          linkBox.textContent = currentSafeLink;
        }
      })
      .catch(() => {
        clearTimeout(timer);
        if (seq === shortSeq) shortPill.hidden = true;
      });
  }

  function showEmpty(errText) {
    readyView.hidden = true;
    emptyView.hidden = false;
    if (errText) {
      errBox.textContent = errText;
      errBox.classList.add("show");
    } else {
      errBox.classList.remove("show");
    }
  }

  function handleUrl(raw) {
    const p = parseLink(raw);
    if (!p) {
      showEmpty(msg("unsupported", "الرابط ده مش من المنصات المدعومة أو مش منشور واضح."));
      return;
    }
    if (p.short) {
      chrome.tabs.create({ url: VIEWER + "?url=" + encodeURIComponent(raw) });
      window.close();
      return;
    }
    showReady(raw, p);
  }

  copyBtn.addEventListener("click", () => {
    if (!currentSafeLink) return;
    navigator.clipboard.writeText(currentSafeLink).then(() => {
      copyBtn.textContent = msg("copiedBtn", "✅ تم النسخ!");
      setTimeout(() => { copyBtn.textContent = msg("copyBtn", "📋 انسخ الرابط الآمن"); }, 1800);
    }).catch(() => {});
  });

  editBtn.addEventListener("click", () => {
    const target = currentSourceUrl ? VIEWER + "?url=" + encodeURIComponent(currentSourceUrl) : VIEWER;
    chrome.tabs.create({ url: target });
    window.close();
  });

  openSiteBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: VIEWER });
    window.close();
  });

  manualBtn.addEventListener("click", () => handleUrl(manualInput.value));
  manualInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleUrl(manualInput.value);
  });

  // فحص التبويب الحالي فور فتح الـ Popup
  async function init() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const pageUrl = (tab && tab.url) || "";
      if (findSafeTarget("check", pageUrl)) {
        const p = parseLink(pageUrl);
        if (p && !p.short) { showReady(pageUrl, p); return; }
      }
      if (tab && tab.id >= 0 && /^https?:\/\//i.test(pageUrl)) {
        try {
          const res = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: findSafeTarget,
            args: ["toolbar"]
          });
          const found = res && res[0] && res[0].result;
          if (found) {
            const p2 = parseLink(found);
            if (p2 && !p2.short) { showReady(found, p2); return; }
          }
        } catch (e) {}
      }
    } catch (e) {}
    showEmpty("");
  }

  init();
})();

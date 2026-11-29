/* العارض الآمن - اللغة (عربي / English)
   العربي هو الأصل في الصفحات. الإنجليزي مكتوب جنب كل عنصر في data-en (نص) أو data-en-html (نص فيه وسوم بسيطة)
   أو data-en-<attr> (زي aria-label و title). السكربتات بتستخدم L("عربي", "English").
   - الاختيار بيتحفظ في الجهاز (localStorage)، ويتغيّر من زرار [data-lang-toggle].
   - صفحة الطفل (رابط آمن) بتتبع لغة الرابط نفسه (l:"en")، مش اختيار الجهاز.
   - ?lang=en أو ?lang=ar في العنوان بيغيّر الاختيار. */
(function(){
  "use strict";
  var KEY = "sv-lang";
  function stored(){ try { return localStorage.getItem(KEY); } catch(e){ return null; } }
  function store(v){ try { localStorage.setItem(KEY, v); } catch(e){} }

  function pick(){
    var q = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch(e){}
    if(q === "en" || q === "ar"){ store(q); return q; }
    /* رابط آمن: لغة الصفحة = لغة الرابط */
    if(/safe-viewer\.html$/.test(location.pathname) && location.hash.length > 2){
      try {
        var m = location.hash.slice(1).match(/^[A-Za-z0-9_-]+/);
        if(m){
          var s = m[0].replace(/-/g, "+").replace(/_/g, "/");
          while(s.length % 4) s += "=";
          var p = JSON.parse(atob(s));
          return (p && p.l === "en") ? "en" : "ar";
        }
      } catch(e){ return "ar"; }
    }
    var v = stored();
    return v === "en" ? "en" : "ar";
  }

  var lang = pick();
  var root = document.documentElement;
  window.SV_LANG = lang;
  window.L = function(ar, en){ return lang === "en" ? en : ar; };

  if(lang === "en"){
    root.lang = "en";
    root.dir = "ltr";
    root.classList.add("sv-en", "sv-wait");
    /* ما نوريش العربي لحظة قبل الترجمة */
    var st = document.createElement("style");
    st.textContent = "html.sv-wait body{visibility:hidden}";
    document.head.appendChild(st);
    setTimeout(function(){ root.classList.remove("sv-wait"); }, 2500);   // احتياط
  }

  var applied = false;
  function apply(){
    if(applied) return;
    applied = true;
    if(lang === "en"){
      var i, n, list = document.querySelectorAll("[data-en]");
      for(i = 0; i < list.length; i++){ n = list[i]; n.textContent = n.getAttribute("data-en"); }
      list = document.querySelectorAll("[data-en-html]");
      for(i = 0; i < list.length; i++){ n = list[i]; n.innerHTML = n.getAttribute("data-en-html"); }
      ["title", "aria-label", "placeholder", "content", "alt"].forEach(function(a){
        var l2 = document.querySelectorAll("[data-en-" + a + "]");
        for(var j = 0; j < l2.length; j++) l2[j].setAttribute(a, l2[j].getAttribute("data-en-" + a));
      });
    }
    var tg = document.querySelectorAll("[data-lang-toggle]");
    for(var k = 0; k < tg.length; k++){
      var b = tg[k];
      b.textContent = lang === "en" ? "العربية" : "English";
      b.setAttribute("lang", lang === "en" ? "ar" : "en");
      b.setAttribute("aria-label", lang === "en" ? "اعرض الموقع بالعربي" : "Show the site in English");
      b.addEventListener("click", function(e){
        e.preventDefault();
        store(lang === "en" ? "ar" : "en");
        try {
          var u = new URL(location.href);
          u.searchParams.delete("lang");
          history.replaceState(history.state, "", u.href);
        } catch(err){}
        location.reload();
      });
    }
    root.classList.remove("sv-wait");
  }
  window.SVI18N = {apply: apply, lang: lang};
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply);
  else apply();
})();

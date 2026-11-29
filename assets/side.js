/* العارض الآمن - الأزرار الجانبية
   1) «أضف العارض لجهازك»: أندرويد (تثبيت) - آيفون (اختصار) - الكمبيوتر (إضافة كروم)
   2) «مشكلة أو فكرة؟»: صندوق بيبعت الرسالة لسيرفر العارض
   ما بيظهروش خالص للطفل وهو بيتفرج (body.viewing). */
(function(){
  "use strict";
  var FEEDBACK_URL = "https://fb-link-resolver.eng-eslam-2006.workers.dev/feedback";
  var ua = navigator.userAgent || "";
  var platform = /android/i.test(ua) ? "android" :
                 (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) ? "ios" : "desktop";
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;

  /* تثبيت أندرويد: بنحتفظ بعرض التثبيت لو المتصفح بعته */
  var deferred = null;
  window.addEventListener("beforeinstallprompt", function(e){ e.preventDefault(); deferred = e; });

  function el(tag, attrs, kids){
    var n = document.createElement(tag);
    if(attrs) Object.keys(attrs).forEach(function(k){
      if(k === "text") n.textContent = attrs[k];
      else if(k === "cls") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function(c){ if(c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  function dialog(id, title, body){
    var d = el("dialog", {cls: "sv-dlg", id: id, "aria-labelledby": id + "-t"});
    var close = el("button", {cls: "x", type: "button", "aria-label": "قفل"}, ["✕"]);
    close.addEventListener("click", function(){ d.close(); });
    d.appendChild(el("div", {cls: "hd"}, [el("h3", {id: id + "-t", text: title}), close]));
    d.appendChild(el("div", {cls: "bd"}, [body]));
    /* الضغط برّه النافذة يقفلها */
    d.addEventListener("click", function(e){ if(e.target === d) d.close(); });
    document.body.appendChild(d);
    return d;
  }
  function openDlg(d){
    if(typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }

  /* ---------- أضف العارض لجهازك ---------- */
  function installBody(){
    var wrap = el("div");
    var intro = el("p", {text: "ضيف العارض لجهازك مرة واحدة، وبعد كده تعمل الرابط الآمن من زرار «مشاركة» في فيسبوك أو يوتيوب أو إنستجرام أو إكس على طول."});
    intro.style.margin = "0 0 12px";
    wrap.appendChild(intro);

    /* أندرويد */
    var aBtn = el("button", {cls: "sv-act", type: "button"}, ["📲 ثبّته دلوقتي"]);
    var aSteps = el("ol", {}, [
      el("li", {text: "من قايمة كروم (⋮) اختار «تثبيت التطبيق»، ولو لقيت «إضافة للشاشة الرئيسية» اختار بعدها «تثبيت» مش «اختصار»."}),
      el("li", {text: "بعد كده: «مشاركة» على أي فيديو ← «المزيد» ← «العارض الآمن»."})
    ]);
    aSteps.hidden = true;
    aBtn.addEventListener("click", function(){
      if(deferred){
        deferred.prompt();
        deferred.userChoice.then(function(){ deferred = null; }).catch(function(){});
      } else {
        aSteps.hidden = false;
        aBtn.hidden = true;
      }
    });
    var DONE_TEXT = "العارض متثبّت عندك ✅ استخدمه من «مشاركة» ← «المزيد» ← «العارض الآمن».";
    var aText = el("p", {text: standalone && platform === "android" ? DONE_TEXT
                                                                   : "ثبّته كتطبيق، وهيظهر في قايمة «مشاركة» من أي تطبيق."});
    var android = el("div", {cls: "sv-opt"}, [
      el("h4", {}, ["🤖 أندرويد"]), aText,
      standalone ? null : aBtn, aSteps
    ]);
    /* متثبّت على الموبايل ده بس مفتوح من المتصفح: نقوله إنه متثبّت بدل زرار التثبيت */
    if(!standalone && platform === "android" && navigator.getInstalledRelatedApps){
      navigator.getInstalledRelatedApps().then(function(apps){
        if(!apps || !apps.length) return;
        aText.textContent = DONE_TEXT;
        aBtn.hidden = true; aSteps.hidden = true;
      }).catch(function(){});
    }

    /* آيفون */
    var ios = el("div", {cls: "sv-opt"}, [
      el("h4", {}, ["🍎 آيفون وآيباد"]),
      el("p", {text: "اختصار صغير من تطبيق «الاختصارات» بيحط العارض في قايمة «مشاركة». بياخد دقيقتين مرة واحدة."}),
      el("a", {cls: "sv-act", href: "iphone.html"}, ["خطوات الاختصار ←"])
    ]);

    /* الكمبيوتر */
    var pc = el("div", {cls: "sv-opt"}, [
      el("h4", {}, ["💻 الكمبيوتر"]),
      el("p", {text: "إضافة لكروم (وإيدج): زرار بيعمل الرابط الآمن للفيديو اللي فاتحه، أو كليك يمين على أي رابط فيديو."}),
      el("a", {cls: "sv-act", href: "chrome-extension.html"}, ["نزّل الإضافة ←"])
    ]);

    var order = platform === "ios" ? [ios, android, pc] : platform === "desktop" ? [pc, android, ios] : [android, ios, pc];
    order[0].classList.add("mine");
    order[0].querySelector("h4").appendChild(el("span", {cls: "tag", text: "جهازك"}));
    order.forEach(function(o){ wrap.appendChild(o); });
    return wrap;
  }

  /* ---------- مشكلة أو فكرة؟ ---------- */
  function feedbackBody(){
    var form = el("form", {cls: "sv-form", novalidate: ""});
    form.appendChild(el("p", {text: "لقيت مشكلة، أو عندك فكرة تحسّن العارض؟ اكتبها هنا وهتوصل لصاحب الموقع."}));

    form.appendChild(el("label", {text: "نوع الرسالة"}));
    var chips = el("div", {cls: "sv-chips", role: "radiogroup", "aria-label": "نوع الرسالة"});
    [["problem","مشكلة"],["idea","اقتراح"],["question","سؤال"]].forEach(function(o, i){
      var inp = el("input", {type: "radio", name: "type", value: o[0]});
      if(i === 0) inp.checked = true;
      chips.appendChild(el("label", {}, [inp, el("span", {text: o[1]})]));
    });
    form.appendChild(chips);

    form.appendChild(el("label", {"for": "svMsg", text: "رسالتك"}));
    var msg = el("textarea", {id: "svMsg", name: "msg", maxlength: "1500", required: "",
                              placeholder: "مثال: رابط فيديو فيسبوك ده ما اشتغلش… أو: ياريت تضيفوا…"});
    form.appendChild(msg);
    var cnt = el("div", {cls: "cnt", text: "0 / 1500"});
    form.appendChild(cnt);
    msg.addEventListener("input", function(){ cnt.textContent = msg.value.length + " / 1500"; });

    form.appendChild(el("label", {"for": "svContact", text: "وسيلة تواصل (اختياري)"}));
    form.appendChild(el("input", {id: "svContact", name: "contact", type: "text", maxlength: "120",
                                  placeholder: "إيميل أو رقم واتساب، لو حابب نرد عليك", autocomplete: "off"}));

    /* خانة مخفية: لو اتملت يبقى برنامج سبام */
    var hp = el("div", {cls: "hp", "aria-hidden": "true"}, [el("input", {type: "text", name: "website", tabindex: "-1", autocomplete: "off"})]);
    form.appendChild(hp);

    var send = el("button", {cls: "sv-act send", type: "submit"}, ["إرسال"]);
    form.appendChild(send);
    var note = el("div", {cls: "sv-msg", role: "status"});
    form.appendChild(note);
    var opened = Date.now();

    form.addEventListener("submit", function(e){
      e.preventDefault();
      note.className = "sv-msg";
      var text = msg.value.trim();
      if(text.length < 5){
        note.textContent = "اكتب رسالتك الأول (5 حروف على الأقل).";
        note.className = "sv-msg err";
        msg.focus();
        return;
      }
      var type = (form.querySelector("input[name=type]:checked") || {}).value || "problem";
      send.disabled = true;
      send.textContent = "بيتبعت...";
      fetch(FEEDBACK_URL, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          type: type,
          msg: text,
          contact: form.contact.value.trim(),
          website: form.website.value,
          page: location.pathname,
          platform: platform,
          ms: Date.now() - opened
        })
      }).then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(j){ return {ok: r.ok, j: j, status: r.status}; });
      }).then(function(res){
        if(res.ok){
          form.reset(); cnt.textContent = "0 / 1500";
          note.textContent = "وصلت، شكرًا ليك 🙏 هنشوفها في أقرب وقت.";
          note.className = "sv-msg ok";
        } else if(res.status === 429){
          note.textContent = "بعت رسايل كتير ورا بعض. استنى شوية وجرّب تاني.";
          note.className = "sv-msg err";
        } else {
          note.textContent = "ما وصلتش، جرّب تاني بعد شوية.";
          note.className = "sv-msg err";
        }
      }).catch(function(){
        note.textContent = "ما وصلتش، اتأكد من النت وجرّب تاني.";
        note.className = "sv-msg err";
      }).then(function(){
        send.disabled = false;
        send.textContent = "إرسال";
      });
    });
    return form;
  }

  function init(){
    var dInstall = dialog("svInstall", "📲 أضف العارض لجهازك", installBody());
    var dFeed = dialog("svFeed", "💬 مشكلة أو فكرة؟", feedbackBody());

    var b1 = el("button", {type: "button", "aria-label": "أضف العارض لجهازك", title: "أضف العارض لجهازك"},
                [el("span", {cls: "ic", text: "📲"}), el("span", {cls: "tx", text: "أضف لجهازك"})]);
    var b2 = el("button", {cls: "alt", type: "button", "aria-label": "مشكلة أو فكرة؟", title: "مشكلة أو فكرة؟"},
                [el("span", {cls: "ic", text: "💬"}), el("span", {cls: "tx", text: "مشكلة أو فكرة؟"})]);
    b1.addEventListener("click", function(){ openDlg(dInstall); });
    b2.addEventListener("click", function(){ openDlg(dFeed); });
    document.body.appendChild(el("div", {cls: "sv-side", role: "complementary", "aria-label": "أدوات"}, [b1, b2]));
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

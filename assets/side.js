/* العارض الآمن - الأزرار الجانبية
   1) «أضف العارض لجهازك»: أندرويد (تثبيت) - آيفون (اختصار) - الكمبيوتر (إضافة كروم)
   2) «مشكلة أو فكرة؟»: صندوق بيبعت الرسالة لسيرفر العارض
   ما بيظهروش خالص للطفل وهو بيتفرج (body.viewing). */
(function(){
  "use strict";
  var L = window.L || function(ar){ return ar; };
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
    var close = el("button", {cls: "x", type: "button", "aria-label": L("قفل", "Close")}, ["✕"]);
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
    var intro = el("p", {text: L("ضيف العارض لجهازك مرة واحدة، وبعد كده تعمل الرابط الآمن من زرار «مشاركة» في فيسبوك أو يوتيوب أو إنستجرام أو إكس أو تليجرام على طول.", "Add the viewer to your device once, and from then on you can make a safe link straight from the “Share” button on Facebook, YouTube, Instagram, X or Telegram.")});
    intro.style.margin = "0 0 12px";
    wrap.appendChild(intro);

    /* أندرويد */
    var aBtn = el("button", {cls: "sv-act", type: "button"}, [L("📲 ثبّته دلوقتي", "📲 Install it now")]);
    var aSteps = el("ol", {}, [
      el("li", {text: L("من قايمة كروم (⋮) اختار «تثبيت التطبيق»، ولو لقيت «إضافة للشاشة الرئيسية» اختار بعدها «تثبيت» مش «اختصار».", "From the Chrome menu (⋮) choose “Install app”. If you see “Add to Home screen”, pick “Install” after it, not “Shortcut”.")}),
      el("li", {text: L("بعد كده: «مشاركة» على أي فيديو ← «المزيد» ← «العارض الآمن».", "Then: “Share” on any video → “More” → “العارض الآمن” (Safe Viewer).")})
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
    var DONE_TEXT = L("العارض متثبّت عندك ✅ استخدمه من «مشاركة» ← «المزيد» ← «العارض الآمن».", "The viewer is installed ✅ Use it from “Share” → “More” → “العارض الآمن” (Safe Viewer).");
    var aText = el("p", {text: standalone && platform === "android" ? DONE_TEXT
                                                                   : L("ثبّته كتطبيق، وهيظهر في قايمة «مشاركة» من أي تطبيق.", "Install it as an app and it will show up in the “Share” menu of any app.")});
    var android = el("div", {cls: "sv-opt"}, [
      el("h4", {}, [L("🤖 أندرويد", "🤖 Android")]), aText,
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
      el("h4", {}, [L("🍎 آيفون وآيباد", "🍎 iPhone and iPad")]),
      el("p", {text: L("اختصار صغير من تطبيق «الاختصارات» بيحط العارض في قايمة «مشاركة». بياخد دقيقتين مرة واحدة.", "A small shortcut from the “Shortcuts” app puts the viewer in the “Share” menu. It takes two minutes, once.")}),
      el("a", {cls: "sv-act", href: "iphone.html"}, [L("خطوات الاختصار ←", "Shortcut steps →")])
    ]);

    /* الكمبيوتر */
    var pc = el("div", {cls: "sv-opt"}, [
      el("h4", {}, [L("💻 الكمبيوتر", "💻 Computer")]),
      el("p", {text: L("إضافة لكروم (وإيدج): زرار بيعمل الرابط الآمن للفيديو اللي فاتحه، أو كليك يمين على أي رابط فيديو.", "A Chrome (and Edge) extension: a button that makes a safe link for the video you have open, or right-click any video link.")}),
      el("a", {cls: "sv-act", href: "chrome-extension.html"}, [L("نزّل الإضافة ←", "Get the extension →")])
    ]);

    var order = platform === "ios" ? [ios, android, pc] : platform === "desktop" ? [pc, android, ios] : [android, ios, pc];
    order[0].classList.add("mine");
    order[0].querySelector("h4").appendChild(el("span", {cls: "tag", text: L("جهازك", "Your device")}));
    order.forEach(function(o){ wrap.appendChild(o); });
    return wrap;
  }

  /* ---------- مشكلة أو فكرة؟ ---------- */
  function feedbackBody(){
    var form = el("form", {cls: "sv-form", novalidate: ""});
    form.appendChild(el("p", {text: L("لقيت مشكلة، أو عندك فكرة تحسّن العارض؟ اكتبها هنا وهتوصل لصاحب الموقع.", "Found a problem, or have an idea to make the viewer better? Write it here and it goes straight to the site owner.")}));

    form.appendChild(el("label", {text: L("نوع الرسالة", "Message type")}));
    var chips = el("div", {cls: "sv-chips", role: "radiogroup", "aria-label": L("نوع الرسالة", "Message type")});
    [["problem",L("مشكلة", "Problem")],["idea",L("اقتراح", "Idea")],["question",L("سؤال", "Question")]].forEach(function(o, i){
      var inp = el("input", {type: "radio", name: "type", value: o[0]});
      if(i === 0) inp.checked = true;
      chips.appendChild(el("label", {}, [inp, el("span", {text: o[1]})]));
    });
    form.appendChild(chips);

    form.appendChild(el("label", {"for": "svMsg", text: L("رسالتك", "Your message")}));
    var msg = el("textarea", {id: "svMsg", name: "msg", maxlength: "1500", required: "",
                              placeholder: L("مثال: رابط فيديو فيسبوك ده ما اشتغلش… أو: ياريت تضيفوا…", "Example: this Facebook video link didn't work… or: it would be great if you added…")});
    form.appendChild(msg);
    var cnt = el("div", {cls: "cnt", text: "0 / 1500"});
    form.appendChild(cnt);
    msg.addEventListener("input", function(){ cnt.textContent = msg.value.length + " / 1500"; });

    form.appendChild(el("label", {"for": "svContact", text: L("وسيلة تواصل (اختياري)", "How to reach you (optional)")}));
    form.appendChild(el("input", {id: "svContact", name: "contact", type: "text", maxlength: "120",
                                  placeholder: L("إيميل أو رقم واتساب، لو حابب نرد عليك", "Email or WhatsApp number, if you'd like a reply"), autocomplete: "off"}));

    /* خانة مخفية: لو اتملت يبقى برنامج سبام */
    var hp = el("div", {cls: "hp", "aria-hidden": "true"}, [el("input", {type: "text", name: "website", tabindex: "-1", autocomplete: "off"})]);
    form.appendChild(hp);

    var send = el("button", {cls: "sv-act send", type: "submit"}, [L("إرسال", "Send")]);
    form.appendChild(send);
    var note = el("div", {cls: "sv-msg", role: "status"});
    form.appendChild(note);
    var opened = Date.now();

    form.addEventListener("submit", function(e){
      e.preventDefault();
      note.className = "sv-msg";
      var text = msg.value.trim();
      if(text.length < 5){
        note.textContent = L("اكتب رسالتك الأول (5 حروف على الأقل).", "Write your message first (at least 5 characters).");
        note.className = "sv-msg err";
        msg.focus();
        return;
      }
      var type = (form.querySelector("input[name=type]:checked") || {}).value || "problem";
      send.disabled = true;
      send.textContent = L("بيتبعت...", "Sending...");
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
          note.textContent = L("وصلت، شكرًا ليك 🙏 هنشوفها في أقرب وقت.", "Got it, thank you 🙏 We'll look at it soon.");
          note.className = "sv-msg ok";
        } else if(res.status === 429){
          note.textContent = L("بعت رسايل كتير ورا بعض. استنى شوية وجرّب تاني.", "You've sent several messages in a row. Wait a bit and try again.");
          note.className = "sv-msg err";
        } else {
          note.textContent = L("ما وصلتش، جرّب تاني بعد شوية.", "It didn't go through. Try again in a little while.");
          note.className = "sv-msg err";
        }
      }).catch(function(){
        note.textContent = L("ما وصلتش، اتأكد من النت وجرّب تاني.", "It didn't go through. Check your internet and try again.");
        note.className = "sv-msg err";
      }).then(function(){
        send.disabled = false;
        send.textContent = L("إرسال", "Send");
      });
    });
    return form;
  }

  function init(){
    var dInstall = dialog("svInstall", L("📲 أضف العارض لجهازك", "📲 Add the viewer to your device"), installBody());
    var dFeed = dialog("svFeed", L("💬 مشكلة أو فكرة؟", "💬 Problem or idea?"), feedbackBody());

    var b1 = el("button", {type: "button", "aria-label": L("أضف العارض لجهازك", "Add the viewer to your device"), title: L("أضف العارض لجهازك", "Add the viewer to your device")},
                [el("span", {cls: "ic", text: "📲"}), el("span", {cls: "tx", text: L("أضف لجهازك", "Add to device")})]);
    var b2 = el("button", {cls: "alt", type: "button", "aria-label": L("مشكلة أو فكرة؟", "Problem or idea?"), title: L("مشكلة أو فكرة؟", "Problem or idea?")},
                [el("span", {cls: "ic", text: "💬"}), el("span", {cls: "tx", text: L("مشكلة أو فكرة؟", "Problem or idea?")})]);
    b1.addEventListener("click", function(){ openDlg(dInstall); });
    b2.addEventListener("click", function(){ openDlg(dFeed); });
    var side = el("div", {cls: "sv-side", role: "complementary", "aria-label": L("أدوات", "Tools")}, [b1, b2]);
    document.body.appendChild(side);
    /* الموبايل: الأزرار بتختفي وإنت بتنزل في الصفحة عشان ما تغطيش حاجة، وترجع لما تقف */
    var idle = null;
    window.addEventListener("scroll", function(){
      if(!window.matchMedia || !matchMedia("(max-width:640px)").matches) return;
      side.classList.add("sv-away");
      clearTimeout(idle);
      idle = setTimeout(function(){ side.classList.remove("sv-away"); }, 900);
    }, {passive: true});
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();

/* WebSales live-chat widget: floating button + popup chatroom.
   Loads the full chatroom (chat.html?embed=1) in a glassy popup.
   Also wires every "Live Chat" link in header/footer menus to the popup,
   and adds one where a page doesn't have one yet. */
(function(){
  if(window.__wsChatWidget) return; window.__wsChatWidget = true;

  var css = ""
  + "#ws-chat-btn{position:fixed;right:18px;bottom:18px;z-index:9998;display:inline-flex;align-items:center;gap:8px;"
  + "background:linear-gradient(120deg,#2563eb,#7c3aed);color:#fff;border:none;border-radius:999px;padding:13px 20px;"
  + "font:700 .95rem system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(16,24,39,.35);min-height:50px}"
  + "#ws-chat-btn:hover{filter:brightness(1.08)}"
  + "#ws-chat-count{background:#16a34a;color:#fff;border-radius:999px;font-size:.75rem;font-weight:800;padding:2px 8px;display:none}"
  + "#ws-chat-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(11,18,32,.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);"
  + "opacity:0;pointer-events:none;transition:opacity .28s ease}"
  + "#ws-chat-backdrop.open{opacity:1;pointer-events:auto}"
  + "#ws-chat-panel{position:fixed;right:18px;bottom:18px;z-index:9999;width:min(430px,94vw);height:min(660px,88vh);display:flex;flex-direction:column;"
  + "background:rgba(255,255,255,.9);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.65);"
  + "border-radius:20px;box-shadow:0 28px 60px rgba(11,18,32,.45);overflow:hidden;opacity:0;transform:translateY(16px) scale(.98);"
  + "pointer-events:none;transition:opacity .28s ease,transform .28s ease}"
  + "#ws-chat-panel.open{opacity:1;transform:none;pointer-events:auto}"
  + "#ws-chat-head{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(120deg,rgba(16,24,39,.96),rgba(23,32,51,.96));color:#fff}"
  + "#ws-chat-head .t{font-weight:800;font-size:.98rem}"
  + "#ws-chat-head .s{font-size:.78rem;color:#a9bcda;font-weight:600}"
  + "#ws-chat-head a{color:#dbe5f3;font-size:.8rem;font-weight:700;text-decoration:none;margin-left:auto}"
  + "#ws-chat-close{background:rgba(255,255,255,.12);color:#fff;border:none;border-radius:8px;width:34px;height:34px;min-height:34px;font-size:1rem;cursor:pointer}"
  + "#ws-chat-frame{flex:1;border:none;width:100%;background:transparent}"
  + "@media (max-width:520px){#ws-chat-panel{right:8px;left:8px;bottom:8px;width:auto}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var btn = document.createElement("button");
  btn.id = "ws-chat-btn"; btn.type = "button";
  btn.innerHTML = "💬 Chat with us <span id='ws-chat-count'></span>";
  var backdrop = document.createElement("div"); backdrop.id = "ws-chat-backdrop";
  var panel = document.createElement("div"); panel.id = "ws-chat-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "WebSales live chat");
  panel.innerHTML = "<div id='ws-chat-head'><div><div class='t'>💬 WebSales Live Chat</div>"
    + "<div class='s' id='ws-chat-sub'>Quick questions about websites & packages</div></div>"
    + "<a href='chat.html'>Full page ↗</a>"
    + "<button id='ws-chat-close' aria-label='Close chat'>✕</button></div>"
    + "<iframe id='ws-chat-frame' title='WebSales live chat' loading='lazy'></iframe>";

  function mount(){
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);
    document.body.appendChild(btn);
    btn.addEventListener("click", open);
    backdrop.addEventListener("click", close);
    panel.querySelector("#ws-chat-close").addEventListener("click", close);
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") close(); });
    wireMenuLinks();
    startCount();
  }
  var frameLoaded = false;
  function open(){
    var f = panel.querySelector("#ws-chat-frame");
    if(!frameLoaded){ f.src = "chat.html?embed=1"; frameLoaded = true; }
    backdrop.classList.add("open"); panel.classList.add("open");
  }
  function close(){ backdrop.classList.remove("open"); panel.classList.remove("open"); }
  window.WebSalesChat = { open: open, close: close };

  function wireMenuLinks(){
    // bind existing chat links (header/footer) to the popup
    var links = document.querySelectorAll("header a[href='chat.html'], footer a[href='chat.html'], nav a[href='chat.html']");
    links.forEach(function(a){ a.addEventListener("click", function(e){ e.preventDefault(); open(); }); });
    // add a link to the header nav if the page has none
    var nav = document.querySelector("header nav");
    if(nav && !nav.querySelector("a[href='chat.html']")){
      var a = document.createElement("a"); a.href = "chat.html"; a.textContent = "Live Chat";
      a.addEventListener("click", function(e){ e.preventDefault(); open(); });
      nav.appendChild(a);
    }
    // add a link to the footer if the page has none
    var foot = document.querySelector("footer");
    if(foot && !foot.querySelector("a[href='chat.html']")){
      var fa = document.createElement("a"); fa.href = "chat.html"; fa.textContent = "💬 Live Chat";
      fa.style.cssText = "color:#dbe5f3;font-weight:700;margin-left:10px";
      fa.addEventListener("click", function(e){ e.preventDefault(); open(); });
      foot.appendChild(fa);
    }
  }

  function startCount(){
    function loadScript(src, cb){
      var s = document.createElement("script"); s.src = src; s.onload = cb; s.onerror = function(){};
      document.head.appendChild(s);
    }
    function init(){
      try {
        if(!window.WS_FIREBASE_CONFIG) return;
        var app = firebase.apps.length ? firebase.app() : firebase.initializeApp(window.WS_FIREBASE_CONFIG);
        var db = firebase.firestore(app);
        db.collection("ws_chat_presence").orderBy("lastSeen", "desc").limit(120).onSnapshot(function(snap){
          var now = Date.now(), n = 0;
          snap.forEach(function(d){
            var t = d.data().lastSeen; t = t && t.toMillis ? t.toMillis() : 0;
            if(now - t < 80000) n++;
          });
          var badge = document.getElementById("ws-chat-count");
          if(badge){ badge.style.display = n > 0 ? "inline-block" : "none"; badge.textContent = n + " online"; }
          var sub = document.getElementById("ws-chat-sub");
          if(sub) sub.textContent = n > 0 ? n + (n === 1 ? " person" : " people") + " in the room now" : "Quick questions about websites & packages";
        }, function(){});
      } catch(e){}
    }
    if(window.firebase && window.firebase.firestore){ init(); return; }
    loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", function(){
      loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js", function(){
        loadScript("firebase-config.js", init);
      });
    });
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();

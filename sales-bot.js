/* WebSales AI Sales Assistant — widget bot.
   Answers questions from Jay's real menu, takes booking requests
   (routed to Jay's Zoho inbox via the visitor's email app, exactly like
   the site's booking form), and hands out the exact Stripe payment
   links. Fixed prices only: it never negotiates, discounts, promises
   timelines, or signs anything for Jay. Self-contained, no external
   services. Playbook: ai-agent-prompt.md. */
(function(){
  if(window.__wsSalesBot) return; window.__wsSalesBot = true;

  var EMAIL = "jaysmoneyguides@zohomail.com";
  var PHONE = "818-919-6631";
  var FIVERR = "https://www.fiverr.com/magicfind";

  var SERVICES = [
    { id:"landing", name:"The $100 Landing Page", icon:"🎯", tiers:[
      { name:"Flat", price:100, desc:"One landing page built to convert — hero, offer, and a clear call to action. Jay's most popular starter.",
        link:"https://buy.stripe.com/fZu8wPadK67g1zk77a8N202" } ] },
    { id:"wp", name:"WordPress / Shopify Websites", icon:"🛍️", tiers:[
      { name:"Starter", price:80, desc:"A clean 1–3 page website or starter store — your pages, contact details and a contact form, set up so you can edit it yourself.",
        link:"https://buy.stripe.com/8x2cN54Tq8fo7XI1MQ8N20w" },
      { name:"Growth", price:200, desc:"Up to 6 pages, or a fuller store with products added for you — plus booking/order forms and basic SEO setup.",
        link:"https://buy.stripe.com/00w14ngC8fHQdi20IM8N20x" },
      { name:"Premium", price:500, desc:"The full build: more pages and products, custom sections, checkout and payments configured, and a walkthrough so you can run it.",
        link:"https://buy.stripe.com/cNieVd5Xuanw6TE0IM8N20y" } ] },
    { id:"nextjs", name:"High-End Next.js Websites", icon:"⚡", tiers:[
      { name:"Signature", price:300, desc:"A polished 1–3 page Next.js site — premium design, mobile-first, deployed on your domain.",
        link:"https://buy.stripe.com/6oU5kD1He53ca5QezC8N20I" },
      { name:"Business", price:750, desc:"Up to 6 pages with forms, animations and SEO setup — built for speed and search.",
        link:"https://buy.stripe.com/5kQ14nbhO9jsb9Udvy8N20J" },
      { name:"Flagship", price:1500, desc:"Multi-page flagship build — advanced features, integrations, CMS-ready, performance tuned.",
        link:"https://buy.stripe.com/9B6cN599G53c0vg6368N20K" } ] },
    { id:"saas", name:"SaaS & Custom Builds", icon:"🧩", tiers:[
      { name:"Starter", price:200, desc:"A signup-focused landing page: hero, features and pricing sections, plus an email capture or waitlist form.",
        link:"https://buy.stripe.com/eVq5kD85C3Z86TE9fi8N20C" },
      { name:"Growth", price:500, desc:"Landing page plus product pages and FAQ, with the signup flow wired to your app or waitlist tool.",
        link:"https://buy.stripe.com/dRm4gz4TqgLU2Dodvy8N20D" },
      { name:"Premium", price:1200, desc:"The full marketing site: multiple pages, pricing, a docs/blog structure and analytics set up.",
        link:"https://buy.stripe.com/5kQ9AT99G53c0vg6368N20E" } ] },
    { id:"social", name:"Social Media Marketing", icon:"📣", tiers:[
      { name:"Daily", price:100, desc:"One day of content: fresh posts plus a Short/Reel — captions and hashtags written, posted to your Facebook and Instagram for you.",
        link:"https://buy.stripe.com/3cI6oHeu053cem64Z28N20F" },
      { name:"Weekly", price:250, desc:"A full week of daily posts + Shorts, planned, written and posted for you.",
        link:"https://buy.stripe.com/8x228r99G3Z87XI4Z28N20G" },
      { name:"Monthly", price:450, desc:"A full month of daily posts + Shorts, handled end to end.",
        link:"https://buy.stripe.com/cNibJ199G0MWfqafDG8N20H" } ] }
  ];
  function svc(id){ for(var i=0;i<SERVICES.length;i++) if(SERVICES[i].id===id) return SERVICES[i]; return null; }

  /* ---------- styles ---------- */
  var css = ""
  + "#wsb-btn{position:fixed;right:18px;bottom:18px;z-index:9998;display:inline-flex;align-items:center;gap:9px;background:linear-gradient(120deg,#2563eb,#7c3aed);color:#fff;border:none;border-radius:999px;padding:12px 20px 12px 13px;font:700 .95rem system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer;box-shadow:0 12px 30px rgba(16,24,39,.35);min-height:52px}"
  + "#wsb-btn:hover{filter:brightness(1.08)}"
  + "#wsb-btn .face{width:30px;height:30px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;font-size:1.05rem}"
  + "#wsb-btn .pulse{width:9px;height:9px;border-radius:50%;background:#4ade80;box-shadow:0 0 0 0 rgba(74,222,128,.6);animation:wsbPulse 2s infinite}"
  + "@keyframes wsbPulse{70%{box-shadow:0 0 0 7px rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}"
  + "#wsb-backdrop{position:fixed;inset:0;z-index:9998;background:rgba(11,18,32,.38);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);opacity:0;pointer-events:none;transition:opacity .28s ease}"
  + "#wsb-backdrop.open{opacity:1;pointer-events:auto}"
  + "#wsb-panel{position:fixed;right:18px;bottom:18px;z-index:9999;width:min(420px,94vw);height:min(640px,88vh);display:flex;flex-direction:column;background:rgba(255,255,255,.94);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.65);border-radius:20px;box-shadow:0 28px 60px rgba(11,18,32,.45);overflow:hidden;opacity:0;transform:translateY(16px) scale(.98);pointer-events:none;transition:opacity .28s ease,transform .28s ease;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#1c2735}"
  + "#wsb-panel.open{opacity:1;transform:none;pointer-events:auto}"
  + "#wsb-head{display:flex;align-items:center;gap:11px;padding:13px 16px;background:linear-gradient(120deg,#101827,#172033);color:#fff}"
  + "#wsb-head .face{width:40px;height:40px;border-radius:50%;background:linear-gradient(120deg,#2563eb,#7c3aed);display:flex;align-items:center;justify-content:center;font-size:1.25rem;flex:0 0 auto}"
  + "#wsb-head .t{font-weight:800;font-size:.98rem;line-height:1.2}"
  + "#wsb-head .s{font-size:.76rem;color:#a9bcda;font-weight:600}"
  + "#wsb-close{margin-left:auto;background:rgba(255,255,255,.12);color:#fff;border:none;border-radius:8px;width:34px;height:34px;font-size:1rem;cursor:pointer;flex:0 0 auto}"
  + "#wsb-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:9px}"
  + ".wsb-row{display:flex;gap:8px;align-items:flex-start}"
  + ".wsb-row.me{flex-direction:row-reverse}"
  + ".wsb-av{flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:#eef2f9;border:1px solid #dbe5f3;display:flex;align-items:center;justify-content:center;font-size:.95rem}"
  + ".wsb-bub{max-width:80%;padding:9px 12px;border-radius:4px 14px 14px 14px;background:#f3f6fb;border:1px solid #E9EEF4;font-size:.93rem;line-height:1.5;white-space:pre-wrap;word-break:break-word}"
  + ".wsb-row.me .wsb-bub{background:#e8effe;border-color:#c7d7fb;border-radius:14px 4px 14px 14px}"
  + ".wsb-bub a{color:#2563eb;font-weight:700}"
  + ".wsb-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}"
  + ".wsb-act{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(120deg,#2563eb,#7c3aed);color:#fff !important;text-decoration:none;font-weight:800;font-size:.85rem;padding:9px 14px;border-radius:10px;border:none;cursor:pointer}"
  + ".wsb-act.alt{background:#101827}"
  + ".wsb-act.gold{background:linear-gradient(120deg,#f59e0b,#f97316)}"
  + "#wsb-chips{display:flex;flex-wrap:wrap;gap:7px;padding:0 14px 10px}"
  + ".wsb-chip{background:#fff;border:2px solid #dbe5f3;color:#101827;font-weight:700;font-size:.85rem;border-radius:999px;padding:8px 13px;cursor:pointer;min-height:38px}"
  + ".wsb-chip:hover{border-color:#2563eb}"
  + "#wsb-inputrow{display:flex;gap:8px;padding:11px 12px;border-top:1px solid #E9EEF4;background:#fff}"
  + "#wsb-input{flex:1;font:inherit;font-size:.95rem;border:2px solid #E9EEF4;border-radius:12px;padding:10px 12px;min-height:44px}"
  + "#wsb-input:focus{outline:none;border-color:#2563eb}"
  + "#wsb-send{background:linear-gradient(120deg,#2563eb,#7c3aed);color:#fff;border:none;border-radius:12px;padding:0 18px;font-weight:800;cursor:pointer;min-height:44px}"
  + ".wsb-typing{display:inline-flex;gap:4px;padding:12px 14px}"
  + ".wsb-typing span{width:7px;height:7px;border-radius:50%;background:#94a7c4;animation:wsbTy 1s infinite}"
  + ".wsb-typing span:nth-child(2){animation-delay:.15s}.wsb-typing span:nth-child(3){animation-delay:.3s}"
  + "@keyframes wsbTy{0%,100%{opacity:.35}50%{opacity:1}}"
  + "#wsb-note{padding:0 14px 9px;font-size:.72rem;color:#8fa0b8;background:#fff}"
  + "@media (max-width:520px){#wsb-panel{right:8px;left:8px;bottom:8px;width:auto}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  /* ---------- DOM ---------- */
  var btn = document.createElement("button");
  btn.id = "wsb-btn"; btn.type = "button";
  btn.innerHTML = "<span class='face'>🤖</span> Jay's AI assistant <span class='pulse'></span>";
  var backdrop = document.createElement("div"); backdrop.id = "wsb-backdrop";
  var panel = document.createElement("div"); panel.id = "wsb-panel";
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "WebSales AI sales assistant");
  panel.innerHTML =
      "<div id='wsb-head'><span class='face'>🤖</span><div><div class='t'>Jay's AI Sales Assistant</div>"
    + "<div class='s'>WebSales by Jay Lopez · replies instantly</div></div>"
    + "<button id='wsb-close' aria-label='Close chat'>✕</button></div>"
    + "<div id='wsb-msgs'></div>"
    + "<div id='wsb-chips'></div>"
    + "<div id='wsb-inputrow'><input id='wsb-input' type='text' maxlength='400' placeholder='Ask about packages, prices, booking…'>"
    + "<button id='wsb-send'>Send</button></div>"
    + "<div id='wsb-note'>AI assistant for WebSales. Prices are fixed; bookings are requests Jay confirms by email.</div>";

  var msgs, chips, input;
  function mount(){
    document.body.appendChild(backdrop);
    document.body.appendChild(panel);
    document.body.appendChild(btn);
    msgs = panel.querySelector("#wsb-msgs");
    chips = panel.querySelector("#wsb-chips");
    input = panel.querySelector("#wsb-input");
    btn.addEventListener("click", open);
    backdrop.addEventListener("click", close);
    panel.querySelector("#wsb-close").addEventListener("click", close);
    document.addEventListener("keydown", function(e){ if(e.key === "Escape") close(); });
    panel.querySelector("#wsb-send").addEventListener("click", onSend);
    input.addEventListener("keydown", function(e){ if(e.key === "Enter") onSend(); });
    wireMenus();
  }
  var opened = false, greeted = false;
  function open(){
    panel.classList.add("open"); backdrop.classList.add("open"); opened = true;
    if(!greeted){ greeted = true; greet(); }
    setTimeout(function(){ input.focus(); }, 320);
  }
  function close(){ panel.classList.remove("open"); backdrop.classList.remove("open"); opened = false; }
  window.WebSalesBot = { open: open, close: close };

  function wireMenus(){
    var links = document.querySelectorAll("header a[href='chat.html'], footer a[href='chat.html'], nav a[href='chat.html']");
    links.forEach(function(a){
      a.textContent = "🤖 AI Assistant";
      a.addEventListener("click", function(e){ e.preventDefault(); open(); });
    });
    var foot = document.querySelector("footer");
    if(foot && !foot.querySelector("a[href='chat.html']")){
      var fa = document.createElement("a"); fa.href = "chat.html"; fa.textContent = "🤖 AI Assistant";
      fa.style.cssText = "color:#dbe5f3;font-weight:700;margin-left:10px";
      fa.addEventListener("click", function(e){ e.preventDefault(); open(); });
      foot.appendChild(fa);
    }
  }

  /* ---------- chat rendering ---------- */
  function scrollDown(){ msgs.scrollTop = msgs.scrollHeight; }
  function addRow(who){
    var row = document.createElement("div"); row.className = "wsb-row" + (who === "me" ? " me" : "");
    var av = document.createElement("span"); av.className = "wsb-av"; av.textContent = who === "me" ? "🙂" : "🤖";
    var bub = document.createElement("div"); bub.className = "wsb-bub";
    row.appendChild(av); row.appendChild(bub); msgs.appendChild(row); scrollDown();
    return bub;
  }
  function userSay(text){
    var b = addRow("me"); b.textContent = text; clearChips();
  }
  function botSay(text, actions){
    var ty = addRow("bot"); ty.innerHTML = "<span class='wsb-typing'><span></span><span></span><span></span></span>";
    scrollDown();
    return new Promise(function(res){
      setTimeout(function(){
        ty.textContent = text;
        if(actions && actions.length){
          var box = document.createElement("div"); box.className = "wsb-actions";
          actions.forEach(function(a){
            if(a.href){
              var link = document.createElement("a"); link.className = "wsb-act" + (a.cls ? " " + a.cls : "");
              link.href = a.href; link.textContent = a.label;
              if(a.href.indexOf("http") === 0){ link.target = "_blank"; link.rel = "noopener"; }
              if(a.onClick) link.addEventListener("click", a.onClick);
              box.appendChild(link);
            } else {
              var b2 = document.createElement("button"); b2.className = "wsb-act" + (a.cls ? " " + a.cls : "");
              b2.textContent = a.label; b2.addEventListener("click", a.onClick);
              box.appendChild(b2);
            }
          });
          ty.appendChild(box);
        }
        scrollDown(); res();
      }, 550 + Math.random() * 400);
    });
  }
  function setChips(list){
    clearChips();
    list.forEach(function(c){
      var b = document.createElement("button"); b.className = "wsb-chip"; b.textContent = c.label;
      b.addEventListener("click", function(){ userSay(c.label); c.fn(); });
      chips.appendChild(b);
    });
  }
  function clearChips(){ chips.innerHTML = ""; }
  function mainChips(){
    setChips([
      { label:"📦 Packages & prices", fn: showServices },
      { label:"📅 Book a call", fn: function(){ startBooking(); } },
      { label:"💳 I want to pay", fn: startPayment },
      { label:"❓ How it works", fn: function(){ botSay(HOW).then(mainChips); } }
    ]);
  }

  /* ---------- knowledge ---------- */
  var HOW = "Here's how it works:\n1) Pick a package here, or book a call with Jay.\n2) Pay securely on Stripe — work starts once payment is confirmed.\n3) Jay agrees the timeline with you in writing, builds your site, and walks you through the finished result.";
  var TERMS = "Jay's terms, in short: work starts after payment is confirmed, timelines are agreed per project in writing, and refunds are full if work hasn't started (otherwise pro-rated). Full text is on the Terms and Refund pages of this site.";
  function showServices(){
    var lines = SERVICES.map(function(s){
      var prices = s.tiers.map(function(t){ return t.name + " $" + t.price; }).join(" · ");
      return s.icon + " " + s.name + " — " + prices;
    }).join("\n");
    botSay("Here's the full menu — every price is fixed and in writing:\n\n" + lines + "\n\nTap one to see what's included:").then(function(){
      setChips(SERVICES.map(function(s){
        return { label: s.icon + " " + s.name, fn: function(){ showService(s.id); } };
      }).concat([{ label:"📅 Book a call instead", fn: function(){ startBooking(); } }]));
    });
  }
  function showService(id){
    var s = svc(id); if(!s) return;
    var lines = s.tiers.map(function(t){ return "• " + t.name + " — $" + t.price + "\n" + t.desc; }).join("\n");
    botSay(s.icon + " " + s.name + "\n\n" + lines, null).then(function(){
      setChips([
        { label:"💳 Pay for " + s.name, fn: function(){ payForService(s); } },
        { label:"📅 Book a call", fn: function(){ startBooking(s); } },
        { label:"📦 All packages", fn: showServices }
      ]);
    });
  }
  function payForService(s){
    if(s.tiers.length === 1){ givePayLink(s, s.tiers[0]); return; }
    botSay("Which " + s.name + " package would you like to pay for?").then(function(){
      setChips(s.tiers.map(function(t){
        return { label: t.name + " — $" + t.price, fn: function(){ givePayLink(s, t); } };
      }));
    });
  }
  function givePayLink(s, t){
    botSay("Great choice. " + s.name + " (" + t.name + ") is $" + t.price + ", paid securely on Stripe. Work starts once your payment is confirmed, and Jay will email you to kick things off and agree the timeline in writing.",
      [{ label:"💳 Pay $" + t.price + " with Stripe", href: t.link, cls:"gold" }]).then(function(){
      setChips([
        { label:"📅 Book a call first", fn: function(){ startBooking(s); } },
        { label:"📦 See other packages", fn: showServices }
      ]);
    });
  }
  function startPayment(){
    botSay("Happy to point you to checkout. Which service are you paying for?").then(function(){
      setChips(SERVICES.map(function(s){
        return { label: s.icon + " " + s.name, fn: function(){ payForService(s); } };
      }));
    });
  }

  /* ---------- booking flow ---------- */
  var bk = null;
  function nextDays(n){
    var out = [], now = new Date();
    for(var i = 1; i <= n; i++){
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      out.push(d.toLocaleDateString("en-US", { weekday:"short", month:"short", day:"numeric" }));
    }
    return out;
  }
  var TIMES = ["9 AM","10 AM","11 AM","12 PM","1 PM","2 PM","3 PM","4 PM","5 PM"];
  function startBooking(preset){
    bk = { step:"service", service: preset ? preset.name : "" };
    if(preset){ bk.step = "date"; askDate(); return; }
    botSay("Let's get you booked. Which service is the call about?").then(function(){
      setChips(SERVICES.map(function(s){
        return { label: s.icon + " " + s.name, fn: function(){ bk.service = s.name; bk.step = "date"; askDate(); } };
      }).concat([{ label:"🤔 Not sure yet", fn: function(){ bk.service = "Not sure yet"; bk.step = "date"; askDate(); } }]));
    });
  }
  function askDate(){
    botSay("What day suits you? (Pacific time — pick one of the next two weeks.)").then(function(){
      setChips(nextDays(14).map(function(d){
        return { label: d, fn: function(){ bk.date = d; bk.step = "time"; askTime(); } };
      }));
    });
  }
  function askTime(){
    botSay("And what time on " + bk.date + "?").then(function(){
      setChips(TIMES.map(function(t){
        return { label: t + " PT", fn: function(){ bk.time = t + " PT"; bk.step = "name"; botSay("Perfect. What's your name?"); } };
      }));
    });
  }
  function finishBooking(){
    var subject = encodeURIComponent("Booking request — " + bk.service + " — " + bk.date + " " + bk.time);
    var body = encodeURIComponent("Hi Jay,\n\nI'd like to book a call about: " + bk.service + "\nPreferred date: " + bk.date + "\nPreferred time: " + bk.time + "\nName: " + bk.name + "\nEmail: " + bk.email + "\n\n(Requested through the WebSales AI assistant.)");
    botSay("Here's your booking request:\n\n📦 " + bk.service + "\n📅 " + bk.date + " at " + bk.time + "\n👤 " + bk.name + " · " + bk.email + "\n\nOne tap below opens your email app with the request addressed to Jay — just hit send in the email. Jay confirms every booking personally by email, so watch your inbox.",
      [{ label:"✉️ Send booking request", href:"mailto:" + EMAIL + "?subject=" + subject + "&body=" + body, cls:"gold" }]).then(function(){
      bk = null; mainChips();
    });
  }

  /* ---------- free-text handling ---------- */
  function greet(){
    botSay("Hi, I'm Jay's AI sales assistant 👋 I can show you packages and prices, book you a call with Jay, or get you the payment link for a package — right here, no waiting. What are you looking to build?").then(mainChips);
  }
  function onSend(){
    var v = input.value.trim(); if(!v) return;
    input.value = ""; userSay(v); handleText(v);
  }
  function handleText(raw){
    var v = raw.toLowerCase();
    // booking flow free-text steps
    if(bk && bk.step === "name"){
      bk.name = raw.slice(0, 60); bk.step = "email";
      botSay("Thanks, " + bk.name.split(" ")[0] + ". And what's your email? Jay will confirm the booking there.");
      return;
    }
    if(bk && bk.step === "email"){
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)){ botSay("That email doesn't look quite right — could you check it and send it again?"); return; }
      bk.email = raw.slice(0, 80); bk.step = "done"; finishBooking(); return;
    }
    if(bk){ bk = null; } // any other text cancels a mid-flow booking
    if(/\b(cancel|stop|never mind|nevermind)\b/.test(v)){ botSay("No problem — cancelled. What else can I do for you?").then(mainChips); return; }

    if(/\b(book|booking|schedule|call|appointment|consult)\b/.test(v)){ startBooking(); return; }
    if(/\b(pay|payment|checkout|buy|purchase|stripe)\b/.test(v)){ startPayment(); return; }
    if(/\b(next\.?js|react)\b/.test(v)){ showService("nextjs"); return; }
    if(/\b(shopify|wordpress|woocommerce|store|shop)\b/.test(v)){ showService("wp"); return; }
    if(/\b(saas|app|software|platform|startup)\b/.test(v)){ showService("saas"); return; }
    if(/\b(social|instagram|facebook|posts|reels|shorts|marketing)\b/.test(v)){ showService("social"); return; }
    if(/\b(landing)\b/.test(v)){ showService("landing"); return; }
    if(/\b(price|prices|cost|how much|packages|services|offer|menu)\b/.test(v)){ showServices(); return; }
    if(/\b(refund|terms|guarantee|policy)\b/.test(v)){ botSay(TERMS).then(mainChips); return; }
    if(/\b(how long|timeline|deadline|when will|how fast|turnaround)\b/.test(v)){
      botSay("Timelines are agreed per project, in writing, before work starts — Jay confirms yours personally once you've booked or paid. I can't promise a date on his behalf, but the $100 Landing Page is the fastest way in the door.").then(mainChips); return;
    }
    if(/\b(how it works|process|what happens|steps)\b/.test(v)){ botSay(HOW).then(mainChips); return; }
    if(/\b(fiverr)\b/.test(v)){
      botSay("You can also hire Jay on Fiverr, if you prefer Fiverr's escrow and reviews:", [{ label:"View Jay on Fiverr", href:FIVERR, cls:"alt" }]).then(mainChips); return;
    }
    if(/\b(contact|email|phone|human|person|real person|talk to jay|speak to)\b/.test(v)){
      botSay("You can reach Jay directly at " + EMAIL + " or " + PHONE + " — or I can set up a booking request right here in about 30 seconds.").then(function(){
        setChips([
          { label:"📅 Book a call", fn: function(){ startBooking(); } },
          { label:"📦 Packages & prices", fn: showServices }
        ]);
      }); return;
    }
    if(/\b(discount|deal|cheaper|lower price|coupon|promo)\b/.test(v)){
      botSay("Jay keeps one fair price for everyone — the listed prices are final, and they're in writing before any work starts. If budget is the concern, the $100 Landing Page is the best-value way to start, and smaller tiers exist for every service.").then(mainChips); return;
    }
    if(/\b(hi|hello|hey|yo|morning|afternoon)\b/.test(v)){ botSay("Hello! Great to see you. Are you thinking about a new website, a store, or getting your socials handled?").then(mainChips); return; }
    if(/\b(thank|thanks|great|awesome|cool)\b/.test(v)){ botSay("You're welcome! Anything else — packages, a booking, or a payment link — I'm right here.").then(mainChips); return; }
    if(/\b(who is jay|about jay|your boss)\b/.test(v)){
      botSay("Jay Lopez is a website designer who builds websites that sell for small businesses — landing pages, Shopify stores, fast Next.js sites, and the social content to feed them. Every package has its price in writing before work starts.").then(mainChips); return;
    }
    botSay("I want to make sure you get the right answer. I can show packages and prices, book a call with Jay, or share a payment link — and for anything custom, Jay's at " + EMAIL + ". Which would help most?").then(mainChips);
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();

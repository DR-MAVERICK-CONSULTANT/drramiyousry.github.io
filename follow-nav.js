/* =====================================================================
   FOLLOW — the pill in the header's top-left corner and the signup panel
   behind it. One file for every page: include this script and the control
   appears in the navbar, wired, with the panel below it.
   The endpoint and the POST live in follow-submit.js, one constant there.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__followNav) return;
  window.__followNav = true;

  function lang() { return (document.documentElement.lang || 'en').toLowerCase().slice(0, 2); }
  function msg(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }

  /* FOLLOW IS NOT A BELL (his note, Dec 2026)
     He pressed the Follow bell expecting notifications. Follow is a
     subscription, not an alert: it carries the broadcast mark (a source sending
     out), and the notifications bell in the top strip keeps the bell alone. */
  var BELL = '<span class="nav-follow-bell" aria-hidden="true">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M4.5 11.5a8 8 0 0 1 8 8"/>'
    + '<path d="M4.5 5a14.5 14.5 0 0 1 14.5 14.5"/>'
    + '<circle cx="5.4" cy="18.6" r="1.9" fill="currentColor" stroke="none"/></svg></span>';

  var PANEL = ''
    + '<div class="follow-pop" id="follow-pop" hidden aria-hidden="true">'
    + '  <div class="follow-card" role="dialog" aria-modal="false" aria-labelledby="fp-title">'
    + '    <button class="fp-close" id="fp-close" type="button" aria-label="Close">&times;</button>'
    + '    <h3 class="fp-title" id="fp-title" data-en="Follow the news" data-ar="تابع الأخبار" data-fr="Suivre l\'actualité">Follow the news</h3>'
    + '    <p class="fp-sub" data-en="Free. Dr. Ramy\'s summary of the AI and cyber news, by email, set up the way you prefer. Stop any time." data-ar="مجاني. ملخص د. رامي لأخبار الذكاء الاصطناعي والأمن السيبراني على بريدك الإلكتروني، بالشكل الذي يناسبك. وتوقف وقت ما تحب." data-fr="Gratuit. Le résumé du Dr Ramy sur l\'actualité IA et cybersécurité, par e-mail, selon vos préférences. Vous arrêtez quand vous voulez.">Free. Dr. Ramy\'s summary of the AI and cyber news, by email, set up the way you prefer. Stop any time.</p>'
    + '    <form id="fp-form" novalidate>'
    + '      <div class="fp-fields" id="fp-fields">'
    /* a signed-in visitor should not retype the address the site already knows
       (his note, Dec 2026): one question, one tap, and the field only if they
       want a different address */
    + '      <div class="fp-known" id="fp-known" hidden>'
    + '        <p class="fp-known-q" id="fp-known-q"></p>'
    + '        <div class="fp-known-btns">'
    + '          <button type="button" class="fp-yes" id="fp-yes"></button>'
    + '          <button type="button" class="fp-alt" id="fp-alt"></button>'
    + '        </div>'
    + '      </div>'
    + '      <div class="fp-hp" aria-hidden="true"><label for="fp-website">Website</label><input id="fp-website" name="website" type="text" tabindex="-1" autocomplete="off"/></div>'
    + '      <label class="fp-label" for="fp-name" data-en="Name" data-ar="الاسم" data-fr="Nom">Name</label>'
    + '      <input id="fp-name" name="name" type="text" autocomplete="name" placeholder="Your name"/>'
    + '      <fieldset class="fp-fieldset" id="fp-channel-field">'
    + '        <legend class="fp-label" data-en="How should it reach you?" data-ar="كيف يصلك؟" data-fr="Comment le recevoir ?">How should it reach you?</legend>'
    + '        <div class="fp-seg" id="fp-channel">'
    + '          <label><input type="radio" name="channel" value="email" checked/><span data-en="Email" data-ar="البريد" data-fr="E-mail">Email</span></label>'
    + '          <label><input type="radio" name="channel" value="whatsapp"/><span data-en="WhatsApp" data-ar="واتساب" data-fr="WhatsApp">WhatsApp</span></label>'
    + '        </div>'
    + '      </fieldset>'
    + '      <div class="fp-field" id="fp-phone-field" hidden>'
    + '        <label class="fp-label" for="fp-phone" data-en="WhatsApp number (required)" data-ar="رقم الواتساب (مطلوب)" data-fr="Numéro WhatsApp (obligatoire)">WhatsApp number (required)</label>'
    + '        <div class="fp-phone-wrap">'
    + '          <label class="fp-sr" for="fp-phone-code" data-en="Country code" data-ar="كود الدولة" data-fr="Indicatif pays">Country code</label>'
    + '          <select id="fp-phone-code" class="phone-code"><option value="+20">مصر +20</option></select>'
    + '          <input id="fp-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+20 000 000 000"/>'
    + '        </div>'
    + '      </div>'
    + '      <div class="fp-field" id="fp-email-field">'
    + '        <label class="fp-label" for="fp-email" data-en="Email (required)" data-ar="البريد الإلكتروني (مطلوب)" data-fr="E-mail (obligatoire)">Email (required)</label>'
    + '        <input id="fp-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"/>'
    + '        <p class="fp-note" data-en="The newsletter goes to this address." data-ar="يصل الملخص إلى هذا البريد." data-fr="La lettre d\'information arrive à cette adresse.">The newsletter goes to this address.</p>'
    + '      </div>'
    + '      <fieldset class="fp-fieldset">'
    + '        <legend class="fp-label" data-en="Preferred time" data-ar="الوقت المفضل" data-fr="Heure préférée">Preferred time</legend>'
    + '        <div class="fp-seg" id="fp-time">'
    + '          <label><input type="radio" name="time" value="morning" checked/><span data-en="Morning" data-ar="صباح" data-fr="Matin">Morning</span></label>'
    + '          <label><input type="radio" name="time" value="evening"/><span data-en="Evening" data-ar="مساء" data-fr="Soir">Evening</span></label>'
    + '          <label><input type="radio" name="time" value="night"/><span data-en="Night" data-ar="ليل" data-fr="Nuit">Night</span></label>'
    + '        </div>'
    + '      </fieldset>'
    + '      <fieldset class="fp-fieldset">'
    + '        <legend class="fp-label" data-en="Interest (pick one)" data-ar="الاهتمام (اختيار واحد)" data-fr="Intérêt (un seul choix)">Interest (pick one)</legend>'
    + '        <div class="fp-chips" id="fp-chips"></div>'
    + '      </fieldset>'
    + '      <p class="fp-consent" data-en="By sending your details you will get the news and summaries, and you can unsubscribe at any time." data-ar="بإرسال بياناتك تصلك الأخبار والملخصات، ويمكنك إلغاء الاشتراك في أي وقت." data-fr="En envoyant vos informations, vous recevrez les actualités et les résumés, et vous pouvez vous désabonner à tout moment.">By sending your details you will get the news and summaries, and you can unsubscribe at any time.</p>'
    + '      <button class="fp-submit" id="fp-submit" type="submit" data-en="Follow" data-ar="متابعة" data-fr="Suivre">Follow</button>'
    + '      </div>'
    + '      <div class="fp-success" id="fp-success" hidden>'
    + '        <div class="fp-success-mark" aria-hidden="true">✓</div>'
    + '        <h4 class="fp-success-title" id="fp-success-title"></h4>'
    + '        <p class="fp-success-line" id="fp-success-line"></p>'
    + '        <p class="fp-success-hint" id="fp-success-hint"></p>'
    + '        <button class="fp-success-close" id="fp-success-close" type="button">Close</button>'
    + '      </div>'
    + '      <p class="fp-status" id="fp-status" role="status" aria-live="polite"></p>'
    + '    </form>'
    + '  </div>'
    + '</div>';

  /* the Follow control's own styles. feeds.css already carries them on the
     feed pages, so this copy is only written into pages that do not load it
     (expertise, experience, certifications, conferences, portfolio). */
  var STYLE = ".nav-follow {\n  display: inline-flex; align-items: center; gap: 8px;\n  padding: 7px 15px 7px 13px; border-radius: 999px;\n  border: 1px solid rgba(0, 212, 255, 0.38);\n  background: linear-gradient(135deg, rgba(0, 212, 255, 0.14), rgba(123, 47, 255, 0.12));\n  color: var(--text-primary); text-decoration: none;\n  font-family: var(--font-main); font-weight: 700; font-size: 0.92rem; letter-spacing: 0.02em;\n  box-shadow: 0 0 16px rgba(0, 212, 255, 0.18);\n  transition: box-shadow 0.35s ease, border-color 0.35s ease, transform 0.35s ease;\n}\n.nav-follow:hover, .nav-follow:focus-visible {\n  border-color: rgba(0, 212, 255, 0.8);\n  box-shadow: 0 0 24px rgba(0, 212, 255, 0.45);\n  transform: translateY(-1px);\n}\n.nav-follow-bell {\n  display: inline-flex; width: 17px; height: 17px; color: var(--primary);\n  animation: nav-follow-pulse 4.5s ease-in-out infinite;\n}\n.nav-follow-bell svg { width: 100%; height: 100%; display: block; }\n@keyframes nav-follow-pulse {\n  0%, 100% { opacity: .92; }\n  50% { opacity: 1; filter: drop-shadow(0 0 5px rgba(0, 212, 255, .55)); }\n}\n@media (max-width: 768px) {\n  .nav-follow { padding: 6px 11px 6px 9px; font-size: 0.78rem; gap: 5px; }\n  .nav-follow-bell { width: 15px; height: 15px; }\n}\n@media (max-width: 400px) {\n  .nav-follow { padding: 5px 9px 5px 8px; font-size: 0.72rem; gap: 4px; }\n  .nav-follow-bell { width: 14px; height: 14px; }\n}\n\n.fp-known {\n  margin: 0 0 14px; padding: 12px 13px; border-radius: 14px;\n  border: 1px solid rgba(0, 212, 255, .3);\n  background: linear-gradient(135deg, rgba(0, 212, 255, .1), rgba(123, 47, 255, .08));\n}\n.fp-known[hidden] { display: none !important; }\n.fp-known-q { margin: 0 0 10px; font-size: .84rem; line-height: 1.6; color: var(--text-primary); }\n.fp-known-q b { direction: ltr; unicode-bidi: isolate; font-family: var(--font-tech); font-size: .84rem; color: var(--primary); }\n.fp-known-btns { display: flex; flex-wrap: wrap; gap: 8px; }\n.fp-yes, .fp-alt {\n  flex: 1 1 auto; min-height: 38px; padding: 9px 14px; border-radius: 999px; cursor: pointer;\n  font-family: var(--font-main); font-weight: 700; font-size: .82rem; line-height: 1.2;\n  transition: border-color .25s ease, box-shadow .25s ease, background .25s ease;\n}\n.fp-yes { border: 0; color: #04101f; background: var(--gradient-primary); box-shadow: 0 0 16px rgba(0, 212, 255, .3); }\n.fp-yes:hover, .fp-yes:focus-visible { box-shadow: 0 0 24px rgba(0, 212, 255, .5); }\n.fp-alt { border: 1px solid rgba(0, 212, 255, .4); background: rgba(0, 212, 255, .06); color: var(--text-primary); }\n.fp-alt:hover, .fp-alt:focus-visible { border-color: rgba(0, 212, 255, .8); background: rgba(0, 212, 255, .13); }\n.follow-pop { position: fixed; z-index: 2600; left: var(--fp-x, 18px); top: var(--fp-y, 84px); }\n.follow-pop[hidden] { display: none; }\n.follow-card {\n  position: relative; width: min(340px, calc(100vw - 28px));\n  padding: 18px 18px 16px; border-radius: 18px;\n  background: linear-gradient(180deg, #081426, #050e1c);\n  border: 1px solid rgba(0, 212, 255, 0.28);\n  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55), 0 0 26px rgba(0, 212, 255, 0.12);\n}\n.fp-close {\n  position: absolute; top: 10px; inset-inline-end: 10px; width: 32px; height: 32px;\n  border-radius: 50%; border: 1px solid var(--border); background: rgba(0, 212, 255, 0.06);\n  color: var(--text-primary); font-size: 1.1rem; line-height: 1; cursor: pointer;\n}\n.fp-title { margin: 0 0 4px; font-size: 1.05rem; color: var(--text-primary); }\n.fp-sub { margin: 0 0 12px; font-size: 0.82rem; color: var(--text-muted); }\n.fp-label {\n  display: block; font-size: 0.72rem; letter-spacing: 0.06em; text-transform: uppercase;\n  color: var(--text-muted); margin: 10px 0 5px;\n}\n#fp-name, #fp-email, #fp-phone {\n  width: 100%; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border);\n  background: rgba(4, 13, 26, 0.9); color: var(--text-primary);\n  font-family: var(--font-main); font-size: 0.92rem;\n}\n#fp-name:focus, #fp-email:focus, #fp-phone:focus {\n  outline: none; border-color: rgba(0, 212, 255, 0.65); box-shadow: 0 0 0 3px rgba(0, 212, 255, 0.12);\n}\n#fp-email[aria-invalid=\"true\"], #fp-phone[aria-invalid=\"true\"] { border-color: rgba(255, 90, 90, 0.7); }\n.fp-consent { margin: 10px 0 12px; font-size: 0.74rem; line-height: 1.55; color: var(--text-muted); }\n.fp-submit {\n  width: 100%; padding: 11px 16px; border-radius: 999px; border: none; cursor: pointer;\n  font-family: var(--font-main); font-weight: 700; font-size: 0.95rem; color: #04101f;\n  background: var(--gradient-primary); box-shadow: 0 0 18px rgba(0, 212, 255, 0.35);\n  transition: var(--transition);\n}\n.fp-submit:disabled { opacity: 0.7; cursor: default; }\n.fp-status { margin: 10px 0 0; font-size: 0.8rem; min-height: 1em; }\n.fp-status.is-error { color: #ff8a8a; }\n.fp-status.is-ok { color: #6ef0b0; }\n.fp-status.is-sending { color: var(--text-muted); }\n#fp-form.is-done .fp-submit { background: linear-gradient(135deg, #00e08a, #00d4ff); }\n@media (max-width: 768px) {\n  .follow-pop { left: 0; right: 0; top: auto; bottom: 0; }\n  .follow-card { width: 100%; border-radius: 20px 20px 0 0; padding: 18px 16px 22px; }\n}\n.fp-fieldset { border: 0; padding: 0; margin: 12px 0 0; }\n.fp-fieldset .fp-label { margin: 0 0 7px; }\n.fp-chips { display: flex; flex-wrap: wrap; gap: 7px; }\n.fp-chip { position: relative; display: inline-flex; align-items: center; }\n.fp-chip input { position: absolute; opacity: 0; width: 1px; height: 1px; }\n.fp-chip span {\n  display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px;\n  border: 1px solid var(--border); background: rgba(0, 212, 255, 0.05);\n  color: var(--text-secondary); font-size: 0.8rem; font-weight: 600; cursor: pointer;\n  transition: var(--transition);\n}\n.fp-chip span::before {\n  content: ''; width: 13px; height: 13px; border-radius: 4px;\n  border: 1.5px solid rgba(0, 212, 255, 0.45); flex: 0 0 auto;\n}\n.fp-chip input:checked + span {\n  border-color: rgba(0, 212, 255, 0.75); background: rgba(0, 212, 255, 0.16);\n  color: var(--text-primary); box-shadow: 0 0 14px rgba(0, 212, 255, 0.18);\n}\n.fp-chip input:checked + span::before {\n  content: '✓'; font-size: 10px; line-height: 13px; text-align: center;\n  color: #04101f; background: var(--primary); border-color: var(--primary);\n}\n.fp-chip input:focus-visible + span { outline: 2px solid rgba(0, 212, 255, 0.6); outline-offset: 2px; }\n/* one sector only: the chip reads as a radio, not a tick box */\n.fp-chip input[type='radio'] + span::before { border-radius: 50%; }\n.fp-chip input[type='radio']:checked + span::before { content: '\u25cf'; font-size: 9px; line-height: 13px; }\n.fp-success { text-align: center; padding: 8px 2px 2px; }\n.fp-success-mark { width: 46px; height: 46px; margin: 0 auto 10px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; color: #04101f; background: linear-gradient(135deg, #00e08a, #00d4ff); box-shadow: 0 0 22px rgba(0, 224, 138, 0.35); }\n.fp-success-title { margin: 0 0 6px; font-size: 1rem; color: var(--text-primary); }\n.fp-success-line { margin: 0 0 7px; font-size: 0.92rem; font-weight: 700; color: #6ef0b0; }\n.fp-success-hint { margin: 0 0 12px; font-size: 0.78rem; line-height: 1.55; color: var(--text-muted); }\n.fp-success-close { width: 100%; padding: 10px 16px; border-radius: 999px; cursor: pointer; border: 1px solid rgba(0, 212, 255, 0.45); background: rgba(0, 212, 255, 0.08); color: var(--text-primary); font-family: var(--font-main); font-weight: 700; font-size: 0.9rem; }\n.fp-success-close:hover, .fp-success-close:focus-visible { border-color: rgba(0, 212, 255, 0.85); }\n.fp-seg { display: flex; border: 1px solid var(--border); border-radius: 999px; overflow: hidden; }\n.fp-seg label { position: relative; flex: 1 1 0; }\n.fp-seg input { position: absolute; opacity: 0; width: 1px; height: 1px; }\n.fp-seg span {\n  display: block; text-align: center; padding: 8px 10px; font-size: 0.82rem; font-weight: 600;\n  color: var(--text-secondary); cursor: pointer; transition: var(--transition);\n}\n.fp-seg input:checked + span { background: var(--gradient-primary); color: #04101f; }\n.fp-seg input:focus-visible + span { outline: 2px solid rgba(0, 212, 255, 0.6); outline-offset: -2px; }\n@media (max-width: 768px) {\n  .fp-chip span { padding: 6px 10px; font-size: 0.76rem; }\n  .follow-card { max-height: 84vh; overflow-y: auto; }\n}\n.fp-phone-wrap { display: flex; align-items: stretch; gap: 0; direction: ltr; }\n.fp-phone-wrap .phone-code {\n  flex: 0 0 auto; max-width: 128px; border-radius: 10px 0 0 10px;\n  border: 1px solid var(--border); border-right: 0;\n  background: rgba(0, 212, 255, 0.06); color: var(--text-secondary);\n  font-family: var(--font-main); font-size: 0.86rem; padding: 10px 6px; cursor: pointer;\n}\n.fp-phone-wrap input#fp-phone { border-radius: 0 10px 10px 0; flex: 1 1 auto; min-width: 0; direction: ltr; }\nhtml[dir=\"rtl\"] .fp-phone-wrap { direction: rtl; }\nhtml[dir=\"rtl\"] .fp-phone-wrap .phone-code { border-radius: 0 10px 10px 0; border-right: 1px solid var(--border); border-left: 0; }\nhtml[dir=\"rtl\"] .fp-phone-wrap input#fp-phone { border-radius: 10px 0 0 10px; }\n.fp-hp, .follow-hp { position: absolute; left: -1px; top: -1px; width: 1px; height: 1px; overflow: hidden; opacity: 0; pointer-events: none; }\n.navbar .nav-container { direction: ltr; }\nhtml[dir=\"rtl\"] .navbar .nav-logo,\nhtml[dir=\"rtl\"] .navbar .nav-follow,\nhtml[dir=\"rtl\"] .navbar .nav-links { direction: rtl; }\n.navbar .nav-actions { direction: ltr; }\n.navbar .nav-container { padding-left: 30px; padding-right: 24px; }\nhtml[dir=\"rtl\"] .navbar .nav-container { padding-left: 24px; padding-right: 30px; }\nhtml[dir=\"rtl\"] .navbar .nav-container { flex-direction: row-reverse; }\nhtml[dir=\"rtl\"] .navbar .nav-actions { flex-direction: row-reverse; }\n@media (max-width: 768px) {\n  .navbar .nav-container { padding-left: 12px; padding-right: 8px; gap: 4px; }\n  html[dir=\"rtl\"] .navbar .nav-container { padding-left: 8px; padding-right: 12px; }\n}\n@media (max-width: 400px) {\n  .navbar .nav-container { gap: 2px; }\n  .lang-switcher .lang-btn { padding: 5px 7px; }\n}\n.fp-note { margin: 8px 0 0; font-size: 0.72rem; line-height: 1.55; color: var(--text-muted); }\n.fp-field { margin: 0; }\n.follow-card [hidden] { display: none !important; }\n.fp-seg span { padding: 9px 8px; }\n@media (max-width: 400px) {\n  .fp-seg span { font-size: 0.76rem; padding: 9px 4px; }\n}";

  /* on a phone the wordmark gives way to the pill, the same way it does on the
     homepage, so the menu button keeps its corner */
  STYLE += "\n@media (max-width: 768px) { .navbar .nav-logo .logo-text { display: none; } .navbar .nav-container { gap: 6px; } .nav-follow { min-height: 44px; } }";
  /* these five pages float Go Back / Close over the header, where the pill now
     sits: on a phone they move into the flow the way they already do on the
     news and gallery pages, and on desktop they drop just below the navbar */
  STYLE += "\n@media (min-width: 769px) { .back-nav { top: calc(var(--top-bar-height, 44px) + 76px); } }"
    + "\n@media (max-width: 768px) { .back-nav { position: static; top: auto; left: auto; right: auto; display: flex; justify-content: flex-end; gap: 8px; padding: calc(var(--top-bar-height, 44px) + var(--nav-height, 64px) + 8px) 14px 0; } .subpage-content { padding-top: 10px !important; } .back-nav .back-btn, .back-nav .close-btn { min-height: 44px; padding: 0 16px; } }";

  function injectStyles() {
    if (document.querySelector('link[href*="feeds.css"]')) return;
    if (document.getElementById('follow-nav-css')) return;
    var st = document.createElement('style');
    st.id = 'follow-nav-css';
    st.appendChild(document.createTextNode(STYLE));
    document.head.appendChild(st);
  }

  /* the pill and the panel carry their own strings, so they read the right
     language on pages that do not run the feed localiser */
  function localize() {
    var l = lang();
    var nodes = document.querySelectorAll('#nav-follow [data-en], #follow-pop [data-en]');
    Array.prototype.forEach.call(nodes, function (n) {
      var v = n.getAttribute('data-' + l) || n.getAttribute('data-en');
      if (v) n.textContent = v;
    });
    var nI = document.getElementById('fp-name');
    var eI = document.getElementById('fp-email');
    if (nI) nI.placeholder = l === 'ar' ? 'اسمك' : (l === 'fr' ? 'Votre nom' : 'Your name');
    if (eI) eI.placeholder = l === 'fr' ? 'vous@exemple.com' : 'you@example.com';
    if (window.DRRPhoneCodes) window.DRRPhoneCodes.fillAll();
  }

  /* the panel turns up on pages that do not load phone-codes.js themselves */
  function ensureCodes() {
    if (window.DRRPhoneCodes) { window.DRRPhoneCodes.fillAll(); return; }
    var sc = document.createElement('script');
    sc.src = 'phone-codes.js';
    sc.async = true;
    sc.onload = function () { if (window.DRRPhoneCodes) window.DRRPhoneCodes.fillAll(); };
    document.head.appendChild(sc);
  }

  function build() {
    var nav = document.querySelector('.nav-container');
    /* the follow control follows the visitor, not the news bar: it is built on
       every page, including the personal page, which carries data-no-news and
       keeps only its news bar off (dock.js reads the same attribute). */
    if (nav && !document.getElementById('nav-follow')) {
      var b = document.createElement('button');
      b.className = 'nav-follow';
      b.id = 'nav-follow';
      b.type = 'button';
      b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'follow-pop');
      /* the pill is a small control now, not a banner: one short word beside
         the bell, with the full sentence kept in the tooltip and as the
         accessible name (owner note, Dec 2026: it dominated the header) */
      b.innerHTML = BELL + '<span class="nav-follow-text" data-en="Follow" data-ar="متابعة" data-fr="Suivre">'
        + msg('Follow', 'متابعة', 'Suivre') + '</span>';
      b.title = msg('Follow the news', 'تابع الأخبار', "Suivre l'actualité");
      b.setAttribute('aria-label', msg('Follow the news', 'تابع الأخبار', "Suivre l'actualité"));
      /* after the wordmark, never before it: the mark is the first thing on
         the row in every language, and the Follow pill sits beside it */
      var lg = nav.querySelector('.nav-logo');
      if (lg && lg.nextSibling) nav.insertBefore(b, lg.nextSibling);
      else nav.insertBefore(b, nav.firstChild);
    }
    if (!document.getElementById('follow-pop')) {
      var holder = document.createElement('div');
      holder.innerHTML = PANEL;
      document.body.appendChild(holder.firstChild);
    }
    injectStyles();
    wire();
    localize();
    Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
      b.addEventListener('click', function () { setTimeout(localize, 60); });
    });
    /* the page sets <html lang> after this runs, so follow it: placeholders and
       the country list are not covered by the data- attributes */
    try {
      new MutationObserver(function () { localize(); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    } catch (e) {}
  }

  function wire() {
    var btn = document.getElementById('nav-follow');
    var pop = document.getElementById('follow-pop');
    var form = document.getElementById('fp-form');
    if (!btn || !pop || !form) return;
    var nameI = document.getElementById('fp-name');
    var emailI = document.getElementById('fp-email');
    var phoneI = document.getElementById('fp-phone');
    var codeSel = document.getElementById('fp-phone-code');
    var emailField = document.getElementById('fp-email-field');
    var phoneField = document.getElementById('fp-phone-field');
    var channelInputs = form.querySelectorAll('input[name="channel"]');
    var submit = document.getElementById('fp-submit');
    var statusEl = document.getElementById('fp-status');
    var closeBtn = document.getElementById('fp-close');
    var consentEl = form.querySelector('.fp-consent');
    var lastFocus = null;
    var fields = document.getElementById('fp-fields');
    var successBox = document.getElementById('fp-success');
    var successTitle = document.getElementById('fp-success-title');
    var successLine = document.getElementById('fp-success-line');
    var successHint = document.getElementById('fp-success-hint');
    var successClose = document.getElementById('fp-success-close');
    var sending = false;   /* one submit in flight, whatever the button says */
    var autoClose = 0;
    var chosen = '', chosenPhone = '';

    /* one array drives the chips: drop an entry to drop a chip */
    var INTERESTS = [
      { id: 'ai', en: 'AI', ar: 'الذكاء الاصطناعي', fr: 'IA' },
      { id: 'cyber', en: 'Cybersecurity', ar: 'الأمن السيبراني', fr: 'Cybersécurité' },
      { id: 'tech', en: 'Technology', ar: 'التقنية', fr: 'Technologie' }
    ];
    (function buildChips() {
      var box = document.getElementById('fp-chips');
      if (!box) return;
      var lg = lang();
      INTERESTS.forEach(function (it, i) {
        var l = document.createElement('label');
        l.className = 'fp-chip';
        var inp = document.createElement('input');
        inp.type = 'radio'; inp.name = 'interest'; inp.value = it.id;
        if (i === 0) inp.checked = true;
        var sp = document.createElement('span');
        sp.setAttribute('data-en', it.en);
        sp.setAttribute('data-ar', it.ar);
        sp.setAttribute('data-fr', it.fr);
        sp.textContent = lg === 'ar' ? it.ar : (lg === 'fr' ? it.fr : it.en);
        l.appendChild(inp); l.appendChild(sp);
        box.appendChild(l);
      });
    })();

    /* Two ways in, one rule underneath. Email mode asks for the email alone.
       WhatsApp mode asks for the number and, directly under it, the email too:
       the newsletter is delivered by email whichever mode is picked, so the
       email is required in both and the request carries the mode it was sent
       in. A number without an email never leaves the browser. */
    function channel() {
      var on = form.querySelector('input[name="channel"]:checked');
      return on ? on.value : 'email';
    }

    function applyChannel() {
      var wa = channel() === 'whatsapp';
      if (phoneField) phoneField.hidden = !wa;
      if (phoneI && !wa) {
        phoneI.removeAttribute('aria-invalid');
      }
      /* the number's country code list only matters in WhatsApp mode */
      if (wa) ensureCodes();
    }

    Array.prototype.forEach.call(channelInputs, function (r) {
      r.addEventListener('change', function () {
        applyChannel();
        setStatus('', '');
        /* land the cursor on the field the mode just asked for */
        var target = channel() === 'whatsapp' ? phoneI : emailI;
        if (target) target.focus();
      });
    });
    applyChannel();
    ensureCodes();

    /* ---------- THE ADDRESS THE SITE ALREADY KNOWS (his note, Dec 2026) ----------
       A signed-in visitor should not retype the email the session carries. The
       panel asks one question with the masked address and two answers: yes (one
       tap, no field) or another email (the field, as before). Signed out, or a
       session that does not hand the page an address, keeps the plain field. */
    var knownBox = document.getElementById('fp-known');
    var knownQ = document.getElementById('fp-known-q');
    var yesBtn = document.getElementById('fp-yes');
    var altBtn = document.getElementById('fp-alt');
    var sessionEmail = '';
    var sessionAsked = false;

    /* r***y@gmail.com: the first and last letter of the local part, the domain
       whole, so the visitor recognises the address without the panel printing
       it in full */
    function maskEmail(em) {
      var at = em.indexOf('@');
      if (at < 1) return em;
      var local = em.slice(0, at), dom = em.slice(at);
      if (local.length <= 2) return local.charAt(0) + '***' + dom;
      return local.charAt(0) + '***' + local.charAt(local.length - 1) + dom;
    }

    function paintKnown() {
      if (!knownBox) return;
      if (sessionEmail) {
        knownQ.innerHTML = msg(
          'The news will go to <b>%s</b>. Is that right?',
          'هتوصلك الأخبار على <b>%s</b>؟',
          'Les actualités arriveront à <b>%s</b>. C\'est bien ça ?'
        ).replace('%s', maskEmail(sessionEmail));
        if (yesBtn) yesBtn.textContent = msg('Yes, to this email', 'أيوه، على الإيميل ده', 'Oui, à cet e-mail');
        if (altBtn) altBtn.textContent = msg('Another email', 'إيميل تاني', 'Un autre e-mail');
        knownBox.hidden = false;
        if (emailField) emailField.hidden = true;
        emailI.value = sessionEmail;
        emailI.removeAttribute('aria-invalid');
      } else {
        knownBox.hidden = true;
        if (emailField) emailField.hidden = false;
      }
    }

    function askSession() {
      if (sessionAsked) { paintKnown(); return; }
      sessionAsked = true;
      try {
        fetch('/api/inbox', { credentials: 'include' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            var em = '';
            if (d && d.ok !== false) {
              em = (d.user && d.user.email) || d.email || (d.session && d.session.email) || '';
            }
            sessionEmail = typeof em === 'string' ? em.trim() : '';
            paintKnown();
          })
          .catch(function () { sessionEmail = ''; paintKnown(); });
      } catch (e) { sessionEmail = ''; paintKnown(); }
    }

    if (yesBtn) yesBtn.addEventListener('click', function () {
      /* one tap: the session address goes in and the form sends itself */
      emailI.value = sessionEmail;
      knownBox.hidden = true;
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { cancelable: true }));
    });
    /* asked once, as soon as the page is up: the panel then opens already
       knowing whether it has an address to confirm */
    askSession();

    if (altBtn) altBtn.addEventListener('click', function () {
      knownBox.hidden = true;
      if (emailField) emailField.hidden = false;
      emailI.value = '';
      emailI.focus();
    });

    function setStatus(kind, text) {
      statusEl.className = 'fp-status' + (kind ? ' is-' + kind : '');
      statusEl.textContent = text || '';
    }
    function place() {
      if (window.matchMedia('(max-width: 768px)').matches) { pop.style.removeProperty('--fp-x'); pop.style.removeProperty('--fp-y'); return; }
      var r = btn.getBoundingClientRect();
      pop.style.setProperty('--fp-x', Math.round(r.left) + 'px');
      pop.style.setProperty('--fp-y', Math.round(r.bottom + 10) + 'px');
    }
    /* back to the form: what the panel shows every time it opens, and what the
       success block leaves behind when the visitor closes it */
    function resetPanel() {
      if (autoClose) { clearTimeout(autoClose); autoClose = 0; }
      if (successBox) successBox.hidden = true;
      if (fields) fields.hidden = false;
      form.classList.remove('is-done');
      form.removeAttribute('aria-busy');
      submit.disabled = false;
      submit.textContent = msg('Follow', 'متابعة', 'Suivre');
      setStatus('', '');
      paintKnown();
    }

    /* the sector's own name, in the visitor's language */
    function sectorName(id) {
      var lg = lang();
      for (var i = 0; i < INTERESTS.length; i++) {
        if (INTERESTS[i].id === id) {
          return lg === 'ar' ? INTERESTS[i].ar : (lg === 'fr' ? INTERESTS[i].fr : INTERESTS[i].en);
        }
      }
      return id;
    }

    /* a real success: the form gives way to a block that names the sector, says
       it can be changed by following again with the same email, closes itself
       in a few seconds and offers its own Close button */
    /* the visitor has seen it worked: the panel closes itself a moment later
       instead of sitting there open, which is what he reported on the phone */
    var closeTimer = 0;
    function scheduleClose() {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        try { if (typeof close === 'function') close(); } catch (e) {}
      }, 1800);
    }

    function showSuccess(updated) {
      var name = sectorName(chosen);
      setStatus('', '');
      if (fields) fields.hidden = true;
      if (successBox) successBox.hidden = false;
      form.classList.add('is-done');
      form.removeAttribute('aria-busy');
      if (successTitle) {
        successTitle.textContent = updated
          ? msg('Sector updated', 'تم تغيير القسم', 'Secteur mis à jour')
          : msg('You are on the list', 'تم! أنت الآن في القائمة', 'C\'est fait, vous êtes inscrit');
      }
      if (successLine) {
        successLine.textContent = msg('You chose: ' + name, 'القسم الذي اخترته: ' + name, 'Secteur choisi : ' + name);
      }
      scheduleClose();
      if (successHint) {
        /* the digest goes to the email; the number is kept, not promised as a
           second delivery channel */
        successHint.textContent = chosenPhone
          ? msg(
            'The digest goes to your email, and we have your number for WhatsApp. You can change the sector any time by following again with the same email.',
            'يصلك الملخص على بريدك الإلكتروني، وسجّلنا رقمك على واتساب. يمكنك تغيير القسم في أي وقت بالمتابعة مرة أخرى بنفس البريد الإلكتروني.',
            'Le résumé arrive sur votre e-mail et nous avons votre numéro pour WhatsApp. Vous pouvez changer de secteur à tout moment en vous réinscrivant avec le même e-mail.'
          )
          : msg(
            'The digest goes to your email. You can change the sector any time by following again with the same email.',
            'يصلك الملخص على بريدك الإلكتروني. يمكنك تغيير القسم في أي وقت بالمتابعة مرة أخرى بنفس البريد الإلكتروني.',
            'Le résumé arrive sur votre e-mail. Vous pouvez changer de secteur à tout moment en vous réinscrivant avec le même e-mail.'
          );
      }
      if (successClose) successClose.textContent = msg('Close', 'إغلاق', 'Fermer');
      if (autoClose) clearTimeout(autoClose);
      autoClose = setTimeout(function () { autoClose = 0; close(); }, 6000);
    }

    function open() {
      lastFocus = document.activeElement;
      resetPanel();
      askSession();
      place();
      pop.hidden = false;
      pop.setAttribute('aria-hidden', 'false');
      btn.setAttribute('aria-expanded', 'true');
      /* the cursor lands on the answer that is one tap away, and on the email
         field when there is no address to confirm */
      if (sessionEmail && yesBtn) yesBtn.focus();
      else emailI.focus();
    }
    function close() {
      if (autoClose) { clearTimeout(autoClose); autoClose = 0; }
      pop.hidden = true;
      pop.setAttribute('aria-hidden', 'true');
      btn.setAttribute('aria-expanded', 'false');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (pop.hidden) open(); else close(); });
    closeBtn.addEventListener('click', close);
    if (successClose) successClose.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) close(); });
    document.addEventListener('click', function (e) {
      if (!pop.hidden && !pop.contains(e.target) && !btn.contains(e.target)) close();
    });
    /* the band's Follow button and the news card's PDF-brief button open this
       panel, so the only way onto the list is the form that shows channel,
       time and consent */
    window.openFollowPanel = function () { if (pop.hidden) open(); };
    /* the Follow beside the news block opens the same panel; the strip pill is
       untouched (his note, Dec 2026) */
    var bandBtn = document.getElementById('band-follow');
    if (bandBtn && bandBtn.getAttribute('data-wired') !== '1') {
      bandBtn.setAttribute('data-wired', '1');
      bandBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (window.openFollowPanel) window.openFollowPanel();
      });
    }
    window.addEventListener('resize', function () { if (!pop.hidden) place(); });
    window.addEventListener('scroll', function () { if (!pop.hidden) place(); }, { passive: true });

    var MSG = {
      get bad() { return msg('Enter a valid email', 'أدخل بريدًا إلكترونيًا صحيحًا', 'Saisissez un e-mail valide'); },
      get badPhone() { return msg('Enter a valid WhatsApp number', 'أدخل رقم واتساب صحيحًا', 'Saisissez un numéro WhatsApp valide'); },
      get sending() { return msg('Sending...', '...جارٍ الإرسال', 'Envoi...'); },
      get fail() {
        return msg(
          'We could not send it just now. Check your connection and press the button again. Your details are still here.',
          'مش عارفين نبعت طلبك دلوقتي. اتأكد من النت وجرب تاني بالزرار اللي تحت، بياناتك لسه زي ما هي.',
          'Envoi impossible pour le moment. Vérifiez votre connexion et appuyez à nouveau : vos informations sont toujours là.'
        );
      },
      /* the service answered and refused: do not blame the visitor's
         connection for something the service said */
      get rejected() {
        return msg(
          'We could not save your details just now. Try again in a moment.',
          'مش قادرين نحفظ بياناتك دلوقتي. جرب تاني بعد لحظة.',
          'Nous n\'avons pas pu enregistrer vos informations. Réessayez dans un instant.'
        );
      },
      get busy() {
        return msg(
          'The form is busy right now. Wait a minute and press again.',
          'الخدمة مشغولة شوية دلوقتي. استنى دقيقة وجرب تاني.',
          'Le service est très sollicité. Patientez une minute et réessayez.'
        );
      },
      get noInterest() { return msg('Pick one interest', 'اختر اهتمامًا واحدًا', 'Choisissez un centre d\'intérêt'); },
      /* the service answered but could not store the request: say so plainly
         rather than blaming the visitor's connection */
      get unavailable() {
        return msg(
          'The sign-up service is not available right now. Your details are still here, and you can send them again later.',
          'خدمة التسجيل غير متاحة الآن. بياناتك ما زالت هنا، ويمكنك إرسالها لاحقًا.',
          'Le service d\'inscription est indisponible pour le moment. Vos informations sont toujours là, vous pourrez les envoyer plus tard.'
        );
      },
      get retry() { return msg('Try again', 'أعد المحاولة', 'Réessayer'); }
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      /* Enter in a field fires submit even when the button is disabled, so the
         form itself refuses a second send while one is in flight */
      if (sending) return;
      var email = (emailI.value || '').trim();
      var phone = (phoneI.value || '').trim();
      var name = (nameI.value || '').trim();
      var timeEl = form.querySelector('input[name="time"]:checked');
      var time = timeEl ? timeEl.value : 'morning';
      var pickEl = form.querySelector('input[name="interest"]:checked');
      var interest = pickEl ? pickEl.value : '';

      /* the email is the subscription: it is required in both modes */
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        emailI.setAttribute('aria-invalid', 'true');
        setStatus('error', MSG.bad);
        emailI.focus();
        return;
      }
      emailI.removeAttribute('aria-invalid');
      /* WhatsApp mode asks for the number as well, and asks for it first */
      var mode = channel();
      if (mode === 'whatsapp') {
        var digits0 = phone.replace(/[\s\-().]/g, '');
        if (!phone || !/^\+?\d{8,15}$/.test(digits0)) {
          phoneI.setAttribute('aria-invalid', 'true');
          setStatus('error', MSG.badPhone);
          phoneI.focus();
          return;
        }
        phoneI.removeAttribute('aria-invalid');
        if (window.DRRPhoneCodes && codeSel) {
          phone = window.DRRPhoneCodes.withCode(phoneI, codeSel) || phone;
        } else if (codeSel) {
          phone = codeSel.value + digits0.replace(/^\+/, '').replace(/^0+/, '');
        }
      } else {
        /* email mode sends no number at all */
        phone = '';
      }
      if (!interest) { setStatus('error', MSG.noInterest); return; }
      chosen = interest;
      chosenPhone = phone;

      sending = true;
      submit.disabled = true;
      form.classList.add('is-sending');
      form.setAttribute('aria-busy', 'true');
      setStatus('sending', MSG.sending);
      var hp = document.getElementById('fp-website');
      if (!window.FollowSubmit) {
        sending = false;
        setStatus('error', MSG.fail);
        submit.disabled = false;
        form.classList.remove('is-sending');
        form.removeAttribute('aria-busy');
        return;
      }
      window.FollowSubmit.submit({
        name: name,
        email: email,
        phone: phone,
        interests: interest,
        time: time,
        /* the digest is delivered by email in both modes; the mode the visitor
           picked is sent with it so the sheet records how they chose to be
           reached */
        channel: mode,
        slot: time,
        consent: consentEl ? consentEl.textContent.trim() : '',
        lang: lang(),
        source: location.pathname + '#nav-follow',
        page: location.pathname + location.hash,
        phoneCode: codeSel ? codeSel.value : '',
        website: hp ? hp.value : ''
      }).then(function (res) {
        sending = false;
        form.classList.remove('is-sending');
        showSuccess(!!(res && res.status === 'updated'));
      }).catch(function (err) {
        sending = false;
        var code = err && err.message;
        form.classList.remove('is-sending');
        form.removeAttribute('aria-busy');
        setStatus('error', code === 'no_interests' ? MSG.noInterest
          : (code === 'invalid_email' || code === 'missing_email' ? MSG.bad
          : (code === 'invalid_phone' || code === 'missing_phone' ? (channel() === 'whatsapp' ? MSG.badPhone : MSG.rejected)
          : (code === 'busy' ? MSG.busy
          : (code === 'not_configured' || code === 'sheet_error' ? MSG.unavailable : MSG.fail)))));
        submit.disabled = false;
        submit.textContent = MSG.retry;
      });
    });
  }

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();

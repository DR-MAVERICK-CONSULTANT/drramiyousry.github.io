/* =====================================================================
   The assistant window, in one place (Dec 2026)

   Pip the floating bot is on every page, but the window it opens only existed
   in the markup of two of them. This file owns the window now: it writes the
   same markup, with the same ids and the same behaviour, on any page that does
   not already carry it, then wires it exactly as home.html did. Pages stop
   carrying their own copies.

   Everything here is the original block, moved, not rewritten: the ids, the
   classes, the video banner, window.openAIChat / window.closeAIChat, and the
   click targets that open it.
   ===================================================================== */
(function () {
  'use strict';

  var MARKUP = `<div class="ai-chat-modal" id="ai-chat-modal">
    <div class="chat-header">
      <div class="chat-avatar"><img src="images/orion-84.png" alt="" width="42" height="42" loading="lazy" decoding="async" onerror="this.style.display='none'"/></div>
      <div class="chat-info">
        <h4 id="ai-title">AI Assistant — Dr. Ramy</h4>
        <span class="chat-status" id="ai-status" data-en="Online Now" data-ar="متاح الآن" data-fr="En ligne">Online Now</span>
      </div>
      <button class="chat-close" id="chat-close" type="button" aria-label="Close the assistant"><span class="chat-close-x" aria-hidden="true">✕</span><span class="chat-close-txt" data-en="Close" data-ar="إغلاق" data-fr="Fermer">Close</span></button>
    </div>
    <div class="chat-messages" id="chat-messages">
      <div class="chat-msg bot"><div class="msg-bubble" id="ai-welcome">Hello! I'm Dr. Ramy Yousry's AI Assistant. How can I help you today? 👋</div></div>
      <div class="chat-msg bot"><div class="msg-bubble coming-soon" id="ai-coming">🚧 This feature is under development. Coming soon with advanced AI!</div></div>
      <div class="chat-msg bot" id="ai-suggest-msg">
        <div class="chat-suggest" id="ai-suggest"></div>
      </div>
    </div>
    <p class="chat-contact-hint">
      <span data-en="For anything that needs Dr. Yousry himself," data-ar="لأي أمر يحتاج د. رامي نفسه،" data-fr="Pour toute demande qui concerne le Dr Yousry lui-même,">For anything that needs Dr. Yousry himself,</span>
      <button type="button" class="chat-contact-link" data-contact-open data-en="use Contact" data-ar="استخدم «تواصل»" data-fr="utilisez « Contact »">use Contact</button>
    </p>
    <div class="chat-img-preview" id="chat-img-preview" hidden>
      <img id="chat-img-thumb" src="" alt=""/>
      <span class="chat-img-name" id="chat-img-name"></span>
      <button type="button" class="chat-img-clear" id="chat-img-clear" aria-label="Remove image">✕</button>
    </div>
    <input type="file" id="chat-img-file" accept="image/png,image/jpeg,image/webp" hidden/>
    <div class="chat-input-area">
      <button class="chat-img-btn" id="chat-img-btn" type="button" aria-label="Attach an image" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="17" height="17" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/></svg>
      </button>
      <input type="text" id="chat-input" placeholder="Write your message here..." disabled/>
      <button class="chat-mic" id="chat-mic" type="button" aria-label="Speak your message" hidden>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="17" height="17" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/></svg>
      </button>
      <button class="chat-send" disabled>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
      </button>
    </div>
  </div>`;

  function ensure() {
    if (document.getElementById('ai-chat-modal')) return;
    var holder = document.createElement('div');
    holder.innerHTML = MARKUP;
    document.body.appendChild(holder.firstElementChild);
    /* the panel is built after the page has already applied its language, so
       its own data-en / data-ar / data-fr are applied here too (Dec 2026) */
    try {
      var l = (localStorage.getItem('drr_lang') || document.documentElement.getAttribute('lang') || 'en')
        .toLowerCase().slice(0, 2);
      if (typeof window.localizeDataAttrs === 'function') window.localizeDataAttrs(l);
      var st = document.getElementById('ai-status');
      if (st && st.getAttribute('data-' + l)) st.textContent = st.getAttribute('data-' + l);
    } catch (e) {}
  }

  function wire() {
/* chat panel: first open in a visit shows his video at the top, later opens go straight to the messages */
  (function () {
    var modal = document.getElementById('ai-chat-modal');
    var mark = document.getElementById('chat-mark');
    var v = document.getElementById('chat-mark-video');
    if (!modal) return;
    var reduce = false;
    /* per page load: a fresh load counts as a fresh visit, moving between pages does not */
    var bannerSeen = false;
    function seen() { return bannerSeen; }
    function remember() { bannerSeen = true; }
    if (v) {
      v.muted = true; v.setAttribute('muted', '');
      v.addEventListener('error', function () { if (mark) mark.hidden = true; });
      var src = v.querySelector('source');
      if (src) src.addEventListener('error', function () { if (mark) mark.hidden = true; });
    }
    function showBanner() {
      if (!mark || !v || seen()) return;
      remember();
      mark.hidden = false;
      modal.classList.add('has-mark');
      if (reduce) return;
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
    function openChat() {
      if (!modal.classList.contains('active')) modal.classList.add('active');
      modal.style.display = 'flex';
      showBanner();
    }
    /* Pip opens the panel through this, and so do the mask in the hero, his own
       portrait and the compact face in the top bar */
    window.openAIChat = openChat;
    window.closeAIChat = function () { modal.classList.remove('active'); };
    ['hero-mask', 'hero-photo-img', 'nav-face'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('click', function (e) {
        /* the site closes the panel on any click outside it, so stop this one here */
        e.preventDefault(); e.stopPropagation(); openChat();
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openChat(); }
      });
    });
    /* closing the panel by any route stops the video and puts the banner away,
       so a later open in the same page load goes straight to the messages */
    new MutationObserver(function () {
      if (modal.classList.contains('active')) return;
      if (v) v.pause();
      modal.classList.remove('has-mark');
      if (mark) mark.hidden = true;
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  })();
  }

  /* The window is built here, after script.js has already run, so script.js
     never saw its input: the panel sat with the «under development» line and a
     disabled box while the assistant itself worked. Creating the panel tells
     script.js to wire it now. */
  function announce() {
    try { document.dispatchEvent(new CustomEvent('drr:assistant-ready')); } catch (e) {}
  }

  function start() { ensure(); wire(); announce(); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

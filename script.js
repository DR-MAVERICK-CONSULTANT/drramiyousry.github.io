/* ================================================================
   DR. RAMY YOUSRY — MAIN SCRIPT v2
   EN default | AR | FR support
   Top Bar: Timezone + Session Timer
   ================================================================ */

const SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyrQEsq3d7pfe8WbzSBoeXjX4BJOP7HFdrX66fAXNBYangjjGwfDEf5pL3V4fNuyEdD/exec';

let currentLang = localStorage.getItem('drr_lang') || 'en';
let sessionStart = Date.now();
let sessionInterval = null;
let clockInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initNavbar();
  initLangSwitcher();
  initTheme(); // تفعيل استدعاء وضع الألوان
  initTopBar();
  initCounterAnimations();
  initScrollAnimations();
  initForm();
  initAIChat();
  initMobileNav();
  applyLanguage(currentLang);
});

// ===== TOP BAR & COUNTRY FETCH =====
function initTopBar() {
  updateClock();
  clockInterval = setInterval(updateClock, 1000);
  sessionInterval = setInterval(updateSessionTimer, 1000);
  fetchCountry(); // استدعاء اسم البلد
}

async function fetchCountry() {
  var countryEl = document.getElementById('top-country');
  try {
    var cached = localStorage.getItem('drr_country');
    if (cached && countryEl) countryEl.textContent = cached + ' | ';
  } catch (e) {}
  /* the lookup is cosmetic: run it after the page has finished loading */
  var go = async function () {
    try {
      const res = await fetch('https://ipapi.co/json/');
      const data = await res.json();
      if (countryEl && data.country_name) {
        countryEl.textContent = data.country_name + ' | ';
        try { localStorage.setItem('drr_country', data.country_name); } catch (e) {}
      }
    } catch(e) {
      console.log('Country fetch failed');
    }
  };
  if (document.readyState === 'complete') setTimeout(go, 1500);
  else window.addEventListener('load', function () { setTimeout(go, 1500); });
}

function updateClock() {
  const now = new Date();
  const clockEl = document.getElementById('top-clock');
  const tzEl = document.getElementById('top-timezone');
  if (!clockEl) return;

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  clockEl.textContent = timeStr;

  if (tzEl) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const shortTz = now.toLocaleTimeString('en', { timeZoneName: 'short' }).split(' ').pop();
      tzEl.textContent = shortTz || tz.split('/').pop().replace('_', ' ');
    } catch (e) {
      tzEl.textContent = '';
    }
  }
}

function updateSessionTimer() {
  const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
  const mins = Math.floor(elapsed / 60).toString().padStart(2, '0');
  const secs = (elapsed % 60).toString().padStart(2, '0');
  const el = document.getElementById('session-timer');
  if (el) el.textContent = `${mins}:${secs}`;
}

// ===== THEME SELECTOR (Light/Dark/Auto) =====
function initTheme() {
  const themeSelector = document.getElementById('theme-selector');
  // تعديل الإعداد الافتراضي ليكون الوضع الليلي (dark) للزوار الجدد
  const savedTheme = localStorage.getItem('drr_theme') || 'dark';
  
  if (themeSelector) themeSelector.value = savedTheme;

  function applyTheme(theme) {
    if (theme === 'light') {
      document.body.classList.add('light-mode');
    } else if (theme === 'dark') {
      document.body.classList.remove('light-mode');
    } else { 
      const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
      if (prefersLight) document.body.classList.add('light-mode');
      else document.body.classList.remove('light-mode');
    }
  }

  applyTheme(savedTheme);

  if (themeSelector) {
    themeSelector.addEventListener('change', (e) => {
      const newTheme = e.target.value;
      localStorage.setItem('drr_theme', newTheme);
      applyTheme(newTheme);
    });
  }

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if ((localStorage.getItem('drr_theme') || 'dark') === 'auto') {
      applyTheme('auto');
    }
  });
}

function initParticles() {
  const container = document.getElementById('particles-container');
  if (!container) return;
  const colors = ['#00d4ff', '#7b2fff', '#ff6b35', '#ffd700', '#00ff88'];
  const count = window.innerWidth < 768 ? 18 : 35;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    const size = Math.random() * 3 + 1;
    const color = colors[Math.floor(Math.random() * colors.length)];
    p.style.cssText = `width:${size}px;height:${size}px;background:${color};left:${Math.random()*100}%;animation-duration:${Math.random()*15+10}s;animation-delay:-${Math.random()*15}s;box-shadow:0 0 ${size*2}px ${color};`;
    container.appendChild(p);
  }
}

function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
  });

  document.querySelectorAll('.nav-links a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
        document.getElementById('nav-links')?.classList.remove('open');
      }
    });
  });
}

function initMobileNav() {
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    const spans = toggle.querySelectorAll('span');
    const open = links.classList.contains('open');
    spans[0].style.transform = open ? 'rotate(45deg) translate(5px,6px)' : '';
    spans[1].style.opacity = open ? '0' : '';
    spans[2].style.transform = open ? 'rotate(-45deg) translate(5px,-6px)' : '';
  });
}

function initLangSwitcher() {
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const lang = btn.getAttribute('data-lang');
      if (lang !== currentLang) {
        currentLang = lang;
        localStorage.setItem('drr_lang', lang);
        applyLanguage(lang);
        document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
    });
  });

  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-lang') === currentLang);
  });
}

function applyLanguage(lang) {
  if (typeof translations === 'undefined') return;
  const t = translations[lang];
  if (!t) return;

  const isRTL = lang === 'ar';
  document.body.classList.toggle('rtl-mode', isRTL);
  document.body.classList.toggle('ltr-mode', !isRTL);
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');

  sessionStorage.setItem('drr_lang', lang);

  const map = {
    'tb-your-time': 'top_your_time', 'tb-session': 'top_session', 'tb-available': 'available',
    'nav-about': 'nav_about', 'nav-expertise': 'nav_expertise', 'nav-experience': 'nav_experience',
    'nav-certifications': 'nav_certifications', 'nav-conferences': 'nav_conferences',
    'nav-portfolio': 'nav_portfolio', 'nav-contact': 'nav_contact',
    'hero-badge': 'hero_badge', 'hero-name': 'hero_name', 'hero-title': 'hero_title',
    'hero-subtitle': 'hero_subtitle', 'hero-cta1': 'hero_cta_primary', 'hero-cta2': 'hero_cta_secondary',
    'hero-scroll': 'hero_scroll',
    'stat-years': 'stat_years', 'stat-trainees': 'stat_trainees',
    'stat-trainees-note-text': 'stat_trainees_note',
    'stat-programs': 'stat_programs', 'stat-conferences': 'stat_conferences',
    'tag-about': 'tag_about', 'tag-expertise': 'tag_expertise', 'tag-portfolio': 'tag_portfolio',
    'tag-contact': 'tag_contact',
    'h-about': 'h_about', 'h-expertise': 'h_expertise', 'h-portfolio': 'h_portfolio', 'h-contact': 'h_contact',
    'about-lead': 'about_lead', 'about-body': 'about_body',
    'about-consulting': 'about_consulting', 'about-fellowship': 'about_fellowship',
    'contact-location': 'contact_location', 'contact-location2': 'contact_location',
    'contact-loc-label': 'contact_loc_label',
    'exp1-title': 'exp1_title', 'exp1-body': 'exp1_body', 'exp2-title': 'exp2_title', 'exp2-body': 'exp2_body',
    'exp3-title': 'exp3_title', 'exp3-body': 'exp3_body', 'exp4-title': 'exp4_title', 'exp4-body': 'exp4_body',
    'exp5-title': 'exp5_title', 'exp5-body': 'exp5_body', 'exp6-title': 'exp6_title', 'exp6-body': 'exp6_body',
    'explore-btn': 'explore',
    'port1-title': 'port1_title', 'port1-desc': 'port1_desc', 'port1-btn': 'port1_btn',
    'port2-title': 'port2_title', 'port2-desc': 'port2_desc', 'port2-btn': 'port2_btn',
    'port3-title': 'port3_title', 'port3-desc': 'port3_desc', 'port3-btn': 'port3_btn',
    'port4-title': 'port4_title', 'port4-desc': 'port4_desc', 'port4-btn': 'port4_btn',
    'port-note': 'port_note', 'port-contact': 'port_contact',
    'contact-info-title': 'contact_info_title',
    'contact-register-title': 'contact_register_title', 'contact-register-sub': 'contact_register_sub',
    'lbl-name': 'form_name', 'lbl-email': 'form_email', 'lbl-phone': 'form_phone',
    'lbl-interest': 'form_interest', 'lbl-message': 'form_message',
    'opt-select': 'form_select', 'opt-training': 'opt_training', 'opt-consulting': 'opt_consulting',
    'opt-cyber': 'opt_cyber', 'opt-lecture': 'opt_lecture', 'opt-portfolio': 'opt_portfolio', 'opt-other': 'opt_other',
    'form-submit': 'form_submit',
    'wa-btn': 'wa_btn', 'wa-tooltip': 'wa_tooltip',
    'ai-tooltip': 'ai_tooltip', 'ai-title': 'ai_title', 'ai-status': 'ai_status',
    'ai-welcome': 'ai_welcome', 'ai-coming': 'ai_coming',
    'footer-desc': 'footer_desc', 'footer-links-title': 'footer_links',
    'footer-contact-title': 'footer_contact', 'footer-rights': 'footer_rights', 'footer-built': 'footer_built',
    'view-all-expertise': 'view_all',
    'fl-about': 'nav_about', 'fl-expertise': 'nav_expertise', 'fl-experience': 'nav_experience',
    'fl-certs': 'nav_certifications', 'fl-portfolio': 'nav_portfolio', 'fl-contact': 'nav_contact',
  };

  Object.entries(map).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el && t[key] !== undefined) el.textContent = t[key];
  });

  setPlaceholder('fullname', t.form_ph_name);
  setPlaceholder('email', t.form_ph_email);
  setPlaceholder('phone', t.form_ph_phone);
  setPlaceholder('message', t.form_ph_msg);
  setPlaceholder('chat-input', t.chat_ph);

  document.querySelectorAll('.card-explore').forEach(el => { el.textContent = t.explore || 'Explore →'; });

  const tags = document.querySelectorAll('.floating-tag span:last-child');
  const tagTexts = lang === 'ar'
    ? ['أمن سيبراني', 'ذكاء اصطناعي', 'مدرب دولي']
    : lang === 'fr'
    ? ['Cybersécurité', 'Gouvernance IA', 'Formateur Int\'l']
    : ['Cybersecurity', 'AI Governance', 'Int\'l Trainer'];
  tags.forEach((tag, i) => { if (tagTexts[i]) tag.textContent = tagTexts[i]; });

  const waMsg = encodeURIComponent(t.wa_msg || '');
  document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
    link.href = `https://wa.me/14489958107?text=${waMsg}`;
  });

  const titles = { en: 'Dr. Ramy Yousry | International Consultant — AI & Cybersecurity', ar: 'د. رامي يسري | مستشار دولي — الذكاء الاصطناعي والأمن السيبراني', fr: 'Dr. Ramy Yousry | Consultant International — IA & Cybersécurité' };
  document.title = titles[lang] || titles.en;
}

function setPlaceholder(id, text) {
  const el = document.getElementById(id);
  if (el && text) el.placeholder = text;
}

function initCounterAnimations() {
  const counters = document.querySelectorAll('.stat-num');
  let animated = false;
  const statsEl = document.querySelector('.hero-stats');
  if (!statsEl) return;

  /* The real numbers live in the HTML so crawlers, link previews and
     no-JS visitors read them. The animation is an enhancement on top:
     read the target from the served text, keep it as the resting value,
     and only animate when motion is welcome. */
  counters.forEach(c => {
    const served = parseInt((c.textContent || '').replace(/[^0-9]/g, ''), 10);
    const target = served || parseInt(c.getAttribute('data-target'), 10) || 0;
    c.setAttribute('data-target', String(target));
    c.textContent = target.toLocaleString();
  });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      counters.forEach(c => {
        const target = parseInt(c.getAttribute('data-target')) || 0;
        animateNumber(c, target, 1800);
      });
    }
  }, { threshold: 0.5 });
  obs.observe(statsEl);
}

function animateNumber(el, target, duration) {
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = Math.floor(current).toLocaleString();
    if (current === target) el.textContent = target.toLocaleString();
  }, 16);
}

function initScrollAnimations() {
  const els = document.querySelectorAll('.fade-in');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const delay = e.target.getAttribute('data-delay') || 0;
        setTimeout(() => e.target.classList.add('visible'), parseInt(delay));
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => obs.observe(el));
}

function initForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    /* the number goes out with its country code, whichever way it was typed */
    try {
      var codeSel = document.getElementById('phone-code');
      var phoneEl = document.getElementById('phone');
      if (codeSel && phoneEl && window.DRRPhoneCodes) window.DRRPhoneCodes.withCode(phoneEl, codeSel);
    } catch (err) {}

    const btn = document.getElementById('submit-btn');
    const btnText = btn?.querySelector('.btn-text');
    const btnLoader = btn?.querySelector('.btn-loader');
    if (btn) btn.disabled = true;
    if (btnText) btnText.style.display = 'none';
    if (btnLoader) btnLoader.style.display = 'inline';

    const successEl = document.getElementById('form-success');
    const msgEl = document.getElementById('form-success-msg');
    const l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    const say = (en, ar, fr) => (l === 'ar' ? ar : (l === 'fr' ? fr : en));

    const fd = new FormData(form);
    fd.append('action', 'contact');

    try {
      const resp = await fetch(SHEET_WEBAPP_URL, { method: 'POST', body: fd });
      const j = await resp.json().catch(() => null);
      const accepted = !!(j && j.result === 'success' && (j.mailed || j.stored));

      /* THE STORED PATH PLUGS IN HERE, and only here.
         handleContact_ also writes a row to the Submissions sheet when the Apps
         Script project's Script Property SUBMISSIONS_SHEET_ID points at that
         sheet; the response then carries stored:true. The success line below is
         worded so it stays true either way, so nothing else in the page has to
         change when that property is set. */
      if (j && j.stored) { /* a row was recorded as well as the email */ }

      if (accepted) {
        form.reset();
        if (successEl) { successEl.style.display = 'flex'; successEl.style.borderColor = ''; successEl.style.background = ''; successEl.style.color = ''; }
        if (msgEl) msgEl.textContent = say(
          "Your message is on its way to Dr. Yousry's inbox.",
          'رسالتك في طريقها إلى بريد د. رامي.',
          'Votre message est parti dans la boîte du Dr Yousry.');
        setTimeout(() => { if (successEl) successEl.style.display = 'none'; }, 8000);
      } else {
        showFormMsg(say(
          'We could not send it just now. Try WhatsApp or LinkedIn instead.',
          'لم نتمكن من الإرسال الآن. جرّب واتساب أو لينكدإن.',
          'Envoi impossible pour le moment. Essayez WhatsApp ou LinkedIn.'), true);
      }
    } catch {
      showFormMsg(say(
        'We could not send it just now. Try WhatsApp or LinkedIn instead.',
        'لم نتمكن من الإرسال الآن. جرّب واتساب أو لينكدإن.',
        'Envoi impossible pour le moment. Essayez WhatsApp ou LinkedIn.'), true);
    } finally {
      if (btn) btn.disabled = false;
      if (btnText) btnText.style.display = 'inline';
      if (btnLoader) btnLoader.style.display = 'none';
    }
  });
}

function showFormMsg(msg, isError = false) {
  const el = document.getElementById('form-success');
  const msgEl = document.getElementById('form-success-msg');
  if (!el) return;
  el.style.display = 'flex';
  if (isError) { el.style.borderColor = 'rgba(255,107,53,0.4)'; el.style.background = 'rgba(255,107,53,0.08)'; el.style.color = '#ff9966'; }
  if (msgEl) msgEl.textContent = msg;
  setTimeout(() => { el.style.display = 'none'; el.style.borderColor = ''; el.style.background = ''; el.style.color = ''; }, 7000);
}

// ===== AI CHAT (Gemini through an Apps Script backend) =====
// The Gemini API key is NOT stored in this file. It lives in the Apps Script
// project's Script Properties, and this page only talks to that endpoint.
// Paste the deployed chat web-app URL here (see SETUP-GUIDE-AR.md, step 9).
// Until it is set, the chat panel shows as "coming soon" and stays disabled.
const AI_CHAT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyrQEsq3d7pfe8WbzSBoeXjX4BJOP7HFdrX66fAXNBYangjjGwfDEf5pL3V4fNuyEdD/exec';

/* The questions the assistant's opening message offers. One array, one line per
   question: change the words here and nothing else moves. A tap sends the
   question into the chat as the visitor's own message, in the language they are
   reading, so the assistant answers it the same way it answers anything typed. */
const CHAT_SUGGESTIONS = [
  { en: 'What does Dr. Ramy do?',          ar: 'ماذا يفعل د. رامي؟',           fr: 'Que fait le Dr Ramy ?' },
  { en: 'Consulting for companies',        ar: 'الاستشارات للشركات',           fr: 'Conseil aux entreprises' },
  { en: 'Training programmes',             ar: 'البرامج التدريبية',             fr: 'Programmes de formation' },
  { en: 'Qualifications and achievements', ar: 'المؤهلات والإنجازات',           fr: 'Qualifications et réalisations' }
];

function initAIChat() {
  const btn = document.getElementById('ai-chat-btn');
  const modal = document.getElementById('ai-chat-modal');
  const closeBtn = document.getElementById('chat-close');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.querySelector('.chat-send');
  const chatMessages = document.querySelector('.chat-messages');

  if (!modal) return;

  /* the opening message's four questions, built from CHAT_SUGGESTIONS above.
     data-en / data-ar / data-fr let the site's own localiser rewrite them when
     the visitor switches language, and the tap sends whatever is on the button
     at that moment. */
  const suggestBox = document.getElementById('ai-suggest');
  const suggestWrap = document.getElementById('ai-suggest-msg');
  if (suggestBox) {
    const code = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    CHAT_SUGGESTIONS.forEach(q => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chat-suggest-btn';
      b.setAttribute('data-en', q.en);
      b.setAttribute('data-ar', q.ar);
      b.setAttribute('data-fr', q.fr);
      b.textContent = q[code] || q.en;
      b.addEventListener('click', () => sendMessage(b.textContent.trim()));
      suggestBox.appendChild(b);
    });
  }

  const openChat = () => { modal.classList.add('active'); modal.style.display = 'flex'; };
  const closeChat = () => { modal.style.display = 'none'; };
  if (btn) btn.addEventListener('click', openChat);
  closeBtn?.addEventListener('click', closeChat);
  document.addEventListener('click', e => {
    if (e.target && e.target.closest && e.target.closest('.mascot-stage')) return;
    if (!btn || !btn.contains(e.target)) { if (!modal.contains(e.target)) closeChat(); }
  });
  /* ---- voice input ------------------------------------------------------
     Shown only where the browser has speech recognition. The transcript is
     written into the input box, never straight into the conversation, so the
     visitor reads and corrects it before sending. Nothing is recorded or kept
     here: the browser's own recogniser does the work and the result is text. */
  (function voiceInput() {
    var mic = document.getElementById('chat-mic');
    if (!mic || !chatInput) return;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;                       /* no support: the button never appears */
    var rec = null, listening = false, base = '';

    function strings() {
      var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
      var tab = (typeof translations !== 'undefined' && translations[l]) ? translations[l] : null;
      return {
        say: (tab && tab.chat_mic) || 'Speak your message',
        stop: (tab && tab.chat_mic_stop) || 'Stop listening',
        denied: (tab && tab.chat_mic_denied) || 'The microphone is blocked. Type your message instead.',
        locale: l === 'ar' ? 'ar-EG' : (l === 'fr' ? 'fr-FR' : 'en-US')
      };
    }

    function paint(on) {
      listening = on;
      mic.classList.toggle('listening', on);
      mic.setAttribute('aria-label', on ? strings().stop : strings().say);
      mic.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    mic.hidden = false;
    mic.setAttribute('aria-label', strings().say);

    mic.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (listening) { try { rec.stop(); } catch (e) {} return; }
      var st = strings();
      try { rec = new SR(); } catch (e) { mic.hidden = true; return; }
      rec.lang = st.locale;
      rec.interimResults = true;            /* words appear as they are spoken */
      rec.continuous = false;
      rec.maxAlternatives = 1;
      base = chatInput.value && chatInput.value.trim() ? chatInput.value.replace(/\s*$/, ' ') : '';
      rec.onresult = function (e) {
        var txt = '';
        for (var i = e.resultIndex; i < e.results.length; i++) txt += e.results[i][0].transcript;
        chatInput.value = (base + txt).replace(/\s+/g, ' ');
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
      };
      rec.onerror = function (e) {
        paint(false);
        /* a blocked or unavailable microphone is worth saying out loud, once */
        if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) {
          chatInput.placeholder = strings().denied;
        }
      };
      rec.onend = function () { paint(false); };
      try { rec.start(); paint(true); } catch (e) { paint(false); }
    });

    /* switching language mid-listen would leave the recogniser on the old one */
    Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
      b.addEventListener('click', function () {
        if (listening && rec) { try { rec.stop(); } catch (e) {} }
      });
    });
  })();

  /* Pip, or any other control, opens and closes the panel through these */
  /* One id per browser session, so the assistant can cap how many messages a
     single visitor gets without storing anything that identifies them. */
  function chatSessionId_() {
    try {
      var k = 'drr_chat_session';
      var v = sessionStorage.getItem(k);
      if (!v) {
        v = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        sessionStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return '';
    }
  }

  /* ---- the hero network ------------------------------------------------
     Drawn inside the hero only. Mounted once, re-mounted when the theme or the
     width changes, paused while the hero is off screen, and frozen to a still
     frame when the visitor asks for reduced motion. */
  (function heroNetwork() {
    var canvas = document.getElementById('hero-net');
    if (!canvas || !window.DRRNet) return;
    var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var mounted = null;
    var timer = 0;

    function theme() {
      return document.body.classList.contains('light-mode') ? 'light' : 'dark';
    }
    function mount() {
      if (!canvas.getBoundingClientRect().width) return;
      window.DRRNet.pause();
      mounted = window.DRRNet.mount(canvas, { theme: theme(), seed: 20261211 });
      if (reduce && reduce.matches) {
        window.DRRNet.still(0);
      } else {
        window.DRRNet.play();
      }
    }
    function remount() {
      clearTimeout(timer);
      timer = setTimeout(mount, 120);
    }

    mount();
    window.addEventListener('resize', remount);
    if (reduce && reduce.addEventListener) reduce.addEventListener('change', mount);
    if (window.MutationObserver) {
      new MutationObserver(remount).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (reduce && reduce.matches) return;
          if (e.isIntersecting) window.DRRNet.play(); else window.DRRNet.pause();
          /* the walking mascot is fixed to the viewport, so on a phone it lands
             on the hero's social row while the hero is on screen. Mark the
             state and let the stylesheet keep him out of the way. */
          document.body.classList.toggle('hero-in-view', e.isIntersecting);
        });
      }, { threshold: 0 }).observe(document.querySelector('.hero'));
    }
  })();

  window.openAIChat = openChat;

  /* the hero invitation opens the same chat as the floating entry points */
  var heroAsk = document.getElementById('hero-ask');
  if (heroAsk) {
    heroAsk.addEventListener('click', function (e) {
      e.preventDefault();
      /* the document-level outside-click handler would close it again in the
         same gesture, so the press stops here */
      e.stopPropagation();
      openChat();
    });
  }
  window.closeAIChat = closeChat;

  const chatReady = AI_CHAT_WEBAPP_URL && AI_CHAT_WEBAPP_URL.startsWith('https://script.google.com/');

  if (chatInput) chatInput.disabled = !chatReady;
  if (chatSendBtn) chatSendBtn.disabled = !chatReady;

  const comingSoonMsg = document.getElementById('ai-coming');
  if (comingSoonMsg) comingSoonMsg.parentElement.style.display = chatReady ? 'none' : '';

  async function sendMessage(prefilled) {
    /* called with a string when a suggested question is tapped, and with a
       click event (or nothing) from the send button and the Enter key */
    const text = (typeof prefilled === 'string' ? prefilled : chatInput.value).trim();
    if (!text) return;

    /* the questions are an invitation, not part of the conversation: once
       something is sent they leave the thread */
    if (suggestWrap) suggestWrap.style.display = 'none';

    appendMessage(text, 'user');
    chatInput.value = '';
    const loadingId = appendMessage('...', 'bot', true);

    if (!chatReady) {
      updateMessage(loadingId, currentLang === 'ar'
        ? 'المساعد الذكي قيد التجهيز حالياً. يمكنك التواصل مع د. رامي من خلال نموذج الاتصال أو واتساب.'
        : 'The AI assistant is being set up. You can reach Dr. Yousry through the contact form or WhatsApp.');
      return;
    }

    try {
      // The backend holds the Gemini key and the assistant's instructions.
      const response = await fetch(AI_CHAT_WEBAPP_URL, {
        method: 'POST',
        // text/plain keeps this a "simple" CORS request to Apps Script.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'chat', message: text, lang: currentLang, session: chatSessionId_() })
      });

      const data = await response.json();

      if (!data || data.result !== 'success' || !data.reply) {
        console.error('AI chat error:', data && data.error);
        updateMessage(loadingId, 'عذراً، حدث خطأ في النظام. يرجى المحاولة لاحقاً.');
        return;
      }

      updateMessage(loadingId, data.reply);
    } catch (error) {
      console.error('Fetch Error:', error);
      updateMessage(loadingId, 'عذراً، هناك مشكلة في الاتصال بالإنترنت.');
    }
  }

  function appendMessage(text, sender, isLoading = false) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${sender}`;
    const id = 'msg-' + Date.now();
    msgDiv.innerHTML = `<div class="msg-bubble ${isLoading ? 'loading' : ''}" id="${id}">${escapeHtml(text)}</div>`;
    
    const quickActions = suggestWrap;
    if (quickActions) {
      chatMessages.insertBefore(msgDiv, quickActions);
    } else {
      chatMessages.appendChild(msgDiv);
    }
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
  }

  function updateMessage(id, newText) {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = escapeHtml(newText).replace(/\n/g, '<br>');
      el.classList.remove('loading');
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  chatSendBtn?.addEventListener('click', sendMessage);
  chatInput?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
}

function initSubPage() {
  const lang = sessionStorage.getItem('drr_lang') || localStorage.getItem('drr_lang') || 'en';
  currentLang = lang;

  initParticles();
  initTopBar();
  initTheme(); // تفعيل وضع الألوان للصفحات الفرعية

  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-lang') === lang);
    b.addEventListener('click', () => {
      const l = b.getAttribute('data-lang');
      currentLang = l;
      localStorage.setItem('drr_lang', l);
      sessionStorage.setItem('drr_lang', l);
      applySubPageLanguage(l);
      document.querySelectorAll('.lang-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  initScrollAnimations();
  applySubPageLanguage(lang);
  updateGoBackBtn();
}

function updateGoBackBtn() {
  const backBtn = document.querySelector('.back-btn');
  const closeBtn = document.querySelector('.close-btn');
  if (backBtn) {
    backBtn.addEventListener('click', e => {
      e.preventDefault();
      if (document.referrer && document.referrer.includes(location.hostname)) {
        history.back();
      } else {
        location.href = 'index.html';
      }
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener('click', e => { e.preventDefault(); location.href = 'index.html'; });
  }
}

function applySubPageLanguage(lang) {
  if (typeof translations === 'undefined') return;
  const t = translations[lang];
  if (!t) return;

  const isRTL = lang === 'ar';
  document.body.classList.toggle('rtl-mode', isRTL);
  document.body.classList.toggle('ltr-mode', !isRTL);
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');

  const tbYT = document.getElementById('tb-your-time'); if (tbYT) tbYT.textContent = t.top_your_time;
  const tbS = document.getElementById('tb-session'); if (tbS) tbS.textContent = t.top_session;
  const tbA = document.getElementById('tb-available'); if (tbA) tbA.textContent = t.available;

  ['about','expertise','experience','certifications','conferences','portfolio','contact'].forEach(k => {
    const el = document.getElementById(`nav-${k}`);
    if (el && t[`nav_${k}`]) el.textContent = t[`nav_${k}`];
  });

  const backBtn = document.querySelector('.back-btn span');
  if (backBtn && t.go_back) backBtn.textContent = t.go_back;
  const closeBtnEl = document.querySelector('.close-btn span');
  if (closeBtnEl && t.close_page) closeBtnEl.textContent = t.close_page;

  setSubEl('ai-tooltip', t.ai_tooltip); setSubEl('ai-title', t.ai_title);
  setSubEl('ai-status', t.ai_status); setSubEl('ai-welcome', t.ai_welcome);
  setSubEl('ai-coming', t.ai_coming);
  setPlaceholder('chat-input', t.chat_ph);
  setSubEl('wa-tooltip', t.wa_tooltip);

  const waMsg = encodeURIComponent(t.wa_msg || '');
  document.querySelectorAll('a[href*="wa.me"]').forEach(l => { l.href = `https://wa.me/14489958107?text=${waMsg}`; });

  if (typeof applyPageLang === 'function') applyPageLang(lang, t);
}

function setSubEl(id, text) {
  const el = document.getElementById(id);
  if (el && text !== undefined) el.textContent = text;
}


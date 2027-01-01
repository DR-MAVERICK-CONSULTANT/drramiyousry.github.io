/* ================================================================
   COUNTRY NAMES — one map for the whole site.
   The news cards print the country a story came from; the news page,
   the rooms and the hub all read this one object, so a story reads the
   same wherever it appears. The flag itself is the fl-<iso> class that
   images/flags.css ships.
   ================================================================ */
window.DRR_COUNTRY_NAMES = {
    EG: { en: 'Egypt', ar: 'مصر' }, SA: { en: 'Saudi Arabia', ar: 'السعودية' },
    AE: { en: 'United Arab Emirates', short: 'UAE', ar: 'الإمارات' }, QA: { en: 'Qatar', ar: 'قطر' },
    KW: { en: 'Kuwait', ar: 'الكويت' }, BH: { en: 'Bahrain', ar: 'البحرين' },
    OM: { en: 'Oman', ar: 'عُمان' }, MA: { en: 'Morocco', ar: 'المغرب' },
    DZ: { en: 'Algeria', ar: 'الجزائر' }, TN: { en: 'Tunisia', ar: 'تونس' },
    LY: { en: 'Libya', ar: 'ليبيا' }, SD: { en: 'Sudan', ar: 'السودان' },
    JO: { en: 'Jordan', ar: 'الأردن' }, LB: { en: 'Lebanon', ar: 'لبنان' },
    IQ: { en: 'Iraq', ar: 'العراق' }, SY: { en: 'Syria', ar: 'سوريا' },
    YE: { en: 'Yemen', ar: 'اليمن' }, PS: { en: 'Palestine', ar: 'فلسطين' },
    RU: { en: 'Russia', ar: 'روسيا' }, CN: { en: 'China', ar: 'الصين' },
    HK: { en: 'Hong Kong', ar: 'هونغ كونغ' }, TW: { en: 'Taiwan', ar: 'تايوان' },
    US: { en: 'United States', short: 'US', ar: 'الولايات المتحدة' }, GB: { en: 'United Kingdom', short: 'UK', ar: 'المملكة المتحدة' },
    DE: { en: 'Germany', ar: 'ألمانيا' }, FR: { en: 'France', ar: 'فرنسا' },
    IN: { en: 'India', ar: 'الهند' }, JP: { en: 'Japan', ar: 'اليابان' },
    KR: { en: 'South Korea', ar: 'كوريا الجنوبية' }, SG: { en: 'Singapore', ar: 'سنغافورة' },
    IL: { en: 'Israel', ar: 'إسرائيل' }, TR: { en: 'Turkey', ar: 'تركيا' },
    IR: { en: 'Iran', ar: 'إيران' }, UA: { en: 'Ukraine', ar: 'أوكرانيا' },
    CA: { en: 'Canada', ar: 'كندا' }, AU: { en: 'Australia', ar: 'أستراليا' },
    NL: { en: 'Netherlands', short: 'NL', ar: 'هولندا' }, SE: { en: 'Sweden', ar: 'السويد' },
    CH: { en: 'Switzerland', ar: 'سويسرا' }, PL: { en: 'Poland', ar: 'بولندا' },
    CZ: { en: 'Czechia', ar: 'التشيك' }, ES: { en: 'Spain', ar: 'إسبانيا' },
    IT: { en: 'Italy', ar: 'إيطاليا' }, BR: { en: 'Brazil', ar: 'البرازيل' },
    MX: { en: 'Mexico', ar: 'المكسيك' }, PK: { en: 'Pakistan', ar: 'باكستان' },
    NG: { en: 'Nigeria', ar: 'نيجيريا' }, KE: { en: 'Kenya', ar: 'كينيا' },
    ZA: { en: 'South Africa', ar: 'جنوب أفريقيا' }, MY: { en: 'Malaysia', ar: 'ماليزيا' },
    ID: { en: 'Indonesia', ar: 'إندونيسيا' }, TH: { en: 'Thailand', ar: 'تايلاند' },
    VN: { en: 'Vietnam', ar: 'فيتنام' }, PH: { en: 'Philippines', ar: 'الفلبين' },
    NZ: { en: 'New Zealand', ar: 'نيوزيلندا' }, GR: { en: 'Greece', ar: 'اليونان' },
    PT: { en: 'Portugal', ar: 'البرتغال' }, IE: { en: 'Ireland', ar: 'أيرلندا' },
    AT: { en: 'Austria', ar: 'النمسا' }, BE: { en: 'Belgium', ar: 'بلجيكا' },
    DK: { en: 'Denmark', ar: 'الدنمارك' }, NO: { en: 'Norway', ar: 'النرويج' },
    FI: { en: 'Finland', ar: 'فنلندا' }, HU: { en: 'Hungary', ar: 'المجر' },
    RO: { en: 'Romania', ar: 'رومانيا' }, BG: { en: 'Bulgaria', ar: 'بلغاريا' }
  };


/* ================================================================
   DR. RAMY YOUSRY — MAIN SCRIPT v2
   EN default | AR | FR support
   Top Bar: Timezone + Session Timer
   ================================================================ */

const SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbyrQEsq3d7pfe8WbzSBoeXjX4BJOP7HFdrX66fAXNBYangjjGwfDEf5pL3V4fNuyEdD/exec';

let currentLang = resolveLang();
/* the session timer starts at zero on every page load and counts this visit
   only: nothing is stored, nothing is restored, and it reads HH:MM:SS */
let clockInterval = null;

/* ===== THE DATE BESIDE THE CLOCK =====
   The strip has always said what time it is where the visitor is. It now says
   which day it is there too: the weekday and the date, in the visitor's own
   timezone and in the page's own language, with Western digits in all three,
   the same rule the clock already follows. The span is made here rather than
   written into ten pages, so every page that shows the clock gets the date
   from this one file. */
(function () {
  if (document.getElementById('top-date-style')) return;
  var st = document.createElement('style');
  st.id = 'top-date-style';
  st.textContent =
    '.top-date{color:var(--text-secondary);font-size:.72rem;letter-spacing:.02em;' +
    'white-space:nowrap;flex:0 0 auto;font-variant-numeric:tabular-nums}' +
    '.top-date::before{content:"";display:inline-block;width:1px;height:11px;' +
    'background:currentColor;opacity:.3;margin-inline-end:7px;vertical-align:-1px}' +
    'body.light-mode .top-date{color:#475569}' +
    '@media (max-width:430px){.top-date{font-size:.66rem}' +
    '.top-date::before{margin-inline-end:4px}}';
  document.head.appendChild(st);
})();

function ensureTopDate() {
  var el = document.getElementById('top-date');
  if (el) return el;
  var clock = document.getElementById('top-clock');
  if (!clock) return null;
  el = document.createElement('span');
  el.id = 'top-date';
  el.className = 'top-date';
  clock.parentNode.insertBefore(el, clock.nextSibling);
  return el;
}

/* assistant.js owns the assistant's markup on the pages that do not carry it,
   and it is loaded after this file. Without this the panel was created after
   initAIChat() had already returned («no modal»), so it sat with the «under
   development» line and a disabled box on the dashboard (Dec 2026). */
document.addEventListener('drr:assistant-ready', () => { initAIChat(); });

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
  fetchCountry(); // استدعاء اسم البلد
}

/* The bar used to name the visitor's country from an IP lookup, next to a clock
   that always reads the visitor's own time. The two disagreed: a visitor in
   Cairo was told "United States" because the lookup answered with the network's
   country, not his. The label is gone rather than wrong, and the page stops
   calling a third party for it. */
function fetchCountry() {
  var countryEl = document.getElementById('top-country');
  if (countryEl) countryEl.textContent = '';
  try { localStorage.removeItem('drr_country'); } catch (e) {}
}

function updateClock() {
  const now = new Date();
  const clockEl = document.getElementById('top-clock');
  const tzEl = document.getElementById('top-timezone');
  if (!clockEl) return;

  /* the visitor's own time, in the visitor's own timezone as the browser
     reports it: never a fixed Cairo zone, never a stored offset. Twelve hours
     with the day period the language itself uses ("م" in Arabic, "PM" in
     English and French), and Western digits in all three languages. */
  const l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
  const locale = l === 'ar' ? 'ar-EG-u-nu-latn' : (l === 'fr' ? 'fr-FR-u-nu-latn' : 'en-GB-u-nu-latn');
  let timeStr;
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    timeStr = new Intl.DateTimeFormat(locale, {
      hour: 'numeric', minute: '2-digit', second: '2-digit',
      hour12: true, timeZone: tz
    }).format(now);
  } catch (e) {
    /* an old browser without Intl: same shape, English day period */
    const p2 = n => (n < 10 ? '0' : '') + n;
    const h12 = now.getHours() % 12 || 12;
    timeStr = h12 + ':' + p2(now.getMinutes()) + ':' + p2(now.getSeconds()) + (now.getHours() < 12 ? ' AM' : ' PM');
  }
  clockEl.textContent = timeStr;

  /* the weekday and the date, in the same timezone and the same language as
     the clock above, Western digits in all three */
  var dateEl = ensureTopDate();
  if (dateEl) {
    var dateStr = '';
    try {
      var dateTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      dateStr = new Intl.DateTimeFormat(locale, {
        weekday: 'short', day: 'numeric', month: 'short', timeZone: dateTz
      }).format(now);
    } catch (e2) {
      var wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getDay()];
      var mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()];
      dateStr = wd + ' ' + now.getDate() + ' ' + mo;
    }
    if (dateEl.textContent !== dateStr) dateEl.textContent = dateStr;
  }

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

// ===== THEME SELECTOR (Light/Dark/Auto) =====
function initTheme() {
  const themeSelector = document.getElementById('theme-selector');
  // تعديل الإعداد الافتراضي ليكون الوضع الليلي (dark) للزوار الجدد
  /* nothing stored means the visitor has not chosen yet: the page follows the
     system. Once the toggle is used, that choice is stored and wins. */
  const savedTheme = localStorage.getItem('drr_theme') || 'auto';
  
  if (themeSelector) themeSelector.value = savedTheme;

  function applyTheme(theme) {
    /* the <head> script has already painted the right theme; this keeps the
       body class (which the older rules read) in step with it, so both agree
       and no page can be half light and half dark */
    var light;
    if (theme === 'light') light = true;
    else if (theme === 'dark') light = false;
    else light = window.matchMedia('(prefers-color-scheme: light)').matches;
    document.body.classList.toggle('light-mode', light);
    document.documentElement.classList.toggle('theme-light', light);
    document.documentElement.setAttribute('data-theme', light ? 'light' : 'dark');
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
    if ((localStorage.getItem('drr_theme') || 'auto') === 'auto') {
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
        const nl = document.getElementById('nav-links');
        if (nl) {
          nl.classList.remove('open');
          if (typeof window.__closeMobileNav === 'function') window.__closeMobileNav();
        }
      }
    });
  });
}

function initMobileNav() {
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  if (!toggle || !links) return;
  /* The open menu is a full-screen fixed panel. On the inner pages the navbar
     carries backdrop-filter once the page is scrolled, and a filtered ancestor
     becomes the containing block for a fixed child: the panel then sized itself
     to the navbar's 68px strip and its links ran off the top of the screen. So
     the open menu is moved to the body while it is open, and put back after. */
  const home = links.parentNode;
  let anchor = null;
  function openMenu() {
    if (home && links.parentNode !== document.body) {
      anchor = links.nextSibling;
      document.body.appendChild(links);
    }
  }
  function closeMenu() {
    if (home && links.parentNode === document.body) home.insertBefore(links, anchor || null);
    anchor = null;
  }
  toggle.addEventListener('click', () => {
    links.classList.toggle('open');
    const spans = toggle.querySelectorAll('span');
    const open = links.classList.contains('open');
    if (open) openMenu(); else closeMenu();
    spans[0].style.transform = open ? 'rotate(45deg) translate(5px,6px)' : '';
    spans[1].style.opacity = open ? '0' : '';
    spans[2].style.transform = open ? 'rotate(-45deg) translate(5px,-6px)' : '';
  });
  window.__closeMobileNav = function () { links.classList.remove('open'); closeMenu(); };
  /* a link that navigates or jumps closes the menu, so it goes home again */
  links.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('a')) {
      links.classList.remove('open');
      closeMenu();
    }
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

/* the visitor's language is decided before the first paint where the page can
   manage it: the head script sets lang and dir, so an Arabic visitor never
   sees the page laid out left to right (Dec 2026) */
function resolveLang() {
  try {
    var stored = localStorage.getItem('drr_lang') || sessionStorage.getItem('drr_lang');
    if (stored) return stored.toLowerCase().slice(0, 2);
    var nav = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    if (nav.indexOf('ar') === 0) return 'ar';
    if (nav.indexOf('fr') === 0) return 'fr';
  } catch (e) {}
  return 'en';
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
    'tb-your-time': 'top_your_time', 'tb-available': 'available',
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

  /* the assistant panel's own lines, and anything else the page wrote in three
     languages inline */
  localizeDataAttrs(lang);

  document.querySelectorAll('.card-explore').forEach(el => { el.textContent = t.explore || 'Explore →'; });

  const tags = document.querySelectorAll('.floating-tag > span:last-child');
  const tagTexts = lang === 'ar'
    ? ['أمن سيبراني', 'ذكاء اصطناعي', 'مدرب دولي']
    : lang === 'fr'
    ? ['Cybersécurité', 'Gouvernance IA', 'Formateur Int\'l']
    : ['Cybersecurity', 'AI Governance', 'Int\'l Trainer'];
  tags.forEach((tag, i) => { if (tagTexts[i]) tag.textContent = tagTexts[i]; });

  const waMsg = encodeURIComponent(t.wa_msg || '');
  /* the generic WhatsApp buttons carry a prefilled message. The three numbers in
     the contact block and the footer are a different thing: each one opens its
     own chat, so this loop used to point all three at the US number and send an
     Egyptian visitor to America. Anything marked with its own number is left
     exactly as the page wrote it. */
  document.querySelectorAll('a[href*="wa.me"]').forEach(link => {
    if (link.closest('.contact-chip')) return;
    if (/^WhatsApp \+/.test(link.getAttribute('title') || '')) return;
    link.href = `https://wa.me/14489958107?text=${waMsg}`;
  });

  const titles = { en: 'Dr. Ramy Yousry | International Consultant — AI & Cybersecurity', ar: 'د. رامي يسري | مستشار دولي — الذكاء الاصطناعي والأمن السيبراني', fr: 'Dr. Ramy Yousry | Consultant International — IA & Cybersécurité' };
  /* a page can name itself: news.html sets data-title-fr so the tab reads French
     there too instead of falling back to the home page's title */
  const pageTitle = document.body.getAttribute('data-title-' + lang);
  document.title = pageTitle || document.title || titles[lang] || titles.en;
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

  /* Every run is registered here, so a hidden tab, a closed page or a frozen
     frame writes the exact number instead of leaving a half-counted one. */
  const pending = [];
  function flush() { pending.slice().forEach(fn => fn()); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  window.addEventListener('pagehide', flush);

  /* The real numbers live in the HTML so crawlers, link previews and
     no-JS visitors read them. The animation is an enhancement on top:
     read the target from the served text, keep it as the resting value,
     and only animate when motion is welcome. */
  counters.forEach(c => {
    const served = parseInt((c.textContent || '').replace(/[^0-9]/g, ''), 10);
    const target = served || parseInt(c.getAttribute('data-target'), 10) || 0;
    c.setAttribute('data-target', String(target));
    c.textContent = target.toLocaleString('en-US');
  });

  /* The hero's four figures can also be served by the owner dashboard (see
     the block at the foot of this file). When that answer is still on its way
     the count waits for it and runs once, to the served number; when there is
     no served number — the route failed, answered with nothing, or the block
     never ran — this is exactly the run it always was, on the page's own
     figures. One run either way, at the same trigger, same duration. */
  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      const go = () => {
        const served = window.__drrHeroStats;
        if (served && served.values) {
          counters.forEach(c => {
            const lab = c.parentNode ? c.parentNode.querySelector('.stat-label') : null;
            const v = lab && lab.id ? served.values[lab.id] : null;
            if (typeof v === 'number' && isFinite(v) && v >= 0) {
              c.setAttribute('data-target', String(Math.round(v)));
            }
          });
        }
        counters.forEach(c => {
          const target = parseInt(c.getAttribute('data-target')) || 0;
          pending.push(animateNumber(c, target, 550));
        });
      };
      const waiting = window.__drrHeroStats;
      if (waiting && !waiting.done && waiting.whenDone && typeof waiting.whenDone.then === 'function') {
        waiting.whenDone.then(go, go);
      } else {
        go();
      }
      obs.disconnect();
    }
  }, { threshold: 0.5 });
  obs.observe(statsEl);
}

/* Counts up to the exact value in one short run, in half a second, so nobody
   ever photographs a wrong number. It is timed off the clock rather than off a
   step, so a slow frame cannot stretch it, and every way it can be cut short
   (hidden tab, page closed, frozen frame, the safety timer) ends on the exact
   target rather than on a rounded one. Returns its own finish function. */
function animateNumber(el, target, duration) {
  let raf = 0, done = false, guard = 0;
  const end = Date.now() + duration;
  function finish() {
    if (done) return;
    done = true;
    if (raf) cancelAnimationFrame(raf);
    if (guard) clearTimeout(guard);
    el.textContent = target.toLocaleString('en-US');
  }
  function frame() {
    if (done) return;
    const left = end - Date.now();
    if (left <= 0) { finish(); return; }
    el.textContent = Math.floor(target * (1 - left / duration)).toLocaleString('en-US');
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  guard = setTimeout(finish, duration + 200);
  return finish;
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

  /* a news item's "Discuss" button hands off to this form with the item as the
     subject, so the visitor only writes their own words */
  try {
    var pre = new URLSearchParams(location.search).get('subject');
    var box = document.getElementById('message');
    if (pre && box && !box.value) box.value = pre + '\n\n';
  } catch (e) {}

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

    /* the panel answers straight away, then keeps the answer on screen until the
       visitor closes it: a success line that vanishes after eight seconds is
       indistinguishable from nothing having happened */
    setFormState('sending', say('Sending…', 'جارٍ الإرسال…', 'Envoi…'));

    const fd = new FormData(form);
    fd.append('action', 'contact');
    /* the row must say which kind of message it is: the form carries a hidden
       type=consult, so nothing here can overwrite it with a follow */
    if (!fd.get('type')) fd.append('type', 'consult');
    /* the language the visitor is actually reading the page in, and the code
       they picked beside the number, both recorded with the request */
    fd.set('lang', l);
    if (codeSel && codeSel.value) fd.set('phone_code', codeSel.value);

    /* the visitor's message is now the thing that creates a conversation: the
       community Worker opens the thread, records the first message and mails
       Dr. Ramy. Same address, same form, one path instead of two. */
    const interestSel = document.getElementById('interest');
    const interestText = interestSel && interestSel.selectedIndex >= 0
      ? String(interestSel.options[interestSel.selectedIndex].text || '').trim() : '';
    const phoneValue = String(fd.get('phone') || '').trim();
    const messageValue = String(fd.get('message') || '').trim();
    /* when the form was opened from a news item's "Discuss", the headline is the
       thread's subject: that is what makes a comment on a news item tell itself
       apart from a private message written to him directly */
    const fromNews = (function () {
      try { return String(new URLSearchParams(location.search).get('subject') || '').trim(); } catch (e) { return ''; }
    })();
    /* the dashboard tells a consultation request apart from a plain private
       message by these two fields, so the service the visitor picked travels
       explicitly instead of hiding inside the subject (Dec 2026) */
    const pickedService = (interestSel && interestSel.value) ? String(interestText || '').trim() : '';
    const altProof = String((form.dataset && form.dataset.pcAltProof) || '');
    const contactPayload = {
      name: String(fd.get('name') || '').trim(),
      email: String(fd.get('email') || '').trim(),
      subject: fromNews || pickedService,
      service: pickedService,
      kind: 'consultation',
      body: phoneValue ? messageValue + '\n\nPhone: ' + phoneValue : messageValue,
      alt_proof: altProof,
      hp: String(fd.get('website') || '')
    };
    /* The sheet keeps filling exactly as it did before: same endpoint, same
       fields, so the same columns in his submissions sheet. It runs beside the
       thread and never decides the outcome: a sheet failure must not cost the
       visitor their message, and a thread failure must not be reported as
       success. */
    const sheetPost = fetch(SHEET_WEBAPP_URL, { method: 'POST', body: fd })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .catch(function () { return null; });

    try {
      var csrf = '';
      try { var cm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/); if (cm && cm[1]) csrf = decodeURIComponent(cm[1]); } catch (e) {}
      const resp = await fetch('/api/contact', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json', 'accept': 'application/json', 'x-csrf': csrf },
        body: JSON.stringify(contactPayload)
      });
      const j = await resp.json().catch(() => null);
      /* the thread is what the visitor is promised here; the sheet post above is
         their copy for Dr. Ramy's records and is not part of this decision */
      const accepted = !!(resp.ok && j && j.ok);
      /* the daily cap answers 429 with a reason: say it plainly and never show
         the success line (rate limits, Dec 2026) */
      if (resp.status === 429) {
        const code = (j && j.error) || '';
        setFormState('error', say(
          code === 'contact_daily_cap'
            ? 'The contact form has reached today\'s limit. Try again after midnight UTC.'
            : 'Too many messages from this device. Try again in a little while.',
          code === 'contact_daily_cap'
            ? 'وصلنا حد الرسايل النهاردة، جرّب بعد منتصف الليل.'
            : 'رسايل كتير من نفس الجهاز، جرّب بعد شوية.',
          code === 'contact_daily_cap'
            ? 'La limite quotidienne du formulaire est atteinte. Réessayez après minuit UTC.'
            : 'Trop de messages depuis cet appareil. Réessayez dans un moment.'));
        if (btn) btn.disabled = false;
        if (btnText) btnText.style.display = 'inline';
        return;
      }

      if (resp.status === 403 && j && j.error === 'alt_email_unverified') {
        setFormState('error', say(
          'Please verify the alternate email with the 6-digit code first.',
          'لازم تأكد البريد البديل بكود التحقق الأول.',
          'Veuillez vérifier l’autre e-mail avec le code à 6 chiffres.'));
        if (window.PCPrefill && window.PCPrefill.openAltModal) window.PCPrefill.openAltModal(form);
        return;
      }
      if (accepted) {
        form.reset();
        if (window.PCPrefill && window.PCPrefill.reapply) window.PCPrefill.reapply(form);
        setFormState('ok', (j && j.same_account_email === false)
          ? say(
            'Request sent using your verified alternate email and linked to your signed-in account.',
            'تم إرسال الطلب عبر بريدك البديل المؤكَّد، ومربوطاً بحسابك المسجّل.',
            'Demande envoyée avec votre e-mail vérifié et liée à votre compte.')
          : say(
            (j && j.same_account_email === true)
              ? "Your request is confirmed under your signed-in account email and sent to Dr. Yousry's inbox."
              : "Your message is on its way to Dr. Yousry's inbox.",
            (j && j.same_account_email === true)
              ? 'تم تأكيد الطلب على نفس بريدك المسجّل وأُرسل إلى بريد د. رامي.'
              : 'رسالتك في طريقها إلى بريد د. رامي.',
            (j && j.same_account_email === true)
              ? 'Votre demande est confirmée sur l’e-mail de votre compte.'
              : 'Votre message est parti dans la boîte du Dr Yousry.'));
      } else {
        setFormState('error', say(
          'We could not send it just now. Try WhatsApp or LinkedIn instead.',
          'لم نتمكن من الإرسال الآن. جرّب واتساب أو لينكدإن.',
          'Envoi impossible pour le moment. Essayez WhatsApp ou LinkedIn.'));
      }
    } catch {
      setFormState('error', say(
        'We could not send it just now. Try WhatsApp or LinkedIn instead.',
        'لم نتمكن من الإرسال الآن. جرّب واتساب أو لينكدإن.',
        'Envoi impossible pour le moment. Essayez WhatsApp ou LinkedIn.'));
    } finally {
      if (btn) btn.disabled = false;
      if (btnText) btnText.style.display = 'inline';
      if (btnLoader) btnLoader.style.display = 'none';
    }
  });
}

/* One place paints the panel's own answer. It stays on screen until the visitor
   closes it, in the language they are reading, and it is a live region so a
   screen reader hears it too. */
function setFormState(kind, message) {
  const el = document.getElementById('form-success');
  if (!el) return;
  const msgEl = document.getElementById('form-success-msg');
  const mark = el.querySelector('.fs-mark');
  el.classList.remove('is-ok', 'is-error', 'is-sending');
  el.classList.add(kind === 'ok' ? 'is-ok' : kind === 'error' ? 'is-error' : 'is-sending');
  el.classList.add('is-shown');
  el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  if (msgEl) msgEl.textContent = message;
  if (mark) mark.textContent = kind === 'ok' ? '✅' : kind === 'error' ? '⚠️' : '⏳';
  const close = document.getElementById('form-success-close');
  if (close && !close.getAttribute('data-wired')) {
    close.setAttribute('data-wired', '1');
    close.addEventListener('click', function () { el.classList.remove('is-shown'); });
  }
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

/* the chat's own words in the visitor's language: the page's translator works on
   ids and data-en attributes, and these lines are written into a bubble at run
   time, so they are chosen here */
function chatSay(en, ar, fr) {
  const l = chatLang();
  return l === 'ar' ? ar : (l === 'fr' ? fr : en);
}

/* The panel is built before the page's translator has set <html lang>, so it
   reads the language the visitor actually chose, not the attribute's default. */
function chatLang() {
  const l = (currentLang || document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
  return (l === 'ar' || l === 'fr') ? l : 'en';
}

/* Every element that carries its own translations in data-en / data-ar /
   data-fr is rewritten here, so a page only needs the markup and no per-page
   script. An element with no value for the chosen language keeps what it has. */
function localizeDataAttrs(lang) {
  window.DRRLocalize = localizeDataAttrs;
  const l = (lang || 'en').toLowerCase().slice(0, 2);
  document.querySelectorAll('[data-en]').forEach(el => {
    const tag = el.tagName;
    const v = el.getAttribute('data-' + l);
    /* a field carries its translation as the placeholder, not as text */
    if (tag === 'INPUT' || tag === 'TEXTAREA') { if (v !== null) el.placeholder = v; return; }
    if (tag === 'SELECT') return;
    /* Translate the element's own text, never its children: the unread badge
       and the counters live inside a heading that also carries the translation
       attributes, and wiping textContent deleted them on every language switch
       (account.html:228, inbox.html:94, notifications.html:94 — Dec 2026). */
    if (v !== null) {
      var lead = el.firstChild;
      /* a label that is nothing but an icon element gets its text written
         straight in; inserting it beside the icon drew the label twice on every
         language switch (portfolio icons, Dec 2026) */
      var onlyIcon = el.childElementCount === 1 && el.firstElementChild && el.firstElementChild.classList && el.firstElementChild.classList.contains('ic');
      if (lead && lead.nodeType === 3) {
        lead.nodeValue = v + (/[ \u00a0]$/.test(lead.nodeValue) ? ' ' : '');
      } else if (onlyIcon) {
        el.textContent = v;
      } else if (el.firstElementChild) {
        el.insertBefore(document.createTextNode(v), el.firstChild);
      } else {
        el.textContent = v;
      }
    }
  });
}

function initAIChat() {
  const btn = document.getElementById('ai-chat-btn');
  const modal = document.getElementById('ai-chat-modal');
  const closeBtn = document.getElementById('chat-close');
  const chatInput = document.getElementById('chat-input');
  const chatSendBtn = document.querySelector('.chat-send');
  const chatMessages = document.querySelector('.chat-messages');

  if (!modal) return;

  /* This runs twice on most pages: once at DOMContentLoaded, and again when
     assistant.js says its markup is ready. The second run used to append the
     four opening questions a second time (eight chips) and to bind every
     handler on the panel a second time, so one tap could act twice. The panel
     is set up once; a later call is a no-op. */
  if (modal.getAttribute('data-ai-ready') === '1') return;
  modal.setAttribute('data-ai-ready', '1');

  /* the opening message's four questions, built from CHAT_SUGGESTIONS above.
     data-en / data-ar / data-fr let the site's own localiser rewrite them when
     the visitor switches language, and the tap sends whatever is on the button
     at that moment. */
  const suggestBox = document.getElementById('ai-suggest');
  const suggestWrap = document.getElementById('ai-suggest-msg');
  if (suggestBox) {
    const code = chatLang();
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
    var rec = null, listening = false, base = '', got = false, told = false;
    var chain = [], attempt = 0, restPlaceholder = chatInput.placeholder;

    function strings() {
      var l = chatLang();
      var tab = (typeof translations !== 'undefined' && translations[l]) ? translations[l] : null;
      return {
        say: (tab && tab.chat_mic) || 'Speak your message',
        stop: (tab && tab.chat_mic_stop) || 'Stop listening',
        denied: (tab && tab.chat_mic_denied) || 'The microphone is blocked. Type your message instead.',
        nospeech: (tab && tab.chat_mic_nospeech) || "I didn't catch anything. Try again.",
        unavailable: (tab && tab.chat_mic_unavailable) || 'The microphone is not available here.',
        locale: l === 'ar' ? 'ar-EG' : (l === 'fr' ? 'fr-FR' : 'en-US')
      };
    }

    function paint(on) {
      listening = on;
      mic.classList.toggle('listening', on);
      mic.setAttribute('aria-label', on ? strings().stop : strings().say);
      mic.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    /* the languages to try, in order: the page's own first, then the plain
       language, then the browser's own choice. A phone that refuses ar-EG
       still gets a working microphone instead of a message. */
    function locales() {
      var l = chatLang();
      if (l === 'ar') return ['ar-EG', 'ar', ''];
      if (l === 'fr') return ['fr-FR', 'fr', ''];
      return ['en-US', 'en', ''];
    }

    /* one short line in the page's language, said once per attempt, never a
       code: he reads "المايك مش متاح", not "service-not-allowed" */
    function tell(msg) {
      if (told) return;
      told = true;
      chatInput.placeholder = msg;
    }

    function listen() {
      var st = strings();
      var myAttempt = attempt;
      try { rec = new SR(); } catch (e) { mic.hidden = true; return; }
      if (chain[attempt]) { try { rec.lang = chain[attempt]; } catch (e) {} }
      rec.interimResults = true;            /* words appear as they are spoken */
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = function (e) {
        got = true;
        var txt = '';
        for (var i = e.resultIndex; i < e.results.length; i++) txt += e.results[i][0].transcript;
        chatInput.value = (base + txt).replace(/\s+/g, ' ');
        chatInput.dispatchEvent(new Event('input', { bubbles: true }));
      };
      rec.onerror = function (e) {
        var code = (e && e.error) || '';
        /* this phone refused this language: move down the chain before saying
           anything at all */
        if (code === 'language-not-supported' && myAttempt === attempt && attempt < chain.length - 1) {
          attempt++;
          try { rec.abort(); } catch (err) {}
          listen();
          return;
        }
        paint(false);
        if (code === 'not-allowed' || code === 'service-not-allowed') tell(st.denied);
        else if (code === 'no-speech') tell(st.nospeech);
        else tell(st.unavailable);
      };
      rec.onend = function () {
        paint(false);
        if (myAttempt !== attempt) return;   /* a newer attempt is running */
        if (!got) tell(st.nospeech);         /* started, ended, nothing came back */
      };
      try {
        rec.start();
        paint(true);
      } catch (e) {
        paint(false);
        if (myAttempt === attempt && attempt < chain.length - 1) {
          attempt++;
          listen();
          return;
        }
        tell(st.unavailable);
      }
    }

    mic.hidden = false;
    mic.setAttribute('aria-label', strings().say);

    mic.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (listening) { try { rec.stop(); } catch (e) {} return; }
      chain = locales();
      attempt = 0;
      got = false;
      told = false;
      /* put the real placeholder back, and follow a language change: if what
         is showing is one of our own messages, restore; otherwise remember
         what the page set */
      var st0 = strings();
      if (chatInput.placeholder === st0.denied || chatInput.placeholder === st0.nospeech ||
          chatInput.placeholder === st0.unavailable) {
        chatInput.placeholder = restPlaceholder;
      } else {
        restPlaceholder = chatInput.placeholder;
      }
      base = chatInput.value && chatInput.value.trim() ? chatInput.value.replace(/\s*$/, ' ') : '';
      listen();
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
  /* Record the exchange in the site's own backend, not in the chat backend.
     Same-origin, so the server attaches the visitor's session when there is
     one; the Apps Script side never learns who is talking to it. Nothing
     here can break the chat: every failure is swallowed. */
  function logChatTurn_(status, question, reply) {
    try {
      var csrf = '';
      try { var cm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/); if (cm && cm[1]) csrf = decodeURIComponent(cm[1]); } catch (e) {}
      fetch('/api/chat/log', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf': csrf },
        keepalive: true,
        body: JSON.stringify({
          conversation_id: chatSessionId_(),
          page: location.pathname + location.search,
          question: String(question || '').slice(0, 1000),
          reply: String(reply || '').slice(0, 4000),
          status: status
        })
      }).catch(function () {});
    } catch (e) {}
  }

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

  function chatVisitorId_() {
    try {
      var k = 'drr_chat_visitor';
      var v = localStorage.getItem(k);
      if (!v) {
        v = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(k, v);
      }
      return v;
    } catch (e) {
      return chatSessionId_();
    }
  }

  /* ---- the hero network ------------------------------------------------
     Drawn inside the hero only. Mounted once, re-mounted when the theme or the
     width changes, paused while the hero is off screen, and frozen to a still
     frame when the visitor asks for reduced motion. */
  (function heroNetwork() {
    var canvas = document.getElementById('hero-net');
    if (!canvas || !window.DRRNet) return;
    var reduce = null; /* the hero network always runs: no motion gate */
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
  const chatImgBtn = document.getElementById('chat-img-btn');
  const chatImgFile = document.getElementById('chat-img-file');
  const chatImgPreview = document.getElementById('chat-img-preview');
  const chatImgThumb = document.getElementById('chat-img-thumb');
  const chatImgName = document.getElementById('chat-img-name');
  const chatImgClear = document.getElementById('chat-img-clear');
  let pendingImage = null;

  if (chatInput) chatInput.disabled = !chatReady;
  if (chatSendBtn) chatSendBtn.disabled = !chatReady;
  if (chatImgBtn) {
    chatImgBtn.disabled = !chatReady;
    var lblImg = chatSay('Attach an image', 'إرفاق صورة', 'Joindre une image');
    chatImgBtn.setAttribute('aria-label', lblImg);
    chatImgBtn.title = lblImg;
  }

  function clearPendingImage() {
    pendingImage = null;
    if (chatImgFile) chatImgFile.value = '';
    if (chatImgThumb) chatImgThumb.src = '';
    if (chatImgName) chatImgName.textContent = '';
    if (chatImgPreview) chatImgPreview.hidden = true;
    if (chatImgBtn) chatImgBtn.classList.remove('has-img');
  }

  function compressChatImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\/(png|jpeg|jpg|webp)$/i.test(file.type || '')) {
        reject(new Error('unsupported_type'));
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        reject(new Error('file_too_large'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read_failed')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('decode_failed')); };
        img.onload = function () {
          try {
            var maxDim = 1024;
            var w = img.naturalWidth || img.width || 1;
            var h = img.naturalHeight || img.height || 1;
            var scale = Math.min(1, maxDim / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * scale));
            var ch = Math.max(1, Math.round(h * scale));
            var canvas = document.createElement('canvas');
            canvas.width = cw;
            canvas.height = ch;
            var ctx = canvas.getContext('2d');
            if (!ctx) { reject(new Error('no_canvas')); return; }
            ctx.drawImage(img, 0, 0, cw, ch);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            var comma = dataUrl.indexOf(',');
            var b64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
            if (!b64 || b64.length > 2500000) {
              dataUrl = canvas.toDataURL('image/jpeg', 0.65);
              comma = dataUrl.indexOf(',');
              b64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
            }
            if (!b64 || b64.length > 2500000) {
              reject(new Error('too_large'));
              return;
            }
            resolve({ mimeType: 'image/jpeg', data: b64, dataUrl: dataUrl, name: file.name || 'image.jpg' });
          } catch (err) { reject(err); }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  chatImgBtn?.addEventListener('click', function () {
    if (!chatReady || !chatImgFile) return;
    chatImgFile.click();
  });
  chatImgClear?.addEventListener('click', clearPendingImage);
  chatImgFile?.addEventListener('change', async function () {
    const file = chatImgFile.files && chatImgFile.files[0];
    if (!file) return;
    try {
      const processed = await compressChatImage(file);
      pendingImage = processed;
      if (chatImgThumb) chatImgThumb.src = processed.dataUrl;
      if (chatImgName) chatImgName.textContent = processed.name;
      if (chatImgPreview) chatImgPreview.hidden = false;
      if (chatImgBtn) chatImgBtn.classList.add('has-img');
    } catch (err) {
      clearPendingImage();
      appendMessage(chatSay(
        'Please attach a valid PNG, JPEG, or WebP image (under 10 MB).',
        'يرجى اختيار صورة صالحة بصيغة PNG أو JPEG أو WebP (أقل من 10 ميجابايت).',
        'Veuillez joindre une image PNG, JPEG ou WebP valide (moins de 10 Mo).'
      ), 'bot');
    }
  });

  const comingSoonMsg = document.getElementById('ai-coming');
  if (comingSoonMsg) comingSoonMsg.parentElement.style.display = chatReady ? 'none' : '';


  /* the last few turns of this visit, kept in the page only: sent back with the
     next message so a follow-up knows what was just said, and gone on reload */
  const chatHistory = [];
  const CHAT_HISTORY_MAX = 6;

  function msgLang(text) {
    if (/[\u0600-\u06FF]/.test(String(text || ''))) return 'ar';
    return chatLang();
  }

  function tryLocalChatReply_(text) {
    const raw = String(text || '').trim();
    if (!raw || /https?:\/\//i.test(raw)) return null;
    const low = raw.toLowerCase();
    const l = msgLang(raw);
    const sayL = function (en, ar, fr) { return l === 'ar' ? ar : (l === 'fr' ? fr : en); };

    /* 1. Direct contact / WhatsApp / Email / LinkedIn / message request
       (explicitly excludes PhD dissertation "رسالة الدكتوراه" or cybersecurity terms like "email phishing") */
    const blockedTopic = /(دكتوراه|ماجستير|phd|thesis|dissertation|phishing|تصيد|أخبار|اخبار|مقال|كتاب|books?|articles?)/i.test(low);
    const explicitChannel = /(whatsapp|واتساب|واتس|linkedin|لينكد)/i.test(low);
    const wantsReach = /(contact|reach|talk to|speak to|message|call|email|téléphone|contacter|joindre|تواصل|اتصال|اتصل|اتواصل|أتواصل|اكلم|أكلم|راسل|رقم\s*(?:تواصل|تليفون|موبايل|هاتف|واتس)|ابعت\s*(?:رسالة|لينك|رابط|رقم)|ارسل\s*رسالة|بريد\s*(?:إلكتروني|الكتروني|التواصل|رسمي)|إيميل|ايميل)/i.test(low);
    const wantsContact = explicitChannel || (wantsReach && !blockedTopic);
    const isExternalSearch = /(amazon|goodreads|springer|elsevier|youtube)/i.test(low);
    if (wantsContact && !isExternalSearch) {
      return {
        reply: sayL(
          'You can reach Dr. Ramy Yousry directly via WhatsApp (Egypt +201143150888, US +14489958107, UK +447358890600), official email cyber.security.consultant2030@gmail.com, LinkedIn, or the site Contact form below:',
          'يمكنك التواصل مع د. رامي يسري مباشرة عبر واتساب (مصر 201143150888+، أمريكا 14489958107+، بريطانيا 447358890600+)، أو البريد الرسمي cyber.security.consultant2030@gmail.com، أو لينكدإن، أو نموذج التواصل مباشرة من الأزرار بالأسفل:',
          'Vous pouvez joindre le Dr Ramy Yousry via WhatsApp (Égypte +201143150888, USA +14489958107, UK +447358890600), par e-mail (cyber.security.consultant2030@gmail.com), LinkedIn ou le formulaire ci-dessous :'
        ),
        sources: [
          { url: 'https://wa.me/201143150888', label: sayL('🇪🇬 WhatsApp Egypt', '🇪🇬 واتساب مصر', '🇪🇬 WhatsApp Égypte') },
          { url: 'https://wa.me/14489958107', label: sayL('🇺🇸 WhatsApp US', '🇺🇸 واتساب أمريكا', '🇺🇸 WhatsApp USA') },
          { url: 'https://wa.me/447358890600', label: sayL('🇬🇧 WhatsApp UK', '🇬🇧 واتساب بريطانيا', '🇬🇧 WhatsApp UK') },
          { url: 'mailto:cyber.security.consultant2030@gmail.com', label: sayL('✉️ Official Email', '✉️ البريد الرسمي', '✉️ E-mail officiel') },
          { url: 'https://www.linkedin.com/in/ramy-yousry', label: 'LinkedIn' },
          { url: '#contact', label: sayL('📝 Open Contact Form', '📝 فتح نموذج التواصل', '📝 Ouvrir le formulaire') }
        ]
      };
    }

    /* 2. Direct 14+ destination locator (when visitor asks where/link/page/section) */
    const wantsNav = /(فين|أين|اين|رابط|لينك|صفحة|صفحتك|قسم|مكان|وديني|وصلني|أشوف|اشوف|where|link|page|section|go to|open|show me|find|où|lien|adresse)/i.test(low);
    if (wantsNav && !isExternalSearch) {
      for (let i = 0; i < AI_LOCAL_DESTINATIONS.length; i++) {
        const dest = AI_LOCAL_DESTINATIONS[i];
        if (dest.re.test(low)) {
          const tab = AI_CHAT_SOURCE_LABELS[dest.url] || {};
          const label = tab[l] || tab.en || dest.url;
          return {
            reply: sayL(
              'You can go straight to ' + label + ' using the link below:',
              'يمكنك الانتقال مباشرة إلى ' + label + ' من الرابط التالي:',
              'Vous pouvez accéder directement à ' + label + ' via le lien ci-dessous :'
            ),
            sources: [{ url: dest.url, label: label }]
          };
        }
      }
    }
    return null;
  }

  async function sendMessage(prefilled) {
    /* called with a string when a suggested question is tapped, and with a
       click event (or nothing) from the send button and the Enter key */
    const rawText = (typeof prefilled === 'string' ? prefilled : (chatInput ? chatInput.value : '')).trim();
    const attached = (typeof prefilled === 'string') ? null : pendingImage;
    if (!rawText && !attached) return;
    const text = rawText || chatSay('Analyze this image', 'حلل هذه الصورة', 'Analysez cette image');

    /* the questions are an invitation, not part of the conversation: once
       something is sent they leave the thread */
    if (suggestWrap) suggestWrap.style.display = 'none';

    appendMessage(text, 'user', false, attached ? attached.dataUrl : null);
    if (typeof prefilled !== 'string') {
      if (chatInput) chatInput.value = '';
      clearPendingImage();
    }

    if (!attached) {
      const localRes = tryLocalChatReply_(text);
      if (localRes) {
        const localId = appendMessage('...', 'bot', true);
        updateMessage(localId, localRes.reply, localRes.sources);
        logChatTurn_('local_answer', text, localRes.reply);
        chatHistory.push({ role: 'user', text: text.slice(0, 500) });
        chatHistory.push({ role: 'bot', text: String(localRes.reply).slice(0, 500) });
        while (chatHistory.length > CHAT_HISTORY_MAX * 2) chatHistory.shift();
        return;
      }
    }

    const loadingId = appendMessage('...', 'bot', true);

    if (!chatReady) {
      updateMessage(loadingId, chatSay(
        'The AI assistant is being set up. You can reach Dr. Yousry through the contact form or WhatsApp.',
        'المساعد الذكي قيد التجهيز حاليًا. يمكنك التواصل مع د. رامي من خلال نموذج التواصل أو واتساب.',
        'L\'assistant IA est en cours de préparation. Vous pouvez joindre le Dr Yousry par le formulaire de contact ou WhatsApp.'));
      setChatBusy(false);
      return;
    }

    setChatBusy(true);
    try {
      const reqPayload = {
        action: 'chat',
        message: text,
        lang: currentLang,
        session: chatSessionId_(),
        visitor: chatVisitorId_(),
        history: chatHistory.slice(-CHAT_HISTORY_MAX)
      };
      if (attached && attached.data) {
        reqPayload.image = { mimeType: attached.mimeType || 'image/jpeg', data: attached.data };
      }
      // The backend holds the Gemini key and the assistant's instructions.
      const response = await fetch(AI_CHAT_WEBAPP_URL, {
        method: 'POST',
        // text/plain keeps this a "simple" CORS request to Apps Script.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(reqPayload)
      });

      const data = await response.json();

      if (!data || data.result !== 'success' || !data.reply) {
        console.error('AI chat error:', data && data.error);
        logChatTurn_('refused', text, (data && (data.error || data.reply)) || '');
        updateMessage(loadingId, chatSay(
          'Something went wrong on our side. Please try again in a moment.',
          'حدث خطأ من جانبنا. يرجى المحاولة بعد قليل.',
          'Une erreur est survenue de notre côté. Merci de réessayer dans un instant.'));
        return;
      }

      updateMessage(loadingId, data.reply, data.sources);
      logChatTurn_('ok', text, data.reply);
      chatHistory.push({ role: 'user', text: text.slice(0, 500) });
      chatHistory.push({ role: 'bot', text: String(data.reply).slice(0, 500) });
      while (chatHistory.length > CHAT_HISTORY_MAX * 2) chatHistory.shift();
    } catch (error) {
      console.error('Fetch Error:', error);
      logChatTurn_('error', text, '');
      updateMessage(loadingId, chatSay(
        'There is a problem with the connection. Check your internet and try again.',
        'هناك مشكلة في الاتصال بالإنترنت. تحقّق من الاتصال وحاول مرة أخرى.',
        'Problème de connexion. Vérifiez votre réseau et réessayez.'));
    } finally {
      setChatBusy(false);
    }
  }

  /* one place that turns the send control's busy state on and off, so it can
     never be left spinning after an answer, an error or a refused request */
  function setChatBusy(on) {
    const b = document.querySelector('.chat-send');
    if (b) {
      b.classList.toggle('is-busy', !!on);
      b.disabled = !!on;
      b.setAttribute('aria-busy', on ? 'true' : 'false');
    }
    const imgB = document.getElementById('chat-img-btn');
    if (imgB && chatReady) imgB.disabled = !!on;
    const inp = document.getElementById('chat-input');
    if (inp && !inp.dataset.locked) inp.disabled = !!on;
  }

  function appendMessage(text, sender, isLoading = false, imageDataUrl = null) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${sender}`;
    const id = 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    /* While an answer is in flight the bubble carries the three bouncing dots
       that style.css has always defined, so the visitor sees it working rather
       than a frozen panel. They stay until the answer or the error replaces
       them, which is the same element either way. */
    if (isLoading) {
      msgDiv.innerHTML = '<div class="msg-bubble loading" id="' + id + '" role="status" aria-live="polite">'
        + '<span class="typing-dots" aria-hidden="true"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></span>'
        + '<span class="sr-only">' + (currentLang === 'ar' ? 'جارٍ الكتابة' : 'Working') + '</span></div>';
    } else {
      const bubble = document.createElement('div');
      bubble.className = 'msg-bubble';
      bubble.id = id;
      bubble.textContent = text;
      if (imageDataUrl && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(imageDataUrl)) {
        const im = document.createElement('img');
        im.className = 'msg-attached-thumb';
        im.src = imageDataUrl;
        im.alt = '';
        bubble.appendChild(im);
      }
      msgDiv.appendChild(bubble);
    }
    
    const quickActions = suggestWrap;
    if (quickActions) {
      chatMessages.insertBefore(msgDiv, quickActions);
    } else {
      chatMessages.appendChild(msgDiv);
    }
    
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
  }

  function updateMessage(id, newText, sources) {
    const el = document.getElementById(id);
    if (el) {
      const links = chatSourceLinks(sources);
      const text = links.length ? stripTrailingUrl(newText, links[0].url) : newText;
      el.innerHTML = escapeHtml(text).replace(/\n/g, '<br>');
      el.classList.remove('loading');
      links.forEach(function (l) { el.appendChild(chatSourceAnchor(l)); });
    }
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  /* All official site pages & portfolio sections + validated external HTTPS news URLs */
  const AI_CHAT_SOURCES = [
    'https://ramyyousry.com/home.html',
    'https://ramyyousry.com/news.html',
    'https://ramyyousry.com/topnews.html',
    'https://ramyyousry.com/books.html',
    'https://ramyyousry.com/articles.html',
    'https://ramyyousry.com/certifications.html',
    'https://ramyyousry.com/conferences.html',
    'https://ramyyousry.com/experience.html',
    'https://ramyyousry.com/expertise.html',
    'https://ramyyousry.com/portfolio.html',
    'https://ramyyousry.com/portfolio.html#comp-ai',
    'https://ramyyousry.com/portfolio.html#comp-agents',
    'https://ramyyousry.com/portfolio.html#comp-cyber',
    'https://ramyyousry.com/portfolio.html#comp-forensics',
    'https://ramyyousry.com/portfolio.html#comp-infra',
    'https://ramyyousry.com/portfolio.html#comp-training',
    'https://ramyyousry.com/portfolio.html#materials',
    'https://ramyyousry.com/portfolio.html#lectures',
    'https://ramyyousry.com/portfolio.html#research',
    'https://ramyyousry.com/portfolio.html#career',
    'https://ramyyousry.com/portfolio.html#credentials',
    'https://ramyyousry.com/gallery.html',
    'https://ramyyousry.com/community.html',
    'https://ramyyousry.com/account.html',
    'https://ramyyousry.com/privacy.html',
    'https://wa.me/201143150888',
    'https://wa.me/14489958107',
    'https://wa.me/447358890600',
    'https://www.linkedin.com/in/ramy-yousry',
    'mailto:cyber.security.consultant2030@gmail.com',
    '#contact'
  ];
  const AI_CHAT_SOURCE_LABELS = {
    'https://ramyyousry.com/home.html': { ar: 'الصفحة الرئيسية', en: 'the home page', fr: 'la page d\u2019accueil' },
    'https://ramyyousry.com/news.html': { ar: 'صفحة الأخبار (Top News)', en: 'Top News page', fr: 'la page Top News' },
    'https://ramyyousry.com/topnews.html': { ar: 'أبرز الأخبار', en: 'Top News Highlights', fr: 'À la une (Top News)' },
    'https://ramyyousry.com/books.html': { ar: 'صفحة الكتب', en: 'the Books page', fr: 'la page des livres' },
    'https://ramyyousry.com/articles.html': { ar: 'صفحة المقالات', en: 'the Articles page', fr: 'la page des articles' },
    'https://ramyyousry.com/certifications.html': { ar: 'صفحة الشهادات', en: 'the Certifications page', fr: 'la page des certifications' },
    'https://ramyyousry.com/conferences.html': { ar: 'صفحة المؤتمرات', en: 'the Conferences page', fr: 'la page des conférences' },
    'https://ramyyousry.com/experience.html': { ar: 'صفحة المسيرة المهنية', en: 'the Career page', fr: 'la page du parcours' },
    'https://ramyyousry.com/expertise.html': { ar: 'صفحة الخبرات', en: 'the Expertise page', fr: 'la page des expertises' },
    'https://ramyyousry.com/portfolio.html': { ar: 'صفحة الأعمال', en: 'the Portfolio page', fr: 'la page du portfolio' },
    'https://ramyyousry.com/portfolio.html#comp-ai': { ar: 'حوكمة الذكاء الاصطناعي والتحول الرقمي', en: 'AI Governance & Digital Transformation', fr: 'Gouvernance IA et transformation' },
    'https://ramyyousry.com/portfolio.html#comp-agents': { ar: 'هندسة الأوامر ووكلاء الذكاء الاصطناعي', en: 'Prompt Engineering & AI Agents', fr: 'Ingénierie de prompts et agents IA' },
    'https://ramyyousry.com/portfolio.html#comp-cyber': { ar: 'الأمن السيبراني والتهديدات الرقمية', en: 'Cybersecurity & Digital Threats', fr: 'Cybersécurité et menaces' },
    'https://ramyyousry.com/portfolio.html#comp-forensics': { ar: 'الأدلة الجنائية الرقمية', en: 'Digital Forensics', fr: 'Criminalistique numérique' },
    'https://ramyyousry.com/portfolio.html#comp-infra': { ar: 'حماية البنية التحتية الحرجة', en: 'Critical Infrastructure Protection', fr: 'Infrastructures critiques' },
    'https://ramyyousry.com/portfolio.html#comp-training': { ar: 'التدريب وبناء المناهج', en: 'Training & Curriculum Development', fr: 'Formation et programmes' },
    'https://ramyyousry.com/portfolio.html#materials': { ar: 'المواد العلمية', en: 'Scientific Materials', fr: 'Supports scientifiques' },
    'https://ramyyousry.com/portfolio.html#lectures': { ar: 'المحاضرات المسجلة', en: 'Recorded Lectures', fr: 'Conférences enregistrées' },
    'https://ramyyousry.com/portfolio.html#research': { ar: 'الأبحاث والمسابقات', en: 'Research & Competitions', fr: 'Recherche et compétitions' },
    'https://ramyyousry.com/portfolio.html#career': { ar: 'المسار الأكاديمي والوظيفي', en: 'Career & Academic Qualifications', fr: 'Parcours académique' },
    'https://ramyyousry.com/portfolio.html#credentials': { ar: 'الشهادات والجوائز', en: 'Certificates & Awards', fr: 'Certificats et distinctions' },
    'https://ramyyousry.com/gallery.html': { ar: 'صفحة الصور والمعرض', en: 'the Gallery page', fr: 'la page de la galerie' },
    'https://ramyyousry.com/community.html': { ar: 'الكوميونيتي والغرف التفاعلية', en: 'Community & Discussion Rooms', fr: 'Communauté et salles' },
    'https://ramyyousry.com/account.html': { ar: 'صفحتي وحساب العضو', en: 'My Page / Account', fr: 'Ma page / Compte' },
    'https://ramyyousry.com/privacy.html': { ar: 'صفحة الخصوصية', en: 'the Privacy page', fr: 'la page de confidentialité' }
  };
  const AI_LOCAL_DESTINATIONS = [
    { url: 'https://ramyyousry.com/portfolio.html#comp-agents', re: /(prompt engineering|ai agents|هندسة الأوامر|هندسة الاوامر|وكلاء الذكاء)/i },
    { url: 'https://ramyyousry.com/portfolio.html#comp-ai', re: /(ai governance|digital transformation|حوكمة الذكاء|حوكمة|التحول الرقمي)/i },
    { url: 'https://ramyyousry.com/portfolio.html#comp-forensics', re: /(forensic|الأدلة الجنائية|الادلة الجنائية|تحقيق سيبراني)/i },
    { url: 'https://ramyyousry.com/portfolio.html#comp-infra', re: /(critical infrastructure|البنية التحتية|بنية تحتية)/i },
    { url: 'https://ramyyousry.com/portfolio.html#comp-cyber', re: /(cybersecurity|cyber threats|الأمن السيبراني|الامن السيبراني|السيبراني)/i },
    { url: 'https://ramyyousry.com/portfolio.html#comp-training', re: /(curriculum|دورات تدريبية|برامج التدريب|تدريب|training)/i },
    { url: 'https://ramyyousry.com/portfolio.html#lectures', re: /(recorded lectures|lectures|المحاضرات المسجلة|المحاضرات|محاضرة)/i },
    { url: 'https://ramyyousry.com/portfolio.html#materials', re: /(scientific materials|المواد العلمية|مواد علمية|مناهج)/i },
    { url: 'https://ramyyousry.com/portfolio.html#research', re: /(research|competitions|الأبحاث|الابحاث|بحث علمي|مسابقات)/i },
    { url: 'https://ramyyousry.com/topnews.html', re: /(top news highlights|أبرز الأخبار|ابرز الاخبار|توب نيوز|topnews)/i },
    { url: 'https://ramyyousry.com/news.html', re: /(top news|الأخبار|الاخبار|news|actualités)/i },
    { url: 'https://ramyyousry.com/community.html', re: /(community|rooms|الكوميونيتي|المجتمع|الغرف|غرف النقاش|communauté)/i },
    { url: 'https://ramyyousry.com/account.html', re: /(my page|account|login|sign in|صفحتي|حسابي|تسجيل الدخول|mon compte)/i },
    { url: 'https://ramyyousry.com/books.html', re: /(books|book|الكتب|المؤلفات|كتاب|livres)/i },
    { url: 'https://ramyyousry.com/articles.html', re: /(articles|article|المقالات|مقال)/i },
    { url: 'https://ramyyousry.com/certifications.html', re: /(certifications|certificat|الشهادات|شهادات|اعتمادات)/i },
    { url: 'https://ramyyousry.com/conferences.html', re: /(conferences|conference|المؤتمرات|مؤتمر|conférences)/i },
    { url: 'https://ramyyousry.com/experience.html', re: /(career|experience|المسيرة|السيرة|parcours)/i },
    { url: 'https://ramyyousry.com/expertise.html', re: /(expertise|الخبرات|التخصصات|expertises)/i },
    { url: 'https://ramyyousry.com/portfolio.html', re: /(portfolio|الأعمال|الاعمال|البورتفوليو|بورتفوليو)/i },
    { url: 'https://ramyyousry.com/gallery.html', re: /(gallery|photos|المعرض|الصور|الجاليري|galerie)/i },
    { url: 'https://ramyyousry.com/privacy.html', re: /(privacy|الخصوصية|confidentialité)/i },
    { url: 'https://ramyyousry.com/home.html', re: /(home page|homepage|الرئيسية|accueil)/i }
  ];

  function isSafeExternalSourceUrl(rawUrl) {
    try {
      var u = new URL(String(rawUrl || '').trim());
      if (u.protocol !== 'https:') return false;
      var h = (u.hostname || '').toLowerCase();
      if (!h || h === 'localhost' || /^127\.|^10\.|^192\.168\.|^0\./.test(h)) return false;
      return true;
    } catch (e) { return false; }
  }

  /* Accepts exact allowlisted destinations + safe external https:// news URLs returned by backend */
  function chatSourceLinks(sources) {
    if (!Array.isArray(sources)) return [];
    const out = [];
    const seen = new Set();
    sources.forEach(function (s) {
      if (!s || typeof s.url !== 'string') return;
      const url = s.url.trim();
      if (!url || seen.has(url)) return;
      const allowed = AI_CHAT_SOURCES.indexOf(url) !== -1 || isSafeExternalSourceUrl(url);
      if (!allowed) return;
      seen.add(url);
      const tab = AI_CHAT_SOURCE_LABELS[url];
      const lbl = (typeof s.label === 'string' && s.label.trim())
        ? s.label.trim().slice(0, 80)
        : (tab ? (tab[chatLang()] || tab.en || url) : url);
      out.push({ url: url, label: lbl });
    });
    return out;
  }

  /* the reply already prints the address for pages that cannot draw a link;
     when a real link is drawn, the duplicate is dropped from the words */
  function stripTrailingUrl(text, url) {
    const t = String(text == null ? '' : text).replace(/\s+$/, '');
    if (!url || t.slice(-url.length) !== url) return String(text == null ? '' : text);
    const head = t.slice(0, t.length - url.length).replace(/[\s:،؛,\-–—]+$/, '');
    return head || String(text);
  }

  function chatSourceAnchor(link) {
    if (link.url === '#contact') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'msg-source-link';
      btn.setAttribute('data-contact-open', '');
      btn.textContent = link.label;
      return btn;
    }
    const a = document.createElement('a');
    a.className = 'msg-source-link';
    a.href = link.url;
    if (/^https:/i.test(link.url)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    a.textContent = link.label;
    return a;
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

/* ---------- back and close: one rule for every page ----------
   Back and the close X both return to the page the visitor actually came
   from, using the browser's own history. When there is no earlier page on
   this site (a direct link, a new tab), they go home. Nothing is special-
   cased per page, so stepping back always walks the visitor's own trail and
   ends at home instead of bouncing between two pages. */
function drrCameFrom() {
  try {
    const ref = document.referrer || '';
    if (!ref) return '';
    const u = new URL(ref);
    if (u.origin !== location.origin) return '';
    const here = location.pathname.replace(/\/+$/, '') + location.search;
    const there = u.pathname.replace(/\/+$/, '') + u.search;
    if (there === here) return '';        /* a reload is not a step back */
    return u.href;
  } catch (e) { return ''; }
}

function drrGoBack(e) {
  if (e) { e.preventDefault(); e.stopPropagation(); }
  /* history first: it is the step the visitor actually took, whether the
     referrer survived the hop or not (some pages send none at all) */
  if (history.length > 1) { history.back(); return; }
  const prev = drrCameFrom();
  if (prev) { location.href = prev; return; }
  /* nothing before this page on the site: home, unless we are already there */
  const here = (location.pathname.split('/').pop() || '').toLowerCase();
  if (here === '' || here === 'home.html' || here === 'index.html') {
    window.scrollTo(0, 0);
    return;
  }
  location.href = 'home.html';
}

/* A click handler somewhere on the page can stop a click on its way up, and
   then Back and Close never hear it (his report, Dec 2026: neither button
   closed the gallery). These two answer in the capture phase, before anything
   else can swallow the tap, so they always work. */
document.addEventListener('click', function (e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var hit = t.closest('.back-btn, .close-btn');
  if (!hit) return;
  drrGoBack(e);
}, true);

function updateGoBackBtn() {
  ['.back-btn', '.close-btn'].forEach(sel => {
    document.querySelectorAll(sel).forEach(b => {
      if (b.getAttribute('data-drr-back') === '1') return;
      b.setAttribute('data-drr-back', '1');
      b.addEventListener('click', drrGoBack);
    });
  });
}

/* the control can be on a page whose own script never calls initSubPage, so
   the rule is attached once here as well; the attribute above keeps it from
   being attached twice */
document.addEventListener('DOMContentLoaded', function () {
  if (typeof updateGoBackBtn === 'function') updateGoBackBtn();
});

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
  /* each phone number keeps its own chat: the generic buttons get the
     prefilled message, the three numbers in the contact block and the footer
     are left exactly as the page wrote them */
  document.querySelectorAll('a[href*="wa.me"]').forEach(l => {
    if (l.closest('.contact-chip')) return;
    if (/^WhatsApp \+/.test(l.getAttribute('title') || '')) return;
    l.href = `https://wa.me/14489958107?text=${waMsg}`;
  });

  /* the panel's inline translations, on every page that carries the panel */
  localizeDataAttrs(lang);

  if (typeof applyPageLang === 'function') applyPageLang(lang, t);
}

function setSubEl(id, text) {
  const el = document.getElementById(id);
  if (el && text !== undefined) el.textContent = text;
}

/* ============================================================================
   PATCH 2026-12-21 — appended to the live script.js. Nothing above is edited.
   1. an empty top bar stops reserving 48px above the header
   2. "Follow the news" / the header's Follow bell open a real signup panel
   3. the contact panel closes once the message has gone, and the confirmation
      stays on screen instead of leaving with it
   Every block waits for the element it needs, because the header's own
   controls and the contact panel are built by later scripts on some pages.
   ============================================================================ */
(function () {
  'use strict';
  var doc = document;

  function lang() {
    var l = (doc.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) { var l = lang(); return l === 'ar' ? ar : (l === 'fr' ? fr : en); }
  function when(sel, cb, tries) {
    var n = tries || 60;
    (function look() {
      var el = doc.querySelector(sel);
      if (el) return cb(el);
      if (n-- <= 0) return;
      setTimeout(look, 250);
    })();
  }

  /* ------------------------------------------------------------------ 2 ---
     The Follow control. feeds.css has carried .follow-pop, .follow-card and
     the .fp-* form for weeks; no markup was ever built, so the button did
     nothing at either width. The panel is built on the first click and the
     signup goes through FollowSubmit, the transport the rest of the site
     uses. Clicks are delegated, so a Follow control that a later script adds
     to the header is wired too. */
  var FOLLOW_SEL = '#band-follow, .band-follow, #nav-follow, .nav-follow';
  var pop = null, opener = null, built = false;

  function place(btn) {
    if (!btn || !pop) return;
    if (window.matchMedia('(max-width: 768px)').matches) {
      pop.style.removeProperty('--fp-x');
      pop.style.removeProperty('--fp-y');
      return;
    }
    var r = btn.getBoundingClientRect();
    var w = Math.min(340, window.innerWidth - 28);
    var x = Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    /* keep the whole card on screen: the old clamp only reserved 120px, so a
       500px card opened below the button ran off the bottom and its Follow
       button was unreachable. Measure the card and lift it until it fits. */
    var h = pop.getBoundingClientRect().height || 0;
    var y = Math.min(r.bottom + 8, window.innerHeight - h - 12);
    y = Math.max(12, y);
    pop.style.setProperty('--fp-x', Math.round(x) + 'px');
    pop.style.setProperty('--fp-y', Math.round(y) + 'px');
  }
  function openPop(btn) {
    opener = btn;
    pop.hidden = false;
    place(btn);
    var first = pop.querySelector('#fp-name');
    if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 30);
    /* a signed-in visitor already told us their name and email */
    if (window.PCPrefill) { try { window.PCPrefill.apply(pop.querySelector('#fp-form')); } catch (e) {} }
  }
  function closePop() {
    if (!pop) return;
    pop.hidden = true;
    if (opener && opener.focus) { try { opener.focus({ preventScroll: true }); } catch (e) {} }
  }

  function build() {
    if (built) return;
    built = true;
    pop = doc.createElement('div');
    pop.className = 'follow-pop';
    pop.id = 'follow-pop';
    pop.hidden = true;
    pop.innerHTML =
      '<div class="follow-card" role="dialog" aria-labelledby="fp-title">' +
        '<button class="fp-close" id="fp-close" type="button" aria-label="' + t('Close', 'إغلاق', 'Fermer') + '">&times;</button>' +
        '<h3 class="fp-title" id="fp-title">' + t('Follow the news', 'تابع الأخبار', 'Suivre l’actualité') + '</h3>' +
        '<p class="fp-sub">' + t('One short digest, in the sectors you pick, at the time you pick.', 'ملخص قصير في القطاعات اللي تختارها، في الميعاد اللي تختاره.', 'Un résumé court, dans les secteurs choisis, à l’heure choisie.') + '</p>' +
        '<form id="fp-form" novalidate>' +
          '<label class="fp-label" for="fp-name">' + t('Name', 'الاسم', 'Nom') + '</label>' +
          '<input id="fp-name" name="name" type="text" autocomplete="name"/>' +
          '<label class="fp-label" for="fp-email">' + t('Email', 'البريد الإلكتروني', 'E-mail') + '</label>' +
          '<input id="fp-email" name="email" type="email" inputmode="email" autocomplete="email" required/>' +
          '<label class="fp-label" for="fp-phone">' + t('WhatsApp number (optional)', 'رقم واتساب (اختياري)', 'Numéro WhatsApp (facultatif)') + '</label>' +
          '<input id="fp-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel"/>' +
          '<fieldset class="fp-fieldset">' +
            '<span class="fp-label">' + t('Sectors', 'القطاعات', 'Secteurs') + '</span>' +
            '<div class="fp-chips">' +
              '<label class="fp-chip"><input type="checkbox" name="interests" value="ai" checked/><span>' + t('AI', 'الذكاء الاصطناعي', 'IA') + '</span></label>' +
              '<label class="fp-chip"><input type="checkbox" name="interests" value="cyber" checked/><span>' + t('Cyber', 'الأمن السيبراني', 'Cyber') + '</span></label>' +
              '<label class="fp-chip"><input type="checkbox" name="interests" value="tech"/><span>' + t('Technology', 'التقنية', 'Technologie') + '</span></label>' +
            '</div>' +
          '</fieldset>' +
          '<fieldset class="fp-fieldset">' +
            '<span class="fp-label">' + t('When', 'الميعاد', 'Quand') + '</span>' +
            '<div class="fp-seg">' +
              '<label><input type="radio" name="slot" value="morning" checked/><span>' + t('Morning', 'الصبح', 'Matin') + '</span></label>' +
              '<label><input type="radio" name="slot" value="night"/><span>' + t('Evening', 'بالليل', 'Soir') + '</span></label>' +
            '</div>' +
          '</fieldset>' +
          '<p class="fp-consent">' + t('You will get an email to confirm. One digest, no other mail, and you can stop any time.', 'هيوصلك إيميل تأكيد. ملخص واحد بس، ومفيش رسايل تانية، وتقدر توقف في أي وقت.', 'Vous recevrez un e-mail de confirmation. Un seul résumé, pas d’autre courrier, et vous pouvez arrêter à tout moment.') + '</p>' +
          '<button class="fp-submit" id="fp-submit" type="submit">' + t('Follow', 'تابع', 'Suivre') + '</button>' +
          '<p class="fp-status" id="fp-status" role="status" aria-live="polite"></p>' +
          '<input type="text" name="website" tabindex="-1" autocomplete="off" class="fp-hp" aria-hidden="true"/>' +
        '</form>' +
      '</div>';
    doc.body.appendChild(pop);

    var form = pop.querySelector('#fp-form');
    var status = pop.querySelector('#fp-status');
    var submitBtn = pop.querySelector('#fp-submit');

    pop.querySelector('#fp-close').addEventListener('click', closePop);
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop && !pop.hidden) closePop(); });
    doc.addEventListener('click', function (e) {
      if (!pop || pop.hidden) return;
      if (pop.contains(e.target)) return;
      if (e.target.closest && e.target.closest(FOLLOW_SEL)) return;
      closePop();
    }, true);
    window.addEventListener('resize', function () { if (pop && !pop.hidden) place(opener); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = String((pop.querySelector('#fp-name') || {}).value || '').trim();
      var email = String((pop.querySelector('#fp-email') || {}).value || '').trim();
      var phone = String((pop.querySelector('#fp-phone') || {}).value || '').trim();
      var interests = Array.prototype.map.call(pop.querySelectorAll('input[name="interests"]:checked'), function (i) { return i.value; }).join(',');
      var slotEl = pop.querySelector('input[name="slot"]:checked');
      var slot = slotEl ? slotEl.value : 'morning';
      var emailEl = pop.querySelector('#fp-email');
      var phoneEl = pop.querySelector('#fp-phone');

      status.className = 'fp-status';
      status.textContent = '';
      if (emailEl) emailEl.removeAttribute('aria-invalid');
      if (phoneEl) phoneEl.removeAttribute('aria-invalid');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) {
        if (emailEl) { emailEl.setAttribute('aria-invalid', 'true'); emailEl.focus(); }
        status.className = 'fp-status is-error';
        status.textContent = t('An email is needed: that is where the digest goes.', 'محتاج إيميل: عليه هيوصلك الملخص.', 'Un e-mail est nécessaire : c’est là que le résumé arrive.');
        return;
      }
      if (phone && phone.replace(/[^\d]/g, '').length < 7) {
        if (phoneEl) { phoneEl.setAttribute('aria-invalid', 'true'); phoneEl.focus(); }
        status.className = 'fp-status is-error';
        status.textContent = t('That number looks short. Check it, or leave it empty.', 'الرقم شكله ناقص. راجعه أو سيبه فاضي.', 'Ce numéro semble court. Vérifiez-le ou laissez vide.');
        return;
      }
      if (!interests) {
        status.className = 'fp-status is-error';
        status.textContent = t('Pick at least one sector.', 'اختار قطاع واحد على الأقل.', 'Choisissez au moins un secteur.');
        return;
      }
      if (!window.FollowSubmit || !window.FollowSubmit.submit) {
        status.className = 'fp-status is-error';
        status.textContent = t('The signup is not reachable right now. Try the contact form.', 'الاشتراك مش متاح دلوقتي. جرّب فورم التواصل.', 'L’inscription est indisponible. Essayez le formulaire de contact.');
        return;
      }
      submitBtn.disabled = true;
      status.className = 'fp-status is-sending';
      status.textContent = t('Sending…', 'جارٍ الإرسال…', 'Envoi…');
      var altProof = String((form.dataset && form.dataset.pcAltProof) || '');
      window.FollowSubmit.submit({
        name: name, email: email, phone: phone, interests: interests, slot: slot,
        channel: 'email',
        alt_proof: altProof,
        consent: t('I agree to receive the news digest by email.', 'أوافق على استلام ملخص الأخبار بالإيميل.', 'J’accepte de recevoir le résumé par e-mail.'),
        lang: lang()
      }).then(function (res) {
        form.classList.add('is-done');
        status.className = 'fp-status is-ok';
        status.textContent = (res && res.same_account_email === false)
          ? t('Alternate email verified. Check that new inbox for the Follow confirmation email.',
              'تم تأكيد البريد البديل وإرسال إيميل تأكيد الاشتراك إليه — راجع بريدك الجديد واضغط على رابط التأكيد.',
              'E-mail vérifié. Consultez cette nouvelle boîte pour confirmer votre suivi.')
          : (res && res.same_account_email === true)
            ? t('Follow confirmed on your account email. Check your inbox to confirm.',
                'تم تسجيل المتابعة على نفس بريدك المسجّل — راجع إيميلك لتأكيد الاشتراك.',
                'Suivi confirmé sur l’e-mail de votre compte. Vérifiez votre boîte.')
            : t('Done. Check your inbox to confirm.', 'تم. راجع إيميلك لتأكيد الاشتراك.', 'C’est fait. Vérifiez votre boîte pour confirmer.');
        submitBtn.textContent = t('Followed ✓', 'تم الاشتراك ✓', 'Inscrit ✓');
        setTimeout(closePop, 2600);
      }).catch(function (err) {
        submitBtn.disabled = false;
        status.className = 'fp-status is-error';
        var code = (err && err.code) || '';
        if (code === 'alt_email_unverified') {
          status.textContent = t('Please verify the alternate email with the 6-digit code first.',
            'لازم تأكد البريد البديل بكود التحقق الأول.',
            'Veuillez d’abord vérifier l’autre e-mail par code.');
          if (window.PCPrefill && window.PCPrefill.openAltModal) window.PCPrefill.openAltModal(form);
        } else if (code === 'already_following') {
          status.textContent = t('This email already follows the news. You do not need to follow again.',
            'الإيميل ده متابع الأخبار بالفعل. مش محتاج تسجّل تاني.',
            'Cet e-mail suit déjà l’actualité. Inutile de s’inscrire à nouveau.');
        } else if (code === 'follow_ip_hour' || code === 'follow_account_hour' || code === 'follow_network_ip_hour' || code === 'contact_daily_cap' || code === 'contact_daily') {
          status.textContent = t('Too many signups from here just now. Try again a little later.',
            'طلبات كتير من هنا دلوقتي. جرّب بعد شوية.',
            'Trop d’inscriptions d’ici pour le moment. Réessayez plus tard.');
        } else {
          status.textContent = t('It did not go through. Try again in a moment.', 'مش نافع دلوقتي. جرّب تاني بعد شوية.', 'L’envoi a échoué. Réessayez dans un instant.');
        }
      });
    });
  }

  doc.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest(FOLLOW_SEL);
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    if (!built) build();
    if (pop.hidden) openPop(btn); else closePop();
  }, true);

  /* ------------------------------------------------------------------ 3 ---
     The contact panel. script.js paints the answer and leaves the panel open,
     so the visitor reads a green line inside a form that still looks
     unfinished. The panel now closes on success and the same sentence is
     shown on the page, in a bar that stays until it is dismissed. */
  var toast = null, timer = null, lastOk = false;

  function showToast(msg) {
    if (!toast) {
      toast = doc.createElement('div');
      toast.className = 'drr-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.innerHTML = '<span class="drr-toast-mark" aria-hidden="true">✓</span><span class="drr-toast-text"></span>' +
        '<button class="drr-toast-x" type="button" aria-label="' + t('Close', 'إغلاق', 'Fermer') + '">&times;</button>';
      toast.querySelector('.drr-toast-x').addEventListener('click', hideToast);
      doc.body.appendChild(toast);
    }
    toast.querySelector('.drr-toast-text').textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(hideToast, 14000);
  }
  function hideToast() {
    clearTimeout(timer);
    if (toast) toast.classList.remove('is-on');
  }

  when('#form-success', function (box) {
    function react() {
      var ok = box.classList.contains('is-shown') && box.classList.contains('is-ok');
      if (!ok) { lastOk = false; return; }
      if (lastOk) return;
      lastOk = true;
      var msg = (doc.getElementById('form-success-msg') || {}).textContent || t('Your message is on its way.', 'رسالتك في الطريق.', 'Votre message est parti.');
      hideToast();
      var panel = doc.getElementById('contact-pop');
      if (window.DRRContact && typeof window.DRRContact.close === 'function') {
        window.DRRContact.close();
      } else if (panel) {
        panel.classList.remove('active', 'is-open');
        panel.setAttribute('aria-hidden', 'true');
      }
      showToast(msg);
    }
    new MutationObserver(react).observe(box, { attributes: true, attributeFilter: ['class'] });
    react();
  });

  /* ------------------------------------------------------------------ 4 ---
     An album whose cover has not been set draws a bare camera glyph in an
     empty box. The card now carries the album's own name on the brand plate
     instead, so it reads as a cover and not as a placeholder waiting for a
     picture. feeds.js builds the grid, so the observer waits for it. */
  (function albums() {
    function paint() {
      var cards = doc.querySelectorAll('.album-card');
      for (var i = 0; i < cards.length; i++) {
        var card = cards[i];
        var cover = card.querySelector('.album-cover');
        if (!cover || cover.querySelector('img') || cover.querySelector('.album-cover-title')) continue;
        var h = card.querySelector('h3');
        var title = h ? String(h.textContent || '').trim() : '';
        var badge = doc.createElement('span');
        badge.className = 'album-cover-title';
        badge.textContent = title;
        cover.appendChild(badge);
        cover.classList.add('is-empty');
      }
    }
    var grid = doc.getElementById('gallery-grid');
    if (!grid) return;
    new MutationObserver(paint).observe(grid, { childList: true, subtree: true });
    paint();
    setTimeout(paint, 1200);
  })();
})();

/* ==========================================================================
   The menu's own page (Dec 2026)
   Every page carried class="nav-highlight" on the Portfolio link in its own
   HTML, so the gold pill sat on Portfolio wherever the visitor was. The
   highlight is now set from the address of the page that is actually open:
   the link whose href matches the current file gets the class, the others
   lose it. A page with no link of its own (album, room, account, privacy)
   keeps none, which is what it had before. Nothing else about the menu
   changes — the class and the stylesheet are untouched.
   ========================================================================== */
(function () {
  'use strict';
  function markActive() {
    var here = (location.pathname.split('/').pop() || '').toLowerCase();
    if (here === '' || here === 'index.html') here = 'home.html';
    var links = document.querySelectorAll('.nav-links a');
    for (var i = 0; i < links.length; i++) {
      var href = (links[i].getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      if (href === here) links[i].classList.add('nav-highlight');
      else links[i].classList.remove('nav-highlight');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markActive);
  else markActive();
})();

/* ==========================================================================
   The hero's four numbers (Dec 2026)
   The four figures under the hero used to be typed into home.html. They are
   served now by the owner dashboard through /api/site-stats:
       { years, trainees, programs, conferences, trainees_growing }
   This block only fetches them and hands them over; it never paints a figure
   itself. The counter in initCounterAnimations owns the one count, at the same
   scroll trigger and with the same half-second run it always had, and it now
   counts to the served number when one arrives. So a visitor sees one
   continuous count, from zero to the served figure, and never a figure that
   counts twice.
   The numbers already in the HTML stay exactly where they are: they are the
   copy a crawler, a link preview or a visitor without JavaScript reads, and
   they are what the counter counts to when the route fails, answers with
   nothing, or takes longer than the short wait below. Nothing is ever
   rewritten to a zero, and a failed call changes nothing at all.
   The trainees figure carries a small up arrow beside it, so the number reads
   as one that is still growing; the route's trainees_growing decides whether
   it shows, and the line under the figure stays as it is.
   ========================================================================== */
(function () {
  'use strict';
  var hero = document.querySelector('.hero-stats');
  if (!hero) return;

  /* label id -> the field the route answers with */
  var FIELDS = [
    ['stat-years', 'years'],
    ['stat-trainees', 'trainees'],
    ['stat-programs', 'programs'],
    ['stat-conferences', 'conferences']
  ];

  function nodeFor(id) {
    var label = document.getElementById(id);
    return label ? label.parentNode.querySelector('.stat-num') : null;
  }

  var styleDone = false;
  function addStyle() {
    if (styleDone || document.getElementById('drr-stat-grow-style')) return;
    styleDone = true;
    var st = document.createElement('style');
    st.id = 'drr-stat-grow-style';
    st.textContent =
      '.hero-stats .stat-grow{display:inline-flex;align-items:center;margin-inline-start:5px;' +
      'vertical-align:3px;color:#38e1ff;opacity:.95}' +
      'body.light-mode .hero-stats .stat-grow{color:#0086ad}' +
      '.hero-stats .stat-grow[hidden]{display:none}';
    (document.head || document.documentElement).appendChild(st);
  }

  function growLabel() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return l === 'ar' ? 'الرقم في زيادة' : (l === 'fr' ? 'Chiffre en hausse' : 'Still growing');
  }

  /* the arrow sits beside the trainees figure, right after its "+" */
  function growMark(show) {
    var n = nodeFor('stat-trainees');
    if (!n) return;
    var item = n.parentNode;
    var mark = item.querySelector('.stat-grow');
    if (!mark) {
      addStyle();
      mark = document.createElement('span');
      mark.className = 'stat-grow';
      mark.setAttribute('role', 'img');
      mark.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" ' +
        'stroke="currentColor" stroke-width="2.6" stroke-linecap="round" ' +
        'stroke-linejoin="round" aria-hidden="true"><path d="M12 19V6"/><path d="M6 12l6-6 6 6"/></svg>';
      var plus = n.nextSibling;
      if (plus && plus.nextSibling) item.insertBefore(mark, plus.nextSibling);
      else item.appendChild(mark);
    }
    mark.setAttribute('aria-label', growLabel());
    mark.title = growLabel();
    mark.hidden = !show;
  }

  /* the page's own figure, used for any field the route does not send */
  function ownValue(id) {
    var n = nodeFor(id);
    if (!n) return null;
    var t = parseInt(n.getAttribute('data-target'), 10);
    if (!isFinite(t)) t = parseInt(String(n.textContent || '').replace(/[^0-9]/g, ''), 10);
    return isFinite(t) ? t : null;
  }

  /* the contract with the counter: values (a number per label id) and a
     promise that settles the moment we know — with the route's answer, or
     with nothing when the route fails or takes too long */
  var settle;
  var state = { values: null, done: false, whenDone: new Promise(function (r) { settle = r; }) };
  window.__drrHeroStats = state;

  function finish(stats) {
    if (state.done) return;
    var values = {};
    var any = false;
    FIELDS.forEach(function (f) {
      var own = ownValue(f[0]);
      var raw = stats ? Number(stats[f[1]]) : NaN;
      var v = (stats && isFinite(raw) && raw >= 0) ? Math.round(raw) : own;
      if (v === null || !isFinite(v)) return;
      values[f[0]] = v;
      if (stats && isFinite(raw) && raw >= 0) any = true;
    });
    state.values = any ? values : null;
    state.done = true;
    if (stats && typeof stats === 'object') growMark(stats.trainees_growing !== false);
    settle(state.values);
  }

  /* the arrow is there before the route answers, so a slow answer never means
     a missing indicator; a failed answer leaves it in place */
  growMark(true);

  /* a route that never answers must not hold the count: after this the page's
     own figures are counted exactly as they always were */
  setTimeout(function () { finish(null); }, 2000);

  try {
    fetch('/api/site-stats', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .then(function (d) { finish(d && typeof d === 'object' ? d : null); })
      .catch(function () { finish(null); });
  } catch (e) { finish(null); }
})();

/* ================================================================  consent ===
   الشروط والأحكام — an explicit tick before anyone gives us their email.

   He asked for this on the signup, the follow form and the contact form, and
   the album request collects the same two fields, so all four carry it. The
   tick is never pre-filled: the box starts empty, the submit is stopped before
   the form's own handler can run, and the line under it says why in the
   language the page is reading.

   Nothing here touches what a form sends: the pages' handlers read their own
   fields by name, so one extra checkbox in the form changes nothing behind it,
   and the sign-in code flow is untouched.
   ========================================================================= */
(function () {
  'use strict';

  /* every form that asks for an email or raises a request */
  var FORMS = ['cm-step-email', 'fp-form', 'contact-form', 'gate-form'];

  function lang() {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return (l === 'ar' || l === 'fr') ? l : 'en';
  }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }

  var CSS = [
    '.drr-consent{display:flex;gap:10px;align-items:flex-start;margin:14px 0 10px;font-size:.85rem;line-height:1.55;color:inherit;text-align:start}',
    '.drr-consent input[type="checkbox"]{width:18px;height:18px;margin:2px 0 0;flex:0 0 auto;cursor:pointer;accent-color:currentColor}',
    '.drr-consent label{display:block;cursor:pointer;margin:0}',
    '.drr-consent a{color:inherit;text-decoration:underline;text-underline-offset:2px}',
    '.drr-consent-note{display:block;margin:0 0 3px;font-size:.82rem;opacity:.78}',
    '.drr-consent-msg{display:none;margin:0 0 10px;font-size:.82rem;color:#dc2626}',
    '.drr-consent-msg.is-on{display:block}',
    'html[dir="rtl"] .drr-consent{text-align:right}'
  ].join('');

  function style() {
    if (document.getElementById('drr-consent-css')) return;
    var st = document.createElement('style');
    st.id = 'drr-consent-css';
    st.appendChild(document.createTextNode(CSS));
    (document.head || document.documentElement).appendChild(st);
  }

  function submitButton(form) {
    return form.querySelector('button[type="submit"], input[type="submit"], #fp-submit, #submit-btn, #cm-send-code');
  }

  function build(form) {
    var cid = 'drr-consent-' + form.id;
    var row = document.createElement('div');
    row.className = 'drr-consent';

    var box = document.createElement('input');
    box.type = 'checkbox';
    box.id = cid;
    box.name = 'terms_consent';
    box.value = 'yes';
    box.checked = false;
    box.setAttribute('aria-required', 'true');

    var label = document.createElement('label');
    label.setAttribute('for', cid);

    /* on the sign-in form the tick also explains the code that is about to be
       sent, so nobody is surprised by an email they did not expect */
    if (form.id === 'cm-step-email') {
      var note = document.createElement('span');
      note.className = 'drr-consent-note';
      note.setAttribute('data-en', 'A 6-digit code will be sent to this email so you can sign in.');
      note.setAttribute('data-ar', 'هنبعت كود من ٦ أرقام على الإيميل ده عشان تقدر تدخل.');
      note.setAttribute('data-fr', 'Un code à 6 chiffres sera envoyé à cet e-mail pour vous connecter.');
      note.textContent = t('A 6-digit code will be sent to this email so you can sign in.',
        'هنبعت كود من ٦ أرقام على الإيميل ده عشان تقدر تدخل.',
        'Un code à 6 chiffres sera envoyé à cet e-mail pour vous connecter.');
      label.appendChild(note);
    }

    var text = document.createElement('span');
    text.className = 'drr-consent-text';
    text.setAttribute('data-en', 'I agree to the ');
    text.setAttribute('data-ar', 'أوافق على ');
    text.setAttribute('data-fr', 'J’accepte les ');
    text.textContent = t('I agree to the ', 'أوافق على ', 'J’accepte les ');
    label.appendChild(text);

    var link = document.createElement('a');
    link.href = 'terms.html';
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('data-en', 'Terms & Conditions');
    link.setAttribute('data-ar', 'الشروط والأحكام');
    link.setAttribute('data-fr', 'conditions d’utilisation');
    link.textContent = t('Terms & Conditions', 'الشروط والأحكام', 'conditions d’utilisation');
    /* the link sits inside the label, and a click on a label toggles its box:
       stopping it here keeps the tab opening without ticking the consent */
    link.addEventListener('click', function (ev) { ev.stopPropagation(); });
    label.appendChild(link);

    row.appendChild(box);
    row.appendChild(label);

    var msg = document.createElement('p');
    msg.className = 'drr-consent-msg';
    msg.setAttribute('role', 'alert');
    msg.id = cid + '-msg';
    box.setAttribute('aria-describedby', msg.id);

    return { row: row, msg: msg, box: box };
  }

  function ensure(form) {
    if (!form || !form.id || FORMS.indexOf(form.id) < 0) return null;
    var existing = form.querySelector('input[name="terms_consent"]');
    if (existing) return existing;
    style();
    var parts = build(form);
    var btn = submitButton(form);
    if (btn && btn.parentNode === form) {
      form.insertBefore(parts.row, btn);
      form.insertBefore(parts.msg, btn);
    } else if (btn && btn.parentNode) {
      btn.parentNode.insertBefore(parts.row, btn);
      btn.parentNode.insertBefore(parts.msg, btn);
    } else {
      form.appendChild(parts.row);
      form.appendChild(parts.msg);
    }
    return parts.box;
  }

  function scan() {
    for (var i = 0; i < FORMS.length; i++) {
      var f = document.getElementById(FORMS[i]);
      if (f) ensure(f);
    }
  }

  /* the tick is checked before anything else hears the submit: a capture
     listener on the document runs ahead of the form's own handler, and the
     event is stopped there, so nothing is sent while the box is empty */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.id || FORMS.indexOf(form.id) < 0) return;
    var box = ensure(form) || form.querySelector('input[name="terms_consent"]');
    if (box && box.checked) return;
    e.preventDefault();
    e.stopPropagation();
    var msg = form.querySelector('.drr-consent-msg');
    if (msg) {
      msg.classList.add('is-on');
      msg.textContent = t('Please accept the Terms & Conditions before you continue.',
        'لازم توافق على الشروط والأحكام قبل ما تكمّل.',
        'Veuillez accepter les conditions d’utilisation avant de continuer.');
    }
    if (box) { try { box.focus({ preventScroll: false }); } catch (err) { try { box.focus(); } catch (e2) {} } }
  }, true);

  /* a tick that is cleared, or a form that was just filled, hides the line */
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el || el.name !== 'terms_consent') return;
    var form = el.form || (el.closest ? el.closest('form') : null);
    var msg = form && form.querySelector('.drr-consent-msg');
    if (msg && el.checked) { msg.classList.remove('is-on'); msg.textContent = ''; }
  }, true);

  function boot() {
    scan();
    /* the follow panel and the contact panel are built when they open, and a
       page can add a form later: a light re-scan on clicks catches both */
    document.addEventListener('click', function (e) {
      var tgt = e.target;
      if (!tgt || !tgt.closest) return;
      if (tgt.closest('#band-follow, .band-follow, #nav-follow, .nav-follow, [data-contact-open], #nav-contact, a[href="#contact"], a[href$="#contact"]')) {
        setTimeout(scan, 120);
        setTimeout(scan, 400);
      }
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.DRRConsent = { ensure: ensure, scan: scan };
})();

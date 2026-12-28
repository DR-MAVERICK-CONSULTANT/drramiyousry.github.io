/* ================================================================
   SITE CONFIG — the only file you edit when something changes.
   ================================================================
   apiUrl: the Apps Script web-app URL (ends in /exec).
           Leave it empty and the tickers stay hidden; the rest of the
           site keeps working normally.
   ================================================================ */
window.SITE_CONFIG = {
  apiUrl: 'https://script.google.com/macros/s/AKfycbyf1QRzzllxaW9ai3y3n30D3YB9J-ICWQJae7Z2Ag3M3ABXkCOyvodIJuQtYimosVqB/exec',

  weatherLat: 30.0444,
  weatherLon: 31.2357,
  weatherCityEn: 'Cairo',
  weatherCityAr: 'القاهرة'
};

/* Albums shown on gallery.html.
   public: true  → anyone can open it (Drive folder must be shared "anyone with the link")
   public: false → shows "approval only"; the request form goes to the admin dashboard
   cover: optional image URL; folder: the Drive folder id from its share link. */
window.SITE_ALBUMS = [
  {
    id: "cairo-ict-2026",
    title: "Cairo ICT 2026",
    titleAr: "Cairo ICT 2026 — التجمع الخامس",
    titleFr: "Cairo ICT 2026",
    desc: "Exhibition and conference visits — Fifth Settlement, Cairo.",
    descAr: "زيارات المعرض والمؤتمر — التجمع الخامس، القاهرة.",
    descFr: "Salon et conférence — Le Caire.",
    folder: "1GNvNpnVRexbwUxk7LX5sTcvNMm6V149R",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/cairo-ict-2026/cover.jpg",
    icon: "🖥️"
  },
  {
    id: "mwc26-barcelona",
    title: "MWC26 Barcelona",
    titleAr: "MWC26 — برشلونة",
    titleFr: "MWC26 Barcelone",
    desc: "Mobile World Congress 2026 — Barcelona, 4 March 2026.",
    descAr: "المؤتمر العالمي للجوال — برشلونة، 4 مارس 2026.",
    descFr: "Mobile World Congress 2026 — Barcelone, 4 mars 2026.",
    folder: "1v-RMPLhkrSW__w7IwU3Whh2RgZpL4xEO",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/mwc26-barcelona/cover.jpg",
    icon: "📱"
  },
  {
    id: "caisec-2026",
    title: "CAISEC 2026",
    titleAr: "CAISEC 2026 — القاهرة",
    titleFr: "CAISEC 2026",
    desc: "CAISEC 2026 cybersecurity exhibition — Cairo.",
    descAr: "معرض CAISEC 2026 للأمن السيبراني — القاهرة.",
    descFr: "Salon de cybersécurité CAISEC 2026 — Le Caire.",
    folder: "19_F4VVyX1z5njTz09OyFPr4Qp_rUcdwn",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/caisec-2026/cover.jpg",
    icon: "🔐"
  },
  {
    id: "nti-ai-ambassadors",
    title: "AI Ambassadors Award — NTI",
    titleAr: "حفل تكريم سفراء الذكاء الاصطناعي — NTI",
    titleFr: "Remise des prix — ambassadeurs de l'IA (NTI)",
    desc: "Award ceremony for AI ambassadors at the National Telecommunication Institute.",
    descAr: "حفل تكريم سفراء الذكاء الاصطناعي في المعهد القومي للاتصالات.",
    descFr: "Cérémonie de remise des prix à l'Institut national des télécommunications.",
    folder: "18VkMSi506nU3fy0Sm9AD7CFHQgSHtopg",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/nti-ai-ambassadors/cover.jpg",
    icon: "🏅"
  },
  {
    id: "graduation-academic",
    title: "Graduation — Academic Gown",
    titleAr: "حفل تخرج — زي أكاديمي",
    titleFr: "Remise des diplômes",
    desc: "University graduation ceremony in academic gown.",
    descAr: "حفل تخرج جامعي بالزي الأكاديمي.",
    descFr: "Cérémonie de remise des diplômes.",
    folder: "12jDfQtqh6Wae3ELGgIOuupHxWHrbKkZR",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/graduation-academic/cover.jpg",
    icon: "🎓"
  },
  {
    id: "mcit-award-jan-2026",
    title: "Certificate Handover — 31 Jan 2026",
    titleAr: "تكريم — 31 يناير 2026",
    titleFr: "Remise de certificat — 31 janvier 2026",
    desc: "Certificate handover at the Ministry of Communications and Information Technology — 31 January 2026.",
    descAr: "تسليم شهادة في وزارة الاتصالات وتكنولوجيا المعلومات — 31 يناير 2026.",
    descFr: "Remise de certificat au ministère des Communications — 31 janvier 2026.",
    folder: "1Xl2bXzPcXpFhHHL9uTv0WMtTxyeKfloW",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/mcit-award-jan-2026/cover.jpg",
    icon: "🏛️"
  },
  {
    id: "delegation-visit-may-2026",
    title: "Delegation Visit — 18 May 2026",
    titleAr: "زيارة وفد — 18 مايو 2026",
    titleFr: "Visite de délégation — 18 mai 2026",
    desc: "Delegation visit — 18 May 2026.",
    descAr: "زيارة وفد — 18 مايو 2026.",
    descFr: "Visite de délégation — 18 mai 2026.",
    folder: "1eSIGv2eRnCdjFxKeSr2eduvqL4QFtRky",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/delegation-visit-may-2026/cover.jpg",
    icon: "🤝"
  },
  {
    id: "workshop-dec-2025",
    title: "Workshop — 6 Dec 2025",
    titleAr: "ورشة — 6 ديسمبر 2025",
    titleFr: "Atelier — 6 décembre 2025",
    desc: "Workshop — 6 December 2025.",
    descAr: "ورشة عمل — 6 ديسمبر 2025.",
    descFr: "Atelier — 6 décembre 2025.",
    folder: "1nEnF0a0F18C-4bUUfqMDA9h5fBz-E8KJ",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/workshop-dec-2025/cover.jpg",
    icon: "🧑‍🏫"
  },
  {
    id: "workshop-aug-2025",
    title: "Workshop — 28 Aug 2025",
    titleAr: "ورشة — 28 أغسطس 2025",
    titleFr: "Atelier — 28 août 2025",
    desc: "Workshop — 28 August 2025.",
    descAr: "ورشة عمل — 28 أغسطس 2025.",
    descFr: "Atelier — 28 août 2025.",
    folder: "1xVN6wyCYtFgSv_86IjijFEgRvVQ-gkrK",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/workshop-aug-2025/cover.jpg",
    icon: "🧑‍🏫"
  },
  {
    id: "ict-conference-aug-2025",
    title: "ICT Conference — 23 Aug 2025",
    titleAr: "مؤتمر ICT — 23 أغسطس 2025",
    titleFr: "Conférence TIC — 23 août 2025",
    desc: "ICT conference — 23 August 2025.",
    descAr: "مؤتمر الاتصالات وتكنولوجيا المعلومات — 23 أغسطس 2025.",
    descFr: "Conférence TIC — 23 août 2025.",
    folder: "1QKJRUGNsvudz_zCifX4U8N2kTxUZUJg0",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/ict-conference-aug-2025/cover.jpg",
    icon: "💡"
  },
  {
    id: "training-meet-oct-2026",
    title: "Training Session — 21 Oct 2026",
    titleAr: "لقاء تدريبي — 21 أكتوبر 2026",
    titleFr: "Session de formation — 21 octobre 2026",
    desc: "Training session — 21 October 2026.",
    descAr: "لقاء تدريبي — 21 أكتوبر 2026.",
    descFr: "Session de formation — 21 octobre 2026.",
    folder: "1f5wqd58xVJGMM-ejmbjSFsNYzxYyB7xP",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/training-meet-oct-2026/cover.jpg",
    icon: "📚"
  },
  {
    id: "office-night",
    title: "Late-Night Desk Session",
    titleAr: "صور مكتب — ليلاً",
    titleFr: "Séance de travail nocturne",
    desc: "Late-night desk session.",
    descAr: "جلسة عمل مكتبية ليلاً.",
    descFr: "Séance de travail nocturne.",
    folder: "1Ab4ZD3dsFgK6llHV8ewrxTFrJZpsRyyF",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/office-night/cover.jpg",
    icon: "🌃"
  },
  {
    id: "air-limits-workshop",
    title: "Workshop — Air limits Hall",
    titleAr: "ورشة — قاعة Air limits",
    titleFr: "Atelier — salle « Air limits »",
    desc: "Training workshop in the Air limits hall.",
    descAr: "ورشة تدريب في قاعة Air limits.",
    descFr: "Atelier de formation — salle « Air limits ».",
    folder: "1FuhZ1D5C8urCTH-HreAE2xbqVYUBGlPm",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/air-limits-workshop/cover.jpg",
    icon: "🖊️"
  },
  {
    id: "cybersecurity-training-2025",
    title: "Cybersecurity Training — Sep–Oct 2025",
    titleAr: "تدريب أمن سيبراني — سبتمبر-أكتوبر 2025",
    titleFr: "Formation en cybersécurité — sept.–oct. 2025",
    desc: "Cybersecurity training — September–October 2025.",
    descAr: "تدريب أمن سيبراني — سبتمبر وأكتوبر 2025.",
    descFr: "Formation en cybersécurité — septembre–octobre 2025.",
    folder: "1eWHozrAmdrdbt41Xo0xFccuodGAUeaQL",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/cybersecurity-training-2025/cover.jpg",
    icon: "🛡️"
  },
  {
    id: "masscom-fellowship-cu",
    title: "Mass Communication Fellowship — Cairo University",
    titleAr: "زمالة كلية الإعلام — جامعة القاهرة",
    titleFr: "Bourse de la faculté de communication — Université du Caire",
    desc: "Faculty of Mass Communication fellowship, Cairo University — 23 December 2026.",
    descAr: "زمالة كلية الإعلام، جامعة القاهرة — 23 ديسمبر 2026.",
    descFr: "Bourse de la faculté de communication, Université du Caire — 23 décembre 2026.",
    folder: "1vkb8o3CB8ye4uAVFraZ8L2ohTBQJwtVY",
    public: true,
    cover: "images/gallery/fellowship-cover.jpg?v=2",
    icon: "🎓"
  },
  {
    id: "security-institute-cyber-lecture",
    title: "Cybersecurity Lecture — Security Institute",
    titleAr: "محاضرة الأمن السيبراني — المعهد الأمني (13 ديسمبر 2026)",
    titleFr: "Conférence cybersécurité — Institut de sécurité",
    desc: "Cyber-security lecture at the Security Institute, 13 December 2026 — lecture reel and slides.",
    descAr: "محاضرة أمن سيبراني بالمعهد الأمني، 13 ديسمبر 2026 — ريل المحاضرة والسلايدات.",
    descFr: "Conférence de cybersécurité — 13 décembre 2026.",
    folder: "1bb8TDDU1MHxokR7ZCYwRBptulzsYfpVt",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/security-institute-cyber-lecture/cover.jpg",
    icon: "🛡️"
  },
  {
    id: "unodc-trafficking-feb-2022",
    title: "UNODC Course — Trafficking in Persons and Migrant Smuggling",
    titleAr: "دورة UNODC — الاتجار بالأشخاص وتهريب المهاجرين — فبراير 2022",
    titleFr: "Cours UNODC — traite des personnes et trafic de migrants",
    desc: "UNODC and EU course on dismantling criminal networks, February 2022.",
    descAr: "دورة UNODC والاتحاد الأوروبي عن تفكيك الشبكات الإجرامية — فبراير 2022.",
    descFr: "Cours UNODC et UE sur le démantèlement des réseaux criminels — février 2022.",
    folder: "1GOyjX7of7-Dn9eScZr5slrGwqPet8ngr",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/unodc-trafficking-feb-2022/cover.jpg",
    icon: "🎬"
  },
  {
    id: "agreement-signing-feb-2020",
    title: "Agreement Signing — 20 Feb 2020",
    titleAr: "توقيع اتفاقية — 20 فبراير 2020",
    titleFr: "Signature d'accord — 20 février 2020",
    desc: "Signing ceremony, 20 February 2020.",
    descAr: "مراسم توقيع الاتفاقية — 20 فبراير 2020.",
    descFr: "Cérémonie de signature — 20 février 2020.",
    folder: "1UrZwcReH0prI8sPs25YslDzfyLMiQWhh",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/agreement-signing-feb-2020/cover.jpg",
    icon: "✍️"
  },
  {
    id: "training-room-feb-2020",
    title: "Training Room — 25 Feb 2020",
    titleAr: "قاعة تدريب — 25 فبراير 2020",
    titleFr: "Salle de formation — 25 février 2020",
    desc: "Training session, 25 February 2020.",
    descAr: "جلسة تدريبية — 25 فبراير 2020.",
    descFr: "Session de formation — 25 février 2020.",
    folder: "1dXR88hxWWdLQU65zpj-kCG9rXpll9Ifc",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/training-room-feb-2020/cover.jpg",
    icon: "🏫"
  },
  {
    id: "certificates-mar-2020",
    title: "Certificate Handover — 26 Mar 2020",
    titleAr: "تسليم شهادات — 26 مارس 2020",
    titleFr: "Remise des certificats — 26 mars 2020",
    desc: "Certificate handover, 26 March 2020.",
    descAr: "تسليم الشهادات — 26 مارس 2020.",
    descFr: "Remise des certificats — 26 mars 2020.",
    folder: "1OopwjLRLpXSLAWyarw-T457zX8-rP5Wm",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/certificates-mar-2020/cover.jpg",
    icon: "🎖️"
  },
  {
    id: "official-portrait-jul-2025",
    title: "Official Portrait — July 2025",
    titleAr: "صورة شخصية رسمية — يوليو 2025",
    titleFr: "Portrait officiel — juillet 2025",
    desc: "Official portrait, July 2025.",
    descAr: "صورة شخصية رسمية — يوليو 2025.",
    descFr: "Portrait officiel — juillet 2025.",
    folder: "1JNCUPFruYCOqJT_sRQ9odbWnGELnFxBK",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/official-portrait-jul-2025/cover.jpg",
    icon: "👤"
  },
  {
    id: "hult-prize-feb-2026",
    title: "Hult Prize 2026 — 25 Feb 2026",
    titleAr: "فعالية Hult Prize — 25 فبراير 2026",
    titleFr: "Hult Prize 2026 — 25 février 2026",
    desc: "Hult Prize 2026 event, 25 February 2026.",
    descAr: "فعالية Hult Prize 2026 — 25 فبراير 2026.",
    descFr: "Événement Hult Prize 2026 — 25 février 2026.",
    folder: "17BWd4pjaXOnrRjOFeaXOCD0H2V3CGg6B",
    public: true,
    cover: "https://media.ramyyousry.com/gallery/hult-prize-feb-2026/cover.jpg",
    icon: "🏆"
  }
];

/* ---- image shield (his request, 28 Dec 2026) -------------------------------
   The normal save routes are closed: right-click, drag, and the mobile
   long-press sheet. The photo itself is not a hit target, so the browser
   targets the element around it instead. None of this stops a screenshot,
   and nothing on the web can; the burned-in PulseCompass mark is the real
   protection. Text fields keep their normal right-click menu. */
(function () {
  var css = document.createElement('style');
  css.textContent =
    'img{-webkit-touch-callout:none!important;-webkit-user-drag:none!important;' +
    'user-drag:none!important;-khtml-user-drag:none!important;-moz-user-drag:none!important;' +
    'user-select:none!important;-webkit-user-select:none!important;pointer-events:none!important}' +
    'video{-webkit-touch-callout:none!important}' +
    'a img{pointer-events:none!important}';
  (document.head || document.documentElement).appendChild(css);

  document.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
  }, true);

  document.addEventListener('dragstart', function (e) { e.preventDefault(); }, true);

  document.addEventListener('selectstart', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'IMG' || t.tagName === 'VIDEO')) e.preventDefault();
  }, true);

  function harden() {
    var v = document.querySelectorAll('video');
    for (var i = 0; i < v.length; i++) {
      try {
        v[i].setAttribute('controlsList', 'nodownload noplaybackrate');
        v[i].disablePictureInPicture = true;
        v[i].addEventListener('contextmenu', function (e) { e.preventDefault(); });
      } catch (err) {}
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', harden);
  } else { harden(); }
})();

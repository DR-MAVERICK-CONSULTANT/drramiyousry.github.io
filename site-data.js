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
    id: 'portfolio-photos',
    title: 'Professional Journey Photos',
    titleAr: 'صور المسار المهني',
    titleFr: 'Photos du parcours professionnel',
    desc: 'Conferences, lectures and training programmes.',
    descAr: 'مؤتمرات ومحاضرات وبرامج تدريبية.',
    descFr: 'Conférences, cours et programmes de formation.',
    folder: '1-XeiYtOV07gzVsQddErY1we0h6-1MS_B',
    public: true,
    icon: '📸'
  }
];

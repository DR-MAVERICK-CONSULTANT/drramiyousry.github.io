/* =====================================================================
   المؤلفات — the books, as data only.

   Add a book by adding one object here. Nothing else needs editing: the
   page reads this array and draws a card per item.

     {
       cover: 'images/books/example.jpg',   // cover image, relative or absolute
       title: { en: '...', ar: '...', fr: '...' },
       desc:  { en: '...', ar: '...', fr: '...' },
       year:  '2026',                       // omit when the book carries none
       soon:  true,                         // optional: adds the "coming soon" chip
       link:  'https://...'                 // optional, opens the book page
     }

   An empty array is a valid state: the page then says the list is being
   prepared instead of showing an empty grid.
   ===================================================================== */
window.DRR_BOOKS = [
  {
    cover: 'images/books/legal-structure-digital-state-cover.jpg',
    title: {
      ar: 'البنية القانونية للدولة الرقمية: آليات مواءمة التشريعات الوطنية مع المعايير العالمية',
      en: 'The Legal Structure of the Digital State: aligning national legislation with global standards',
      fr: "La structure juridique de l'État numérique : aligner les législations nationales sur les normes mondiales"
    },
    desc: {
      ar: 'كيف تُواءم التشريعات الوطنية مع المعايير العالمية لبناء دولة رقمية يحكمها القانون.',
      en: 'How national legislation can be aligned with international standards to build a digital state governed by law.',
      fr: "Comment aligner les législations nationales sur les normes internationales pour bâtir un État numérique régi par le droit."
    },
    year: '2026'
  },
  {
    cover: 'images/books/algorithmic-justice-cover.jpg',
    title: {
      ar: 'العدالة الخوارزمية في حوكمة الذكاء الاصطناعي وآليات الحدّ من التبعية الرقمية',
      en: 'Algorithmic Justice in AI Governance: curbing digital dependency',
      fr: "La justice algorithmique dans la gouvernance de l'IA : réduire la dépendance numérique"
    },
    desc: {
      ar: 'يطرح الكتاب سؤال العدالة داخل الأنظمة الخوارزمية، ويقترح مداخل عملية لتقليص التبعية الرقمية.',
      en: 'The book asks what justice means inside algorithmic systems, and proposes practical ways to shrink digital dependency.',
      fr: "L'ouvrage interroge la justice au sein des systèmes algorithmiques et propose des pistes concrètes pour réduire la dépendance numérique."
    },
    year: '2027',
    soon: true
  }
];

/* =====================================================================
   المقالات والمشاركات — published pieces, as data only.

   One card per outlet that carried the piece: each keeps that outlet's own
   lead image, the headline as that outlet printed it, its own date and its
   publisher. Add an article by adding one object here; nothing else needs
   editing.

     {
       url:     'https://...',            // the published page, exact
       image:   'images/articles/x.jpg',  // that outlet's lead image
       title:   { ar: '...', en: '...', fr: '...' },
       summary: { ar: '...', en: '...', fr: '...' },
       source:  'الاقتصادي نيوز',          // publisher, shown as-is
       date:    '2026-09-30'              // omit when the page shows none
     }

   Order here is the order on the page: newest first.
   ===================================================================== */
window.DRR_ARTICLES = [
  {
    url: 'https://eleqtisadenews.com/%d8%a7%d9%84%d8%af%d9%88%d9%84%d8%a9-%d8%a7%d9%84%d9%85%d8%b5%d8%b1%d9%8a%d8%a9-%d8%aa%d8%ad%d8%aa-%d9%85%d8%ac%d9%87%d8%b1-%d8%a7%d9%84%d9%85%d8%b3%d8%a7%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b9%d9%84/',
    image: 'images/articles/forum-egypt-eleqtisade.jpg',
    title: {
      ar: 'الدولة المصرية تحت مجهر المساءلة العلنية.. ماذا حقق «منتدى مصر 2026» بين صدمة الواقع الاقتصادي وطموحات التنمية المستدامة؟',
      en: 'The Egyptian state under public scrutiny: what did the Egypt Forum 2026 achieve between economic shock and development ambitions?',
      fr: "L'État égyptien sous le regard public : qu'a apporté le Forum Égypte 2026 entre choc économique et ambitions de développement ?"
    },
    summary: {
      ar: 'بقلمه: قراءة في «منتدى مصر 2026» بوصفه انتقالًا من حكاية وطن إلى المشاركة المجتمعية في صناعة القرار، وما يعنيه ذلك للمكاشفة والمساءلة.',
      en: 'By him: a reading of the Egypt Forum 2026 as a move from telling the national story to sharing decisions with society, and what that means for openness and accountability.',
      fr: "Par lui-même : une lecture du Forum Égypte 2026 comme un passage du récit national au partage des décisions avec la société, et ce que cela implique pour la transparence et la redevabilité."
    },
    source: 'الاقتصادي نيوز',
    date: '2026-11-12'
  },
  {
    url: 'https://eleqtisadenews.com/%d8%b1%d8%a7%d9%85%d9%8a-%d9%8a%d8%b3%d8%b1%d9%8a-%d9%8a%d9%83%d8%aa%d8%a8-%d9%83%d9%8a%d9%81-%d8%b1%d8%b3%d9%91%d8%ae%d8%aa-%d9%85%d8%b5%d8%b1-%d8%b3%d9%8a%d8%a7%d8%af%d8%aa%d9%87%d8%a7-%d8%a7%d9%84/',
    image: 'images/articles/egypt-sovereignty-eleqtisade.jpg',
    title: {
      ar: 'رامي يسري يكتب: كيف رسّخت مصر سيادتها الرقمية بأضخم مشروع للذكاء الاصطناعي؟',
      en: 'How Egypt anchored its digital sovereignty with its largest AI project',
      fr: "Comment l'Égypte a ancré sa souveraineté numérique avec son plus grand projet d'IA"
    },
    summary: {
      ar: 'قراءة في المشروع الوطني للذكاء الاصطناعي بوصفه أداة لبناء سيادة رقمية لا مجرد استثمار تقني: البيانات، والبنية التحتية، والقدرة المحلية على التطوير.',
      en: 'The piece reads the national AI project as a way of building digital sovereignty rather than a purely technical investment: data, infrastructure and local capacity to build.',
      fr: "L'article analyse le projet national d'IA comme un moyen de bâtir une souveraineté numérique, et non un simple investissement technique : données, infrastructures et capacité locale de développement."
    },
    source: 'الاقتصادي نيوز',
    date: '2026-09-30'
  },
  {
    url: 'https://eleqtisadenews.com/%d8%af-%d8%b1%d8%a7%d9%85%d9%8a-%d9%8a%d8%b3%d8%b1%d9%8a-%d9%8a%d9%83%d8%aa%d8%a8-%d9%81%d9%8a-%d8%ad%d8%a7%d8%af%d8%ab%d8%a9-openai-%d8%a7%d9%84%d8%b0%d9%83%d8%a7%d8%a1-%d8%a7%d9%84%d8%a7%d8%b5/',
    image: 'images/articles/ai-openai-eleqtisade.jpg',
    title: {
      ar: 'د. رامي يسري يكتب: في حادثة OpenAI.. الذكاء الاصطناعي متهم أم بريء؟',
      en: 'In the OpenAI incident, is AI the accused or the innocent?',
      fr: "Dans l'affaire OpenAI, l'IA est-elle l'accusée ou l'innocente ?"
    },
    summary: {
      ar: 'يضع المقال الحادثة في ميزان المسؤولية: هل يقع الخطأ على النموذج نفسه أم على طريقة استخدامه، وما الضوابط التي يحتاجها القطاع؟',
      en: 'The piece weighs where responsibility for the incident lies, with the model itself or with how it was used, and what safeguards the field needs.',
      fr: "L'article s'interroge sur la responsabilité de l'incident : celle du modèle lui-même ou celle de son usage, et sur les garde-fous dont le secteur a besoin."
    },
    source: 'الاقتصادي نيوز',
    date: '2026-09-10'
  },
  {
    url: 'https://followict.news/%d8%a7%d9%84%d8%af%d9%83%d8%aa%d9%88%d8%b1-%d8%b1%d8%a7%d9%85%d9%8a-%d9%8a%d8%b3%d8%b1%d9%8a-%d8%a7%d9%84%d8%b0%d9%83%d8%a7%d8%a1-%d8%a7%d9%84%d8%a7%d8%b5%d8%b7%d9%86%d8%a7%d8%b9%d9%8a-%d8%ba%d9%8a/',
    image: 'images/articles/dominance-followict.jpg',
    title: {
      ar: 'الدكتور رامي يسري: الذكاء الاصطناعي غيّر قواعد الهيمنة الرقمية ويجب حماية أنفسنا بالقانون والوعي',
      en: 'AI has changed the rules of digital dominance, and we must protect ourselves through law and awareness',
      fr: "L'IA a changé les règles de la domination numérique et nous devons nous protéger par le droit et la sensibilisation"
    },
    summary: {
      ar: 'تقرير عن تصريحاته بأن الذكاء الاصطناعي أعاد ترتيب موازين القوى الرقمية، وأن الحماية تحتاج تشريعًا ووعيًا معًا لا أحدهما دون الآخر.',
      en: 'A report on his view that AI has redrawn the balance of digital power, and that protection needs law and public awareness together, not one without the other.',
      fr: "Un compte rendu de son analyse : l'IA a redistribué les rapports de force numériques, et la protection exige à la fois le droit et la sensibilisation."
    },
    source: 'followict',
    date: '2026-09-07'
  },
  {
    url: 'https://www.egyin.com/article/145433/%D8%A7%D8%B3%D8%AA%D8%B4%D8%A7%D8%B1%D9%8A-%D8%AA%D8%AD%D9%88%D9%84-%D8%B1%D9%82%D9%85%D9%8A-%D8%A7%D9%84%D8%B0%D9%83%D8%A7%D8%A1-%D8%A7%D9%84%D8%A7%D8%B5%D8%B7%D9%86%D8%A7%D8%B9%D9%8A-%D8%BA%D9%8A%D9%91%D8%B1-%D9%82%D9%88%D8%A7%D8%B9%D8%AF',
    image: 'images/articles/dominance-egyin.jpg',
    title: {
      ar: 'استشاري تحول رقمي: الذكاء الاصطناعي غيّر قواعد الهيمنة وانتشار تقنيات التزييف العميق أبرز التحديات',
      en: 'AI has changed the rules of dominance, and deepfakes are now the main challenge',
      fr: "L'IA a changé les règles de la domination, et les deepfakes en sont le principal défi"
    },
    summary: {
      ar: 'تقرير عن تصريحاته بأن الذكاء الاصطناعي أعاد ترتيب موازين القوى الرقمية، وأن التزييف العميق صار الخطر الأكثر إلحاحًا على الوعي العام.',
      en: 'A report on his view that AI has redrawn the balance of digital power, and that deepfakes have become the most pressing threat to public awareness.',
      fr: "Un compte rendu de son analyse : l'IA a redistribué les rapports de force numériques et les deepfakes sont devenus la menace la plus pressante pour l'opinion publique."
    },
    source: 'إيجي إن',
    date: '2026-09-06'
  },
  {
    url: 'https://watanraqami.com/%d8%af-%d8%b1%d8%a7%d9%85%d9%8a-%d9%8a%d8%b3%d8%b1%d9%8a-%d9%8a%d9%83%d8%aa%d8%a8-%d8%a7%d9%84%d8%a7%d8%b3%d8%aa%d8%b9%d9%85%d8%a7%d8%b1-%d8%a7%d9%84%d8%b1%d9%82%d9%85%d9%8a-%d9%88%d8%b9%d8%b5/',
    image: 'images/articles/digital-colonialism-watan.jpg',
    title: {
      ar: 'د. رامي يسري يكتب.. الاستعمار الرقمي وعصر الذكاء الاصطناعي: كيف نحمي عقولنا وبياناتنا؟',
      en: 'Digital colonialism in the age of AI: how do we protect our minds and our data?',
      fr: "Le colonialisme numérique à l'ère de l'IA : comment protéger nos esprits et nos données ?"
    },
    summary: {
      ar: 'يشرح المقال كيف تتحول البيانات والانتباه إلى مصادر نفوذ، ويقترح وسائل لحماية العقول والبيانات في عصر الذكاء الاصطناعي.',
      en: 'The piece explains how data and attention become sources of leverage, and sets out ways to protect minds and data in the age of AI.',
      fr: "L'article explique comment les données et l'attention deviennent des leviers de pouvoir, et propose des moyens de protéger les esprits et les données à l'ère de l'IA."
    },
    source: 'وطن رقمي',
    date: '2026-09-06'
  },
  {
    url: 'https://alkhabrelyoum.com/16128',
    image: 'images/articles/attention-alkhabr.jpg',
    title: {
      ar: 'خبير الذكاء الاصطناعي والأمن السيبرانى الدكتور رامى يسرى يكتب: كيف التهم الذكاء الاصطناعى واقتصاد الانتباه إرادتنا؟',
      en: 'How AI and the attention economy swallowed our will',
      fr: "Comment l'IA et l'économie de l'attention ont absorbé notre volonté"
    },
    summary: {
      ar: 'يتتبع المقال انتقالنا من مستخدمين للإنترنت إلى مادة خام تغذّي أنظمة الذكاء الاصطناعي، ويسأل من يراقب خلف الشاشة ومن يدفع ثمن الخدمات المجانية.',
      en: 'The piece traces how we moved from using the internet on our own terms to becoming the raw material AI systems feed on, and asks who watches from behind the screen and who pays for free services.',
      fr: "L'article retrace notre passage d'utilisateurs de l'internet à matière première des systèmes d'IA, et demande qui observe derrière l'écran et qui paie les services gratuits."
    },
    source: 'الخبر اليوم',
    date: '2026-07-30'
  },
  {
    url: 'https://mashaher.net/173099',
    image: 'images/articles/attention-mashaher.jpg',
    title: {
      ar: 'خبير الذكاء الاصطناعي والأمن السيبرانى الدكتور رامى يسرى يكتب: كيف التهم الذكاء الاصطناعى واقتصاد الانتباه إرادتنا؟',
      en: 'How AI and the attention economy swallowed our will',
      fr: "Comment l'IA et l'économie de l'attention ont absorbé notre volonté"
    },
    summary: {
      ar: 'يتتبع المقال انتقالنا من مستخدمين للإنترنت إلى مادة خام تغذّي أنظمة الذكاء الاصطناعي، ويسأل من يراقب خلف الشاشة ومن يدفع ثمن الخدمات المجانية.',
      en: 'The piece traces how we moved from using the internet on our own terms to becoming the raw material AI systems feed on, and asks who watches from behind the screen and who pays for free services.',
      fr: "L'article retrace notre passage d'utilisateurs de l'internet à matière première des systèmes d'IA, et demande qui observe derrière l'écran et qui paie les services gratuits."
    },
    source: 'بوابة مشاهير العرب',
    date: '2026-07-30'
  },
  {
    url: 'https://www.elbayanelmasry.com/عاجل/خبير-الذكاء-الاصطناعي-والأمن-السيبرا/',
    image: 'images/articles/attention-elbayan.jpg',
    title: {
      ar: 'خبير الذكاء الاصطناعي والأمن السيبرانى الدكتور رامى يسرى يكتب: كيف التهم الذكاء الاصطناعى واقتصاد الانتباه إرادتنا؟',
      en: 'How AI and the attention economy swallowed our will',
      fr: "Comment l'IA et l'économie de l'attention ont absorbé notre volonté"
    },
    summary: {
      ar: 'يتتبع المقال انتقالنا من مستخدمين للإنترنت إلى مادة خام تغذّي أنظمة الذكاء الاصطناعي، ويسأل من يراقب خلف الشاشة ومن يدفع ثمن الخدمات المجانية.',
      en: 'The piece traces how we moved from using the internet on our own terms to becoming the raw material AI systems feed on, and asks who watches from behind the screen and who pays for free services.',
      fr: "L'article retrace notre passage d'utilisateurs de l'internet à matière première des systèmes d'IA, et demande qui observe derrière l'écran et qui paie les services gratuits."
    },
    source: 'البيان المصري',
    date: '2026-07-30'
  }
];

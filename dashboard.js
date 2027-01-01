/* =====================================================================
   The owner's dashboard (Dec 2026)

   One protected page for everything he manages: the numbers at a glance, the
   news with a switch into the community, the two message streams, what is
   featured right now, and the followers.

   Owner only: GET /api/inbox carries is_owner at the top level, true only for
   his session. Anyone else gets the lock and no data. A section whose source
   does not exist yet says so plainly instead of showing a made-up number.
   ===================================================================== */
(function () {
  'use strict';

  var BASE = (window.SITE_CONFIG && window.SITE_CONFIG.apiUrl) || '';
  var $ = function (id) { return document.getElementById(id); };
  var stateEl = $('ds-state');
  var bodyEl = $('ds-body');
  var lockedEl = $('ds-locked');
  var cbSeq = 0;
  var isOwner = false;
  var data = { threads: [], items: [], featured: [], notifs: null, feed: [], eng: {} };
  var metric = 'dwell';
  var stream = 'private';
  var openThread = null;
  var busy = false;

  /* =====================================================================
     THE THREE LANGUAGES

     The rest of the site switches language with the EN / AR / FR buttons in the
     nav: script.js rewrites every element that carries data-en / data-ar /
     data-fr, and sets <html lang> and dir. This page's own text is written here,
     in the script, so it needs the same three languages in a table of its own:
     the Arabic sentence is the key, and STR holds the English and the French.
     Anything without a translation falls back to the Arabic it already is, so a
     missing line can never leave a blank on the page. A key may hold two forms
     (singular, plural) and {name} placeholders for counts and names.
     ===================================================================== */
  var STR = {
    en: {
    'غير متاح': 'Not available',
    'من السيرفر': 'From the server',
    'مش متاح دلوقتي': 'Not available right now',
    'أرقام الملخص مش متاحة دلوقتي: /api/owner/summary مش بيرد على السيرفر ({why}). مفيش رقم هنا محسوب في الصفحة، فمكانه «غير متاح» لحد ما الراوت يشتغل.': 'The summary figures are not available right now: /api/owner/summary is not answering the server ({why}). No number on this page is counted here, so its place reads «not available» until that route works.',
    'مفيش رد': 'No answer',
    'كود {code}': 'Code {code}',
    'خطأ في الشبكة': 'Network error',
    'تم الرد': 'Replied',
    'جديد': 'New',
    'غير معروف': 'Unknown',
    'استشارة': 'Consultation',
    'متابعة الأخبار': 'News follow',
    'طلب ألبوم': 'Album request',
    'رسالة': 'Message',
    'غير محدد': 'Not specified',
    'قايمة الطلبات مش متاحة دلوقتي: /api/owner/requests مش بيرد ({why}). مفيش قايمة فاضية هنا بتقول «مفيش طلبات» — القايمة مش موجودة، ودي حاجة تانية.': 'The requests list is not available right now: /api/owner/requests is not answering ({why}). There is no empty list here saying «no requests» — the list is missing, which is a different thing.',
    'مفيش طلبات في القايمة.': 'No requests in the list.',
    '{n} طلب': ['{n} request', '{n} requests'],
    'افتح': 'Open',
    'بالوقت': 'By time',
    'بالنقرات': 'By clicks',
    'مفيش أخبار في الفيد دلوقتي.': 'No stories in the feed right now.',
    '{n} نقاش': ['{n} discussion', '{n} discussions'],
    'مفيش نقاش': 'No discussion',
    'وقت القراءة ': 'Reading time ',
    'فتحات ': 'Opens ',
    'الغرفة': 'Room',
    'الذكاء الاصطناعي': 'Artificial intelligence',
    'الأمن السيبراني': 'Cybersecurity',
    'التكنولوجي': 'Technology',
    'انشر في الغرفة': 'Publish to the room',
    'مختار': 'Selected',
    'بنشر…': 'Publishing…',
    'موجود في الغرفة ✓': 'Already in the room ✓',
    'نُشر ✓': 'Published ✓',
    'الخبر موجود بالفعل في غرفة {room}، والنسخة الأصلية زي ما هي.': 'The story is already in the {room} room, and the original is unchanged.',
    'الخبر اتنشر في غرفة {room}.': 'The story was published in the {room} room.',
    'النشر ماوصلش للسيرفر.': 'The publish did not reach the server.',
    'الجلسة مش جلسة المالك.': 'This session is not the owner\'s.',
    'الجلسة انتهت، سجّل الدخول تاني.': 'The session has ended — sign in again.',
    'مسار النشر لسه مش موجود على السيرفر.': 'The publish route is not on the server yet.',
    'التغيير ماوصلش للسيرفر.': 'The change did not reach the server.',
    'رمز الحماية (x-csrf) ناقص، فالسيرفر رفض.': 'The protection token (x-csrf) is missing, so the server refused.',
    'خاصة': 'Private',
    'تعليقات الكوميونيتي': 'Community comments',
    'مفيش تعليقات على الأخبار في القايمة دي — التعليقات بتتخزن في مشروع Apps Script v7 مش في نفس الـAPI، فالقسم ده هيفضل فاضي لحد ما يتوصل.': 'No comments on the stories in this list — comments are stored in the Apps Script v7 project, not in this API, so this section stays empty until it is connected.',
    'مفيش رسايل خاصة لسه.': 'No private messages yet.',
    '(بدون موضوع)': '(No subject)',
    'المحادثة': 'Conversation',
    'بنجيب الرسايل…': 'Fetching the messages…',
    'مفيش رسايل في المحادثة دي.': 'No messages in this conversation.',
    'أنا': 'Me',
    'زائر': 'Visitor',
    'الرد على تعليق بيتبعت على الـApps Script v7، وده مش متوصل من الصفحة دي لسه.': 'Replying to a comment goes through Apps Script v7, which is not connected to this page yet.',
    'مش قادر أجيب الرسايل.': 'Cannot fetch the messages.',
    'اكتب ردك…': 'Write your reply…',
    'إرسال': 'Send',
    'الرد ماوتبعتش ({why}).': 'The reply was not sent ({why}).',
    'مفيش خبر في الكوميونيتي دلوقتي. اختار من قسم الأخبار.': 'Nothing is featured in the community right now. Pick from the news section.',
    'خبر {id}': 'Story {id}',
    'اتضاف {when}': 'Added {when}',
    'إزالة': 'Remove',
    'بنجيب المشتركين…': 'Fetching the subscribers…',
    'قايمة المشتركين مش متاحة من الفرونت إند. الاشتراك بيتسجل في Follow-submit، ومفيش راوت بيرجّعها للصفحة دلوقتي (الرد: {code}). القسم ده هيفضل كده لحد ما الباك إند يضيف راوت للمالك.': 'The subscribers list is not available from the front end. Subscriptions are recorded in Follow-submit, and no route returns them to this page yet (answer: {code}). This section stays as it is until the backend adds an owner route.',
    'مفيش مشتركين في القايمة.': 'No subscribers in the list.',
    '{n} مشترك': ['{n} subscriber', '{n} subscribers'],
    '{n} خبر': ['{n} story', '{n} stories'],
    '0 ث': '0 s',
    '{n} ث': ['{n} s', '{n} s'],
    '{n} د': ['{n} min', '{n} min'],
    'تعليق': 'Comment',
    'تفاعل': 'Reaction',
    'منشور في غرفة': 'Room post',
    'اقتراح': 'Suggestion',
    'الآن': 'Now',
    'قبل دقيقة': 'A minute ago',
    'قبل {n} دقيقة': ['{n} minute ago', '{n} minutes ago'],
    'قبل {n} ساعة': ['{n} hour ago', '{n} hours ago'],
    'أمس': 'Yesterday',
    'قبل {n} يوم': ['{n} day ago', '{n} days ago'],
    'تسجيلات جديدة': 'New sign-ups',
    'تعليقات': 'Comments',
    'تفاعلات': 'Reactions',
    'منشورات الغرف': 'Room posts',
    'اقتراحات': 'Suggestions',
    'مجموع التفاعلات': 'Total interactions',
    'محدش سجّل في الفترة دي.': 'Nobody signed up in this period.',
    'مفيش تفاعلات في الفترة دي.': 'No interactions in this period.',
    'غرفة': 'Room',
    'النشاط بيظهر لحساب المالك بس.': 'Activity appears for the owner\'s account only.',
    'تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.': 'Activity could not be refreshed right now — it will try again on its own.',
    'قائمة المستخدمين ماوصلتش.': 'The users list did not arrive.',
    '{shown} من {total} محمّل': '{shown} of {total} loaded',
    '{n} محمّل': ['{n} loaded', '{n} loaded'],
    'مفيش مستخدمين مطابقين.': 'No matching users.',
    'بنجهّز القائمة…': 'Preparing the list…',
    'افتح نشاط المستخدم': 'Open the user\'s activity',
    'موقوف': 'Suspended',
    'نشط': 'Active',
    'رجّع الحساب': 'Restore the account',
    'إيقاف': 'Suspend',
    'يرجع الحساب يقدر يدخل تاني': 'Lets the account sign in again',
    'يمنع الحساب من الدخول ويقفل جلسته الحالية': 'Blocks the account and closes its current session',
    'حذف': 'Delete',
    'حذف الحساب مع إخفاء الهوية: المحتوى يفضل، والاسم والإيميل بيتشالوا': 'Delete the account and anonymise it: the content stays, the name and email are removed',
    'مسح نهائي': 'Delete permanently',
    'مسح كامل للبيانات من القاعدة، مفيش رجوع': 'Erases all the data from the database; there is no going back',
    'الحساب': 'Account',
    'إيقاف {who}؟ مش هيقدر يدخل الموقع، وجلسته الحالية هتتقفل حالاً. البيانات بتفضل زي ما هي.': 'Suspend {who}? They will not be able to enter the site, and their current session closes at once. The data stays as it is.',
    'إرجاع {who}؟ هيقدر يدخل تاني عادي.': 'Restore {who}? They will be able to sign in again normally.',
    'تم إيقاف {who}.': '{who} was suspended.',
    'تم إرجاع {who}.': '{who} was restored.',
    'الإجراء ماتنفذش.': 'The action was not carried out.',
    'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.': 'The protection token (x-csrf) is missing — refresh the page and try again.',
    'مش ينفع توقف حسابك انت.': 'You cannot suspend your own account.',
    'مش ينفع توقف حساب مالك تاني.': 'You cannot suspend another owner\'s account.',
    'الحساب مش موجود في القاعدة.': 'The account is not in the database.',
    'حذف حساب {who}؟ (إخفاء الهوية)\n\nالاسم بيبقى «عضو محذوف» والإيميل بيتشال، والجلسات والأكواد بتتمسح، ومش هيقدر يدخل تاني.\nتعليقاته ورسايله بتفضل موجودة لكن من غير اسمه.\n\nلو فيه احتمال إنه يطلب مسح كامل بعد كده، استخدم «مسح نهائي» من الأول.': 'Delete the account {who}? (anonymised)\\n\\nThe name becomes «deleted member», the email is removed, the sessions and codes are erased, and they cannot sign in again.\\nTheir comments and messages stay, without their name.\\n\\nIf there is any chance they will ask for a full erase later, use «Delete permanently» from the start.',
    'تم حذف {who} مع إخفاء الهوية — المحتوى فضل، والاسم والإيميل اتشالوا.': '{who} was deleted and anonymised — the content stayed, the name and email were removed.',
    'مسح نهائي لحساب {who}؟\n\nده بيمسح التعليقات ورسايل الغرف والمحادثات والاقتراحات وسجل الحساب كله من القاعدة.\nمفيش رجوع بعد كده.': 'Delete {who} permanently?\\n\\nThis erases the comments, room messages, conversations, suggestions and the whole account record from the database.\\nThere is no going back.',
    'اكتب «مسح نهائي» للتأكيد': 'Type «Delete permanently» to confirm',
    'المسح النهائي اتلغى — مفيش حاجة اتغيرت.': 'The permanent delete was cancelled — nothing changed.',
    'تم المسح النهائي لحساب {who} — البيانات اتشالت من القاعدة.': '{who} was permanently deleted — the data is gone from the database.',
    'مش ينفع تحذف حسابك انت.': 'You cannot delete your own account.',
    'مش ينفع تحذف حساب مالك تاني.': 'You cannot delete another owner\'s account.',
    'التأكيد ناقص — مفيش حاجة اتغيرت.': 'The confirmation is missing — nothing changed.',
    'التكنولوجيا': 'Technology',
    '{p} مستني · {q} اتنشر': '{p} waiting · {q} published',
    'الطابور فاضي دلوقتي.': 'The queue is empty right now.',
    'أهمية {n}': 'Importance {n}',
    'انشر': 'Publish',
    'الطابور مش متاح دلوقتي ({why}).': 'The queue is not available right now ({why}).',
    'الجلسة انتهت': 'The session has ended',
    'الجلسة مش جلسة مالك': 'This session is not an owner\'s',
    'غرفة القسم': 'The sector\'s room',
    'انشر «{title}» في {where}؟': 'Publish «{title}» in {where}?',
    'الخبر': 'The story',
    'اتنشر في {where}.': 'Published in {where}.',
    'مانشرش.': 'Not published.',
    'الجلسة مش جلسة مالك.': 'This session is not an owner\'s.',
    'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة.': 'The protection token (x-csrf) is missing — refresh the page.',
    'الخبر ده اتنشر خلاص.': 'This story was already published.',
    'الخبر موجود في الغرفة بالفعل.': 'The story is already in the room.',
    'محفوظة على السيرفر': 'Saved on the server',
    'مش قادر أقرأ الأرقام دلوقتي': 'Cannot read the figures right now',
    'في رقم ناقص أو مش صح — كل الأرقام لازم تكون أعداد صحيحة.': 'A figure is missing or wrong — every figure must be a whole number.',
    'بنحفظ…': 'Saving…',
    'اتحفظت. الموقع هياخد الأرقام الجديدة خلال دقيقة.': 'Saved. The site takes the new figures within a minute.',
    'ماتحفظتش.': 'Not saved.',
    'في رقم مش صح — كل الأرقام لازم تكون أعداد صحيحة موجبة.': 'A figure is wrong — every figure must be a positive whole number.',
    'إيقاف حساب': 'Account suspended',
    'إرجاع حساب': 'Account restored',
    'حذف بإخفاء الهوية': 'Deleted and anonymised',
    'مسح تعليق': 'Comment deleted',
    'مسح رسالة غرفة': 'Room message deleted',
    'حفظ تصنيفات': 'Categories saved',
    'تعديل أرقام الصفحة': 'Site figures changed',
    'نشر خبر يدوي': 'Story published manually',
    'نشر خبر تلقائي': 'Story published automatically',
    'سجل التصرفات مش متاح دلوقتي ({why}).': 'The actions log is not available right now ({why}).',
    'إنت مالك {n}': 'You are owner {n}',
    'مفيش تصرفات مسجّلة لسه.': 'No actions recorded yet.',
    'مالك {n}': 'Owner {n}',
    'تلقائي': 'Automatic',
    'قايمة الموجودين مش متاحة دلوقتي: /api/owner/online مش بيرد ({why}).': 'The online list is not available right now: /api/owner/online is not answering ({why}).',
    '{n} متصل': '{n} online',
    'مفيش حد متصل دلوقتي.': 'Nobody is online right now.',
    'الجلسات': 'Sessions',
    'الجلسات المحفوظة بس (وقت آخر ظهور، الانتهاء، الإلغاء).': 'Saved sessions only (last seen, expiry, cancellation).',
    'التعليقات': 'Comments',
    'التفاعلات': 'Reactions',
    'أول تفاعل محفوظ على كل خبر + النوع الحالي، مش كل تغيير إيموجي.': 'The first reaction stored on each story plus its current type, not every emoji change.',
    'الرسايل': 'Messages',
    'بوستات الغرف': 'Room posts',
    'مستخدم': 'Member',
    'سجّل في {when}': 'Registered {when}',
    '{n} دخول': ['{n} sign-in', '{n} sign-ins'],
    'القسم ده مش متاح دلوقتي ({why}).': 'This section is not available right now ({why}).',
    'مفيش حاجة في القسم ده.': 'Nothing in this section.',
    'حدث': 'Event',
    'الصفحة بتسأل السيرفر كل ١٠ ثواني وهي مفتوحة قدامك، وبتقف لما التاب يتخبّى.': 'The page asks the server every 10 seconds while it is open in front of you, and stops when the tab is hidden.',
    'بيتحدّث لوحده': 'Updates on its own',
    'بيتحدّث لوحده · آخر تحديث {clock}': 'Updates on its own · last update {clock}',
    'آخر تحديث {clock}': 'Last update {clock}',
    'الصفحة دي مش متاحة.': 'This page is not available.',
    'بنتأكد من صلاحية الدخول…': 'Checking your access…',
    'خطأ غير معروف': 'Unknown error',
    'تعذّر تحميل جزء من بيانات اللوحة ({why}). باقي الأقسام شغالة، وأي رقم ناقص مكتوب جنبه «غير متاح».': 'Part of the dashboard data could not be loaded ({why}). The other sections work, and any missing figure says «not available» beside it.',
    'حفظ الملاحظات': 'Save CRM',
    'ملاحظة متابعة…': 'Follow-up note…',
    'جديد ': 'New',
    'قيد المتابعة': 'In progress',
    'مغلق': 'Closed',
    'مقترحات الزوار غير متاحة دلوقتي ({why}).': 'Suggestions are not available right now ({why}).',
    'مفيش مقترحات مرسلة لسه.': 'No visitor suggestions yet.',
    '{u} جديد · {n} الكل': '{u} unseen · {n} total',
    'حالة النشرة اليومية غير متاحة ({why}).': 'Digest status is unavailable ({why}).',
    'مفيش جولات إرسال مسجلة لسه.': 'No digest runs logged yet.',
    'عرض الكل': 'Expand All',
    'عرض مجمّع': 'Tabbed View',
    'مالك #{n}': 'Owner #{n}',
    'أقسام اللوحة': 'Dashboard sections'
    },
    fr: {
    'غير متاح': 'Indisponible',
    'من السيرفر': 'Depuis le serveur',
    'مش متاح دلوقتي': 'Indisponible pour le moment',
    'أرقام الملخص مش متاحة دلوقتي: /api/owner/summary مش بيرد على السيرفر ({why}). مفيش رقم هنا محسوب في الصفحة، فمكانه «غير متاح» لحد ما الراوت يشتغل.': 'Les chiffres du résumé ne sont pas disponibles pour le moment : /api/owner/summary ne répond pas au serveur ({why}). Aucun chiffre de cette page n\'est calculé ici ; sa place affiche « indisponible » jusqu\'au rétablissement de cette route.',
    'مفيش رد': 'Aucune réponse',
    'كود {code}': 'Code {code}',
    'خطأ في الشبكة': 'Erreur réseau',
    'تم الرد': 'Répondu',
    'جديد': 'Nouveau',
    'غير معروف': 'Inconnu',
    'استشارة': 'Consultation',
    'متابعة الأخبار': 'Suivi d\'actualités',
    'طلب ألبوم': 'Demande d\'album',
    'رسالة': 'Message',
    'غير محدد': 'Non précisé',
    'قايمة الطلبات مش متاحة دلوقتي: /api/owner/requests مش بيرد ({why}). مفيش قايمة فاضية هنا بتقول «مفيش طلبات» — القايمة مش موجودة، ودي حاجة تانية.': 'La liste des demandes n\'est pas disponible pour le moment : /api/owner/requests ne répond pas ({why}). Il n\'y a pas ici de liste vide disant « aucune demande » — la liste est absente, ce qui est autre chose.',
    'مفيش طلبات في القايمة.': 'Aucune demande dans la liste.',
    '{n} طلب': ['{n} demande', '{n} demandes'],
    'افتح': 'Ouvrir',
    'بالوقت': 'Par temps de lecture',
    'بالنقرات': 'Par clics',
    'مفيش أخبار في الفيد دلوقتي.': 'Aucune actualité dans le flux pour le moment.',
    '{n} نقاش': ['{n} discussion', '{n} discussions'],
    'مفيش نقاش': 'Aucune discussion',
    'وقت القراءة ': 'Temps de lecture ',
    'فتحات ': 'Ouvertures ',
    'الغرفة': 'Salle',
    'الذكاء الاصطناعي': 'Intelligence artificielle',
    'الأمن السيبراني': 'Cybersécurité',
    'التكنولوجي': 'Technologie',
    'انشر في الغرفة': 'Publier dans la salle',
    'مختار': 'Sélectionné',
    'بنشر…': 'Publication…',
    'موجود في الغرفة ✓': 'Déjà dans la salle ✓',
    'نُشر ✓': 'Publié ✓',
    'الخبر موجود بالفعل في غرفة {room}، والنسخة الأصلية زي ما هي.': 'L\'actualité est déjà dans la salle {room}, et l\'original reste inchangé.',
    'الخبر اتنشر في غرفة {room}.': 'L\'actualité a été publiée dans la salle {room}.',
    'النشر ماوصلش للسيرفر.': 'La publication n\'a pas atteint le serveur.',
    'الجلسة مش جلسة المالك.': 'Cette session n\'est pas celle du propriétaire.',
    'الجلسة انتهت، سجّل الدخول تاني.': 'La session a expiré — reconnectez-vous.',
    'مسار النشر لسه مش موجود على السيرفر.': 'La route de publication n\'existe pas encore sur le serveur.',
    'التغيير ماوصلش للسيرفر.': 'La modification n\'a pas atteint le serveur.',
    'رمز الحماية (x-csrf) ناقص، فالسيرفر رفض.': 'Le jeton de protection (x-csrf) manque, le serveur a refusé.',
    'خاصة': 'Privé',
    'تعليقات الكوميونيتي': 'Commentaires de la communauté',
    'مفيش تعليقات على الأخبار في القايمة دي — التعليقات بتتخزن في مشروع Apps Script v7 مش في نفس الـAPI، فالقسم ده هيفضل فاضي لحد ما يتوصل.': 'Aucun commentaire sur les actualités de cette liste — les commentaires sont stockés dans le projet Apps Script v7, pas dans cette API ; cette section restera vide jusqu\'au raccordement.',
    'مفيش رسايل خاصة لسه.': 'Pas encore de messages privés.',
    '(بدون موضوع)': '(Sans objet)',
    'المحادثة': 'Conversation',
    'بنجيب الرسايل…': 'Récupération des messages…',
    'مفيش رسايل في المحادثة دي.': 'Aucun message dans cette conversation.',
    'أنا': 'Moi',
    'زائر': 'Visiteur',
    'الرد على تعليق بيتبعت على الـApps Script v7، وده مش متوصل من الصفحة دي لسه.': 'La réponse à un commentaire passe par Apps Script v7, qui n\'est pas encore relié à cette page.',
    'مش قادر أجيب الرسايل.': 'Impossible de récupérer les messages.',
    'اكتب ردك…': 'Écrivez votre réponse…',
    'إرسال': 'Envoyer',
    'الرد ماوتبعتش ({why}).': 'La réponse n\'a pas été envoyée ({why}).',
    'مفيش خبر في الكوميونيتي دلوقتي. اختار من قسم الأخبار.': 'Rien n\'est à la une dans la communauté pour le moment. Choisissez dans la section actualités.',
    'خبر {id}': 'Actualité {id}',
    'اتضاف {when}': 'Ajouté {when}',
    'إزالة': 'Retirer',
    'بنجيب المشتركين…': 'Récupération des abonnés…',
    'قايمة المشتركين مش متاحة من الفرونت إند. الاشتراك بيتسجل في Follow-submit، ومفيش راوت بيرجّعها للصفحة دلوقتي (الرد: {code}). القسم ده هيفضل كده لحد ما الباك إند يضيف راوت للمالك.': 'La liste des abonnés n\'est pas accessible depuis le front. Les abonnements sont enregistrés dans Follow-submit, et aucune route ne les renvoie encore à cette page (réponse : {code}). Cette section restera ainsi jusqu\'à ce que le backend ajoute une route propriétaire.',
    'مفيش مشتركين في القايمة.': 'Aucun abonné dans la liste.',
    '{n} مشترك': ['{n} abonné', '{n} abonnés'],
    '{n} خبر': ['{n} actualité', '{n} actualités'],
    '0 ث': '0 s',
    '{n} ث': ['{n} s', '{n} s'],
    '{n} د': ['{n} min', '{n} min'],
    'تعليق': 'Commentaire',
    'تفاعل': 'Réaction',
    'منشور في غرفة': 'Publication de salle',
    'اقتراح': 'Suggestion',
    'الآن': 'À l\'instant',
    'قبل دقيقة': 'Il y a une minute',
    'قبل {n} دقيقة': ['il y a {n} minute', 'il y a {n} minutes'],
    'قبل {n} ساعة': ['il y a {n} heure', 'il y a {n} heures'],
    'أمس': 'Hier',
    'قبل {n} يوم': ['il y a {n} jour', 'il y a {n} jours'],
    'تسجيلات جديدة': 'Nouvelles inscriptions',
    'تعليقات': 'Commentaires',
    'تفاعلات': 'Réactions',
    'منشورات الغرف': 'Publications des salles',
    'اقتراحات': 'Suggestions',
    'مجموع التفاعلات': 'Interactions totales',
    'محدش سجّل في الفترة دي.': 'Personne ne s\'est inscrit sur cette période.',
    'مفيش تفاعلات في الفترة دي.': 'Aucune interaction sur cette période.',
    'غرفة': 'Salle',
    'النشاط بيظهر لحساب المالك بس.': 'L\'activité n\'apparaît que pour le compte du propriétaire.',
    'تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.': 'L\'activité n\'a pas pu être actualisée — elle réessaiera d\'elle-même.',
    'قائمة المستخدمين ماوصلتش.': 'La liste des utilisateurs n\'est pas arrivée.',
    '{shown} من {total} محمّل': '{shown} sur {total} chargés',
    '{n} محمّل': ['{n} chargé', '{n} chargés'],
    'مفيش مستخدمين مطابقين.': 'Aucun utilisateur correspondant.',
    'بنجهّز القائمة…': 'Préparation de la liste…',
    'افتح نشاط المستخدم': 'Ouvrir l\'activité de l\'utilisateur',
    'موقوف': 'Suspendu',
    'نشط': 'Actif',
    'رجّع الحساب': 'Rétablir le compte',
    'إيقاف': 'Suspendre',
    'يرجع الحساب يقدر يدخل تاني': 'Permet au compte de se reconnecter',
    'يمنع الحساب من الدخول ويقفل جلسته الحالية': 'Bloque le compte et ferme sa session en cours',
    'حذف': 'Supprimer',
    'حذف الحساب مع إخفاء الهوية: المحتوى يفضل، والاسم والإيميل بيتشالوا': 'Supprimer le compte en l\'anonymisant : le contenu reste, le nom et l\'e-mail sont retirés',
    'مسح نهائي': 'Supprimer définitivement',
    'مسح كامل للبيانات من القاعدة، مفيش رجوع': 'Efface toutes les données de la base ; aucun retour possible',
    'الحساب': 'Compte',
    'إيقاف {who}؟ مش هيقدر يدخل الموقع، وجلسته الحالية هتتقفل حالاً. البيانات بتفضل زي ما هي.': 'Suspendre {who} ? La personne ne pourra plus entrer sur le site et sa session en cours se ferme immédiatement. Les données restent intactes.',
    'إرجاع {who}؟ هيقدر يدخل تاني عادي.': 'Rétablir {who} ? La personne pourra se reconnecter normalement.',
    'تم إيقاف {who}.': '{who} a été suspendu.',
    'تم إرجاع {who}.': '{who} a été rétabli.',
    'الإجراء ماتنفذش.': 'L\'action n\'a pas été exécutée.',
    'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.': 'Le jeton de protection (x-csrf) manque — actualisez la page et réessayez.',
    'مش ينفع توقف حسابك انت.': 'Vous ne pouvez pas suspendre votre propre compte.',
    'مش ينفع توقف حساب مالك تاني.': 'Vous ne pouvez pas suspendre le compte d\'un autre propriétaire.',
    'الحساب مش موجود في القاعدة.': 'Le compte n\'est pas dans la base.',
    'حذف حساب {who}؟ (إخفاء الهوية)\n\nالاسم بيبقى «عضو محذوف» والإيميل بيتشال، والجلسات والأكواد بتتمسح، ومش هيقدر يدخل تاني.\nتعليقاته ورسايله بتفضل موجودة لكن من غير اسمه.\n\nلو فيه احتمال إنه يطلب مسح كامل بعد كده، استخدم «مسح نهائي» من الأول.': 'Supprimer le compte {who} ? (anonymisé)\\n\\nLe nom devient « membre supprimé », l\'e-mail est retiré, les sessions et les codes sont effacés, et la personne ne pourra plus se connecter.\\nSes commentaires et messages restent, sans son nom.\\n\\nS\'il y a la moindre chance qu\'elle demande un effacement complet plus tard, utilisez « Supprimer définitivement » dès maintenant.',
    'تم حذف {who} مع إخفاء الهوية — المحتوى فضل، والاسم والإيميل اتشالوا.': '{who} a été supprimé et anonymisé — le contenu est resté, le nom et l\'e-mail ont été retirés.',
    'مسح نهائي لحساب {who}؟\n\nده بيمسح التعليقات ورسايل الغرف والمحادثات والاقتراحات وسجل الحساب كله من القاعدة.\nمفيش رجوع بعد كده.': 'Supprimer définitivement {who} ?\\n\\nCela efface les commentaires, les messages de salle, les conversations, les suggestions et tout l\'historique du compte de la base.\\nAucun retour possible.',
    'اكتب «مسح نهائي» للتأكيد': 'Tapez « Supprimer définitivement » pour confirmer',
    'المسح النهائي اتلغى — مفيش حاجة اتغيرت.': 'La suppression définitive a été annulée — rien n\'a changé.',
    'تم المسح النهائي لحساب {who} — البيانات اتشالت من القاعدة.': '{who} a été supprimé définitivement — les données ont disparu de la base.',
    'مش ينفع تحذف حسابك انت.': 'Vous ne pouvez pas supprimer votre propre compte.',
    'مش ينفع تحذف حساب مالك تاني.': 'Vous ne pouvez pas supprimer le compte d\'un autre propriétaire.',
    'التأكيد ناقص — مفيش حاجة اتغيرت.': 'La confirmation manque — rien n\'a changé.',
    'التكنولوجيا': 'Technologie',
    '{p} مستني · {q} اتنشر': '{p} en attente · {q} publiées',
    'الطابور فاضي دلوقتي.': 'La file est vide pour le moment.',
    'أهمية {n}': 'Importance {n}',
    'انشر': 'Publier',
    'الطابور مش متاح دلوقتي ({why}).': 'La file n\'est pas disponible pour le moment ({why}).',
    'الجلسة انتهت': 'La session a expiré',
    'الجلسة مش جلسة مالك': 'Cette session n\'est pas celle d\'un propriétaire',
    'غرفة القسم': 'La salle du secteur',
    'انشر «{title}» في {where}؟': 'Publier « {title} » dans {where} ?',
    'الخبر': 'L\'actualité',
    'اتنشر في {where}.': 'Publiée dans {where}.',
    'مانشرش.': 'Non publiée.',
    'الجلسة مش جلسة مالك.': 'Cette session n\'est pas celle d\'un propriétaire.',
    'رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة.': 'Le jeton de protection (x-csrf) manque — actualisez la page.',
    'الخبر ده اتنشر خلاص.': 'Cette actualité a déjà été publiée.',
    'الخبر موجود في الغرفة بالفعل.': 'L\'actualité est déjà dans la salle.',
    'محفوظة على السيرفر': 'Enregistrés sur le serveur',
    'مش قادر أقرأ الأرقام دلوقتي': 'Impossible de lire les chiffres pour le moment',
    'في رقم ناقص أو مش صح — كل الأرقام لازم تكون أعداد صحيحة.': 'Un chiffre manque ou est incorrect — chaque chiffre doit être un nombre entier.',
    'بنحفظ…': 'Enregistrement…',
    'اتحفظت. الموقع هياخد الأرقام الجديدة خلال دقيقة.': 'Enregistré. Le site prend les nouveaux chiffres dans la minute.',
    'ماتحفظتش.': 'Non enregistré.',
    'في رقم مش صح — كل الأرقام لازم تكون أعداد صحيحة موجبة.': 'Un chiffre est incorrect — chaque chiffre doit être un nombre entier positif.',
    'إيقاف حساب': 'Compte suspendu',
    'إرجاع حساب': 'Compte rétabli',
    'حذف بإخفاء الهوية': 'Supprimé et anonymisé',
    'مسح تعليق': 'Commentaire supprimé',
    'مسح رسالة غرفة': 'Message de salle supprimé',
    'حفظ تصنيفات': 'Catégories enregistrées',
    'تعديل أرقام الصفحة': 'Chiffres du site modifiés',
    'نشر خبر يدوي': 'Actualité publiée manuellement',
    'نشر خبر تلقائي': 'Actualité publiée automatiquement',
    'سجل التصرفات مش متاح دلوقتي ({why}).': 'Le journal des actions n\'est pas disponible pour le moment ({why}).',
    'إنت مالك {n}': 'Vous êtes propriétaire {n}',
    'مفيش تصرفات مسجّلة لسه.': 'Aucune action enregistrée pour l\'instant.',
    'مالك {n}': 'Propriétaire {n}',
    'تلقائي': 'Automatique',
    'قايمة الموجودين مش متاحة دلوقتي: /api/owner/online مش بيرد ({why}).': 'La liste des présents n\'est pas disponible pour le moment : /api/owner/online ne répond pas ({why}).',
    '{n} متصل': '{n} en ligne',
    'مفيش حد متصل دلوقتي.': 'Personne n\'est en ligne pour le moment.',
    'الجلسات': 'Sessions',
    'الجلسات المحفوظة بس (وقت آخر ظهور، الانتهاء، الإلغاء).': 'Sessions enregistrées uniquement (dernière activité, expiration, annulation).',
    'التعليقات': 'Commentaires',
    'التفاعلات': 'Réactions',
    'أول تفاعل محفوظ على كل خبر + النوع الحالي، مش كل تغيير إيموجي.': 'La première réaction enregistrée sur chaque actualité et son type actuel, pas chaque changement d\'émoji.',
    'الرسايل': 'Messages',
    'بوستات الغرف': 'Publications des salles',
    'مستخدم': 'Membre',
    'سجّل في {when}': 'Inscrit le {when}',
    '{n} دخول': ['{n} connexion', '{n} connexions'],
    'القسم ده مش متاح دلوقتي ({why}).': 'Cette section n\'est pas disponible pour le moment ({why}).',
    'مفيش حاجة في القسم ده.': 'Rien dans cette section.',
    'حدث': 'Événement',
    'الصفحة بتسأل السيرفر كل ١٠ ثواني وهي مفتوحة قدامك، وبتقف لما التاب يتخبّى.': 'La page interroge le serveur toutes les 10 secondes tant qu\'elle est ouverte devant vous, et s\'arrête quand l\'onglet est masqué.',
    'بيتحدّث لوحده': 'Se met à jour tout seul',
    'بيتحدّث لوحده · آخر تحديث {clock}': 'Se met à jour tout seul · dernière mise à jour {clock}',
    'آخر تحديث {clock}': 'Dernière mise à jour {clock}',
    'الصفحة دي مش متاحة.': 'Cette page n\'est pas disponible.',
    'بنتأكد من صلاحية الدخول…': 'Vérification de votre accès…',
    'خطأ غير معروف': 'Erreur inconnue',
    'تعذّر تحميل جزء من بيانات اللوحة ({why}). باقي الأقسام شغالة، وأي رقم ناقص مكتوب جنبه «غير متاح».': 'Une partie des données du tableau de bord n\'a pas pu être chargée ({why}). Les autres sections fonctionnent, et tout chiffre manquant affiche « indisponible » à côté.',
    'حفظ الملاحظات': 'Enregistrer',
    'ملاحظة متابعة…': 'Note de suivi…',
    'جديد ': 'Nouveau',
    'قيد المتابعة': 'En cours',
    'مغلق': 'Fermé',
    'مقترحات الزوار غير متاحة دلوقتي ({why}).': 'Suggestions indisponibles ({why}).',
    'مفيش مقترحات مرسلة لسه.': 'Aucune suggestion pour l\'instant.',
    '{u} جديد · {n} الكل': '{u} non lu · {n} total',
    'حالة النشرة اليومية غير متاحة ({why}).': 'Statut du résumé indisponible ({why}).',
    'مفيش جولات إرسال مسجلة لسه.': 'Aucun envoi enregistré.',
    'عرض الكل': 'Tout afficher',
    'عرض مجمّع': 'Vue par onglets',
    'مالك #{n}': 'Propriétaire #{n}',
    'أقسام اللوحة': 'Sections du tableau de bord'
    }
  };

  function lang() {
    var l = '';
    try {
      l = document.documentElement.getAttribute('lang') ||
          localStorage.getItem('drr_lang') || sessionStorage.getItem('drr_lang') || 'ar';
    } catch (e) { l = 'ar'; }
    l = String(l).toLowerCase().slice(0, 2);
    return (l === 'en' || l === 'fr') ? l : 'ar';
  }

  function fill(text, vars) {
    if (!vars) return text;
    for (var k in vars) {
      if (Object.prototype.hasOwnProperty.call(vars, k)) {
        text = text.split('{' + k + '}').join(String(vars[k]));
      }
    }
    return text;
  }

  function say(key, vars) {
    var l = lang();
    var v = (l !== 'ar' && STR[l]) ? STR[l][key] : '';
    /* Arabic is the key itself: an empty translation must never win */
    if (Object.prototype.toString.call(v) === '[object Array]') v = v[1] || v[0];
    if (typeof v === 'string' && v) return fill(v, vars);
    return fill(key, vars);
  }

  /* a count: {n} is the number, and the English and French forms can carry a
     singular and a plural in the table */
  function sayN(key, n, vars) {
    var l = lang();
    var v = (l !== 'ar' && STR[l]) ? STR[l][key] : '';
    if (Object.prototype.toString.call(v) === '[object Array]') v = (Number(n) === 1 ? v[0] : v[1]);
    if (typeof v !== 'string' || !v) v = key;
    var all = { n: n };
    if (vars) for (var k in vars) if (Object.prototype.hasOwnProperty.call(vars, k)) all[k] = vars[k];
    return fill(v, all);
  }

  /* the locale a date is written in, and the digits a number is written with */
  function dateLoc() {
    var l = lang();
    return l === 'ar' ? 'ar-EG' : (l === 'fr' ? 'fr-FR' : 'en-GB');
  }

  /* every write goes through these: a page whose markup is missing one id
     must lose that one line, not the whole dashboard (his red bar, Dec 2026) */
  function txt(id, value) {
    var e = $(id);
    if (e) e.textContent = value;
    return e;
  }

  var lastFail = '';
  function guard(name, fn) {
    try { return fn(); }
    catch (e) {
      lastFail = name + ': ' + (e && e.message ? e.message : 'error');
      if (window.console && console.warn) console.warn('[dashboard] ' + lastFail);
      return null;
    }
  }

  function setState(text, kind) {
    if (!stateEl) return;
    if (!text) { stateEl.hidden = true; stateEl.textContent = ''; return; }
    stateEl.hidden = false;
    stateEl.textContent = text;
    if (kind) stateEl.setAttribute('data-kind', kind); else stateEl.removeAttribute('data-kind');
  }

  function pick(obj, names, fallback) {
    for (var i = 0; i < names.length; i++) {
      var v = obj[names[i]];
      if (v !== undefined && v !== null && v !== '') return v;
    }
    return fallback;
  }

  /* The token lives in the readable `drr_csrf` cookie (the same one the
     community pages read) and, on some pages, in a <meta name="csrf">. This
     helper only ever looked for a cookie called `csrf`, so every mutating call
     from the dashboard went out without x-csrf and the server refused it with
     «رمز الحماية (x-csrf) ناقص» (his screenshot, Dec 2026). */
  function csrf() {
    if (window.DRR_CSRF) return String(window.DRR_CSRF);
    try {
      var meta = document.querySelector('meta[name="csrf"]');
      if (meta && meta.content) return meta.content;
    } catch (e) {}
    var names = ['drr_csrf', 'csrf', 'csrftoken'];
    for (var i = 0; i < names.length; i++) {
      var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + names[i] + '=([^;]+)'));
      if (m && m[1]) return decodeURIComponent(m[1]);
    }
    return '';
  }

  function feed(limit) {
    if (!BASE) return Promise.reject(new Error('no_feed'));
    return new Promise(function (resolve, reject) {
      var name = '__dsFeed' + (++cbSeq);
      var qs = 'action=news&sector=all&limit=' + encodeURIComponent(limit || 60) + '&callback=' + name;
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(); reject(new Error('timeout')); }, 12000);
      function finish() {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[name] = function (d) { finish(); resolve((d && d.items) || []); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = BASE + (BASE.indexOf('?') > -1 ? '&' : '?') + qs;
      document.head.appendChild(s);
    });
  }

  function api(path, opts) {
    var o = opts || {};
    var headers = o.headers || {};
    if (o.body) headers['Content-Type'] = 'application/json';
    var tok = csrf();
    var mutating = !!o.method && o.method !== 'GET';
    if (tok && mutating) headers['x-csrf'] = tok;
    if (mutating && !tok) headers['x-csrf'] = '';
    return fetch(path, {
      method: o.method || 'GET',
      headers: headers,
      credentials: 'include',
      body: o.body ? JSON.stringify(o.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        return { ok: res.ok, status: res.status, data: d };
      });
    });
  }

  function dateText(v) {
    if (!v) return '';
    var d = new Date(typeof v === 'number' ? v : Date.parse(v));
    if (isNaN(d.getTime())) return String(v);
    try {
      var dl = dateLoc() + (lang() === 'ar' ? '-u-nu-latn' : '');
      return d.toLocaleDateString(dl, { day: 'numeric', month: 'short' }) + ' · ' +
        d.toLocaleTimeString(dl, { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return String(v); }
  }

  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

  function idOf(it) { return String(pick(it, ['id', 'key', 'row_id', 'news_id'], '') || it.u || it.url || ''); }

  function isToday(v) {
    if (!v) return false;
    var d = new Date(v);
    if (isNaN(d.getTime())) return false;
    var n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  }

  /* ---------- section 1: the numbers ---------- */
  /* ---------- section 1: the quick view, straight from the server --------
     Nothing on this page counts its own numbers. Every tile is one field of
     GET /api/owner/summary; when that route is missing or refuses, the tile
     says «غير متاح» and says why. It never shows a zero it did not receive. */
  var SUMMARY = null;

  function paintSummary() {
    var ok = !!SUMMARY;
    var tiles = document.querySelectorAll('[data-k]');
    Array.prototype.forEach.call(tiles, function (tile) {
      var k = tile.getAttribute('data-k');
      var num = tile.querySelector('.ds-stat-num');
      if (!num) return;
      var v = ok ? SUMMARY[k] : null;
      if (typeof v === 'number' && isFinite(v)) {
        num.textContent = String(v);
        tile.classList.remove('is-na');
      } else {
        num.textContent = say('غير متاح');
        tile.classList.add('is-na');
      }
    });
    txt('ds-sum-src', ok ? say('من السيرفر') : say('مش متاح دلوقتي'));
    var msg = $('ds-sum-msg');
    if (msg) {
      if (ok) { msg.hidden = true; msg.textContent = ''; }
      else {
        msg.hidden = false;
        msg.textContent = say('أرقام الملخص مش متاحة دلوقتي: /api/owner/summary مش بيرد على السيرفر ({why}). مفيش رقم هنا محسوب في الصفحة، فمكانه «غير متاح» لحد ما الراوت يشتغل.', { why: SUMMARY_ERR || say('مفيش رد') });
      }
    }
  }

  var SUMMARY_ERR = '';

  /* quiet: this is a live refresh, not the first load. A round that fails
     leaves the last good numbers where they are instead of turning every tile
     back into «غير متاح» for ten seconds and back again. */
  function loadSummary(quiet) {
    return api('/api/owner/summary').then(function (res) {
      if (res.ok && res.data && res.data.ok) {
        SUMMARY = res.data;
        SUMMARY_ERR = '';
      } else {
        if (!(quiet && SUMMARY)) SUMMARY = null;
        SUMMARY_ERR = say('كود {code}', { code: res.status });
        if (quiet) liveFailed();
      }
      paintSummary();
    }).catch(function (e) {
      if (!(quiet && SUMMARY)) SUMMARY = null;
      SUMMARY_ERR = (e && e.message) || say('خطأ في الشبكة');
      if (quiet) liveFailed();
      paintSummary();
    });
  }

  /* ---------- section 2: who asked for something + synced CRM ------------ */
  var REQ = { rows: [], total: 0, offset: 0, next: null, loading: false, loaded: false, err: '', meta: {} };

  function reqCrmKey(r) {
    return 'req|' + String(r.thread_id || r.email || '') + '|' + String(r.created_at || '');
  }

  function loadReqMeta() {
    return api('/api/owner/inquiry-meta').then(function (res) {
      if (res.ok && res.data && res.data.meta) {
        REQ.meta = res.data.meta;
        if (REQ.loaded) paintRequests();
      }
    }).catch(function () {});
  }

  function saveReqMeta(key, patch) {
    var cur = Object.assign({ status: 'new', type: 'inquiry', priority: 'medium', notes: '' }, REQ.meta[key] || {}, patch, { key: key });
    REQ.meta[key] = cur;
    return api('/api/owner/inquiry-meta/save', { method: 'POST', body: { items: [cur] } });
  }

  function exportRequestsCsv() {
    if (!REQ.rows.length) return;
    var esc = function (v) {
      var s = String(v == null ? '' : v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    var head = ['Name', 'Email', 'Service', 'Type', 'Date', 'ReplyStatus', 'CRMStatus', 'Notes'];
    var lines = [head.join(',')];
    REQ.rows.forEach(function (r) {
      var m = REQ.meta[reqCrmKey(r)] || {};
      lines.push([
        r.name || '', r.email || '', r.service || '', reqKind(r),
        r.created_at ? arDate(r.created_at, true) : '',
        r.status || '', m.status || 'new', m.notes || ''
      ].map(esc).join(','));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'platform-requests-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
  }

  function reqStatus(st) {
    var s = String(st || '').toLowerCase();
    if (s === 'replied') return { text: say('تم الرد'), cls: 'is-replied' };
    if (s === 'new') return { text: say('جديد'), cls: 'is-new' };
    return { text: say('غير معروف'), cls: '' };
  }

  function reqKind(r) {
    var s = String((r && r.kind) || '').toLowerCase();
    var subj = String((r && r.subject) || '');
    if (s === 'consultation') return say('استشارة');
    if (s === 'follow' || subj.indexOf('متابعة الأخبار') === 0) return say('متابعة الأخبار');
    if (s === 'material' || subj.indexOf('طلب دخول ألبوم') === 0) return say('طلب ألبوم');
    if (s === 'contact') return say('رسالة');
    return say('غير محدد');
  }

  function paintRequests() {
    var body = $('ds-req-body');
    var wrap = $('ds-req-wrap');
    var total = $('ds-req-total');
    var msg = $('ds-req-msg');
    var moreWrap = $('ds-req-more-wrap');
    if (!body || !wrap) return;

    if (REQ.err) {
      wrap.hidden = true;
      if (moreWrap) moreWrap.hidden = true;
      if (total) total.textContent = '';
      if (msg) {
        msg.hidden = false;
        msg.textContent = say('قايمة الطلبات مش متاحة دلوقتي: /api/owner/requests مش بيرد ({why}). مفيش قايمة فاضية هنا بتقول «مفيش طلبات» — القايمة مش موجودة، ودي حاجة تانية.', { why: REQ.err });
      }
      return;
    }
    if (msg) { msg.hidden = true; msg.textContent = ''; }

    body.innerHTML = '';
    if (!REQ.rows.length && REQ.loaded) {
      wrap.hidden = false;
      var tr0 = document.createElement('tr');
      var td0 = document.createElement('td');
      td0.colSpan = 7;
      td0.className = 'ds-req-empty';
      td0.textContent = say('مفيش طلبات في القايمة.');
      tr0.appendChild(td0);
      body.appendChild(tr0);
      if (total) total.textContent = '0';
      if (moreWrap) moreWrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    if (total) total.textContent = REQ.total ? sayN('{n} طلب', REQ.total) : '';
    REQ.rows.forEach(function (r) {
      var tr = document.createElement('tr');
      var tdName = document.createElement('td');
      tdName.className = 'ds-req-name';
      tdName.appendChild(span(String(r.name || '—')));
      /* the email repeats under the name on a phone, where the column itself
         would push the status and the open button off the screen */
      var mail2 = document.createElement('span');
      mail2.className = 'ds-req-mail2';
      mail2.textContent = String(r.email || '');
      tdName.appendChild(mail2);
      tr.appendChild(tdName);

      var tdMail = document.createElement('td');
      tdMail.className = 'ds-req-mail';
      var a = document.createElement('a');
      a.href = 'mailto:' + String(r.email || '');
      a.textContent = String(r.email || '—');
      a.title = String(r.email || '');
      tdMail.appendChild(a);
      tr.appendChild(tdMail);

      var tdSrv = document.createElement('td');
      tdSrv.className = 'ds-req-srv';
      tdSrv.textContent = String(r.service || '—');
      tr.appendChild(tdSrv);

      var tdKind = document.createElement('td');
      tdKind.className = 'ds-req-kind';
      tdKind.textContent = reqKind(r);
      tr.appendChild(tdKind);

      var tdDate = document.createElement('td');
      tdDate.className = 'ds-req-date';
      tdDate.textContent = r.created_at ? arDate(r.created_at, true) : '—';
      tr.appendChild(tdDate);

      var tdSt = document.createElement('td');
      tdSt.className = 'ds-req-st';
      var crmBox = document.createElement('div');
      crmBox.className = 'ds-req-crm';
      var chip = document.createElement('span');
      var st = reqStatus(r.status);
      chip.className = 'ds-req-chip ' + st.cls;
      chip.textContent = st.text;
      crmBox.appendChild(chip);

      var mKey = reqCrmKey(r);
      var meta = REQ.meta[mKey] || {};
      var sel = document.createElement('select');
      sel.className = 'ds-crm-sel';
      sel.setAttribute('aria-label', 'CRM Status');
      [['new', say('جديد ')], ['contacted', say('قيد المتابعة')], ['won', say('مغلق')]].forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt[0];
        o.textContent = opt[1];
        if ((meta.status || 'new') === opt[0]) o.selected = true;
        sel.appendChild(o);
      });
      var noteIn = document.createElement('input');
      noteIn.type = 'text';
      noteIn.className = 'ds-crm-note';
      noteIn.value = meta.notes || '';
      noteIn.placeholder = say('ملاحظة متابعة…');
      var saveCrm = function () { saveReqMeta(mKey, { status: sel.value, notes: noteIn.value.trim(), type: r.kind || 'inquiry' }); };
      sel.addEventListener('change', saveCrm);
      noteIn.addEventListener('change', saveCrm);
      crmBox.appendChild(sel);
      crmBox.appendChild(noteIn);
      tdSt.appendChild(crmBox);
      tr.appendChild(tdSt);

      var tdGo = document.createElement('td');
      tdGo.className = 'ds-req-go';
      var go = document.createElement('button');
      go.type = 'button';
      go.className = 'ds-req-open';
      go.textContent = say('افتح');
      go.addEventListener('click', function () { openConversation(r); });
      tdGo.appendChild(go);
      tr.appendChild(tdGo);

      body.appendChild(tr);
    });
    if (moreWrap) moreWrap.hidden = !REQ.next;
  }

  /* the conversation opens inside the dashboard when its thread is here;
     otherwise it hands over to the inbox on that thread */
  function openConversation(r) {
    var id = String(r.thread_id || '');
    var here = (data.threads || []).filter(function (t) { return String(t.id) === id; })[0];
    if (here) {
      stream = (here.source === 'comment' || here.kind === 'comment') ? 'comment' : 'private';
      openThread = id;
      paintMessages();
      paintThread();
      if (window.DS_ACTIVATE) window.DS_ACTIVATE('#sec-messages');
      var sec = $('sec-messages');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (id) window.location.href = 'inbox.html?thread=' + encodeURIComponent(id);
  }

  function loadRequests(more, quiet) {
    if (REQ.loading) return Promise.resolve();
    REQ.loading = true;
    var off = more ? (REQ.next || 0) : 0;
    return api('/api/owner/requests?limit=50&offset=' + off).then(function (res) {
      REQ.loading = false;
      if (!res.ok || !res.data || !res.data.ok) {
        if (quiet && REQ.rows.length) { liveFailed(); return; }
        if (!more) { REQ.rows = []; REQ.total = 0; REQ.next = null; }
        REQ.err = say('كود {code}', { code: res.status });
        REQ.loaded = true;
        paintRequests();
        return;
      }
      var d = res.data;
      REQ.err = '';
      REQ.rows = more ? REQ.rows.concat(d.requests || []) : (d.requests || []);
      REQ.total = typeof d.total === 'number' ? d.total : REQ.rows.length;
      REQ.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
      REQ.loaded = true;
      paintRequests();
    }).catch(function (e) {
      REQ.loading = false;
      if (quiet && REQ.rows.length) { liveFailed(); return; }
      if (!more) { REQ.rows = []; REQ.total = 0; REQ.next = null; }
      REQ.err = (e && e.message) || say('خطأ في الشبكة');
      REQ.loaded = true;
      paintRequests();
    });
  }

  function startRequests() {
    var more = $('ds-req-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadRequests(true).then(function () { more.disabled = false; }); });
    }
    var exp = $('ds-req-export');
    if (exp && exp.getAttribute('data-wired') !== '1') {
      exp.setAttribute('data-wired', '1');
      exp.addEventListener('click', exportRequestsCsv);
    }
    paintRequests();
    loadReqMeta();
    loadRequests(false);
  }

  /* ---------- the workspace tabs + deep section links ---------------------- */
  var VIEW_ALL = false;
  var ACTIVE_PANE = 'overview';

  function startNav() {
    var nav = $('ds-nav');
    if (!nav) return;
    nav.setAttribute('aria-label', say('أقسام اللوحة'));
    var tabBtns = Array.prototype.slice.call(nav.querySelectorAll('.ds-tab-btn[data-pane]'));
    var panes = Array.prototype.slice.call(document.querySelectorAll('#ds-body .ds-pane'));
    var toggleAllBtn = $('ds-view-all');

    function applyPanes() {
      panes.forEach(function (pane) {
        var name = pane.getAttribute('data-pane');
        pane.hidden = !VIEW_ALL && (name !== ACTIVE_PANE);
      });
      tabBtns.forEach(function (b) {
        var on = VIEW_ALL ? false : (b.getAttribute('data-pane') === ACTIVE_PANE);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (toggleAllBtn) {
        toggleAllBtn.classList.toggle('is-on', VIEW_ALL);
        toggleAllBtn.setAttribute('aria-pressed', VIEW_ALL ? 'true' : 'false');
        toggleAllBtn.textContent = VIEW_ALL ? say('عرض مجمّع') : say('عرض الكل');
      }
    }

    function activateTarget(hashOrPane) {
      var raw = String(hashOrPane || '').replace(/^#/, '');
      if (!raw) return;
      var matchedPane = panes.filter(function (p) { return p.getAttribute('data-pane') === raw; })[0];
      if (!matchedPane) {
        var sec = document.getElementById(raw);
        if (sec) matchedPane = sec.closest('.ds-pane');
      }
      if (matchedPane) {
        ACTIVE_PANE = matchedPane.getAttribute('data-pane') || ACTIVE_PANE;
        if (!VIEW_ALL) applyPanes();
      }
    }
    window.DS_ACTIVATE = activateTarget;

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        VIEW_ALL = false;
        ACTIVE_PANE = btn.getAttribute('data-pane') || 'overview';
        applyPanes();
        window.scrollTo({ top: Math.max(0, (nav.offsetTop || 100) - 86), behavior: 'smooth' });
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', function () {
        VIEW_ALL = !VIEW_ALL;
        applyPanes();
      });
    }

    document.querySelectorAll('#ds-tiles a.ds-stat[href^="#"]').forEach(function (tile) {
      tile.addEventListener('click', function (e) {
        var href = tile.getAttribute('href');
        if (!href) return;
        e.preventDefault();
        activateTarget(href);
        var targetEl = document.getElementById(href.slice(1));
        if (targetEl && targetEl.scrollIntoView) targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (location.hash) activateTarget(location.hash);
    applyPanes();
  }

  /* ---------- section 2: the news, with the switch ---------- */
  function paintNews() {
    var box = $('ds-news');
    if (!box) return;
    box.innerHTML = '';
    var mt = $('ds-metric');
    if (mt) {
      mt.innerHTML = '';
      [['dwell', say('بالوقت')], ['opens', say('بالنقرات')]].forEach(function (m) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = metric === m[0] ? 'is-on' : '';
        b.textContent = m[1];
        b.addEventListener('click', function () { metric = m[0]; paintNews(); });
        mt.appendChild(b);
      });
    }
    var featIds = {};
    (data.featured || []).forEach(function (f) { if (f && f.id) featIds[String(f.id)] = true; });

    var counts = {};
    (data.threads || []).forEach(function (t) {
      var k = norm(t && (t.subject || t.title));
      if (k) counts[k] = (counts[k] || 0) + 1;
    });

    var rows = (data.feed || []).map(function (it) {
      var id = idOf(it);
      var title = String(it.t || '');
      return {
        id: id, url: it.u || '', title: title, src: it.src || '',
        sector: it.s || '', when: it.d || it.pub || '',
        talks: counts[norm(title)] || Number(pick(it, ['discussions', 'comments', 'count'], 0)) || 0,
        opens: (data.eng[id] && Number(data.eng[id].opens)) || 0,
        dwell: (data.eng[id] && Number(data.eng[id].dwell_ms)) || 0,
        on: !!featIds[id]
      };
    }).filter(function (r) { return r.id; });

    /* he asked which story visitors actually read: the ranking follows the
       metric he picks, dwell time by default, opens on the other button */
    rows.sort(function (a, b) {
      var av = metric === 'opens' ? a.opens : a.dwell;
      var bv = metric === 'opens' ? b.opens : b.dwell;
      if (bv !== av) return bv - av;
      return b.talks - a.talks;
    });

    if (!rows.length) {
      box.appendChild(note(say('مفيش أخبار في الفيد دلوقتي.')));
      return;
    }

    rows.forEach(function (r, i) {
      var row = document.createElement('div');
      row.className = 'fc-row' + (r.on ? ' is-on' : '');
      var rank = document.createElement('span');
      rank.className = 'fc-rank';
      rank.textContent = String(i + 1);
      row.appendChild(rank);

      var main = document.createElement('div');
      main.className = 'fc-main';
      var a = document.createElement('a');
      a.className = 'fc-title';
      a.href = r.url || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = r.title || r.url;
      main.appendChild(a);
      var meta = document.createElement('div');
      meta.className = 'fc-meta';
      if (r.src) meta.appendChild(span(r.src));
      if (r.when) meta.appendChild(span(dateText(r.when)));
      if (r.sector) { var s3 = span(String(r.sector).toUpperCase()); s3.className = 'fc-sec'; meta.appendChild(s3); }
      var talk = span(r.talks ? sayN('{n} نقاش', r.talks) : say('مفيش نقاش'));
      talk.className = 'fc-talk';
      meta.appendChild(talk);
      main.appendChild(meta);

      var nums = document.createElement('div');
      nums.className = 'fc-nums';
      var n1 = document.createElement('span');
      n1.className = 'fc-num';
      n1.innerHTML = '';
      n1.appendChild(document.createTextNode(say('وقت القراءة ')));
      var b1 = document.createElement('b');
      b1.textContent = dwellText(r.dwell);
      n1.appendChild(b1);
      var n2 = document.createElement('span');
      n2.className = 'fc-num';
      n2.appendChild(document.createTextNode(say('فتحات ')));
      var b2 = document.createElement('b');
      b2.textContent = String(r.opens);
      n2.appendChild(b2);
      nums.appendChild(n1);
      nums.appendChild(n2);
      main.appendChild(meta);
      row.appendChild(main);
      /* the numbers and the actions sit in their own row so a phone can put
         the title on its own full-width line above them */
      var bottom = document.createElement('div');
      bottom.className = 'fc-bottom';
      bottom.appendChild(nums);

      /* the room this story goes to, chosen before it is published */
      var room = document.createElement('select');
      room.className = 'fc-room';
      room.setAttribute('aria-label', say('الغرفة'));
      [['ai', say('الذكاء الاصطناعي')], ['cyber', say('الأمن السيبراني')], ['tech', say('التكنولوجي')]].forEach(function (p) {
        var o = document.createElement('option');
        o.value = p[0]; o.textContent = p[1];
        room.appendChild(o);
      });
      room.value = (['ai', 'cyber', 'tech'].indexOf(String(r.sector)) > -1) ? String(r.sector) : 'ai';
      bottom.appendChild(room);

      var publish = document.createElement('button');
      publish.type = 'button';
      publish.className = 'fc-publish';
      publish.textContent = say('انشر في الغرفة');
      publish.addEventListener('click', function () { publishRoom(r, room.value, publish); });
      bottom.appendChild(publish);

      var mark = span(say('مختار'));
      mark.className = 'fc-mark';
      row.appendChild(mark);

      bottom.appendChild(switcher(r.on, function (wanted, cb) { setFeatured(r, wanted, cb, row); }));
      row.appendChild(bottom);
      syncRow(r, row, room, publish, mark);
      box.appendChild(row);
    });
  }

  /* the selected state in one place: the row, the mark, the room picker and the
     publish button all follow r.on, so a click can never leave half the row
     looking chosen (his note, Dec 2026: «مش متحددة») */
  function syncRow(r, row, room, publish, mark) {
    if (row) row.classList.toggle('is-on', !!r.on);
    if (mark) mark.hidden = !r.on;
    if (room) room.hidden = !r.on;
    if (publish) publish.hidden = !r.on;
  }

  function publishRoom(r, roomSlug, btn) {
    if (r.publishing) return;
    r.publishing = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = say('بنشر…');
    /* POST /api/owner/room-post {slug, story_url, title, image?, summary?}
       201 first time, 200 when that story is already in that room (the original
       stays as it is), 401 guest, 403 member. */
    api('/api/owner/room-post', {
      method: 'POST',
      body: {
        slug: roomSlug,
        story_url: r.url || r.id,
        title: String(r.title || '').slice(0, 200),
        image: r.image || undefined,
        country: String(r.country || '').toUpperCase() || undefined,
        summary: String(r.summary || '').slice(0, 2000) || undefined
      }
    })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var dup = res.data && res.data.duplicate === true;
        btn.textContent = dup ? say('موجود في الغرفة ✓') : say('نُشر ✓');
        setState(dup
          ? say('الخبر موجود بالفعل في غرفة {room}، والنسخة الأصلية زي ما هي.', { room: roomSlug.toUpperCase() })
          : say('الخبر اتنشر في غرفة {room}.', { room: roomSlug.toUpperCase() }), '');
        setTimeout(function () { btn.textContent = old; btn.disabled = false; r.publishing = false; }, 2200);
      })
      .catch(function (e) {
        btn.textContent = old;
        btn.disabled = false;
        r.publishing = false;
        var m = say('النشر ماوصلش للسيرفر.');
        if (e.message === 'not_owner') m = say('الجلسة مش جلسة المالك.');
        else if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
        else if (e.message === 'no_route') m = say('مسار النشر لسه مش موجود على السيرفر.');
        setState(m, 'error');
      });
  }

  function switcher(on, handler) {
    var lab = document.createElement('label');
    lab.className = 'fc-switch';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!on;
    cb.setAttribute('role', 'switch');
    var track = document.createElement('span');
    track.className = 'fc-track';
    var knob = document.createElement('span');
    knob.className = 'fc-knob';
    track.appendChild(knob);
    lab.appendChild(cb);
    lab.appendChild(track);
    cb.addEventListener('change', function () {
      /* the choice is painted before the answer, then the answer wins */
      handler(cb.checked, cb);
    });
    return lab;
  }

  function setFeatured(r, wanted, cb, row) {
    if (r.busy) { cb.checked = r.on; return; }
    r.busy = true; cb.disabled = true;
    r.on = wanted;                       /* painted now, corrected by the answer */
    syncRow(r, row,
      row ? row.querySelector('.fc-room') : null,
      row ? row.querySelector('.fc-publish') : null,
      row ? row.querySelector('.fc-mark') : null);
    api('/api/featured', { method: 'POST', body: { id: r.id, on: wanted } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var nowOn = (res.data && typeof res.data.on === 'boolean') ? res.data.on : wanted;
        r.on = nowOn;
        cb.checked = nowOn;
        syncRow(r, row,
          row ? row.querySelector('.fc-room') : null,
          row ? row.querySelector('.fc-publish') : null,
          row ? row.querySelector('.fc-mark') : null);
        syncFeatured(r, nowOn);
        setState('');
      })
      .catch(function (e) {
        r.on = !wanted;
        cb.checked = !wanted;
        syncRow(r, row,
          row ? row.querySelector('.fc-room') : null,
          row ? row.querySelector('.fc-publish') : null,
          row ? row.querySelector('.fc-mark') : null);
        var m = say('التغيير ماوصلش للسيرفر.');
        if (e.message === 'not_owner') m = say('الجلسة مش جلسة المالك.');
        else if (e.message === 'csrf') m = say('رمز الحماية (x-csrf) ناقص، فالسيرفر رفض.');
        else if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
        setState(m, 'error');
      })
      .then(function () { r.busy = false; cb.disabled = false; });
  }

  function syncFeatured(r, on) {
    var list = data.featured || [];
    var i = -1;
    for (var k = 0; k < list.length; k++) { if (String(list[k].id) === String(r.id)) { i = k; break; } }
    if (on && i < 0) list.unshift({ id: r.id, added_at: Date.now() });
    if (!on && i > -1) list.splice(i, 1);
    data.featured = list;
    paintCommunity();
    paintNewsCount();
  }

  /* ---------- section 3: the two message streams ---------- */
  function threadsOf(kind) {
    var all = data.threads || [];
    return all.filter(function (t) {
      var isComment = t.source === 'comment' || t.kind === 'comment' || t.stream === 'community';
      return kind === 'comment' ? isComment : !isComment;
    });
  }

  function paintMessages() {
    var tabs = $('ds-tabs');
    var box = $('ds-msgs');
    if (!box || !tabs) return;
    var priv = threadsOf('private').length;
    var comm = threadsOf('comment').length;
    tabs.innerHTML = '';
    [['private', say('خاصة'), priv], ['comment', say('تعليقات الكوميونيتي'), comm]].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cm-tab' + (stream === t[0] ? ' is-on' : '');
      b.textContent = t[1] + ' (' + t[2] + ')';
      b.addEventListener('click', function () { stream = t[0]; openThread = null; paintMessages(); });
      tabs.appendChild(b);
    });

    box.innerHTML = '';
    var rows = threadsOf(stream);
    if (!rows.length) {
      box.appendChild(note(stream === 'comment'
        ? say('مفيش تعليقات على الأخبار في القايمة دي — التعليقات بتتخزن في مشروع Apps Script v7 مش في نفس الـAPI، فالقسم ده هيفضل فاضي لحد ما يتوصل.')
        : say('مفيش رسايل خاصة لسه.')));
      return;
    }
    rows.forEach(function (t) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'ds-thread' + (t.unread ? ' is-new' : '') + (openThread === t.id ? ' is-open' : '');
      var top = document.createElement('span');
      top.className = 'ds-thread-top';
      top.appendChild(span(t.subject || say('(بدون موضوع)')));
      top.appendChild(span(dateText(t.last_at)));
      card.appendChild(top);
      var prev = document.createElement('span');
      prev.className = 'ds-thread-prev';
      prev.textContent = String(t.last_body || t.preview || '').slice(0, 120);
      card.appendChild(prev);
      card.addEventListener('click', function () { openThread = t.id; paintMessages(); paintThread(); });
      box.appendChild(card);
    });
  }

  function paintThread() {
    var box = $('ds-thread');
    if (!box) return;
    box.innerHTML = '';
    if (!openThread) { box.hidden = true; return; }
    box.hidden = false;
    var t = (data.threads || []).filter(function (x) { return String(x.id) === String(openThread); })[0] || {};
    var head = document.createElement('div');
    head.className = 'ds-thread-head';
    head.textContent = t.subject || say('المحادثة');
    box.appendChild(head);

    var msgs = document.createElement('div');
    msgs.className = 'ds-thread-msgs';
    msgs.textContent = say('بنجيب الرسايل…');
    box.appendChild(msgs);

    api('/api/thread/' + encodeURIComponent(openThread)).then(function (res) {
      msgs.innerHTML = '';
      var list = (res.data && (res.data.messages || res.data.items)) || [];
      if (!list.length) { msgs.appendChild(note(say('مفيش رسايل في المحادثة دي.'))); }
      list.forEach(function (m) {
        var b = document.createElement('div');
        b.className = 'ds-msg ' + (m.dir === 'out' ? 'is-out' : 'is-in');
        var who = document.createElement('span');
        who.className = 'ds-msg-who';
        who.textContent = (m.who || (m.dir === 'out' ? say('أنا') : say('زائر'))) + ' · ' + dateText(m.at);
        b.appendChild(who);
        var p = document.createElement('p');
        p.textContent = m.body || '';
        b.appendChild(p);
        msgs.appendChild(b);
      });
      if (stream === 'comment') {
        msgs.appendChild(note(say('الرد على تعليق بيتبعت على الـApps Script v7، وده مش متوصل من الصفحة دي لسه.')));
      }
    }).catch(function () { msgs.textContent = say('مش قادر أجيب الرسايل.'); });

    var form = document.createElement('div');
    form.className = 'ds-reply';
    var ta = document.createElement('textarea');
    ta.rows = 2;
    ta.placeholder = say('اكتب ردك…');
    var send = document.createElement('button');
    send.type = 'button';
    send.className = 'cm-btn cm-btn-sm';
    send.textContent = say('إرسال');
    send.addEventListener('click', function () {
      var text = ta.value.trim();
      if (!text) return;
      send.disabled = true;
      api('/api/reply', { method: 'POST', body: { thread_id: openThread, body: text } })
        .then(function (res) {
          if (!res.ok) throw new Error((res.data && res.data.error) || 'http_' + res.status);
          ta.value = '';
          paintThread();
        })
        .catch(function (e) { setState(say('الرد ماوتبعتش ({why}).', { why: e.message }), 'error'); })
        .then(function () { send.disabled = false; });
    });
    form.appendChild(ta);
    form.appendChild(send);
    box.appendChild(form);
  }

  /* ---------- section 4: what is in the community now ---------- */
  function paintCommunity() {
    var box = $('ds-community');
    if (!box) return;
    box.innerHTML = '';
    var byId = {};
    (data.feed || []).forEach(function (it) { byId[idOf(it)] = it; });
    var list = data.featured || [];
    if (!list.length) { box.appendChild(note(say('مفيش خبر في الكوميونيتي دلوقتي. اختار من قسم الأخبار.'))); return; }
    list.forEach(function (f) {
      var it = byId[String(f.id)] || null;
      var rawId = String(f.id || '');
      var urlGuess = /^Story\s+(https?:\/\/.+)$/i.test(rawId) ? rawId.replace(/^Story\s+/i, '').trim() : (/^https?:\/\//i.test(rawId) ? rawId : '');
      var row = document.createElement('div');
      row.className = 'fc-row is-on';
      var main = document.createElement('div');
      main.className = 'fc-main';
      var a = document.createElement('a');
      a.className = 'fc-title';
      a.href = (it && it.u) || urlGuess || '#';
      a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = (it && it.t) || f.title || (urlGuess ? shortUrl(urlGuess) : say('خبر {id}', { id: rawId }));
      main.appendChild(a);
      var meta = document.createElement('div');
      meta.className = 'fc-meta';
      meta.appendChild(span(say('اتضاف {when}', { when: dateText(f.added_at) })));
      main.appendChild(meta);
      row.appendChild(main);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'cm-btn cm-btn-ghost cm-btn-sm';
      rm.textContent = say('إزالة');
      rm.addEventListener('click', function () {
        setFeatured({ id: String(f.id) }, false, { checked: true, disabled: false }, row);
      });
      row.appendChild(rm);
      box.appendChild(row);
    });
  }

  /* ---------- section 5: followers & newsletter subscribers --------------- */
  function paintFollowers() {
    var box = $('ds-followers');
    var totalEl = $('ds-followers-total');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(note(say('بنجيب المشتركين…')));
    api('/api/subscribers?limit=200').then(function (res) {
      box.innerHTML = '';
      if (!res.ok) {
        if (totalEl) totalEl.textContent = '—';
        box.appendChild(note(say('قايمة المشتركين مش متاحة من الفرونت إند. الاشتراك بيتسجل في Follow-submit، ومفيش راوت بيرجّعها للصفحة دلوقتي (الرد: {code}). القسم ده هيفضل كده لحد ما الباك إند يضيف راوت للمالك.', { code: res.status })));
        return;
      }
      var list = (res.data && (res.data.subscribers || res.data.items)) || [];
      var total = (res.data && typeof res.data.total === 'number') ? res.data.total : list.length;
      if (totalEl) totalEl.textContent = String(total);
      if (!list.length) { box.appendChild(note(say('مفيش مشتركين في القايمة.'))); return; }
      var count = document.createElement('div');
      count.className = 'ds-follow-count';
      count.textContent = sayN('{n} مشترك', total);
      box.appendChild(count);
      list.forEach(function (s) {
        var r = document.createElement('div');
        r.className = 'ds-follow';
        var mail = (s && (s.email || s.address)) ? (s.email || s.address) : String(s);
        var parts = [mail];
        if (s && s.name) parts.push(s.name);
        if (s && s.interests) parts.push(s.interests);
        if (s && s.slot) parts.push(s.slot);
        var when = s && (s.at || s.created_at) ? dateText(s.at || s.created_at) : '';
        if (when) parts.push(when);
        r.textContent = parts.join(' · ');
        box.appendChild(r);
      });
    });
  }

  function paintNewsCount() {
    var el = $('ds-news-count');
    if (el) el.textContent = sayN('{n} خبر', (data.feed || []).length);
  }

  function span(text) { var s = document.createElement('span'); s.textContent = text; return s; }
  function dwellText(ms) {
    var n = Number(ms) || 0;
    if (n < 1000) return say('0 ث');
    var sec = Math.round(n / 1000);
    if (sec < 60) return sayN('{n} ث', sec);
    return sayN('{n} د', Math.round(sec / 60));
  }
  function note(text) { var p = document.createElement('p'); p.className = 'cm-note'; p.textContent = text; return p; }

  /* ---------- «النشاط»: the owner's activity panel ----------
     Built on GET /api/owner/activity (credentials included). The panel is drawn
     at once, with dashes, and the answer replaces them: nothing waits on the
     network to appear. A 401/403 is one quiet line, never a broken panel.
     No email address is ever shown: names only, and «زائر» when there is no
     name. Refreshed every 60s while the tab is visible. */
  var ACT = {
    range: 'today',
    data: null,
    timer: 0,
    names: { ai: say('الذكاء الاصطناعي'), cyber: say('الأمن السيبراني'), tech: say('التكنولوجي') },
    types: {
      comment: { label: say('تعليق'), icon: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.2 9.2 0 0 1-3.3-.6L4 20.5l1.3-3.6A8.3 8.3 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>' },
      reaction: { label: say('تفاعل'), icon: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"/>' },
      room_post: { label: say('منشور في غرفة'), icon: '<path d="M4 4h16v11H8l-4 4z"/>' },
      suggestion: { label: say('اقتراح'), icon: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>' }
    }
  };

  function actIcon(type) {
    var t = ACT.types[type] || ACT.types.comment;
    return '<svg class="ds-act-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t.icon + '</svg>';
  }

  function agoText(at) {
    if (!at) return '';
    var t = typeof at === 'number' ? at : Date.parse(at);
    if (isNaN(t)) return '';
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 45) return say('الآن');
    if (s < 90) return say('قبل دقيقة');
    var m = Math.round(s / 60);
    if (m < 60) return sayN('قبل {n} دقيقة', m);
    var h = Math.round(m / 60);
    if (h < 24) return sayN('قبل {n} ساعة', h);
    var d = Math.round(h / 24);
    if (d === 1) return say('أمس');
    if (d < 30) return sayN('قبل {n} يوم', d);
    return dateText(at);
  }

  function shortUrl(u) {
    if (!u) return '';
    try {
      var x = new URL(u, location.href);
      var p = x.pathname.replace(/\/$/, '');
      var tail = p.split('/').filter(Boolean).pop() || x.hostname;
      try { tail = decodeURIComponent(tail); } catch (dErr) {}
      tail = tail.replace(/[-_]+/g, ' ').replace(/\.(html?|php)$/i, '');
      if (tail.length > 52) tail = tail.slice(0, 52) + '…';
      return tail;
    } catch (e) { return String(u).slice(0, 52); }
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function actTotals() {
    var d = ACT.data;
    if (!d || !d.totals) return null;
    return d.totals[ACT.range] || d.totals.today || null;
  }

  function paintActTiles() {
    var box = $('ds-act-tiles');
    if (!box) return;
    var t = actTotals();
    var rows = [
      { k: 'signups', label: say('تسجيلات جديدة') },
      { k: 'comments', label: say('تعليقات') },
      { k: 'reactions', label: say('تفاعلات') },
      { k: 'room_posts', label: say('منشورات الغرف') },
      { k: 'suggestions', label: say('اقتراحات') },
      { k: 'all', label: say('مجموع التفاعلات') }
    ];
    var sum = 0;
    if (t) sum = (t.comments || 0) + (t.reactions || 0) + (t.room_posts || 0) + (t.suggestions || 0);
    box.innerHTML = '';
    rows.forEach(function (r) {
      var v = r.k === 'all' ? sum : (t ? t[r.k] : null);
      var card = el('div', 'ds-act-tile');
      card.appendChild(el('span', 'ds-act-num', v === null || v === undefined ? '—' : String(v)));
      card.appendChild(el('span', 'ds-act-label', r.label));
      box.appendChild(card);
    });
  }

  function paintActLists() {
    var d = ACT.data;
    var su = $('ds-act-signups');
    var it = $('ds-act-interactions');
    if (!su || !it) return;
    su.innerHTML = '';
    it.innerHTML = '';
    if (!d) {
      su.appendChild(el('p', 'ds-act-empty', '…'));
      it.appendChild(el('p', 'ds-act-empty', '…'));
      return;
    }
    var signups = d.latest_signups || [];
    if (!signups.length) su.appendChild(el('p', 'ds-act-empty', say('محدش سجّل في الفترة دي.')));
    signups.slice(0, 8).forEach(function (x) {
      var row = el('div', 'ds-act-row');
      row.appendChild(el('span', 'ds-act-who', (x && x.name) ? x.name : say('زائر')));
      row.appendChild(el('span', 'ds-act-when', agoText(x && x.at)));
      su.appendChild(row);
    });

    var list = d.latest_interactions || [];
    if (!list.length) it.appendChild(el('p', 'ds-act-empty', say('مفيش تفاعلات في الفترة دي.')));
    list.slice(0, 10).forEach(function (x) {
      x = x || {};
      var type = ACT.types[x.type] ? x.type : 'comment';
      var row = el('div', 'ds-act-row ds-act-row--int');
      var ico = el('span', 'ds-act-badge ds-act-badge--' + type);
      ico.innerHTML = actIcon(type);
      ico.setAttribute('title', ACT.types[type].label);
      row.appendChild(ico);
      var mid = el('span', 'ds-act-mid');
      mid.appendChild(el('span', 'ds-act-who', x.name ? x.name : say('زائر')));
      var what;
      if (type === 'room_post' || (!x.story_url && x.room_slug)) {
        what = el('span', 'ds-act-what', ACT.names[x.room_slug] || say('غرفة'));
      } else if (x.story_url) {
        what = el('a', 'ds-act-what', shortUrl(x.story_url));
        what.href = x.story_url;
        what.target = '_blank';
        what.rel = 'noopener';
      } else {
        what = el('span', 'ds-act-what', ACT.types[type].label);
      }
      mid.appendChild(what);
      row.appendChild(mid);
      row.appendChild(el('span', 'ds-act-when', agoText(x.at)));
      it.appendChild(row);
    });
  }

  function paintActSessions() {
    var n = $('ds-act-sessions');
    if (!n) return;
    var d = ACT.data;
    var v = d ? d.active_signed_in_sessions_15m : null;
    n.textContent = (v === null || v === undefined) ? '—' : String(v);
  }

  function paintActivity() {
    paintActTiles();
    paintActSessions();
    paintActLists();
  }

  function actLine(text) {
    var p = $('ds-act-line');
    if (!p) return;
    if (!text) { p.hidden = true; p.textContent = ''; return; }
    p.hidden = false;
    p.textContent = text;
  }

  function loadActivity(quiet) {
    paintActivity();                 /* drawn first, the answer only fills it */
    api('/api/owner/activity').then(function (res) {
      if (!res.ok) {
        if (quiet) { liveFailed(); return; }
        if (res.status === 401 || res.status === 403) {
          actLine(say('النشاط بيظهر لحساب المالك بس.'));
        } else {
          actLine(say('تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.'));
        }
        return;
      }
      var d = res.data || {};
      if (d.is_owner === false) { actLine(say('النشاط بيظهر لحساب المالك بس.')); return; }
      actLine('');
      ACT.data = d;
      paintActivity();
    }).catch(function () {
      if (quiet) { liveFailed(); return; }
      actLine(say('تعذّر تحديث النشاط دلوقتي — هيجرّب تاني لوحده.'));
    });
  }

  /* =====================================================================
     المستخدمون — registered people, read from GET /api/owner/users
     {ok,total,limit,offset,next_offset,users:[{email,public_name,created_at,
     last_login_at,login_count,last_seen_at}]}. Dates are epoch ms; the public
     name and the two "last" dates may be null. Search filters what is loaded,
     and «تحميل المزيد» follows next_offset.
     ===================================================================== */
  var USERS = { rows: [], total: 0, offset: 0, next: null, q: '', loading: false, loaded: false, busy: false };

  function arDate(ms, withTime) {
    if (!ms) return '—';
    var d = new Date(Number(ms));
    if (isNaN(d.getTime())) return '—';
    try {
      var dl = dateLoc();
      return d.toLocaleDateString(dl, { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' })
        + (withTime ? ' · ' + d.toLocaleTimeString(dl, { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }) : '');
    } catch (e) { return d.toISOString().slice(0, 10); }
  }

  function usersMsg(text, kind) {
    var el = $('ds-users-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.setAttribute('data-kind', kind || '');
  }

  function loadUsers(more, quiet) {
    if (USERS.loading) return;
    USERS.loading = true;
    var offset = more ? (USERS.next || 0) : 0;
    api('/api/owner/users?limit=50&offset=' + offset)
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) {
          var code = (res.data && res.data.error) || ('http_' + res.status);
          throw new Error(code);
        }
        var d = res.data || {};
        var list = Array.isArray(d.users) ? d.users : [];
        USERS.rows = more ? USERS.rows.concat(list) : list;
        USERS.total = typeof d.total === 'number' ? d.total : USERS.rows.length;
        USERS.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
        USERS.loaded = true;
        usersMsg('');
        paintUsers();
        txt('ds-stat-users', String(USERS.total));
      })
      .catch(function (e) {
        var m = say('قائمة المستخدمين ماوصلتش.');
        if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
        else if (e.message === 'not_owner') m = say('الجلسة مش جلسة المالك.');
        if (quiet) { liveFailed(); return; }
        usersMsg(m, 'error');
        paintUsers();
      })
      .then(function () { USERS.loading = false; });
  }

  function paintUsers() {
    var body = $('ds-users-body');
    if (!body) return;
    var q = norm(USERS.q);
    var rows = USERS.rows.filter(function (u) {
      if (!q) return true;
      return norm(u.email).indexOf(q) > -1 || norm(u.public_name).indexOf(q) > -1;
    });
    var tot = $('ds-users-total');
    if (tot) tot.textContent = USERS.loaded ? String(USERS.total) : '—';
    var cnt = $('ds-users-count');
    if (cnt) cnt.textContent = q
      ? say('{shown} من {total} محمّل', { shown: rows.length, total: USERS.rows.length })
      : sayN('{n} محمّل', USERS.rows.length);
    body.innerHTML = '';
    if (!rows.length) {
      var tr0 = document.createElement('tr');
      var td0 = document.createElement('td');
      td0.colSpan = 7;
      td0.className = 'ds-users-skel';
      td0.textContent = USERS.loaded ? say('مفيش مستخدمين مطابقين.') : say('بنجهّز القائمة…');
      tr0.appendChild(td0);
      body.appendChild(tr0);
    } else {
      rows.forEach(function (u) {
        var tr = document.createElement('tr');
        var mail = document.createElement('td');
        mail.className = 'ds-u-mail';
        mail.textContent = u.email || '—';
        mail.title = u.email || '';   /* the whole address on hover, the cell stays one line */
        tr.appendChild(mail);
        var nm = document.createElement('td');
        nm.className = 'ds-u-name';
        /* the name opens that person's own page: their profile and their
           logins, comments, reactions, messages and room posts */
        var open = document.createElement('button');
        open.type = 'button';
        open.className = 'ds-u-open';
        open.textContent = u.public_name || u.email || '—';
        open.title = say('افتح نشاط المستخدم');
        open.addEventListener('click', function () { openUser(u); });
        nm.appendChild(open);
        tr.appendChild(nm);
        var c = document.createElement('td');
        c.textContent = arDate(u.created_at);
        tr.appendChild(c);
        var ll = document.createElement('td');
        ll.textContent = arDate(u.last_login_at, true);
        tr.appendChild(ll);
        var lc = document.createElement('td');
        lc.className = 'ds-u-num';
        lc.textContent = (typeof u.login_count === 'number') ? String(u.login_count) : '—';
        tr.appendChild(lc);
        var ls = document.createElement('td');
        ls.textContent = arDate(u.last_seen_at, true);
        tr.appendChild(ls);
        var st = document.createElement('td');
        st.className = 'ds-u-status';
        var acts = document.createElement('div');
        acts.className = 'ds-u-actions';
        var blocked = u.status === 'blocked';
        var badge = document.createElement('span');
        badge.className = 'ds-u-badge ' + (blocked ? 'is-blocked' : 'is-active');
        badge.textContent = blocked ? say('موقوف') : say('نشط');
        acts.appendChild(badge);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ds-u-block ds-u-btn ' + (blocked ? 'is-unblock' : 'is-block');
        btn.textContent = blocked ? say('رجّع الحساب') : say('إيقاف');
        btn.title = blocked ? say('يرجع الحساب يقدر يدخل تاني') : say('يمنع الحساب من الدخول ويقفل جلسته الحالية');
        btn.addEventListener('click', function () { toggleBlock(u, btn); });
        acts.appendChild(btn);
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'ds-u-del ds-u-btn is-anon';
        del.textContent = say('حذف');
        del.title = say('حذف الحساب مع إخفاء الهوية: المحتوى يفضل، والاسم والإيميل بيتشالوا');
        del.addEventListener('click', function () { anonymizeAccount(u, del); });
        acts.appendChild(del);
        var pur = document.createElement('button');
        pur.type = 'button';
        pur.className = 'ds-u-purge ds-u-btn is-purge';
        pur.textContent = say('مسح نهائي');
        pur.title = say('مسح كامل للبيانات من القاعدة، مفيش رجوع');
        pur.addEventListener('click', function () { purgeAccount(u, pur); });
        acts.appendChild(pur);
        st.appendChild(acts);
        tr.appendChild(st);
        body.appendChild(tr);
      });
    }
    var empty = $('ds-users-empty');
    if (empty) empty.hidden = true;
    var wrap = $('ds-users-more-wrap');
    if (wrap) wrap.hidden = !(USERS.next !== null && USERS.next !== undefined);
  }

  /* block / unblock one account: POST /api/owner/user/block or /unblock.
     Blocking also revokes that person's live sessions on the server, so the
     next request from their open tab is refused. Nothing is deleted. */
  function toggleBlock(u, btn) {
    if (USERS.busy) return;
    var blocking = u.status !== 'blocked';
    var who = u.email || u.public_name || say('الحساب');
    var ask = blocking
      ? say('إيقاف {who}؟ مش هيقدر يدخل الموقع، وجلسته الحالية هتتقفل حالاً. البيانات بتفضل زي ما هي.', { who: who })
      : say('إرجاع {who}؟ هيقدر يدخل تاني عادي.', { who: who });
    if (!window.confirm(ask)) return;
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api(blocking ? '/api/owner/user/block' : '/api/owner/user/unblock', {
      method: 'POST',
      body: blocking ? { id: u.id, reason: '' } : { id: u.id }
    }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) {
        throw new Error((res.data && res.data.error) || ('http_' + res.status));
      }
      u.status = blocking ? 'blocked' : 'active';
      usersMsg(blocking ? say('تم إيقاف {who}.', { who: who }) : say('تم إرجاع {who}.', { who: who }), 'ok');
      paintUsers();
    }).catch(function (e) {
      var m = say('الإجراء ماتنفذش.');
      if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
      else if (e.message === 'not_owner') m = say('الجلسة مش جلسة المالك.');
      else if (e.message === 'csrf') m = say('رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.');
      else if (e.message === 'cannot_block_self') m = say('مش ينفع توقف حسابك انت.');
      else if (e.message === 'cannot_block_owner') m = say('مش ينفع توقف حساب مالك تاني.');
      else if (e.message === 'not_found') m = say('الحساب مش موجود في القاعدة.');
      usersMsg(m, 'error');
      btn.disabled = false;
      btn.textContent = old;
    }).then(function () { USERS.busy = false; });
  }

  /* حذف = إخفاء الهوية: المحتوى يفضل، والهوية تروح. مسح نهائي = إزالة كاملة.
     الاتنين على السيرفر، وكل واحد بيرجّع mode يوضّح اللي حصل. */
  function anonymizeAccount(u, btn) {
    if (USERS.busy) return;
    var who = u.email || u.public_name || say('الحساب');
    var ask = say('حذف حساب {who}؟ (إخفاء الهوية)\n\nالاسم بيبقى «عضو محذوف» والإيميل بيتشال، والجلسات والأكواد بتتمسح، ومش هيقدر يدخل تاني.\nتعليقاته ورسايله بتفضل موجودة لكن من غير اسمه.\n\nلو فيه احتمال إنه يطلب مسح كامل بعد كده، استخدم «مسح نهائي» من الأول.', { who: who });
    if (!window.confirm(ask)) return;
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/user/anonymize', { method: 'POST', body: { id: u.id } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
        usersMsg(say('تم حذف {who} مع إخفاء الهوية — المحتوى فضل، والاسم والإيميل اتشالوا.', { who: who }), 'ok');
        loadUsers(false);
      })
      .catch(function (e) { failDelete(e, btn, old, who); });
  }

  function purgeAccount(u, btn) {
    if (USERS.busy) return;
    var who = u.email || u.public_name || say('الحساب');
    var ask = say('مسح نهائي لحساب {who}؟\n\nده بيمسح التعليقات ورسايل الغرف والمحادثات والاقتراحات وسجل الحساب كله من القاعدة.\nمفيش رجوع بعد كده.', { who: who });
    if (!window.confirm(ask)) return;
    var typed = window.prompt(say('اكتب «مسح نهائي» للتأكيد'));
    if (!typed || typed.trim() !== say('مسح نهائي')) { usersMsg(say('المسح النهائي اتلغى — مفيش حاجة اتغيرت.'), 'error'); return; }
    USERS.busy = true;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/user/purge', { method: 'POST', body: { id: u.id, confirm: 'delete_everything' } })
      .then(function (res) {
        if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
        usersMsg(say('تم المسح النهائي لحساب {who} — البيانات اتشالت من القاعدة.', { who: who }), 'ok');
        loadUsers(false);
      })
      .catch(function (e) { failDelete(e, btn, old, who); });
  }

  function failDelete(e, btn, old, who) {
    var m = say('الإجراء ماتنفذش.');
    if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
    else if (e.message === 'not_owner') m = say('الجلسة مش جلسة المالك.');
    else if (e.message === 'csrf') m = say('رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.');
    else if (e.message === 'cannot_delete_self') m = say('مش ينفع تحذف حسابك انت.');
    else if (e.message === 'cannot_delete_owner') m = say('مش ينفع تحذف حساب مالك تاني.');
    else if (e.message === 'confirm_required') m = say('التأكيد ناقص — مفيش حاجة اتغيرت.');
    else if (e.message === 'not_found') m = say('الحساب مش موجود في القاعدة.');
    usersMsg(m, 'error');
    btn.disabled = false;
    btn.textContent = old;
    USERS.busy = false;
  }

  /* ---------- محادثات الزوار -----------------------------------------------
     GET /api/owner/chat?kind=all|member|anon -> {conversations:[{conversation_id,
     visitor, signed_in, email, anon_id, turns, started_at, last_at,
     first_question, messages:[{at,page,question,reply,status}]}]} */
  var CHAT = { kind: 'all', rows: [] };

  function chatSay(ar, en, fr) {
    var l = lang();
    return l === 'en' ? en : (l === 'fr' ? fr : ar);
  }

  function paintChats() {
    var host = $('ds-chat-list');
    var cnt = $('ds-chat-count');
    if (cnt) cnt.textContent = CHAT.rows.length ? String(CHAT.rows.length) : '';
    if (!host) return;
    host.textContent = '';
    if (!CHAT.rows.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = chatSay('مفيش محادثات في الفلتر ده.', 'No conversations in this filter.', 'Aucune conversation dans ce filtre.');
      host.appendChild(p0);
      return;
    }
    CHAT.rows.forEach(function (c) {
      var wrap = document.createElement('div');
      wrap.className = 'ds-chat-item';
      var head = document.createElement('button');
      head.type = 'button';
      head.className = 'ds-chat-head';
      var who = document.createElement('b');
      who.className = 'ds-chat-who';
      who.textContent = c.visitor || (c.signed_in ? chatSay('عضو', 'Member', 'Membre') : chatSay('زائر', 'Visitor', 'Visiteur'));
      if (c.email) who.title = c.email;
      head.appendChild(who);
      var q = document.createElement('span');
      q.className = 'ds-chat-q';
      q.textContent = String(c.first_question || '').slice(0, 90);
      head.appendChild(q);
      var meta = document.createElement('span');
      meta.className = 'ds-chat-meta';
      meta.textContent = arNo(c.turns) + ' · ' + arDate(c.last_at, true);
      head.appendChild(meta);
      wrap.appendChild(head);
      var body = document.createElement('div');
      body.className = 'ds-chat-body';
      body.hidden = true;
      head.addEventListener('click', function () {
        var open = !body.hidden;
        body.hidden = open;
        if (!open && !body.getAttribute('data-filled')) {
          (c.messages || []).forEach(function (m) {
            var row = document.createElement('div');
            row.className = 'ds-chat-turn';
            var qq = document.createElement('div');
            qq.className = 'ds-chat-turn-q';
            qq.textContent = m.question || '';
            row.appendChild(qq);
            if (m.reply) {
              var rr = document.createElement('div');
              rr.className = 'ds-chat-turn-r';
              rr.textContent = m.reply;
              row.appendChild(rr);
            }
            var foot = document.createElement('div');
            foot.className = 'ds-chat-turn-f';
            var bits = [arDate(m.at, true)];
            if (m.page) bits.push(m.page);
            if (m.status && m.status !== 'ok') {
              var stLbl = m.status === 'refused' ? chatSay('مرفوض', 'refused', 'refusé')
                : (m.status === 'local_answer' ? chatSay('رد فوري', 'instant reply', 'réponse instantanée')
                : chatSay('خطأ', 'error', 'erreur'));
              bits.push(stLbl);
            }
            foot.textContent = bits.join(' · ');
            row.appendChild(foot);
            body.appendChild(row);
          });
          body.setAttribute('data-filled', '1');
        }
      });
      wrap.appendChild(body);
      host.appendChild(wrap);
    });
  }

  function loadChats(kind) {
    CHAT.kind = kind || CHAT.kind;
    return api('/api/owner/chat?kind=' + encodeURIComponent(CHAT.kind) + '&limit=30').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      CHAT.rows = Array.isArray(res.data.conversations) ? res.data.conversations : [];
      paintChats();
    }).catch(function (e) {
      var host = $('ds-chat-list');
      if (host) {
        host.textContent = '';
        var p = document.createElement('p');
        p.className = 'cm-note';
        p.textContent = chatSay('المحادثات مش متاحة دلوقتي', 'Conversations are not available right now', 'Conversations indisponibles pour le moment') + ' (' + e.message + ').';
        host.appendChild(p);
      }
    });
  }

  function startChats() {
    var bar = $('ds-chat-filters');
    if (bar && bar.getAttribute('data-wired') !== '1') {
      bar.setAttribute('data-wired', '1');
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('.ds-chat-chip');
        if (!b) return;
        Array.prototype.forEach.call(bar.querySelectorAll('.ds-chat-chip'), function (x) { x.classList.toggle('is-on', x === b); });
        loadChats(b.getAttribute('data-kind') || 'all');
      });
    }
    loadChats('all');
  }

  /* ---------- طابور الأخبار ------------------------------------------------
     GET /api/owner/news-queue -> {status, counts:{pending,published}, items:[]}
     POST /api/owner/news-queue/publish {id} -> ينشر الخبر في غرفة قسمه */
  var SECTOR_AR = { ai: say('الذكاء الاصطناعي'), cyber: say('الأمن السيبراني'), tech: say('التكنولوجيا') };
  function hasArabic(text) { return /[\u0600-\u06FF]/.test(String(text || '')); }
  /* العنوان لازم عربي: لو العنوان الأصلي مش عربي، العربي يبقى هو العنوان
     والأصلي ينزل سطر تحته — نفس قاعدة كارت الخبر في الموقع */
  function headingOf(it) {
    var titleAr = hasArabic(it.title);
    var sumAr = hasArabic(it.summary);
    var head = titleAr ? it.title : (sumAr ? it.summary : it.title);
    var second = titleAr ? (it.summary || '') : (sumAr ? it.title : (it.summary || ''));
    return { head: head || '', second: second || '', headAr: hasArabic(head) };
  }

  function newsMsg(text, kind) {
    var el = $('ds-news-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    if (kind) el.setAttribute('data-kind', kind); else el.removeAttribute('data-kind');
  }

  function paintNewsQueue(d) {
    var host = $('ds-news-list');
    /* its own id: the publish section already owns ds-news-count, and two
       elements with one id leave one of the two counts blank (Dec 2026) */
    var cnt = $('ds-queue-count');
    var items = (d && d.items) || [];
    if (cnt) {
      var c = (d && d.counts) || {};
      cnt.textContent = say('{p} مستني · {q} اتنشر', { p: c.pending || 0, q: c.published || 0 });
    }
    if (!host) return;
    host.textContent = '';
    if (!items.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = say('الطابور فاضي دلوقتي.');
      host.appendChild(p0);
      return;
    }
    items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'ds-news-row';
      var main = document.createElement('div');
      main.style.cssText = 'flex:1;min-width:0';
      var hd = headingOf(it);
      var t = document.createElement('a');
      t.className = 'ds-news-link';
      t.href = /^https?:\/\//i.test(String(it.url || '')) ? it.url : '#';
      t.target = '_blank';
      t.rel = 'noopener noreferrer';
      t.textContent = hd.head || '—';
      t.setAttribute('dir', hd.headAr ? 'rtl' : 'ltr');
      main.appendChild(t);
      if (hd.second) {
        var sub = document.createElement('div');
        sub.className = 'ds-news-sub';
        sub.textContent = hd.second;
        sub.setAttribute('dir', hasArabic(hd.second) ? 'rtl' : 'ltr');
        main.appendChild(sub);
      }
      var meta = document.createElement('div');
      meta.className = 'ds-news-meta';
      var bits = [];
      bits.push(SECTOR_AR[it.sector] || it.sector || '—');
      if (it.source) bits.push(it.source);
      if (it.importance) bits.push(say('أهمية {n}', { n: arNo(it.importance) }));
      if (it.published_at) bits.push(arDate(it.published_at, true));
      meta.textContent = bits.join(' · ');
      main.appendChild(meta);
      row.appendChild(main);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cm-btn cm-btn-sm';
      btn.textContent = say('انشر');
      btn.addEventListener('click', function () { publishNews(it, btn); });
      row.appendChild(btn);
      host.appendChild(row);
    });
  }

  function loadNewsQueue() {
    return api('/api/owner/news-queue?limit=60').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      paintNewsQueue(res.data);
    }).catch(function (e) {
      var host = $('ds-news-list');
      if (host) {
        host.textContent = '';
        var p = document.createElement('p');
        p.className = 'cm-note';
        p.textContent = say('الطابور مش متاح دلوقتي ({why}).', { why: e.message === 'session_invalid' ? say('الجلسة انتهت') : (e.message === 'not_owner' ? say('الجلسة مش جلسة مالك') : e.message) });
        host.appendChild(p);
      }
    });
  }

  function publishNews(it, btn) {
    if (btn.disabled) return;
    var where = SECTOR_AR[it.sector] || say('غرفة القسم');
    if (!window.confirm(say('انشر «{title}» في {where}؟', { title: it.title || say('الخبر'), where: where }))) return;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = '…';
    api('/api/owner/news-queue/publish', { method: 'POST', body: { id: it.id } }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      var slug = res.data && res.data.published && res.data.published.room ? res.data.published.room.slug : '';
      newsMsg(say('اتنشر في {where}.', { where: SECTOR_AR[slug] || where }), 'ok');
      loadNewsQueue();
    }).catch(function (e) {
      var m = say('مانشرش.');
      if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
      else if (e.message === 'not_owner') m = say('الجلسة مش جلسة مالك.');
      else if (e.message === 'csrf') m = say('رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة.');
      else if (e.message === 'already_published') m = say('الخبر ده اتنشر خلاص.');
      else if (e.message === 'story_already_published') m = say('الخبر موجود في الغرفة بالفعل.');
      newsMsg(m, 'error');
      btn.disabled = false;
      btn.textContent = old;
    });
  }

  function startNewsQueue() {
    loadNewsQueue();
  }

  /* ---------- the four hero numbers --------------------------------------
     GET /api/site-stats is public and returns exactly {years, trainees,
     programs, conferences, trainees_growing}; POST /api/owner/site-stats is
     owner + CSRF and writes an owner_audit row like every other action. */
  function statsMsg(text, kind) {
    var el = $('ds-stats-msg');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    if (kind) el.setAttribute('data-kind', kind); else el.removeAttribute('data-kind');
  }

  function fillStats(d) {
    if (!d) return;
    var set = function (id, v) { var el = $(id); if (el) el.value = String(v); };
    set('ds-stat-years', d.years);
    set('ds-stat-trainees', d.trainees);
    set('ds-stat-programs', d.programs);
    set('ds-stat-conferences', d.conferences);
    var g = $('ds-stat-growing');
    if (g) g.checked = d.trainees_growing === true;
    var st = $('ds-stats-state');
    if (st) st.textContent = say('محفوظة على السيرفر');
  }

  function loadSiteStats() {
    return api('/api/site-stats').then(function (res) {
      if (!res.ok || !res.data || res.data.ok === false) throw new Error('http_' + res.status);
      fillStats(res.data);
    }).catch(function () {
      var st = $('ds-stats-state');
      if (st) st.textContent = say('مش قادر أقرأ الأرقام دلوقتي');
    });
  }

  function saveSiteStats() {
    var btn = $('ds-stats-save');
    var val = function (id) { var el = $(id); return el ? Number(String(el.value).replace(/[^0-9]/g, '')) : NaN; };
    var body = {
      years: val('ds-stat-years'),
      trainees: val('ds-stat-trainees'),
      programs: val('ds-stat-programs'),
      conferences: val('ds-stat-conferences'),
      trainees_growing: !!($('ds-stat-growing') && $('ds-stat-growing').checked)
    };
    if ([body.years, body.trainees, body.programs, body.conferences].some(function (n) { return !isFinite(n); })) {
      statsMsg(say('في رقم ناقص أو مش صح — كل الأرقام لازم تكون أعداد صحيحة.'), 'error');
      return;
    }
    if (btn) btn.disabled = true;
    statsMsg(say('بنحفظ…'));
    api('/api/owner/site-stats', { method: 'POST', body: body }).then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      fillStats(res.data);
      statsMsg(say('اتحفظت. الموقع هياخد الأرقام الجديدة خلال دقيقة.'), 'ok');
    }).catch(function (e) {
      var m = say('ماتحفظتش.');
      if (e.message === 'session_invalid') m = say('الجلسة انتهت، سجّل الدخول تاني.');
      else if (e.message === 'not_owner') m = say('الجلسة مش جلسة مالك.');
      else if (e.message === 'csrf') m = say('رمز الحماية (x-csrf) ناقص — اعمل تحديث للصفحة وجرب.');
      else if (e.message === 'bad_number') m = say('في رقم مش صح — كل الأرقام لازم تكون أعداد صحيحة موجبة.');
      statsMsg(m, 'error');
    }).then(function () { if (btn) btn.disabled = false; });
  }

  function startSiteStats() {
    loadSiteStats();
    var btn = $('ds-stats-save');
    if (btn && btn.getAttribute('data-wired') !== '1') {
      btn.setAttribute('data-wired', '1');
      btn.addEventListener('click', saveSiteStats);
    }
  }

  /* ---------- who did what ------------------------------------------------
     GET /api/owner/audit -> {me:{no,email}, owners:[{no,email}], audit:[{at,
     owner_no,email,action,target_type,target_id,target_label,detail}]}.
     The number is identity, not rank: the three owners have the same powers
     and the number is how the other two know which of them acted. */
  var AUDIT = { rows: [], me: null, owners: [], loaded: false };

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function arNo(n) {
    if (lang() !== 'ar') return String(n == null ? '' : n);
    return String(n == null ? '' : n).split('').map(function (ch) {
      return /[0-9]/.test(ch) ? AR_DIGITS[Number(ch)] : ch;
    }).join('');
  }
  var ACT_LABEL = {
    block: say('إيقاف حساب'),
    unblock: say('إرجاع حساب'),
    anonymize: say('حذف بإخفاء الهوية'),
    purge: say('مسح نهائي'),
    comment_delete: say('مسح تعليق'),
    room_message_delete: say('مسح رسالة غرفة'),
    inquiry_meta_save: say('حفظ تصنيفات'),
    site_stats_save: say('تعديل أرقام الصفحة'),
    news_publish_manual: say('نشر خبر يدوي'),
    news_publish_auto: say('نشر خبر تلقائي')
  };

  function loadAudit() {
    return api('/api/owner/audit?limit=40').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      AUDIT.rows = Array.isArray(res.data.audit) ? res.data.audit : [];
      AUDIT.me = res.data.me || null;
      AUDIT.owners = Array.isArray(res.data.owners) ? res.data.owners : [];
      AUDIT.loaded = true;
      paintAudit();
    }).catch(function (e) {
      var host = $('ds-audit-list');
      if (host) {
        host.textContent = '';
        var p = document.createElement('p');
        p.className = 'cm-note';
        p.textContent = say('سجل التصرفات مش متاح دلوقتي ({why}).', { why: e.message === 'session_invalid' ? say('الجلسة انتهت') : (e.message === 'not_owner' ? say('الجلسة مش جلسة مالك') : e.message) });
        host.appendChild(p);
      }
    });
  }

  function paintAudit() {
    var me = $('ds-audit-me');
    if (me) me.textContent = AUDIT.me && AUDIT.me.no ? say('إنت مالك {n}', { n: arNo(AUDIT.me.no) }) : '';
    var badge = $('ds-owner-badge');
    if (badge && AUDIT.me && AUDIT.me.no) {
      badge.hidden = false;
      badge.textContent = say('مالك #{n}', { n: arNo(AUDIT.me.no) });
    }
    var host = $('ds-audit-list');
    if (!host) return;
    host.textContent = '';
    if (!AUDIT.rows.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = say('مفيش تصرفات مسجّلة لسه.');
      host.appendChild(p0);
      return;
    }
    AUDIT.rows.forEach(function (a) {
      var row = document.createElement('div');
      row.className = 'ds-audit-row';
      var who = document.createElement('b');
      who.className = 'ds-audit-who';
      who.textContent = a.owner_no ? say('مالك {n}', { n: arNo(a.owner_no) }) : say('تلقائي');
      who.title = a.email || '';
      row.appendChild(who);
      var act = document.createElement('span');
      act.className = 'ds-audit-act';
      act.textContent = ACT_LABEL[a.action] || a.action || '—';
      row.appendChild(act);
      var what = document.createElement('span');
      what.className = 'ds-audit-what';
      what.textContent = a.target_label || a.target_id || a.target_type || '';
      row.appendChild(what);
      var when = document.createElement('span');
      when.className = 'ds-audit-when';
      when.textContent = arDate(a.at, true);
      row.appendChild(when);
      host.appendChild(row);
    });
  }

  /* ---------- suggestions box & digest health ---------------------------- */
  var SUG = { items: [], unseen: 0 };

  function paintSuggestions() {
    var host = $('ds-sug-list');
    var cnt = $('ds-sug-count');
    var badge = $('ds-sug-badge');
    var mark = $('ds-sug-mark');
    if (cnt) cnt.textContent = SUG.items.length ? say('{u} جديد · {n} الكل', { u: arNo(SUG.unseen), n: arNo(SUG.items.length) }) : '';
    if (badge) { badge.hidden = !SUG.unseen; badge.textContent = SUG.unseen ? String(SUG.unseen) : ''; }
    if (mark) mark.hidden = !SUG.unseen;
    if (!host) return;
    host.textContent = '';
    if (!SUG.items.length) { host.appendChild(note(say('مفيش مقترحات مرسلة لسه.'))); return; }
    SUG.items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'ds-sug-row' + (!it.seen ? ' is-unseen' : '');
      var body = document.createElement('div');
      body.className = 'ds-sug-body';
      body.textContent = it.body || '';
      row.appendChild(body);
      var meta = document.createElement('div');
      meta.className = 'ds-sug-meta';
      var parts = [it.name || say('زائر')];
      if (it.email) parts.push(it.email);
      if (it.page) parts.push(it.page);
      if (it.at) parts.push(arDate(it.at, true));
      meta.textContent = parts.join(' · ');
      row.appendChild(meta);
      host.appendChild(row);
    });
  }

  function loadSuggestions() {
    return api('/api/suggest?limit=100').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      SUG.items = Array.isArray(res.data.items) ? res.data.items : [];
      SUG.unseen = Number(res.data.unseen || 0);
      paintSuggestions();
    }).catch(function (e) {
      var host = $('ds-sug-list');
      if (host) { host.textContent = ''; host.appendChild(note(say('مقترحات الزوار غير متاحة دلوقتي ({why}).', { why: e.message }))); }
    });
  }

  function startSuggestions() {
    var mark = $('ds-sug-mark');
    if (mark && mark.getAttribute('data-wired') !== '1') {
      mark.setAttribute('data-wired', '1');
      mark.addEventListener('click', function () {
        mark.disabled = true;
        api('/api/suggest/seen', { method: 'POST', body: {} }).then(function () { return loadSuggestions(); })
          .catch(function () {}).then(function () { mark.disabled = false; });
      });
    }
    loadSuggestions();
  }

  var DIGEST = { runs: [] };

  function paintDigestStatus() {
    var host = $('ds-digest-list');
    var cnt = $('ds-digest-count');
    if (cnt) cnt.textContent = DIGEST.runs.length ? String(DIGEST.runs.length) : '';
    if (!host) return;
    host.textContent = '';
    if (!DIGEST.runs.length) { host.appendChild(note(say('مفيش جولات إرسال مسجلة لسه.'))); return; }
    DIGEST.runs.slice(0, 8).forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'ds-digest-row';
      var title = document.createElement('b');
      title.textContent = (r.slot || 'digest') + ' · ' + (r.status || 'ok');
      row.appendChild(title);
      var mid = document.createElement('span');
      mid.className = 'ds-src';
      mid.textContent = 'sent: ' + arNo(r.sent || 0) + ' · skipped: ' + arNo(r.skipped || 0) + ' · failed: ' + arNo(r.failed || 0);
      row.appendChild(mid);
      var when = document.createElement('span');
      when.className = 'ds-src';
      when.textContent = arDate(r.at || r.ran_at || '', true);
      row.appendChild(when);
      host.appendChild(row);
    });
  }

  function startDigestStatus() {
    api('/api/owner/digest-status').then(function (res) {
      if (!res.ok || (res.data && res.data.ok === false)) throw new Error((res.data && res.data.error) || ('http_' + res.status));
      DIGEST.runs = Array.isArray(res.data.runs) ? res.data.runs : [];
      paintDigestStatus();
    }).catch(function (e) {
      var host = $('ds-digest-list');
      if (host) { host.textContent = ''; host.appendChild(note(say('حالة النشرة اليومية غير متاحة ({why}).', { why: e.message }))); }
    });
  }

  function startAudit() {
    paintAudit();
    loadAudit();
  }

  function startUsers() {
    var q = $('ds-users-q');
    var more = $('ds-users-more');
    if (q && q.getAttribute('data-wired') !== '1') {
      q.setAttribute('data-wired', '1');
      var t = 0;
      q.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () { USERS.q = q.value || ''; paintUsers(); }, 220);
      });
    }
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadUsers(true); setTimeout(function () { more.disabled = false; }, 600); });
    }
    paintUsers();
    loadUsers(false);
  }

  function startActivity() {
    loadActivity();
    /* its refresh clock lives in the live loop further down (every 30s while
       the tab is on screen): one clock for the whole page, not two */
    if (ACT.timer) { clearInterval(ACT.timer); ACT.timer = 0; }
    var tabs = $('ds-act-tabs');
    if (tabs && !tabs.getAttribute('data-wired')) {
      tabs.setAttribute('data-wired', '1');
      tabs.addEventListener('click', function (e) {
        var b = e.target.closest('.ds-act-tab');
        if (!b) return;
        ACT.range = b.getAttribute('data-range') === 'last_7_days' ? 'last_7_days' : 'today';
        Array.prototype.forEach.call(tabs.querySelectorAll('.ds-act-tab'), function (x) {
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        paintActTiles();
      });
    }
  }


  /* ---------- who is online right now ------------------------------------
     GET /api/owner/online -> {ok,total,limit,offset,next_offset,users:[{id,
     public_name,email,last_seen_at}]}. A visitor counts as online when their
     own ping landed in the last 90 seconds; the page never guesses. */
  var ONLINE = { rows: [], total: 0, next: null, loading: false, err: '' };

  function fmtDuration(ms) {
    var sec = Math.max(0, Math.round(Number(ms || 0) / 1000));
    if (!sec) return '';
    if (sec < 60) return say('{s} ث', { s: sec });
    var min = Math.floor(sec / 60);
    if (min < 60) return say('{m} د', { m: min });
    var hr = Math.floor(min / 60);
    var rem = min % 60;
    return rem ? say('{h} س {m} د', { h: hr, m: rem }) : say('{h} س', { h: hr });
  }

  function paintOnline() {
    var list = $('ds-online-list');
    var msg = $('ds-online-msg');
    var total = $('ds-online-total');
    var more = $('ds-online-more-wrap');
    if (!list) return;
    list.textContent = '';
    if (ONLINE.err) {
      if (msg) { msg.hidden = false; msg.textContent = say('قايمة الموجودين مش متاحة دلوقتي: /api/owner/online مش بيرد ({why}).', { why: ONLINE.err }); }
      if (total) total.textContent = say('غير متاح');
      if (more) more.hidden = true;
      return;
    }
    if (msg) { msg.hidden = true; msg.textContent = ''; }
    if (total) total.textContent = typeof ONLINE.total === 'number' ? sayN('{n} متصل', ONLINE.total) : '';
    if (!ONLINE.rows.length) {
      var p0 = document.createElement('p');
      p0.className = 'cm-note';
      p0.textContent = say('مفيش حد متصل دلوقتي.');
      list.appendChild(p0);
    }
    ONLINE.rows.forEach(function (u) {
      var row = document.createElement('div');
      row.className = 'ds-online-row';
      var dot = document.createElement('span');
      dot.className = 'ds-online-dot';
      row.appendChild(dot);
      var nm = document.createElement('b');
      nm.className = 'ds-online-name';
      nm.textContent = String(u.public_name || u.email || say('زائر'));
      row.appendChild(nm);
      var when = document.createElement('span');
      when.className = 'ds-online-when';
      var dur = u.duration_ms ? fmtDuration(u.duration_ms) : '';
      when.textContent = [u.last_seen_at ? arDate(u.last_seen_at, true) : '', dur ? say('جلسة: {d}', { d: dur }) : ''].filter(Boolean).join(' · ');
      row.appendChild(when);
      list.appendChild(row);
    });
    if (more) more.hidden = !ONLINE.next;
  }

  function loadOnline(more, quiet) {
    if (ONLINE.loading) return Promise.resolve();
    ONLINE.loading = true;
    var off = more ? (ONLINE.next || 0) : 0;
    return api('/api/owner/online?limit=50&offset=' + off).then(function (res) {
      ONLINE.loading = false;
      if (!res.ok || !res.data || res.data.ok === false) {
        if (quiet && ONLINE.rows.length) { liveFailed(); return; }
        if (!more) { ONLINE.rows = []; ONLINE.total = 0; ONLINE.next = null; }
        ONLINE.err = say('كود {code}', { code: res.status });
        paintOnline();
        return;
      }
      var d = res.data;
      ONLINE.err = '';
      ONLINE.rows = more ? ONLINE.rows.concat(d.users || []) : (d.users || []);
      ONLINE.total = typeof d.total === 'number' ? d.total : ONLINE.rows.length;
      ONLINE.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
      paintOnline();
    }).catch(function (e) {
      ONLINE.loading = false;
      if (quiet && ONLINE.rows.length) { liveFailed(); return; }
      ONLINE.err = (e && e.message) || say('خطأ في الشبكة');
      paintOnline();
    });
  }

  function startOnline() {
    var more = $('ds-online-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadOnline(true).then(function () { more.disabled = false; }); });
    }
    paintOnline();
    loadOnline(false);
  }

  /* ---------- one user, in full ------------------------------------------
     GET /api/owner/user?id=…&section=logins|comments|reactions|messages|
     room_posts&limit=50&offset=0. The row carries an id; the email is only a
     fallback the backend accepts, never the thing we put in the URL. */
  var USER = { row: null, section: 'logins', rows: [], total: 0, next: null, loading: false, err: '' };
  /* what each section actually contains, said plainly: the login tab is kept
     sessions only, and the reaction log is the first stored reaction per story
     plus the current type, not every emoji switch */
  var USER_SECTIONS = [
    ['logins', say('الجلسات'), say('الجلسات المحفوظة بس (وقت آخر ظهور، الانتهاء، الإلغاء).')],
    ['comments', say('التعليقات'), ''],
    ['reactions', say('التفاعلات'), say('أول تفاعل محفوظ على كل خبر + النوع الحالي، مش كل تغيير إيموجي.')],
    ['messages', say('الرسايل'), ''],
    ['room_posts', say('بوستات الغرف'), ''],
    ['chats', say('محادثات المساعد'), say('أسئلة المستخدم للمساعد الذكي والصفحة اللي سأل منها.')]
  ];

  function paintUser() {
    var box = $('ds-user');
    if (!box) return;
    if (!USER.row) { box.hidden = true; return; }
    box.hidden = false;
    txt('ds-user-name', String(USER.row.public_name || USER.row.email || say('مستخدم')));
    txt('ds-user-meta', [USER.row.email,
                         USER.row.created_at ? say('سجّل في {when}', { when: arDate(USER.row.created_at, false) }) : '',
                         USER.row.login_count != null ? sayN('{n} دخول', USER.row.login_count) : ''].filter(Boolean).join(' · '));
    var tabs = $('ds-user-tabs');
    if (tabs) {
      tabs.textContent = '';
      USER_SECTIONS.forEach(function (pair) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ds-user-tab' + (USER.section === pair[0] ? ' is-on' : '');
        b.textContent = pair[1];
        b.addEventListener('click', function () {
          if (USER.section === pair[0]) return;
          USER.section = pair[0]; USER.rows = []; USER.next = null; USER.err = '';
          paintUser(); loadUserSection(false);
        });
        tabs.appendChild(b);
      });
    }
    var secNote = $('ds-user-secnote');
    if (secNote) {
      var cur = USER_SECTIONS.filter(function (x) { return x[0] === USER.section; })[0];
      secNote.textContent = cur && cur[2] ? cur[2] : '';
      secNote.hidden = !(cur && cur[2]);
    }
    var list = $('ds-user-list');
    var msg = $('ds-user-msg');
    if (list) {
      list.textContent = '';
      if (USER.err) {
        if (msg) { msg.hidden = false; msg.textContent = say('القسم ده مش متاح دلوقتي ({why}).', { why: USER.err }); }
      } else {
        if (msg) { msg.hidden = true; msg.textContent = ''; }
        if (!USER.rows.length) {
          var p0 = document.createElement('p');
          p0.className = 'cm-note';
          p0.textContent = say('مفيش حاجة في القسم ده.');
          list.appendChild(p0);
        }
        USER.rows.forEach(function (it) {
          var r = document.createElement('div');
          r.className = 'ds-user-item';
          var main = document.createElement('b');
          var label = it.story_title || it.subject || it.title || it.body || it.what || '';
          if (USER.section === 'reactions') {
            label = (it.story_title || it.story_url || '') + (it.current_type ? (' · ' + it.current_type) : '');
          } else if (USER.section === 'room_posts') {
            label = (it.slug ? ('[' + it.slug + '] ') : '') + (it.story_title || it.body || '');
          } else if (USER.section === 'messages') {
            label = (it.dir === 'out' ? '→ ' : '← ') + (it.subject || '') + (it.body ? (' · ' + it.body) : '');
          } else if (USER.section === 'chats') {
            label = (it.page ? ('[' + it.page + '] ') : '') + (it.question || '');
          } else if (USER.section === 'logins') {
            var dStr = it.duration_ms ? fmtDuration(it.duration_ms) : '';
            label = (it.revoked_at ? say('جلسة منتهية') : say('دخول')) + (dStr ? (' · ' + say('المدة: {d}', { d: dStr })) : '');
          }
          main.textContent = String(label || say('حدث')).slice(0, 160);
          r.appendChild(main);
          var when = document.createElement('span');
          when.className = 'ds-user-when';
          when.textContent = it.at ? arDate(it.at, true) : (it.created_at ? arDate(it.created_at, true) : '');
          r.appendChild(when);
          list.appendChild(r);
        });
      }
    }
    var moreWrap = $('ds-user-more-wrap');
    if (moreWrap) moreWrap.hidden = !USER.next;
  }

  function loadUserSection(more) {
    if (!USER.row || USER.loading) return Promise.resolve();
    USER.loading = true;
    var off = more ? (USER.next || 0) : 0;
    var key = USER.row.id ? ('id=' + encodeURIComponent(USER.row.id)) : ('email=' + encodeURIComponent(USER.row.email || ''));
    return api('/api/owner/user?' + key + '&section=' + encodeURIComponent(USER.section) + '&limit=50&offset=' + off)
      .then(function (res) {
        USER.loading = false;
        if (!res.ok || !res.data || res.data.ok === false) {
          if (!more) { USER.rows = []; USER.next = null; }
          USER.err = say('كود {code}', { code: res.status });
          paintUser();
          return;
        }
        var d = res.data;
        USER.err = '';
        USER.rows = more ? USER.rows.concat(d.items || []) : (d.items || []);
        USER.next = (typeof d.next_offset === 'number') ? d.next_offset : null;
        paintUser();
      }).catch(function (e) {
        USER.loading = false;
        USER.err = (e && e.message) || say('خطأ في الشبكة');
        paintUser();
      });
  }

  function openUser(row) {
    USER = { row: row, section: 'logins', rows: [], total: 0, next: null, loading: false, err: '' };
    paintUser();
    loadUserSection(false);
    var box = $('ds-user');
    if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function startUserDetail() {
    var close = $('ds-user-close');
    if (close && close.getAttribute('data-wired') !== '1') {
      close.setAttribute('data-wired', '1');
      close.addEventListener('click', function () { USER.row = null; paintUser(); });
    }
    var more = $('ds-user-more');
    if (more && more.getAttribute('data-wired') !== '1') {
      more.setAttribute('data-wired', '1');
      more.addEventListener('click', function () { more.disabled = true; loadUserSection(true).then(function () { more.disabled = false; }); });
    }
  }

  /* ---------- the page keeps itself current ------------------------------
     He watched a visitor land and still had to reload the page to see them
     (Dec 2026). While the tab is on screen the dashboard asks the same routes
     again every ten seconds and paints the answer where it stands: who is on
     the site, the numbers at the top, the requests table. Every third round
     it also brings the users list and the activity, which move slower.
     Nothing reloads, nothing scrolls: the painters only rewrite their own
     boxes. A list he paged through keeps its pages (a refresh of the first
     page would throw them away), a search he typed stays applied, and the
     activity tab he picked stays picked. A hidden tab stops the clock, and
     coming back to it refreshes at once instead of waiting out the interval. */
  var LIVE = { timer: 0, every: 10000, busy: false, at: 0, ticks: 0, el: null, wired: false, fail: false };

  /* a round where a route did not answer: the stamp keeps the last time the
     page really was current instead of claiming a refresh that never landed */
  function liveFailed() { LIVE.fail = true; }

  function liveStamp() {
    try {
      if (!LIVE.el) {
        var total = $('ds-online-total');
        if (!total || !total.parentNode) return;
        LIVE.el = document.createElement('span');
        LIVE.el.id = 'ds-live-at';
        LIVE.el.className = 'ds-src ds-live';
        LIVE.el.title = say('الصفحة بتسأل السيرفر كل ١٠ ثواني وهي مفتوحة قدامك، وبتقف لما التاب يتخبّى.');
        total.parentNode.insertBefore(LIVE.el, total);   /* the count keeps the far edge */
      }
      var t = LIVE.at ? new Date(LIVE.at) : null;
      var clock = '';
      if (t) {
        try {
          clock = t.toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        } catch (e) { clock = String(t.getHours()) + ':' + ('0' + t.getMinutes()).slice(-2); }
      }
      /* a phone head has room for one short line: the long wording is for the
         screens that can hold it, the time itself is on both */
      var wide = (window.innerWidth || 900) >= 560;
      var label = !t ? say('بيتحدّث لوحده')
        : (wide ? say('بيتحدّث لوحده · آخر تحديث {clock}', { clock: clock }) : say('آخر تحديث {clock}', { clock: clock.slice(0, 5) }));
      LIVE.el.textContent = label;
      var heroStamp = $('ds-live-stamp');
      if (heroStamp) heroStamp.textContent = label;
    } catch (e) {}
  }

  function liveTick() {
    if (!isOwner || LIVE.busy) return;
    if (document.visibilityState === 'hidden') return;
    LIVE.busy = true;
    LIVE.fail = false;
    LIVE.ticks += 1;
    /* a request that never answers must not jam the clock: the next round
       starts anyway, and the one in flight is simply ignored when it lands */
    var watch = setTimeout(function () { LIVE.busy = false; }, 20000);
    var slow = LIVE.ticks % 3 === 1;      /* the first round and every 30s */
    var jobs = [
      function () { return ONLINE.rows.length <= 50 ? loadOnline(false, true) : null; },
      function () { return loadSummary(true); },
      function () { return REQ.rows.length <= 50 ? loadRequests(false, true) : null; }
    ];
    if (slow) {
      jobs.push(function () { return (USERS.loaded && USERS.rows.length <= 50) ? loadUsers(false, true) : null; });
      jobs.push(function () { return loadActivity(true); });
    }
    var running = jobs.map(function (job) {
      try { return Promise.resolve(job()); }
      catch (e) { return Promise.resolve(null); }
    });
    Promise.all(running).then(function () {
      clearTimeout(watch);
      LIVE.busy = false;
      if (!LIVE.fail) { LIVE.at = Date.now(); liveStamp(); }
    }, function () {
      clearTimeout(watch);
      LIVE.busy = false;
    });
  }

  function liveStop() {
    if (LIVE.timer) { clearInterval(LIVE.timer); LIVE.timer = 0; }
  }

  function liveStart() {
    liveStop();
    if (!isOwner) return;
    LIVE.timer = setInterval(liveTick, LIVE.every);
    if (LIVE.wired) return;
    LIVE.wired = true;
    document.addEventListener('visibilitychange', function () {
      if (!isOwner) return;
      if (document.visibilityState === 'hidden') { liveStop(); return; }
      liveStart();
      liveTick();                        /* back on screen: current at once */
    });
  }

  function startLive() {
    LIVE.at = Date.now();                /* the first loads have just landed */
    liveStamp();
    liveStart();
  }

  /* ---------- a language switch repaints this page ------------------------
     script.js rewrites every element that carries data-en / data-ar / data-fr
     and sets <html lang>. This page's own text is written by this script, so
     the same switch has to repaint it: watching the lang attribute catches the
     switch whichever control made it, with no reload and no scroll move. */
  function repaintAll() {
    if (!isOwner) return;
    guard('summary', paintSummary);
    guard('requests', paintRequests);
    guard('online', paintOnline);
    guard('users', paintUsers);
    guard('activity', paintActivity);
    guard('audit', paintAudit);
    guard('news', paintNews);
    guard('news count', paintNewsCount);
    guard('messages', paintMessages);
    guard('thread', paintThread);
    guard('community', paintCommunity);
    guard('user detail', paintUser);
    guard('news queue', loadNewsQueue);
    guard('followers', paintFollowers);
    guard('live stamp', liveStamp);
    var nav = $('ds-nav');
    if (nav) nav.setAttribute('aria-label', say('أقسام اللوحة'));
  }

  function startLangWatch() {
    if (!window.MutationObserver) return;
    var last = lang();
    var mo = new MutationObserver(function () {
      var now = lang();
      if (now === last) return;
      last = now;
      repaintAll();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  function paintAll() {
    /* one broken section must not blank the others: each painter reports its
       own failure and the rest keep working */
    guard('quick view', paintSummary);
    guard('news', paintNews);
    guard('news count', paintNewsCount);
    guard('messages', paintMessages);
    guard('thread', paintThread);
    guard('community', paintCommunity);
  }

  /* ---------- the way in: the server names the owner, or the page stays shut --
     The body is hidden in the markup, so nothing renders before this check. The
     session route carries is_owner; when that route is not answering at all, the
     owner route is the second, independent answer (200 = the owner, nothing
     else). No /api/owner/* data call is made for anyone the server does not
     name, so a typed address lands on one plain line and an empty page. */
  var SHUT = say('الصفحة دي مش متاحة.');

  function locked(text) {
    if (bodyEl) bodyEl.hidden = true;
    if (lockedEl) {
      lockedEl.hidden = false;
      var p = lockedEl.querySelector('p');
      if (p && text) p.textContent = text;
    }
    /* the page header goes with the body: what is left is the plain line */
    var hero = document.querySelector('.cm-hero');
    if (hero) hero.hidden = true;
    setState('');
  }

  function start(d) {
    isOwner = true;
    bodyEl.hidden = false;
    setState('');
    guard('activity', startActivity);
    guard('users', startUsers);
    guard('nav', startNav);
    guard('summary', loadSummary);
    guard('requests', startRequests);
    guard('online', startOnline);
    guard('audit', startAudit);
    guard('site stats', startSiteStats);
    guard('news queue', startNewsQueue);
    guard('chats', startChats);
    guard('suggestions', startSuggestions);
    guard('digest status', startDigestStatus);
    guard('user detail', startUserDetail);
    guard('language', startLangWatch);
    guard('live', startLive);
    var refBtn = $('ds-refresh-all');
    if (refBtn && refBtn.getAttribute('data-wired') !== '1') {
      refBtn.setAttribute('data-wired', '1');
      refBtn.addEventListener('click', function () {
        liveTick();
        loadAudit();
        loadSuggestions();
        loadNewsQueue();
        startDigestStatus();
        paintFollowers();
      });
    }
    data.threads = d.threads || (d.inbox && d.inbox.threads) || [];
    return Promise.all([
      api('/api/notifications').then(function (r) { return r.ok ? r.data : null; }).catch(function () { return null; }),
      api('/api/featured').then(function (r) { return (r.ok && (r.data.items || [])) || []; }).catch(function () { return []; }),
      api('/api/engagement').then(function (r) {
        if (!r.ok) return {};
        var rows = (r.data && (r.data.items || r.data.rows)) || [];
        var map = {};
        rows.forEach(function (x) { if (x && x.id) map[String(x.id)] = x; });
        return map;
      }).catch(function () { return {}; }),
      feed(60).catch(function () { return []; })
    ]).then(function (out) {
      data.notifs = out[0];
      data.featured = out[1];
      data.eng = out[2] || {};
      data.feed = out[3];
      setState('');
      paintAll();
      guard('followers', paintFollowers);
    });
  }

  /* ---------- the way in has a deadline -------------------------------
     The gate is one request, and it used to have no ceiling: a stalled
     /api/inbox left a signed-out visitor on a header with no message for as
     long as the request took (36 s on the uptime monitor, 2026-12-30).
     Five seconds, then the same locked page a 401 gives, with a retry the
     owner can press on a slow link. */
  var GATE_MS = 5000;

  function dropRetry() {
    var old = document.getElementById('ds-gate-retry');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function gateRetry() {
    if (!lockedEl) return;
    var row = lockedEl.querySelector('.cm-row');
    if (!row) return;
    var b = document.getElementById('ds-gate-retry');
    if (b) { b.disabled = false; return; }
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'ds-gate-retry';
    b.className = 'cm-btn';
    b.setAttribute('data-en', 'Try again');
    b.setAttribute('data-ar', 'جرّب تاني');
    b.setAttribute('data-fr', 'Réessayer');
    var l = lang();
    b.textContent = l === 'en' ? 'Try again' : (l === 'fr' ? 'Réessayer' : 'جرّب تاني');
    b.addEventListener('click', function () {
      b.disabled = true;
      load();
    });
    row.appendChild(b);
  }

  function load() {
    dropRetry();
    setState(say('بنتأكد من صلاحية الدخول…'));
    var ctl = null, timer = null;
    try {
      if (typeof AbortController === 'function') {
        ctl = new AbortController();
        timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, GATE_MS);
      }
    } catch (e) { ctl = null; timer = null; }
    function clearGate() { if (timer) { clearTimeout(timer); timer = null; } }
    function gate(path) {
      var o = { credentials: 'include' };
      if (ctl) o.signal = ctl.signal;
      return fetch(path, o).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          return { ok: res.ok, status: res.status, data: d };
        });
      });
    }
    gate('/api/inbox').then(function (res) {
      clearGate();
      if (res.status === 200) {
        var d = res.data || {};
        /* the session route answered: its word is the answer, yes or no */
        if (d.is_owner === true) return start(d);
        locked(SHUT);
        return null;
      }
      if (res.status === 401 || res.status === 403) { locked(SHUT); return null; }
      /* any other answer: the page stays shut, and the visitor gets a way to
         try again instead of an open question */
      locked(SHUT);
      gateRetry();
      return null;
    }).catch(function (e) {
      clearGate();
      /* already past the door and something later failed: keep the dashboard and
         say what broke. Never reached the door: the page stays shut. */
      if (!isOwner) { locked(SHUT); gateRetry(); return; }
      /* say what actually failed: a status, a code, or the stage name — never a
         bare TypeError from a missing element */
      var why = '';
      if (e && e.status) why = say('كود {code}', { code: e.status });
      else if (e && e.message && /^http_/.test(e.message)) why = say('كود {code}', { code: e.message.slice(5) });
      else if (e && e.message) why = e.message;
      else why = say('خطأ غير معروف');
      if (lastFail) why += ' · ' + lastFail;
      setState(say('تعذّر تحميل جزء من بيانات اللوحة ({why}). باقي الأقسام شغالة، وأي رقم ناقص مكتوب جنبه «غير متاح».', { why: why }), 'error');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();

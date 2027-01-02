/**
 * ============================================================================
 *  SOCIAL CARD — كارت النشر اليومي  (وحدة إضافية لمشروع Maverick News v5)
 * ============================================================================
 *  بيبني كارت 1080×1350 كل يوم بعد التحليل، ويحفظه PNG + كابشن TXT في درايف:
 *
 *      نشر سوشيال ميديا / MM-YYYY / الأسبوع ١..٤ / YYYY-MM-DD.png + .txt
 *
 *  الملف ده مش بيلمس أي دالة موجودة في المنظومة: كل الأسماء هنا بادئتها sc_
 *  أو SC_، وله ترجرر خاص بيه. لو وقع، باقي المنظومة مكمّلة عادي.
 *
 *  ---------------------------------------------------------------------------
 *  التركيب (مرة واحدة):
 *   1) Apps Script → مشروع Maverick News → علامة + جنب Files → Script →
 *      سمّيه SocialCard → امسح اللي فيه والصق الملف ده كله → Ctrl+S.
 *   2) Services (+) → Slides API → Add.        ← خطوة لازمة، من غيرها مش هيشتغل
 *      (منها بياخد مقاس الشريحة 1080×1350 وقص الصور).
 *   3) Run → socialCardTest : بيبني كارت أمس في مجلد «_اختبار» جوه
 *      «نشر سوشيال ميديا» عشان تشوفه بعينك، من غير ما يلمس مجلدات الأيام.
 *   4) Run → socialCardInstallTrigger : بيضيف ترجرر يومي 11:30 م القاهرة.
 *
 *  أوامر تانية:
 *   socialCardDebug()        تشخيص: الشيتات، الأعمدة، أخبار اليوم، الاختيار.
 *   socialCardBackfill(7)    يبني آخر 7 أيام (بيتخطى الأيام اللي ليها كارت).
 *   socialCardRemoveTrigger() يشيل الترجرر.
 * ============================================================================
 */

/* ===========================  ١. الإعدادات  =============================== */

var SC_CFG = {
  TZ: 'Africa/Cairo',

  /* معرّفات الشيتات — نفس اللي البوابة بتقرأ منها، مش بالاسم لأن عنده
     أكتر من شيت اسمه AI. لو سبتها فاضية، بيدوّر في Script properties
     على أي مفتاح من المفاتيح البديلة (شوف scSheetId_). */
  AI_SHEET_ID: '1EW55zLD6kn9EC8U5uUO02nZRX12MC7la6J_CWwu0D3I',
  CYBER_SHEET_ID: '17ObULJ7Sn7nLyYP-4ZEbjR3bpmHzMHAlDtSJtsn9mes',
  TECH_SHEET_ID: '1OWE6QpYlQFAUMZ57Nrb0VPGVCOm0OopFUH45tj52aLQ',

  /* مجلد النشر: بالاسم (الأسهل) أو بالمعرّف لو حبيت تثبّته. */
  ROOT_NAME: 'نشر سوشيال ميديا',
  ROOT_ID: '',
  TEST_SUBFOLDER: '_اختبار',

  /* الترجرر اليومي — بعد الجمع والتحليل. */
  TRIGGER_HOUR: 23,
  TRIGGER_MINUTE: 30,

  /* عدد الأخبار الجانبية: 3 بوكسات + شريط عريض = 4. */
  MAX_RUNNERS: 4,

  /* الخط. Cairo متاح في Google Slides؛ لو مش عاجبه بيغيّره لأي خط تاني. */
  FONT: 'Cairo',
  FONT_LATIN: 'Cairo'
};

/* المقاسات بالبكسل — الشريحة نفسها 1080×1350، والتحويل للنقط ×0.75 */
var SC_PX = { W: 1080, H: 1350, PT: 0.75 };

/* الألوان — من الكارت المعتمد */
var SC_C = {
  BG: '#050F1B',
  CARD: '#08131F',
  CARD2: '#0A1626',
  GOLD: '#F2C75C',
  GOLD_LINE: '#C9A227',
  WHITE: '#FFFFFF',
  MUTED: '#C7D0DA',
  FAINT: '#9AA6B2',
  RED: '#E62E3F',
  DATE_FILL: '#3E0F17',
  STRIP_TOP: '#F5CC5E',
  STRIP_MID: '#A6CC80',
  STRIP_BOT: '#30B5C4'
};

/* الشكل العام بالبكسل — كل الأرقام من الكارت المعتمد 1080×1350 */
var SC_L = {
  strip:      { x: 1069, y: 0,    w: 11,   h: 1350, bands: 60 },

  tag:        { x: 698,  y: 34,   w: 317,  h: 70,  r: 35 },
  headline:   { x: 60,   y: 132,  w: 956,  h: 160 },
  headlineGap: 24,

  summary:    { x: 660,  y: 296,  w: 356,  h: 168 },

  photo:      { x: 64,   y: 300,  w: 449,  h: 657, r: 0,  pad: 0 },
  chip:       { x: 74,   y: 972,  w: 300,  h: 58,  r: 14 },
  flag:       { x: 304,  y: 982,  w: 56,   h: 38 },
  country:    { x: 84,   y: 976,  w: 212,  h: 50 },

  runnersLbl: { x: 660,  y: 474,  w: 343,  h: 40 },
  box:        { x: 675,  y: 541,  w: 328,  h: 124, r: 14, gap: 160, pad: 12 },

  stripBar:   { x: 64,   y: 1040, w: 939,  h: 93,  r: 16 },
  stripTxt:   { x: 80,   y: 1050, w: 890,  h: 73 },
  stripAcc:   { x: 985,  y: 1062, w: 6,    h: 50 },

  dateBar:    { x: 64,   y: 1158, w: 939,  h: 74,  r: 14 },
  dateTxt:    { x: 64,   y: 1164, w: 939,  h: 62 },

  footIcon:   { x: 64,   y: 1270, w: 54,   h: 34 },
  footTxt:    { x: 132,  y: 1262, w: 700,  h: 44 }
};

/* ==========================  ٢. أوامر التشغيل  ============================ */

/**
 * الترجرر اليومي. بيمسك كل الأخطاء عشان ما يوقفش أي حاجة تانية،
 * وبيقفل عشان ما يشتغلش مرتين في نفس الوقت.
 */
function socialCardDaily() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    scLog_('socialCardDaily: فيه نسخة شغالة، سيبتها.');
    return;
  }
  try {
    var day = scRunDay_();
    var res = scRun_(day, { force: false, test: false });
    scLog_('socialCardDaily ' + scDayKey_(day) + ' → ' + res.status + ' ' + (res.note || ''));
  } catch (err) {
    scLog_('socialCardDaily FAILED: ' + (err && err.stack ? err.stack : err));
  } finally {
    lock.releaseLock();
  }
}

/**
 * اختبار: كارت أمس في مجلد «_اختبار» — بيتجاهل «اليوم ده ليه كارت» عشان
 * تقدر تشغّله كذا مرة وأنت بتظبط الشكل.
 */
function socialCardTest() {
  var day = scYesterday_();
  var res = scRun_(day, { force: true, test: true });
  scLog_('socialCardTest ' + scDayKey_(day) + ' → ' + res.status + ' ' + (res.note || ''));
  return res;
}

/**
 * بناء رجعي لعدد أيام. مثال: socialCardBackfill(7)
 * بيتخطى أي يوم ليه كارت بالفعل (force = false).
 */
function socialCardBackfill(days) {
  var n = Number(days) || 7;
  var out = [];
  for (var i = n; i >= 1; i--) {
    var d = scYesterday_();
    d.setDate(d.getDate() - (i - 1));
    try {
      out.push(scDayKey_(d) + ': ' + scRun_(d, { force: false, test: false }).status);
    } catch (err) {
      out.push(scDayKey_(d) + ': FAILED ' + (err && err.message ? err.message : err));
    }
  }
  scLog_(out.join('\n'));
  return out;
}

/** تشخيص بدون بناء كارت: الشيتات، الأعمدة اللي اتلقطت، أخبار اليوم، الاختيار. */
function socialCardDebug() {
  var day = scYesterday_();
  var rep = { day: scDayKey_(day), sheets: [], items: 0, picked: null, folders: null, slides: false };

  try { rep.slides = (typeof Slides !== 'undefined' && !!Slides.Presentations); } catch (e) { rep.slides = false; }

  scSheets_().forEach(function (src) {
    var sh = scMonthSheet_(src.ss, day);
    var info = { name: src.ss.getName(), sector: src.sector, tab: sh ? sh.getName() : '(مفيش تاب للشهر)', cols: null, rows: 0 };
    if (sh) {
      var v = sh.getDataRange().getValues();
      info.rows = Math.max(0, v.length - 1);
      if (v.length) info.cols = scHeaderNames_(v[0]);
    }
    rep.sheets.push(info);
  });

  var items = scReadItems_(day);
  rep.items = items.length;
  rep.sample = items.slice(0, 6).map(function (it) {
    return { t: it.title, s: it.sector, i: it.importance, img: it.image ? 'yes' : 'no', c: it.country };
  });

  var pick = scPick_(items);
  rep.picked = pick ? {
    top: pick.top.title, sector: pick.top.sector, country: pick.top.country,
    runners: pick.runners.map(function (r) { return r.title; })
  } : null;

  try {
    var root = scRootFolder_(false);
    rep.folders = root ? { root: root.getName(), id: root.getId() } : '(مجلد النشر مش موجود)';
  } catch (e) { rep.folders = 'ERR ' + e; }

  scLog_(JSON.stringify(rep, null, 2));
  return rep;
}

/** يضيف الترجرر اليومي (ويشيل أي ترجرر قديم لنفس الدالة). */
function socialCardInstallTrigger() {
  socialCardRemoveTrigger();
  var t = ScriptApp.newTrigger('socialCardDaily')
    .timeBased()
    .atHour(SC_CFG.TRIGGER_HOUR)
    .nearMinute(SC_CFG.TRIGGER_MINUTE)
    .everyDays(1)
    .inTimezone(SC_CFG.TZ)
    .create();
  scLog_('Trigger installed: ' + t.getHandlerFunction() + ' ~' +
         SC_CFG.TRIGGER_HOUR + ':' + ('0' + SC_CFG.TRIGGER_MINUTE).slice(-2) + ' ' + SC_CFG.TZ);
  return t;
}

/** يشيل ترجرر الكارت بس — مش بيلمس ترجررات الجمع والتحليل. */
function socialCardRemoveTrigger() {
  var all = ScriptApp.getProjectTriggers();
  var n = 0;
  for (var i = 0; i < all.length; i++) {
    if (all[i].getHandlerFunction() === 'socialCardDaily') {
      ScriptApp.deleteTrigger(all[i]);
      n++;
    }
  }
  if (n) scLog_('Removed ' + n + ' trigger(s).');
  return n;
}

/* ==========================  ٣. طبقة البيانات  ============================ */

function scLog_(msg) {
  try { Logger.log(String(msg)); } catch (e) {}
}

/* اليوم اللي الكارت بيخصه وقت التشغيل اليومي: الساعة 11:30 م = النهاردة،
   ولو الترجرر اتأخر بعد نص الليل = اليوم اللي لسه خلص. */
function scRunDay_() {
  var now = new Date();
  var hour = Number(Utilities.formatDate(now, SC_CFG.TZ, 'H'));
  if (hour < 6) return new Date(now.getTime() - 24 * 3600 * 1000);
  return now;
}

function scYesterday_() {
  var now = new Date();
  var d = new Date(now.getTime() - 24 * 3600 * 1000);
  return d;
}

function scDayKey_(d) {
  return Utilities.formatDate(d, SC_CFG.TZ, 'yyyy-MM-dd');
}

function scSameDay_(a, b) {
  if (!a) return false;
  return Utilities.formatDate(a, SC_CFG.TZ, 'yyyy-MM-dd') ===
         Utilities.formatDate(b, SC_CFG.TZ, 'yyyy-MM-dd');
}

/* تاريخ من خلية شيت: Date أو نص بأشكال مختلفة. بيرجّع Date أو null. */
function scToDate_(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  var s = String(v).trim();
  if (!s) return null;

  var d = new Date(s);
  if (!isNaN(d.getTime())) return d;

  var m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})(.*)$/);
  if (m) {
    var rest = String(m[4] || '');
    var tm = rest.match(/(\d{1,2}):(\d{2})/);
    var dd = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]),
                      tm ? Number(tm[1]) : 0, tm ? Number(tm[2]) : 0);
    return isNaN(dd.getTime()) ? null : dd;
  }
  return null;
}

/* معرّف الشيت: من الإعدادات، وإلا من Script properties بمفاتيح بديلة. */
function scSheetId_(configured, keys) {
  if (configured) return scIdFrom_(configured);
  try {
    var p = PropertiesService.getScriptProperties();
    for (var i = 0; i < keys.length; i++) {
      var v = p.getProperty(keys[i]);
      if (v) return scIdFrom_(v);
    }
  } catch (e) {}
  return '';
}

function scIdFrom_(v) {
  var s = String(v || '').trim();
  var m = s.match(/[-\w]{25,}/);
  return m ? m[0] : s;
}

function scOpen_(id) {
  if (!id) return null;
  try { return SpreadsheetApp.openById(id); } catch (e) {
    scLog_('مش قادر يفتح الشيت ' + id + ': ' + e);
    return null;
  }
}

/* الشيتات اللي الكارت بيقرأ منها. */
function scSheets_() {
  var out = [];
  var ai = scOpen_(scSheetId_(SC_CFG.AI_SHEET_ID,
    ['NC_SHEET_AI', 'AI_SHEET_ID', 'AI_SHEET', 'AI_SHEET_URL', 'SHEET_AI']));
  if (ai) out.push({ ss: ai, sector: 'ai' });

  var cy = scOpen_(scSheetId_(SC_CFG.CYBER_SHEET_ID,
    ['NC_SHEET_CYBER', 'CYBER_SHEET_ID', 'CYBER_SHEET', 'CYBER_SHEET_URL', 'SHEET_CYBER']));
  if (cy) out.push({ ss: cy, sector: 'cyber' });

  var te = scOpen_(scSheetId_(SC_CFG.TECH_SHEET_ID,
    ['NC_SHEET_TECH', 'TECH_SHEET_ID', 'TECH_SHEET', 'TECH_SHEET_URL', 'SHEET_TECH']));
  if (te) out.push({ ss: te, sector: 'tech' });

  return out;
}

/* تاب الشهر اللي فيه اليوم المطلوب: 01-2027 أو 1-2027 أو 1/2027 */
function scMonthSheet_(ss, d) {
  if (!ss) return null;
  var y = d.getFullYear();
  var m = d.getMonth() + 1;
  var names = [('0' + m).slice(-2) + '-' + y, m + '-' + y,
               ('0' + m).slice(-2) + '/' + y, m + '/' + y];
  for (var i = 0; i < names.length; i++) {
    var s = ss.getSheetByName(names[i]);
    if (s) return s;
  }
  var sheets = ss.getSheets();
  for (var j = sheets.length - 1; j >= 0; j--) {
    if (/\d{1,2}[-/]\d{4}/.test(sheets[j].getName())) return sheets[j];
  }
  return sheets.length ? sheets[0] : null;
}

/* توحيد نص العناوين: من غير تشكيل، أ/إ/آ→ا، ة→ه، ومن غير مسافات ورموز. */
function scNorm_(v) {
  return String(v == null ? '' : v)
    .toLowerCase()
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/[ىي]/g, 'ي')
    .replace(/[ةه]/g, 'ه')
    .replace(/[\s_\-.:()\/\\]+/g, '');
}

/* أول عمود مطابق: مطابقة تامة الأول، وبعدين جزئية. */
function scFindCol_(headers, candidates) {
  for (var i = 0; i < candidates.length; i++) {
    var want = scNorm_(candidates[i]);
    for (var j = 0; j < headers.length; j++) {
      if (headers[j] === want) return j;
    }
  }
  for (var k = 0; k < candidates.length; k++) {
    var part = scNorm_(candidates[k]);
    if (part.length < 4) continue;
    for (var m = 0; m < headers.length; m++) {
      if (headers[m].indexOf(part) > -1) return m;
    }
  }
  return -1;
}

var SC_TOPIC_HEADERS = ['category', 'categories', 'topic', 'topics', 'sector', 'sectors',
  'section', 'field', 'التصنيف', 'تصنيف', 'الفئة', 'القطاع', 'قطاع', 'القسم', 'قسم',
  'الموضوع', 'موضوع', 'المجال', 'مجال', 'النوع', 'نوع'];

function scHeaderMap_(row) {
  var h = row.map(function (x) { return scNorm_(x); });
  return {
    title:      scFindCol_(h, ['title', 'headline', 'news', 'عنوان', 'العنوان', 'الخبر']),
    link:       scFindCol_(h, ['link', 'url', 'رابط', 'الرابط']),
    date:       scFindCol_(h, ['date', 'published', 'time', 'التاريخ', 'تاريخ الجمع', 'تاريخ', 'وقت']),
    importance: scFindCol_(h, ['importance', 'score', 'priority', 'درجة الأهمية', 'الأهمية', 'أهمية', 'درجة', 'التقييم']),
    source:     scFindCol_(h, ['source', 'publisher', 'مصدر', 'المصدر']),
    summary:    scFindCol_(h, ['summary', 'description', 'الملخص المبسط', 'الملخص', 'ملخص']),
    note:       scFindCol_(h, ['note', 'comment', 'تعليق', 'تعليقي', 'رأي']),
    topic:      scFindCol_(h, SC_TOPIC_HEADERS),
    image:      scFindCol_(h, ['imageurl', 'image', 'img', 'photo', 'picture', 'thumbnail',
                               'صورة', 'الصورة', 'رابط الصورة']),
    country:    scFindCol_(h, ['countryname', 'country', 'state', 'region', 'الدولة', 'البلد', 'دولة', 'البلاد'])
  };
}

function scHeaderNames_(row) {
  var out = {};
  for (var i = 0; i < row.length && i < 30; i++) {
    var n = String(row[i] || '').trim();
    if (n) out[i] = n;
  }
  return out;
}

/* كل أخبار اليوم من الشيتات التلاتة. */
function scReadItems_(day) {
  var items = [];
  var sheets = scSheets_();

  for (var s = 0; s < sheets.length; s++) {
    var src = sheets[s];
    var sh = scMonthSheet_(src.ss, day);
    if (!sh) continue;

    var values;
    try { values = sh.getDataRange().getValues(); } catch (e) { continue; }
    if (!values || values.length < 2) continue;

    var idx = scHeaderMap_(values[0]);
    if (idx.title < 0) continue;

    for (var r = 1; r < values.length; r++) {
      var row = values[r];
      var title = scClean_(row[idx.title]);
      if (!title) continue;

      var ts = scToDate_(idx.date >= 0 ? row[idx.date] : null);
      if (!ts || !scSameDay_(ts, day)) continue;

      var link = idx.link >= 0 ? String(row[idx.link] || '').trim() : '';
      var topic = idx.topic >= 0 ? String(row[idx.topic] || '').trim() : '';

      items.push({
        title: title,
        link: /^https?:\/\//i.test(link) ? link : '',
        ts: ts.getTime(),
        importance: idx.importance >= 0 ? scParseImp_(row[idx.importance]) : 0,
        source: idx.source >= 0 ? scClean_(row[idx.source]) : '',
        summary: idx.summary >= 0 ? scClean_(row[idx.summary]) : '',
        note: idx.note >= 0 ? scClean_(row[idx.note]) : '',
        image: idx.image >= 0 ? scFirstUrl_(row[idx.image]) : '',
        country: idx.country >= 0 ? scClean_(row[idx.country]) : '',
        sector: scSectorFromTopic_(topic) || src.sector,
        sheet: src.ss.getName()
      });
    }
  }

  return items;
}

/* أهمية: 8 أو "8" أو "8/10" أو "80%" أو أرقام عربية. */
function scParseImp_(v) {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return Math.max(0, Math.min(10, v));
  var s = String(v).replace(/[٠-٩]/g, function (ch) {
    return String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch));
  });
  var m = s.match(/(\d+(?:[.,]\d+)?)/);
  if (!m) return 0;
  var n = parseFloat(m[1].replace(',', '.'));
  if (s.indexOf('%') > -1) n = n / 10;
  return isNaN(n) ? 0 : Math.max(0, Math.min(10, n));
}

function scFirstUrl_(v) {
  var s = String(v || '').trim();
  var m = s.match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0] : '';
}

/* القطاع من خلية الموضوع — نفس كلمات البوابة. */
function scSectorFromTopic_(v) {
  var n = scNorm_(v);
  if (!n) return '';
  if (n.indexOf('سايبر') > -1 || n.indexOf('سيبراني') > -1 || n.indexOf('امن معلومات') > -1) return 'cyber';
  if (n.indexOf('ذكاء') > -1 && n.indexOf('اصطناعي') > -1) return 'ai';
  if (n === 'ai' || n === 'cyber' || n === 'tech') return n;
  if (n.indexOf('cyber') > -1 || n.indexOf('security') > -1) return 'cyber';
  if (n.indexOf('artificialintelligence') > -1 || n.indexOf('machinelearning') > -1) return 'ai';
  if (n.indexOf('تكنولوجيا') > -1 || n.indexOf('تقنيه') > -1 || n.indexOf('technology') > -1) return 'tech';
  return '';
}

function scSectorLabel_(s) {
  if (s === 'cyber') return 'أمن سيبراني';
  if (s === 'tech') return 'تكنولوجيا';
  return 'ذكاء اصطناعي';
}

/* ==========================  ٤. التنقية والاختيار  ======================== */

/* أي حاجة ليها علاقة بالشرطة/النيابة/الاعتقال: الخبر كله بيتشال. */
var SC_POLICE_RE = /(شرطة|بوليس|ضابط شرطة|أمن الدولة|امن الدولة|مباحث|مداهمة|مداهمات|اعتقال|معتقل|نيابة|محبوس|سجن|\bpolice\b|\bcops?\b|\barrest(ed|s)?\b|\bdetain(ed|s)?\b|\bprosecut(or|ion)\b|\bcriminal\b)/i;

function scIsPolice_(text) {
  return SC_POLICE_RE.test(String(text || ''));
}

/* «وزارة الداخلية» ممنوعة — بتتحول لـ«وزارة» في أي نص بيطلع. */
function scSanitize_(text) {
  return String(text == null ? '' : text)
    .replace(/وزارة\s*ال(داخلية|داخليه)/g, 'وزارة')
    .replace(/وزير\s*ال(داخلية|داخليه)/g, 'وزير')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .trim();
}

function scHtmlDecode_(s) {
  return String(s == null ? '' : s)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(parseInt(d, 10)); });
}

/* عنوان نضيف: entities، وسم HTML، ولينك الناشر في الآخر. */
function scClean_(v) {
  var s = scHtmlDecode_(v)
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return scSanitize_(s);
}

/* قص لنهاية جملة أو كلمة مع «…» */
function scShorten_(text, max) {
  var s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  var cut = s.slice(0, max);
  var sp = cut.lastIndexOf(' ');
  if (sp > max * 0.6) cut = cut.slice(0, sp);
  return cut.replace(/[،,.\s]+$/, '') + '…';
}

/* توزيع الأقسام على كروت اليوم: 1 رئيسي + 4 جانبية = 5.
   2 ذكاء اصطناعي، 2 أمن سيبراني، 1 تكنولوجيا. */
var SC_SECTOR_QUOTA = { ai: 2, cyber: 2, tech: 1 };
var SC_SLOT_ORDERS = [
  ['ai', 'cyber', 'tech', 'ai', 'cyber'],
  ['ai', 'cyber', 'tech', 'ai', 'tech'],
  ['ai', 'cyber', 'tech', 'cyber', 'tech']
];

/* مجموعة الدولة — روسيا وأمريكا والصين وأوروبا/بريطانيا لازم يظهروا كل يوم. */
var SC_COUNTRY_GROUP = {
  ru: 'ru', us: 'us', cn: 'cn',
  gb: 'eu', ie: 'eu', de: 'eu', fr: 'eu', nl: 'eu', be: 'eu', lu: 'eu', ch: 'eu', at: 'eu',
  se: 'eu', no: 'eu', dk: 'eu', fi: 'eu', is: 'eu', it: 'eu', es: 'eu', pt: 'eu', gr: 'eu',
  pl: 'eu', cz: 'eu', sk: 'eu', hu: 'eu', ro: 'eu', bg: 'eu', ua: 'eu',
  ee: 'eu', lv: 'eu', lt: 'eu', eu: 'eu'
};
var SC_MUST_GROUPS = ['ru', 'us', 'cn', 'eu'];

/* مجموعة الخبر: من رمز الدولة، ولو مفيش رمز من نص عمود الدولة نفسه. */
function scGroupOf_(it, cc) {
  if (cc && SC_COUNTRY_GROUP[cc]) return SC_COUNTRY_GROUP[cc];
  var n = scNorm_((it && it.country) || '');
  if (n.indexOf('العالمالعربي') > -1 || n.indexOf('عربي') > -1) return 'arab';
  return '';
}

/**
 * اختيار اليوم: 5 أخبار بتوزيع أقسام ثابت (2 ذكاء اصطناعي / 2 أمن سيبراني /
 * 1 تكنولوجيا)، وواحد على الأقل من كل مجموعة إلزامية (روسيا، أمريكا، الصين،
 * أوروبا أو بريطانيا)، وكارت واحد كحد أقصى للبلد الواحد.
 * الرئيسي هو الأهم في الخمسة المختارين.
 * بيرجّع { top, runners[] } أو null لو مفيش أخبار تصلح.
 */
function scPick_(items) {
  var ok = [], seen = {}, i, j, it;

  for (i = 0; i < items.length; i++) {
    it = items[i];
    if (!it || !it.title) continue;
    if (scIsPolice_(it.title + ' ' + it.summary + ' ' + it.note)) continue;

    var key = scNorm_(it.title).slice(0, 60);
    if (seen[key]) continue;
    seen[key] = true;

    var cc = scCountry_(it);
    it.cc = cc ? cc.code : '';
    it.group = scGroupOf_(it, it.cc);
    it.ck = it.cc || it.group || ('~' + i + '~');
    ok.push(it);
  }

  if (!ok.length) return null;

  /* الترتيب: الأهمية، وبعدها اللي عنده صورة، وبعدها الأحدث */
  ok.sort(function (a, b) {
    if (b.importance !== a.importance) return b.importance - a.importance;
    var ai = a.image ? 1 : 0, bi = b.image ? 1 : 0;
    if (bi !== ai) return bi - ai;
    return (b.ts || 0) - (a.ts || 0);
  });

  var total = 1 + SC_CFG.MAX_RUNNERS;

  /* مرشحين كل قسم: الأفضل من كل بلد الأول (عشان التنويع يبقى ممكن)،
     وبعدين الباقي لو احتجنا نسمح بتكرار البلد. */
  var poolBySector = {}, poolUniq = {};
  (function () {
    var bySec = {}, seenCk = {};
    for (var k = 0; k < ok.length; k++) {
      var x = ok[k];
      if (!bySec[x.sector]) bySec[x.sector] = [];
      bySec[x.sector].push(x);
    }
    for (var s in bySec) {
      if (!bySec.hasOwnProperty(s)) continue;
      poolBySector[s] = bySec[s];
      var u = [], seen = {};
      for (var m = 0; m < bySec[s].length; m++) {
        var y = bySec[s][m];
        if (seen[y.ck]) continue;
        seen[y.ck] = true;
        u.push(y);
      }
      poolUniq[s] = u;
    }
  })();

  /* دور على أفضل توليفة خمسة: نصيب الأقسام + بلد ما يتكررش + المجموعات الإلزامية.
     لو مفيش، بيخفف الشروط بالترتيب: تكرار البلد، وبعدها المجموعات. */
  function search(order, needGroups, uniqueCountry) {
    var bestList = null, bestScore = -1;
    var list = [], secCount = {}, ckUsed = {};

    function groupsOk() {
      for (var g = 0; g < SC_MUST_GROUPS.length; g++) {
        var found = false;
        for (var k = 0; k < list.length; k++) {
          if (list[k].group === SC_MUST_GROUPS[g]) { found = true; break; }
        }
        if (!found) return false;
      }
      return true;
    }

    function walk(idx, sc) {
      if (idx >= total) {
        if (needGroups && !groupsOk()) return;
        if (sc > bestScore) { bestScore = sc; bestList = list.slice(); }
        return;
      }

      var s = order[idx], tried = 0;
      var cands = uniqueCountry ? (poolUniq[s] || []) : (poolBySector[s] || []);
      for (var k = 0; k < cands.length && tried < 15; k++) {
        var x = cands[k];
        if (list.indexOf(x) > -1) continue;
        if (uniqueCountry && ckUsed[x.ck]) continue;
        tried++;

        list.push(x);
        secCount[s] = (secCount[s] || 0) + 1;
        ckUsed[x.ck] = true;
        walk(idx + 1, sc + (Number(x.importance) || 0) * 10 + (x.image ? 1 : 0));
        ckUsed[x.ck] = false;
        secCount[s] = (secCount[s] || 0) - 1;
        list.pop();
      }
    }

    walk(0, 0);
    return bestList;
  }

  var best = null;
  for (var oi = 0; oi < SC_SLOT_ORDERS.length && !best; oi++) {
    best = search(SC_SLOT_ORDERS[oi], true, true);
  }
  if (!best) best = search(SC_SLOT_ORDERS[0], false, true);
  if (!best) best = search(SC_SLOT_ORDERS[0], true, false);

  /* آخر حل: أهم خمسة، من غير أي شرط */
  if (!best) {
    best = ok.slice(0, total);
  }

  if (!best || !best.length) return null;

  /* الرئيسي: الأهم في الخمسة المختارين */
  best.sort(function (a, b) {
    if (b.importance !== a.importance) return b.importance - a.importance;
    var ai = a.image ? 1 : 0, bi = b.image ? 1 : 0;
    if (bi !== ai) return bi - ai;
    return (b.ts || 0) - (a.ts || 0);
  });

  return { top: best[0], runners: best.slice(1) };
}

/* ==========================  ٥. الدولة والعلم  ============================ */

var SC_COUNTRY = {
  'الولاياتالمتحدة': 'us', 'الولاياتالمتحدةالأمريكية': 'us', 'امريكا': 'us', 'أمريكا': 'us',
  'unitedstates': 'us', 'usa': 'us', 'us': 'us', 'america': 'us',
  'الصين': 'cn', 'china': 'cn', 'cn': 'cn',
  'روسيا': 'ru', 'russia': 'ru', 'ru': 'ru',
  'المملكةالمتحدة': 'gb', 'بريطانيا': 'gb', 'انجلترا': 'gb', 'إنجلترا': 'gb',
  'unitedkingdom': 'gb', 'uk': 'gb', 'britain': 'gb', 'gb': 'gb',
  'الاتحادالأوروبي': 'eu', 'أوروبا': 'eu', 'اوروبا': 'eu', 'europe': 'eu', 'eu': 'eu',
  'مصر': 'eg', 'egypt': 'eg', 'eg': 'eg',
  'السعودية': 'sa', 'المملكةالعربيةالسعودية': 'sa', 'saudiarabia': 'sa', 'sa': 'sa',
  'الإمارات': 'ae', 'الامارات': 'ae', 'الاماراتالعربيةالمتحدة': 'ae', 'uae': 'ae', 'ae': 'ae',
  'قطر': 'qa', 'qatar': 'qa', 'qa': 'qa',
  'الكويت': 'kw', 'kuwait': 'kw', 'kw': 'kw',
  'البحرين': 'bh', 'bahrain': 'bh', 'bh': 'bh',
  'عمان': 'om', 'عُمان': 'om', 'oman': 'om', 'om': 'om',
  'الأردن': 'jo', 'الاردن': 'jo', 'jordan': 'jo', 'jo': 'jo',
  'المغرب': 'ma', 'morocco': 'ma', 'ma': 'ma',
  'الجزائر': 'dz', 'algeria': 'dz', 'dz': 'dz',
  'تونس': 'tn', 'tunisia': 'tn', 'tn': 'tn',
  'ليبيا': 'ly', 'libya': 'ly', 'ly': 'ly',
  'العراق': 'iq', 'iraq': 'iq', 'iq': 'iq',
  'سوريا': 'sy', 'syria': 'sy', 'sy': 'sy',
  'لبنان': 'lb', 'lebanon': 'lb', 'lb': 'lb',
  'فلسطين': 'ps', 'palestine': 'ps', 'ps': 'ps',
  'اليمن': 'ye', 'yemen': 'ye', 'ye': 'ye',
  'السودان': 'sd', 'sudan': 'sd', 'sd': 'sd',
  'تركيا': 'tr', 'turkey': 'tr', 'tr': 'tr',
  'إيران': 'ir', 'ايران': 'ir', 'iran': 'ir', 'ir': 'ir',
  'إسرائيل': 'il', 'اسرائيل': 'il', 'israel': 'il', 'il': 'il',
  'الهند': 'in', 'india': 'in', 'in': 'in',
  'اليابان': 'jp', 'japan': 'jp', 'jp': 'jp',
  'كورياالجنوبية': 'kr', 'كوريا': 'kr', 'southkorea': 'kr', 'korea': 'kr', 'kr': 'kr',
  'ألمانيا': 'de', 'المانيا': 'de', 'germany': 'de', 'de': 'de',
  'فرنسا': 'fr', 'france': 'fr', 'fr': 'fr',
  'إيطاليا': 'it', 'ايطاليا': 'it', 'italy': 'it', 'it': 'it',
  'إسبانيا': 'es', 'اسبانيا': 'es', 'spain': 'es', 'es': 'es',
  'هولندا': 'nl', 'netherlands': 'nl', 'nl': 'nl',
  'السويد': 'se', 'sweden': 'se', 'se': 'se',
  'سويسرا': 'ch', 'switzerland': 'ch', 'ch': 'ch',
  'النرويج': 'no', 'norway': 'no', 'no': 'no',
  'الدنمارك': 'dk', 'denmark': 'dk', 'dk': 'dk',
  'فنلندا': 'fi', 'finland': 'fi', 'fi': 'fi',
  'النمسا': 'at', 'austria': 'at', 'at': 'at',
  'بلجيكا': 'be', 'belgium': 'be', 'be': 'be',
  'البرتغال': 'pt', 'portugal': 'pt', 'pt': 'pt',
  'اليونان': 'gr', 'greece': 'gr', 'gr': 'gr',
  'التشيك': 'cz', 'czechia': 'cz', 'cz': 'cz',
  'رومانيا': 'ro', 'romania': 'ro', 'ro': 'ro',
  'أوكرانيا': 'ua', 'اوكرانيا': 'ua', 'ukraine': 'ua', 'ua': 'ua',
  'بولندا': 'pl', 'poland': 'pl', 'pl': 'pl',
  'كندا': 'ca', 'canada': 'ca', 'ca': 'ca',
  'أستراليا': 'au', 'استراليا': 'au', 'australia': 'au', 'au': 'au',
  'البرازيل': 'br', 'brazil': 'br', 'br': 'br',
  'المكسيك': 'mx', 'mexico': 'mx', 'mx': 'mx',
  'تايوان': 'tw', 'taiwan': 'tw', 'tw': 'tw',
  'هونغكونغ': 'hk', 'هونجكونج': 'hk', 'hongkong': 'hk', 'hk': 'hk',
  'موريتانيا': 'mr', 'mauritania': 'mr', 'mr': 'mr',
  'سنغافورة': 'sg', 'singapore': 'sg', 'sg': 'sg',
  'إندونيسيا': 'id', 'اندونيسيا': 'id', 'indonesia': 'id', 'id': 'id',
  'ماليزيا': 'my', 'malaysia': 'my', 'my': 'my',
  'باكستان': 'pk', 'pakistan': 'pk', 'pk': 'pk',
  'نيجيريا': 'ng', 'nigeria': 'ng', 'ng': 'ng',
  'جنوبأفريقيا': 'za', 'southafrica': 'za', 'za': 'za',
  'فيتنام': 'vn', 'vietnam': 'vn', 'vn': 'vn',
  'تايلاند': 'th', 'thailand': 'th', 'th': 'th',
  'الفلبين': 'ph', 'philippines': 'ph', 'ph': 'ph',
  'نيوزيلندا': 'nz', 'newzealand': 'nz', 'nz': 'nz',
  'الأرجنتين': 'ar', 'argentina': 'ar', 'ar': 'ar',
  'تشيلي': 'cl', 'chile': 'cl', 'cl': 'cl',
  'كولومبيا': 'co', 'colombia': 'co', 'co': 'co'
};

/* مصادر معروفة بلدها — تُستخدم لو عمود الدولة فاضي واللينك مش بيدي بلد. */
var SC_SOURCE_COUNTRY = {
  'thehackernews': 'us', 'securityweek': 'us', 'bleepingcomputer': 'us', 'techcrunch': 'us',
  'wired': 'us', 'theverge': 'us', 'arstechnica': 'us', 'reuters': 'gb', 'bbc': 'gb',
  'theguardian': 'gb', 'financialtimes': 'gb', 'rt': 'ru', 'sputnik': 'ru', 'tass': 'ru',
  'xinhuanet': 'cn', 'globaltimes': 'cn', 'scmp': 'hk', 'aljazeera': 'qa',
  'masrawy': 'eg', 'youm7': 'eg', 'almasryalyoum': 'eg', 'akhbarelyom': 'eg',
  'arabnews': 'sa', 'gulfnews': 'ae', 'khaleejtimes': 'ae', 'alarabiya': 'sa',
  'nikkei': 'jp', 'japantimes': 'jp', 'koreaherald': 'kr', 'straitstimes': 'sg',
  'dw': 'de', 'spiegel': 'de', 'lemonde': 'fr', 'faz': 'de'
};

var SC_TLD = {
  eg: 'eg', sa: 'sa', ae: 'ae', qa: 'qa', kw: 'kw', bh: 'bh', om: 'om', jo: 'jo', ma: 'ma',
  dz: 'dz', tn: 'tn', ly: 'ly', iq: 'iq', sy: 'sy', lb: 'lb', ps: 'ps', ye: 'ye', sd: 'sd',
  tr: 'tr', ir: 'ir', il: 'il', in: 'in', jp: 'jp', kr: 'kr', cn: 'cn', hk: 'hk', tw: 'tw',
  sg: 'sg', ru: 'ru', ua: 'ua', uk: 'gb', de: 'de', fr: 'fr', it: 'it', es: 'es', nl: 'nl',
  se: 'se', ch: 'ch', no: 'no', dk: 'dk', fi: 'fi', pl: 'pl', at: 'at', be: 'be', pt: 'pt',
  gr: 'gr', cz: 'cz', ro: 'ro', ca: 'ca', us: 'us', au: 'au', br: 'br', mx: 'mx', za: 'za',
  ng: 'ng', pk: 'pk', id: 'id', my: 'my', th: 'th', vn: 'vn', ph: 'ph', nz: 'nz', ar: 'ar',
  cl: 'cl', co: 'co', eu: 'eu'
};

/* نفس الجدول بمفاتيح موحّدة (من غير تشكيل، أ/إ/آ→ا، ة→ه) */
var SC_COUNTRY_N = (function () {
  var m = {};
  for (var k in SC_COUNTRY) {
    if (SC_COUNTRY.hasOwnProperty(k)) m[scNorm_(k)] = SC_COUNTRY[k];
  }
  return m;
})();

/* الاسم العربي المعروض لكل كود */
var SC_COUNTRY_AR = {
  us: 'الولايات المتحدة', gb: 'المملكة المتحدة', eu: 'الاتحاد الأوروبي', cn: 'الصين',
  ru: 'روسيا', eg: 'مصر', sa: 'السعودية', ae: 'الإمارات', qa: 'قطر', kw: 'الكويت',
  bh: 'البحرين', om: 'عُمان', jo: 'الأردن', ma: 'المغرب', dz: 'الجزائر', tn: 'تونس',
  ly: 'ليبيا', iq: 'العراق', sy: 'سوريا', lb: 'لبنان', ps: 'فلسطين', ye: 'اليمن',
  sd: 'السودان', tr: 'تركيا', ir: 'إيران', il: 'إسرائيل', in: 'الهند', jp: 'اليابان',
  kr: 'كوريا الجنوبية', de: 'ألمانيا', fr: 'فرنسا', it: 'إيطاليا', es: 'إسبانيا',
  nl: 'هولندا', se: 'السويد', ch: 'سويسرا', no: 'النرويج', dk: 'الدنمارك', fi: 'فنلندا',
  at: 'النمسا', be: 'بلجيكا', pt: 'البرتغال', gr: 'اليونان', cz: 'التشيك', ro: 'رومانيا',
  ua: 'أوكرانيا', pl: 'بولندا', ca: 'كندا', au: 'أستراليا', br: 'البرازيل', mx: 'المكسيك',
  tw: 'تايوان', hk: 'هونج كونج', sg: 'سنغافورة', id: 'إندونيسيا', my: 'ماليزيا',
  pk: 'باكستان', ng: 'نيجيريا', za: 'جنوب أفريقيا', vn: 'فيتنام', th: 'تايلاند',
  ph: 'الفلبين', nz: 'نيوزيلندا', ar: 'الأرجنتين', cl: 'تشيلي', co: 'كولومبيا',
  mr: 'موريتانيا'
};

/* بيرجّع { code: 'us', name: 'الولايات المتحدة' } أو null */
function scCountry_(item) {
  var raw = String((item && item.country) || '').trim();
  var code = '';

  if (raw) {
    var k = scNorm_(raw);
    code = SC_COUNTRY_N[k] || '';
    if (!code) {
      var m = raw.match(/^[A-Za-z]{2}$/);
      if (m && SC_TLD[raw.toLowerCase()]) code = SC_TLD[raw.toLowerCase()];
    }
  }

  if (!code && item && item.link) {
    var host = scHost_(item.link);
    var tld = host.split('.').pop().toLowerCase();
    if (SC_TLD[tld]) code = SC_TLD[tld];
    if (!code) {
      var base = host.replace(/^www\./, '').split('.')[0].toLowerCase();
      if (SC_SOURCE_COUNTRY[base]) code = SC_SOURCE_COUNTRY[base];
    }
  }

  if (!code && item && item.source) {
    var s = scNorm_(item.source);
    for (var key in SC_SOURCE_COUNTRY) {
      var k2 = scNorm_(key);
      if (s === k2 || (k2.length >= 3 && s.indexOf(k2) === 0)) { code = SC_SOURCE_COUNTRY[key]; break; }
    }
  }

  if (!code) return null;

  var name = SC_COUNTRY_AR[code] || raw || code.toUpperCase();
  return { code: code, name: name };
}

function scHost_(url) {
  var m = String(url || '').match(/^https?:\/\/([^\/?#]+)/i);
  return m ? m[1].toLowerCase() : '';
}

/* ==========================  ٦. محرّك الرسم  ============================== */

function scPt_(px) { return px * SC_PX.PT; }

function scRgb_(hex) {
  var h = String(hex || '#000000').replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return {
    red: parseInt(h.slice(0, 2), 16) / 255,
    green: parseInt(h.slice(2, 4), 16) / 255,
    blue: parseInt(h.slice(4, 6), 16) / 255
  };
}

function scMix_(a, b, t) {
  var A = scRgb_(a), B = scRgb_(b);
  return {
    red: A.red + (B.red - A.red) * t,
    green: A.green + (B.green - A.green) * t,
    blue: A.blue + (B.blue - A.blue) * t
  };
}

/* شكل مستطيل/مستطيل بحواف — بيرجّع الـ objectId */
function scShape_(slide, jobs, x, y, w, h, opt) {
  opt = opt || {};
  var type = opt.ellipse ? SlidesApp.ShapeType.ELLIPSE
           : (opt.round ? SlidesApp.ShapeType.ROUND_RECTANGLE : SlidesApp.ShapeType.RECTANGLE);
  var el = slide.insertShape(type, scPt_(x), scPt_(y), scPt_(w), scPt_(h));
  var id = el.getObjectId();

  var props, fields;
  if (opt.noFill) {
    props = { shapeBackgroundFill: { propertyState: 'NONE' } };
    fields = ['shapeBackgroundFill.propertyState'];
  } else {
    props = { shapeBackgroundFill: { solidFill: { color: { rgbColor: scRgb_(opt.fill || SC_C.BG) } } } };
    fields = ['shapeBackgroundFill.solidFill.color'];
  }

  if (opt.line) {
    props.outline = {
      outlineFill: { solidFill: { color: { rgbColor: scRgb_(opt.line) } } },
      weight: { magnitude: opt.lineW || 1.5, unit: 'PT' }
    };
    fields.push('outline.outlineFill.solidFill.color', 'outline.weight');
  } else {
    props.outline = { outlineFill: { propertyState: 'NONE' } };
    fields.push('outline.outlineFill.propertyState');
  }

  jobs.push({ updateShapeProperties: { objectId: id, shapeProperties: props, fields: fields.join(',') } });

  if (opt.rotate) { try { el.setRotation(opt.rotate); } catch (e) {} }
  return id;
}

/* صندوق نص — بيرجّع الـ objectId */
function scTextBox_(slide, jobs, text, x, y, w, h, opt) {
  opt = opt || {};
  var el = slide.insertTextBox(String(text == null ? '' : text), scPt_(x), scPt_(y), scPt_(w), scPt_(h));
  var id = el.getObjectId();

  jobs.push({
    updateTextStyle: {
      objectId: id,
      textRange: { type: 'ALL' },
      style: {
        fontFamily: opt.font || SC_CFG.FONT,
        fontSize: { magnitude: scPt_(opt.size || 24), unit: 'PT' },
        bold: !!opt.bold,
        foregroundColor: { opaqueColor: { rgbColor: scRgb_(opt.color || SC_C.WHITE) } }
      },
      fields: 'fontFamily,fontSize,bold,foregroundColor'
    }
  });

  jobs.push({
    updateParagraphStyle: {
      objectId: id,
      textRange: { type: 'ALL' },
      style: {
        alignment: opt.align || 'START',
        direction: opt.dir || 'RIGHT_TO_LEFT',
        lineSpacing: opt.lineSpacing || 110
      },
      fields: 'alignment,direction,lineSpacing'
    }
  });

  return id;
}

/* صورة — بيرجّع الـ objectId */
function scImage_(slide, jobs, blob, x, y, w, h, crop) {
  var el = slide.insertImage(blob, scPt_(x), scPt_(y), scPt_(w), scPt_(h));
  var id = el.getObjectId();
  if (crop) {
    jobs.push({
      updateImageProperties: {
        objectId: id,
        imageProperties: { cropProperties: crop },
        fields: 'cropProperties'
      }
    });
  }
  return id;
}

/* عدد السطور المتوقع لنص عند مقاس معين */
function scEstLines_(text, wPx, size) {
  var cpl = Math.max(6, Math.floor(wPx / (size * 0.52)));
  return Math.max(1, Math.ceil(String(text || '').length / cpl));
}

/* أكبر مقاس خط يدخل في الصندوق (تقديري — الخط العربي عرضه ≈ 0.52 من الحجم) */
function scFitSize_(text, wPx, hPx, sizes, lineFactor) {
  var len = String(text || '').length;
  var lf = lineFactor || 1.35;
  for (var i = 0; i < sizes.length; i++) {
    var size = sizes[i];
    var cpl = Math.max(6, Math.floor(wPx / (size * 0.52)));
    var lines = Math.max(1, Math.ceil(len / cpl));
    if (lines * size * lf <= hPx) return size;
  }
  return sizes[sizes.length - 1];
}

/* ============================  ٧. تركيب الكارت  =========================== */

/**
 * content = {
 *   sector, headline, summary, source, countryName, countryCode,
 *   photoBlob, logoBlob, runners: [4 عناوين], dateText, footerText, key
 * }
 * بترجّع { pid, slideId, jobs }
 */
function scRenderDeck_(content) {
  var p = SlidesApp.create('SocialCard ' + (content.key || ''));
  var slide = p.getSlides()[0];
  var jobs = [];

  /* مقاس الشريحة: 1080×1350 بكسل = 810×1012.5 نقطة */
  jobs.push({
    updatePageSize: {
      pageSize: {
        width: { magnitude: scPt_(SC_PX.W), unit: 'PT' },
        height: { magnitude: scPt_(SC_PX.H), unit: 'PT' }
      }
    }
  });

  /* ١) الخلفية */
  scShape_(slide, jobs, 0, 0, SC_PX.W, SC_PX.H, { fill: SC_C.BG });

  /* ٢) الشريط الملوّن على اليمين (تدرّج ذهبي → أخضر → تركوازي، شرائح) */
  var st = SC_L.strip;
  var bands = st.bands;
  var bandH = st.h / bands;
  for (var i = 0; i < bands; i++) {
    var t = i / (bands - 1);
    var col;
    if (t < 0.34) col = scRgb_(SC_C.STRIP_TOP);
    else if (t < 0.62) col = scMix_(SC_C.STRIP_TOP, SC_C.STRIP_MID, (t - 0.34) / 0.28);
    else col = scMix_(SC_C.STRIP_MID, SC_C.STRIP_BOT, (t - 0.62) / 0.38);
    var c = col;
    var el = slide.insertShape(SlidesApp.ShapeType.RECTANGLE,
      scPt_(st.x), scPt_(st.y + i * bandH), scPt_(st.w), scPt_(bandH) + 0.5);
    jobs.push({
      updateShapeProperties: {
        objectId: el.getObjectId(),
        shapeProperties: {
          shapeBackgroundFill: { solidFill: { color: { rgbColor: c } } },
          outline: { outlineFill: { propertyState: 'NONE' } }
        },
        fields: 'shapeBackgroundFill.solidFill.color,outline.outlineFill.propertyState'
      }
    });
  }

  /* ٣) شريط القطاع (بيضاوي كامل من غير حدود = مستطيل + دايرتين) */
  var tag = SC_L.tag;
  var tagText = scSectorLabel_(content.sector);
  scShape_(slide, jobs, tag.x + tag.h / 2, tag.y, tag.w - tag.h, tag.h, { fill: SC_C.RED });
  scShape_(slide, jobs, tag.x, tag.y, tag.h, tag.h, { fill: SC_C.RED, ellipse: true });
  scShape_(slide, jobs, tag.x + tag.w - tag.h, tag.y, tag.h, tag.h, { fill: SC_C.RED, ellipse: true });
  scTextBox_(slide, jobs, tagText, tag.x + 10, tag.y + 14, tag.w - 20, tag.h - 20,
    { size: 36, bold: true, color: SC_C.WHITE, align: 'CENTER' });

  /* ٤) العنوان الرئيسي — أعلى صندوقه محسوب من آخر شريط القطاع + فجوة ثابتة،
     ومش بيتحرك مع عدد السطور: النص بيتحاذى من فوق، فالسطر الأول دايمًا
     تحت الشريط. لو الرقمين اتغيّروا وقلّت الفجوة، اللوج بيصرخ. */
  var hl = SC_L.headline;
  var tagBottom = SC_L.tag.y + SC_L.tag.h;
  if (hl.y - tagBottom < SC_L.headlineGap) {
    scLog_('تنبيه: فجوة العنوان والشريط ' + (hl.y - tagBottom) + 'px أقل من ' + SC_L.headlineGap);
  }
  var hlSize = scFitSize_(content.headline, hl.w, hl.h, [56, 52, 48, 44, 40, 38], 1.40);
  scTextBox_(slide, jobs, content.headline, hl.x, hl.y, hl.w, hl.h,
    { size: hlSize, bold: true, color: SC_C.WHITE, align: 'START', lineSpacing: 118 });

  /* ٥) الملخص */
  var sm = SC_L.summary;
  var smText = scShorten_(content.summary, 190);
  if (smText) {
    var smSize = scFitSize_(smText, sm.w, sm.h, [26, 24, 22, 20, 18], 1.60);
    scTextBox_(slide, jobs, smText, sm.x, sm.y, sm.w, sm.h,
      { size: smSize, color: SC_C.MUTED, align: 'START', lineSpacing: 135 });
  }

  /* ٦) كارت الصورة */
  var ph = SC_L.photo;
  scShape_(slide, jobs, ph.x, ph.y, ph.w, ph.h, { round: false, fill: SC_C.CARD2 });

  var ix = ph.x + ph.pad, iy = ph.y + ph.pad;
  var iw = ph.w - ph.pad * 2, ih = ph.h - ph.pad * 2;

  if (content.photoBlob) {
    var crop = null;
    var dim = scImageSize_(content.photoBlob);
    if (dim && dim.w > 0 && dim.h > 0) crop = scCoverCrop_(dim.w, dim.h, iw, ih);
    scImage_(slide, jobs, content.photoBlob, ix, iy, iw, ih, crop);
  } else if (content.logoBlob) {
    var ls = iw * 0.58;
    var ly = iy + ih * 0.28;
    scImage_(slide, jobs, content.logoBlob, ix + (iw - ls) / 2, ly, ls, ls, null);
    scTextBox_(slide, jobs, content.source || '', ix + 16, ly + ls + 34, iw - 32, 90,
      { size: 34, bold: true, color: SC_C.WHITE, align: 'CENTER' });
  } else {
    scTextBox_(slide, jobs, content.source || '', ix + 16, iy + ih / 2 - 28, iw - 32, 56,
      { size: 28, bold: true, color: SC_C.MUTED, align: 'CENTER' });
  }

  /* إطار الصورة فوق الصورة نفسها عشان الحد يبان */
  scShape_(slide, jobs, ph.x, ph.y, ph.w, ph.h,
    { round: false, noFill: true, line: SC_C.GOLD, lineW: 2 });

  /* ٧) شارة الدولة + العلم */
  var ch = SC_L.chip;
  if (content.countryCode) {
    scShape_(slide, jobs, ch.x, ch.y, ch.w, ch.h,
      { round: true, fill: SC_C.CARD, line: SC_C.GOLD_LINE, lineW: 1.5 });
    if (content.flagBlob) {
      var f = SC_L.flag;
      scImage_(slide, jobs, content.flagBlob, f.x, f.y, f.w, f.h, null);
    }
    var ct = SC_L.country;
    scTextBox_(slide, jobs, content.countryName || '', ct.x, ct.y, ct.w, ct.h,
      { size: 26, bold: true, color: SC_C.GOLD, align: 'START' });
  }

  /* ٨) لافتة «أهم أخبار اليوم» */
  var rl = SC_L.runnersLbl;
  scTextBox_(slide, jobs, 'أهم أخبار اليوم', rl.x, rl.y, rl.w, rl.h,
    { size: 24, bold: true, color: SC_C.GOLD, align: 'START' });

  /* ٩) البوكسات التلاتة */
  var bx = SC_L.box;
  var runners = content.runners || [];
  var boxCount = Math.min(3, runners.length);
  for (var b = 0; b < boxCount; b++) {
    var y = bx.y + b * bx.gap;
    scShape_(slide, jobs, bx.x, y, bx.w, bx.h,
      { round: true, fill: SC_C.CARD, line: SC_C.GOLD_LINE, lineW: 1.5 });

    var txt = runners[b] || '';
    if (txt) {
      var bw2 = bx.w - bx.pad * 2;
      var bs = scFitSize_(txt, bw2, bx.h - bx.pad * 2, [25, 23, 21, 19, 17], 1.55);
      var lines = scEstLines_(txt, bw2, bs);
      var top = y + Math.max(bx.pad, (bx.h - lines * bs * 1.55) / 2);
      scTextBox_(slide, jobs, txt, bx.x + bx.pad, top, bw2, bx.h - bx.pad * 2,
        { size: bs, color: SC_C.WHITE, align: 'CENTER', lineSpacing: 130 });
    }
  }

  /* ١٠) الشريط العريض تحت البوكسات */
  var sb = SC_L.stripBar;
  var fourth = runners[3] || '';
  if (fourth) {
    scShape_(slide, jobs, sb.x, sb.y, sb.w, sb.h,
      { round: true, fill: SC_C.CARD, line: SC_C.GOLD, lineW: 2 });
    scShape_(slide, jobs, SC_L.stripAcc.x, SC_L.stripAcc.y, SC_L.stripAcc.w, SC_L.stripAcc.h,
      { fill: SC_C.GOLD });
    var sxt = SC_L.stripTxt;
    var fs = scFitSize_(fourth, sxt.w, sxt.h, [26, 24, 22, 20, 18], 1.45);
    scTextBox_(slide, jobs, fourth, sxt.x, sxt.y, sxt.w, sxt.h,
      { size: fs, color: SC_C.WHITE, align: 'START' });
  }

  /* ١١) شريط التاريخ */
  var db = SC_L.dateBar;
  scShape_(slide, jobs, db.x, db.y, db.w, db.h,
    { round: true, fill: SC_C.DATE_FILL, line: SC_C.RED, lineW: 2 });
  var dt = SC_L.dateTxt;
  scTextBox_(slide, jobs, content.dateText || '', dt.x, dt.y, dt.w, dt.h,
    { size: 32, bold: true, color: SC_C.WHITE, align: 'CENTER' });

  /* ١٢) الفوتر: أيقونة + المصدر والتاريخ */
  var fi = SC_L.footIcon;
  for (var k = 0; k < 3; k++) {
    scShape_(slide, jobs, fi.x + k * 17, fi.y + (k === 1 ? 6 : 0), 6, fi.h - (k === 1 ? 6 : 0),
      { fill: SC_C.RED, rotate: -12 });
  }
  var ft = SC_L.footTxt;
  scTextBox_(slide, jobs, content.footerText || '', ft.x, ft.y, ft.w, ft.h,
    { size: 24, color: SC_C.FAINT, align: 'START', dir: 'LEFT_TO_RIGHT', font: SC_CFG.FONT_LATIN });

  var out = { p: p, pid: p.getId(), slideId: slide.getObjectId(), jobs: jobs };

  /* مهم: خدمة Slides المتقدمة بتقرأ الملف من السيرفر. لو التعديلات بتاعة
     SlidesApp ما اتحفظتش، الطلبات هتقع بـ«العنصر مش موجود». saveAndClose
     بيكتب كل حاجة الأول، وبعدها بنستنى لحظة صغيرة قبل ما نبعت الطلبات. */
  try { if (p.saveAndClose) p.saveAndClose(); } catch (e) {}
  try { if (typeof Utilities !== 'undefined' && Utilities.sleep) Utilities.sleep(800); } catch (e) {}

  return out;
}

/* تنفيذ الطلبات على الشريحة — دفعات صغيرة، ولو دفعة وقعت منكمل الباقي */
function scApply_(pid, jobs) {
  var CHUNK = 40;
  for (var i = 0; i < jobs.length; i += CHUNK) {
    var part = jobs.slice(i, i + CHUNK);
    try {
      Slides.Presentations.batchUpdate({ requests: part }, pid);
    } catch (err) {
      scLog_('batchUpdate وقع في الدفعة ' + i + ': ' + err);
      /* غالبًا قص صورة مش مدعوم — نعيد الدفعة من غير طلبات القص */
      var safe = part.filter(function (r) { return !r.updateImageProperties; });
      if (safe.length) {
        try { Slides.Presentations.batchUpdate({ requests: safe }, pid); }
        catch (err2) { scLog_('الدفعة وقعت تاني من غير القص: ' + err2); }
      }
    }
  }
}

/* ============================  ٨. الصور  ================================= */

/* مقاس الصورة من البايتات (PNG / JPEG / GIF / WebP) — null لو مش معروف */
function scImageSize_(blob) {
  var b;
  try { b = blob.getBytes(); } catch (e) { return null; }
  if (!b || b.length < 24) return null;

  var u8 = function (i) { return b[i] & 0xff; };

  /* PNG */
  if (u8(0) === 0x89 && u8(1) === 0x50 && u8(2) === 0x4e && u8(3) === 0x47) {
    return { w: (u8(16) << 24 | u8(17) << 16 | u8(18) << 8 | u8(19)),
             h: (u8(20) << 24 | u8(21) << 16 | u8(22) << 8 | u8(23)) };
  }

  /* GIF */
  if (u8(0) === 0x47 && u8(1) === 0x49 && u8(2) === 0x46) {
    return { w: u8(6) | (u8(7) << 8), h: u8(8) | (u8(9) << 8) };
  }

  /* JPEG */
  if (u8(0) === 0xff && u8(1) === 0xd8) {
    var i = 2;
    while (i < b.length - 9) {
      if (u8(i) !== 0xff) { i++; continue; }
      var mk = u8(i + 1);
      var len = (u8(i + 2) << 8) | u8(i + 3);
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) {
        return { w: (u8(i + 7) << 8) | u8(i + 8), h: (u8(i + 5) << 8) | u8(i + 6) };
      }
      i += 2 + len;
    }
  }

  /* WebP (VP8X) */
  if (u8(0) === 0x52 && u8(1) === 0x49 && u8(8) === 0x57 && u8(9) === 0x45) {
    if (u8(12) === 0x56 && u8(13) === 0x50 && u8(14) === 0x38 && u8(15) === 0x58) {
      var w = 1 + (u8(24) | (u8(25) << 8) | (u8(26) << 16));
      var h = 1 + (u8(27) | (u8(28) << 8) | (u8(29) << 16));
      return { w: w, h: h };
    }
  }

  return null;
}

/* قص «تغطية»: الصورة تملأ الصندوق بالكامل من غير تشويه */
function scCoverCrop_(imgW, imgH, boxW, boxH) {
  var target = boxW / boxH;
  var src = imgW / imgH;
  var l = 0, r = 0, t = 0, b = 0;
  if (src > target) {
    var cutX = (1 - target / src) / 2;
    l = cutX; r = cutX;
  } else if (src < target) {
    var cutY = (1 - src / target) / 2;
    t = cutY; b = cutY;
  }
  return { leftOffset: l, rightOffset: r, topOffset: t, bottomOffset: b };
}

function scHttp_(url) {
  if (!/^https?:\/\//i.test(String(url || ''))) return null;
  try {
    var res = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GoogleAppsScript/1.0)' }
    });
    if (!res || res.getResponseCode() !== 200) return null;
    return res;
  } catch (e) {
    return null;
  }
}

/* تحميل صورة كـ blob — بترفض أي حاجة مش صورة أو أكبر من 8 ميجا */
function scFetchImage_(url) {
  var res = scHttp_(url);
  if (!res) return null;
  try {
    var hdrs = res.getHeaders() || {};
    var type = String(hdrs['Content-Type'] || hdrs['content-type'] || '').toLowerCase();
    if (type && type.indexOf('image') < 0) return null;
    var blob = res.getBlob();
    if (!blob) return null;
    var n = blob.getBytes().length;
    if (n < 512 || n > 8 * 1024 * 1024) return null;
    return blob;
  } catch (e) {
    return null;
  }
}

/* صورة الخبر من صفحته (og:image / twitter:image) */
function scOgImage_(link) {
  var res = scHttp_(link);
  if (!res) return null;
  var html = '';
  try { html = res.getContentText(); } catch (e) { return null; }
  if (!html) return null;
  html = html.slice(0, 400000);

  var pats = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']/i
  ];
  for (var i = 0; i < pats.length; i++) {
    var m = html.match(pats[i]);
    if (m && m[1]) {
      var u = scHtmlDecode_(m[1]).trim();
      if (/^\/\//.test(u)) u = 'https:' + u;
      else if (/^\//.test(u)) {
        var base = String(link).match(/^https?:\/\/[^\/]+/i);
        if (base) u = base[0] + u;
      }
      if (/^https?:\/\//i.test(u)) return u;
    }
  }
  return null;
}

/* لوجو المصدر (آخر حل: صورة المصدر + اسمه، مش رسمة ومش لوجو المنصة) */
function scSourceLogo_(item) {
  var host = scHost_(item && item.link);
  if (!host && item && item.source) {
    var s = String(item.source).toLowerCase().replace(/\s+/g, '');
    if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(s)) host = s;
  }
  if (!host) return null;

  var tries = [
    'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=256',
    'https://' + host + '/favicon.ico'
  ];
  for (var i = 0; i < tries.length; i++) {
    var b = scFetchImage_(tries[i]);
    if (b) return b;
  }
  return null;
}

function scFlag_(code) {
  if (!code || !/^[a-z]{2}$/.test(code)) return null;
  return scFetchImage_('https://flagcdn.com/w160/' + code + '.png');
}

/* ============================  ٩. المجلدات  ============================== */

function scRootFolder_(createIfMissing) {
  if (SC_CFG.ROOT_ID) {
    try { return DriveApp.getFolderById(scIdFrom_(SC_CFG.ROOT_ID)); } catch (e) {}
  }
  var it = DriveApp.getFoldersByName(SC_CFG.ROOT_NAME);
  if (it.hasNext()) return it.next();
  return createIfMissing ? DriveApp.createFolder(SC_CFG.ROOT_NAME) : null;
}

function scChildFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return parent.createFolder(name);
}

/* الشهر بصيغة MM-YYYY زي 01-2027 */
function scMonthFolder_(root, day) {
  var name = ('0' + (day.getMonth() + 1)).slice(-2) + '-' + day.getFullYear();
  return scChildFolder_(root, name);
}

/* الأسبوع: ١ = 1-7، ٢ = 8-14، ٣ = 15-21، ٤ = 22 لآخر الشهر */
function scWeekIndex_(dayOfMonth) {
  if (dayOfMonth <= 7) return 1;
  if (dayOfMonth <= 14) return 2;
  if (dayOfMonth <= 21) return 3;
  return 4;
}

function scWeekFolder_(monthFolder, day) {
  var idx = scWeekIndex_(day.getDate());
  var digits = ['', '١', '٢', '٣', '٤'];
  return scChildFolder_(monthFolder, 'الأسبوع ' + digits[idx]);
}

function scFindCard_(folder, key) {
  var it = folder.getFilesByName(key + '.png');
  return it.hasNext() ? it.next() : null;
}

/* ============================  ١٠. النصوص  =============================== */

var SC_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
var SC_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function scArabicDate_(d) {
  return SC_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + SC_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
}

function scArabicTime_(d) {
  var s = Utilities.formatDate(d, SC_CFG.TZ, 'h:mm a');
  return s.replace(/AM/i, 'ص').replace(/PM/i, 'م');
}

function scFooterText_(item, day) {
  var src = (item && item.source) ? item.source : '';
  var when = scArabicDate_(day) + '، ' + scArabicTime_(day);
  return src ? (src + ' · ' + when) : when;
}

function scCaption_(content, item, day) {
  var lines = [];
  lines.push(content.headline);
  lines.push('');
  if (content.summary) { lines.push(content.summary); lines.push(''); }
  if (item.source) lines.push('المصدر: ' + item.source);
  if (content.countryName) lines.push('الدولة: ' + content.countryName);
  lines.push('القطاع: ' + scSectorLabel_(content.sector));
  if (item.link) lines.push('الرابط: ' + item.link);
  lines.push('التاريخ: ' + scArabicDate_(day));
  return scSanitize_(lines.join('\n'));
}

/* ============================  ١١. التشغيل  ============================== */

function scPropKey_(key) { return 'SC_CARD_' + key; }

/**
 * القلب: بيقرأ، بيختار، بيرسم، بيصدّر، بيحفظ.
 * opts = { force: bool, test: bool }
 */
function scRun_(day, opts) {
  opts = opts || {};
  var key = scDayKey_(day);

  if (!opts.force) {
    try {
      if (PropertiesService.getScriptProperties().getProperty(scPropKey_(key))) {
        return { status: 'skipped', note: 'معمول قبل كده (سجل)' };
      }
    } catch (e) {}
  }

  var items = scReadItems_(day);
  var pick = scPick_(items);
  if (!pick) return { status: 'no-news', note: 'مفيش أخبار صالحة لليوم ده' };

  /* المجلدات */
  var root = scRootFolder_(true);
  var target;
  if (opts.test) {
    target = scChildFolder_(root, SC_CFG.TEST_SUBFOLDER);
  } else {
    target = scWeekFolder_(scMonthFolder_(root, day), day);
  }

  if (!opts.force) {
    var already = scFindCard_(target, key);
    if (already) return { status: 'skipped', note: 'الكارت موجود: ' + already.getName() };
  }

  /* المحتوى */
  var top = pick.top;
  var photo = null, logo = null;
  if (top.image) photo = scFetchImage_(top.image);
  if (!photo && top.link) {
    var og = scOgImage_(top.link);
    if (og) photo = scFetchImage_(og);
  }
  if (!photo) logo = scSourceLogo_(top);

  var country = scCountry_(top);
  var content = {
    key: key,
    sector: top.sector,
    headline: scShorten_(top.title, 140),
    summary: scShorten_(top.summary || top.note || '', 190),
    source: top.source || scHost_(top.link),
    countryCode: country ? country.code : '',
    countryName: country ? country.name : '',
    photoBlob: photo,
    logoBlob: logo,
    runners: pick.runners.map(function (r) { return scShorten_(r.title, 120); }),
    dateText: scArabicDate_(day),
    footerText: scFooterText_(top, day)
  };

  var deck = null;
  var created = [];
  try {
    if (typeof Slides === 'undefined' || !Slides.Presentations) {
      throw new Error('خدمة Slides مش مفعّلة. Services (+) → Slides API → Add، وبعدين شغّل تاني.');
    }

    deck = scRenderDeck_(content);
    scApply_(deck.pid, deck.jobs);

    var png = scExportPng_(deck.pid, deck.slideId);
    if (!png) throw new Error('التصدير رجّع ملف مش صورة');

    var dim = scImageSize_(png);
    if (!dim || dim.w !== SC_PX.W || dim.h !== SC_PX.H) {
      scLog_('تنبيه: مقاس التصدير ' + (dim ? dim.w + '×' + dim.h : '؟') +
             ' مش ' + SC_PX.W + '×' + SC_PX.H);
    }

    /* في الاختبار: نمسح النسخة القديمة الأول */
    if (opts.test) {
      var old = scFindCard_(target, key);
      if (old) { try { old.setTrashed(true); } catch (e) {} }
    }

    var f = target.createFile(png.setName(key + '.png'));
    created.push(f);
    target.createFile(key + '.txt', scCaption_(content, top, day), MimeType.PLAIN_TEXT);

    if (!opts.test) {
      try {
        PropertiesService.getScriptProperties().setProperty(scPropKey_(key), new Date().toISOString());
      } catch (e) {}
    }

    return { status: 'ok', note: target.getName() + '/' + key + '.png', fileId: f.getId(), url: f.getUrl() };

  } catch (err) {
    /* ما نسيبش كارت نص-نص: أي ملف اتعمل هنا بيتشال */
    for (var i = 0; i < created.length; i++) {
      try { created[i].setTrashed(true); } catch (e) {}
    }
    scLog_('scRun_ FAILED ' + key + ': ' + (err && err.stack ? err.stack : err));
    return { status: 'failed', note: String(err && err.message ? err.message : err) };
  } finally {
    if (deck) { try { DriveApp.getFileById(deck.pid).setTrashed(true); } catch (e) {} }
  }
}

/* تصدير الشريحة PNG — لازم توكن، والملف بيرجع بايتات */
function scExportPng_(pid, pageId) {
  var url = 'https://docs.google.com/presentation/d/' + pid + '/export/png?id=' + pid;
  if (pageId) url += '&pageid=' + pageId;

  var res = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true,
    followRedirects: true
  });

  if (!res || res.getResponseCode() !== 200) {
    scLog_('export HTTP ' + (res ? res.getResponseCode() : '?'));
    return null;
  }

  var blob = res.getBlob();
  var b = blob.getBytes();
  if (!b || b.length < 8 || (b[0] & 0xff) !== 0x89 || (b[1] & 0xff) !== 0x50) {
    scLog_('export returned non-PNG, first bytes: ' + (b ? b.slice(0, 20) : 'none'));
    return null;
  }
  return blob;
}

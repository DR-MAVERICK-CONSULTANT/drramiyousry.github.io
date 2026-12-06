# دليل ربط نموذج التواصل بـ Google Sheets + تفعيل لوحة المتابعة (Dashboard)

هذا الدليل يشرح كل خطوة بالتفصيل. المدة المتوقعة: 10-15 دقيقة.

---

## الخطوة 1 — إنشاء Google Sheet

1. افتح https://sheets.google.com وأنشئ ملف جديد (Blank spreadsheet).
2. سمّيه مثلاً: **Website Inquiries — Dr. Ramy**.
3. من القائمة العلوية: **Extensions → Apps Script**.
4. سيفتح محرر كود جديد فيه ملف اسمه `Code.gs` بكود افتراضي (`function myFunction(){}`).
5. احذف كل الكود الموجود، وافتح ملف **Code.gs** المرفق معك في هذا المشروع، وانسخ محتواه كامل، ولصقه في المحرر.

## الخطوة 2 — المفاتيح السرية (Script Properties) 🔐

مفيش أي كلمة سر أو مفتاح API بيتكتب في ملفات الموقع (لا `admin.html` ولا `script.js`)، لأن الموقع **عام** وأي حد يقدر يقرأ الكود. كل المفاتيح بتتخزن في مشروع Apps Script نفسه، في **Project Settings → Script Properties**:

| الاسم (Property) | القيمة |
|---|---|
| `ADMIN_PASSWORD` | كلمة سر طويلة وعشوائية للوحة المتابعة (20 حرف أو أكتر، مش أي كلمة متوقعة أو قصيرة) |
| `GEMINI_API_KEY` | مفتاح Gemini بتاعك (من Google AI Studio) |
| `NOTIFY_EMAIL` | (اختياري) إيميلك لو عايز إشعار مع كل رسالة جديدة |

1. في محرر Apps Script: **Project Settings** (أيقونة الترس ⚙️ في القائمة الشمال) → انزل لـ **Script Properties** → **Add script property**.
2. ضيف كل واحد من اللي فوق. القيم دي مش بتظهر في الكود ولا في GitHub، وأي حد بيشوف المشروع لازم يكون عنده صلاحية على الحساب نفسه.

> **كلمة السر القديمة والمفتاح القديم اللي كانوا مكتوبين في الملفات بقوا مكشوفين للعامة، فلازم يتغيروا.** غيّر مفتاح Gemini من Google AI Studio، وحدّد `ADMIN_PASSWORD` جديد وقوي.

`Code.gs` بيقرأ القيم دي بالشكل:

```js
const props = PropertiesService.getScriptProperties();
const ADMIN_PASSWORD = props.getProperty('ADMIN_PASSWORD');
const GEMINI_API_KEY  = props.getProperty('GEMINI_API_KEY');
const NOTIFY_EMAIL    = props.getProperty('NOTIFY_EMAIL') || '';
```

## الخطوة 3 — تشغيل الإعداد الأولي

1. من القائمة العلوية في محرر الكود، اختار الدالة **initialSetup** من القائمة المنسدلة بجانب زر ▶ Run.
2. اضغط **Run**.
3. أول مرة، Google هيطلب صلاحيات (Authorization required) → اضغط **Review permissions** → اختار حسابك → لو ظهرت شاشة "Google hasn't verified this app" اضغط **Advanced** ثم **Go to [project name] (unsafe)** ثم **Allow**. هذا طبيعي لأن الكود بتاعك الشخصي وغير مُراجَع من Google، وطالما إنت الوحيد المستخدم له فهو آمن.
4. رجّع لملف Google Sheet، هتلاقي شيت جديد اسمه **Submissions** فيه صف عناوين (Timestamp, Name, Email, Phone, Interest, Message, Status).

## الخطوة 4 — نشر الكود كـ Web App

1. في محرر Apps Script، اضغط **Deploy → New deployment**.
2. اضغط على أيقونة الترس ⚙️ بجانب "Select type" واختار **Web app**.
3. اضبط:
   - **Execute as:** Me (حسابك)
   - **Who has access:** Anyone
4. اضغط **Deploy**.
5. هيطلب صلاحيات تاني، وافق عليها.
6. هتظهر لك **Web app URL** بشكل مثل:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```
7. **انسخ هذا الرابط بالكامل** — ستحتاجه في الخطوة القادمة.

## الخطوة 5 — ربط الموقع بالرابط

افتح ملف **script.js** وابحث عن السطر:

```js
const SHEET_WEBAPP_URL = 'PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE';
```

واستبدله بالرابط اللي نسخته:

```js
const SHEET_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycb.../exec';
```

## الخطوة 6 — ربط لوحة المتابعة (admin.html)

افتح ملف **admin.html** وابحث عن السطر:

```js
const WEBAPP_URL = 'PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE';
```

واستبدله برابط الخطوة 4. ده الحاجة الوحيدة اللي بتتظبط في الملف.

كلمة السر **مش** في الملف. الصفحة بتبعت كلمة السر اللي بتكتبها للسيرفر، والسيرفر هو اللي بيقارنها بـ `ADMIN_PASSWORD` من Script Properties وبيرجّع توكن مؤقت لو صح. من غير السيرفر، الصفحة مش بتفتح — وده المقصود.

**المطلوب في `Code.gs` (لازم تعمله):**

- `doPost(e)` يقرأ `JSON.parse(e.postData.contents)` ويتعامل مع 4 أنواع:
  - `{action:'auth', password}` → لو مطابقة `ADMIN_PASSWORD` يرجّع `{result:'success', token:'...'}` (توكن عشوائي مؤقت، مثلاً `Utilities.getUuid()` محفوظ في CacheService لمدة ساعة)، غير كده `{result:'error', error:'unauthorized'}`.
  - `{action:'list', token}` → يتحقق من التوكن الأول، وبعدين يرجّع `{result:'success', rows:[...]}`.
  - `{action:'markRead', token, row}` → نفس التحقق، وبعدها يعلّم الصف كمقروء.
  - `{action:'chat', message, lang}` → يبعت الرسالة لـ Gemini بالمفتاح من Script Properties ويرجّع `{result:'success', reply:'...'}`.
- أي طلب من غير توكن صحيح يترفض بـ `{result:'error', error:'unauthorized'}`.
- الدالة ترجّع `ContentService.createTextOutput(JSON.stringify(...)).setMimeType(ContentService.MimeType.JSON)`.

بدون التعديل ده في `Code.gs`، لوحة المتابعة مش هتشتغل — وده أفضل من إن كلمة السر تبقى في الصفحة.

## الخطوة 7 — رفع كل التعديلات على GitHub

ارفع الملفات دي (استبدال) على الريبو:
- `script.js` (معدّل)
- `admin.html` (معدّل)
- `SETUP-GUIDE-AR.md` (معدّل — من غير أي مفاتيح)

استنى الـ Deploy يخلص (تبويب Actions).

## الخطوة 8 — التجربة

1. افتح موقعك وجرّب تبعت رسالة من نموذج "Register Your Details".
2. افتح Google Sheet بتاعك — هتلاقي صف جديد ظهر فورًا.
3. افتح: `https://dr-maverick-consultant.github.io/drramiyousry.github.io/admin.html`
4. اكتب كلمة السر اللي حددتها في الخطوة 6 → هتشوف الرسالة، مع نقطة خضراء ✅ وعداد "1 new" أعلى الصفحة.
5. اضغط "✓ Mark as read" لتعليمها كمقروءة.

---

## الخطوة 9 — المساعد الذكي (Gemini) من غير مفتاح في الموقع

الشات الذكي بقى بيكلم الـ Apps Script، والـ Apps Script هو اللي بيكلم Gemini بالمفتاح. في الموقع مفيش أي مفتاح.

1. في `Code.gs` ضيف معالجة `{action:'chat'}` اللي بتستدعي Gemini بمفتاح `GEMINI_API_KEY` من Script Properties، وتخلي تعليمات المساعد (system instruction) جوه الكود على السيرفر.
2. لو حبيت تشغّل الشات على deployment منفصل، انشر Web App تاني وانسخ رابطه.
3. افتح `script.js` وحدّد:

```js
const AI_CHAT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfy.../exec';
```

طالما السطر ده فاضي، زرار الشات وinput بيفضلوا مقفولين وبتظهر رسالة "قريباً" — يعني مفيش أي كسر في الموقع، وبس لما تحدده الشات بيشتغل.

---

## ملاحظات أمان مهمة

- **مفيش أي كلمة سر أو مفتاح API في ملفات الريبو.** كلها في Script Properties جوه Apps Script. ده الفرق الجوهري عن النسخة القديمة اللي كانت فيها `SECRET_KEY` وكلمة سر لوحة المتابعة مكتوبين في `admin.html` — وأي حد يفتح الريبو كان بيشوفهم.
- لوحة المتابعة بتتحقق من كلمة السر **على السيرفر**. الصفحة نفسها مش فيها أي حاجة سرية.
- الرابط المباشر لصفحة `admin.html` غير موجود في أي مكان بالموقع أو القائمة، لكنه يبقى قابلاً للوصول لمن يعرف الرابط بالضبط — عشان كده التحقق على السيرفر مهم.
- الريبو **عام**، وتاريخ الـ commits محفوظ فيه. أي مفتاح اتكتب قبل كده لازم يتعامل معاه كأنه مكشوف: يتغير من عند المصدر (Google AI Studio)، مش بس يتمسح من الملف.
- لو عايز حماية أقوى من كلمة سر واحدة: خلي لوحة المتابعة على Apps Script نفسه بـ Google Sign-In، أو انقلها لاستضافة فيها backend حقيقي.
- Formspree لسه موجود في الفورم كـ backup ثانوي اختياري (إذا كان لسه مفعّل بـ Form ID حقيقي) — الرسالة هترسل لِلاثنين مع بعض لو الاتنين متفعّلين.

## حدود الاستخدام المجاني (Google Apps Script + Sheets)

- Google Apps Script للحسابات الشخصية (Gmail) بيسمح بحد كبير من الاستدعاءات اليومية (يتجاوز بمراحل حد Formspree الشهري)، وهو كافٍ جدًا لموقع بورتفوليو/استشارات.
- Google Sheets نفسه يستوعب آلاف الصفوف دون مشاكل أداء ملحوظة لهذا النوع من الاستخدام.

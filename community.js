/* ================================================================
   COMMUNITY — shared script for the five community pages.
   Rules taken straight from the API contract:
   - every call is same-origin and sends the session cookie
   - the session token never exists in JavaScript; only the cookie
   - replies and /op/* calls carry x-csrf from the readable cookie
   - no response is ever cached or stored locally
   - 401 means "show the sign-in screen", never a generic error
   ================================================================ */
(function () {
  'use strict';
  var CM = window.CM = {};

  var T = {
    en: {
      guest: 'You are browsing as a guest.',
      guest_cta: 'Sign in to see your own conversations.',
      signed_in: 'You are signed in.',
      down: 'The community service is paused right now. Try again later.',
      no_threads: 'No conversations yet. They start from the contact form.',
      no_news: 'Nothing new in this sector yet.',
      no_week: 'No items in the last seven days.',
      open: 'Open',
      discuss: 'Discuss',
      discuss_guest: 'Sign in first, then your conversation appears in your inbox.',
      discuss_owner: 'Conversations start from the contact form. When Dr. Yousry replies, it appears in your inbox.',
      inbox_cta: 'Open my inbox',
      hub_private: 'Private',
      hub_community: 'Community',
      hub_none_private: 'No private messages yet. Write to Dr. Yousry in the box above.',
      hub_none_community: 'No comments on the news yet. Open a news item and press Discuss.',
      hub_unread_no_rows: '{n} new updates are waiting. The list of them could not be loaded just now — open the inbox to read them.',
    hub_open_inbox: 'Open the inbox',
    hub_no_notifs: 'Nothing new yet. A reply or a new comment shows up here.',
      hub_sent: 'Sent. Dr. Yousry has it, and his answer reaches you by email and here.',
      hub_send: 'Send to Dr. Yousry',
      hub_need_name: 'Write your name and your email so he can answer you.',
      hub_need_body: 'Write your message first.',
      hub_signin_first: 'Sign in to see your own conversations here.',
      hub_most_discussed_none: 'Nothing is being discussed yet. The first comment on a news item lands here.',
      hub_discussions: '{n} discussions',
      hub_discussion_one: '1 discussion',
      hub_reply_from: 'Reply from Dr. Yousry',
      hub_new_comment: 'New comment',
      hub_activity: 'Activity',
      loading: 'Loading…',
      sending: 'Sending…',
      reply_saved: 'Saved to the conversation, and Dr. Yousry has it by email.',
      code_sent: 'We sent a 6-digit code to {email}. It works for 10 minutes and 5 tries.',
      code_again: 'A new code is on its way.',
      signed_ok: 'Signed in. Opening your inbox…',
      only_you: 'Only you can open this.',
      msg_from: 'From',
      msg_you: 'You',
      count_one: '1 message',
      count_many: '{n} messages',
      err_network: 'The connection failed. Check your internet and try again.',
      err_bad_email: 'That email does not look right.',
      err_no_code: 'No code is waiting. Ask for a new one.',
      err_code_expired: 'That code has expired. Ask for a new one.',
      err_too_many_tries: 'Too many tries on that code. Ask for a new one.',
      err_bad_code: 'That code is not right.',
      err_csrf: 'The page lost its security token. Reload and try again.',
      err_not_owner: 'This reply box is for the owner only.',
      err_not_found: 'That conversation is not available.',
      err_empty: 'Write something first.',
      err_session: 'Your session ended. Sign in again.',
      err_down: 'The community service is paused right now.',
      err_mail_disabled: 'Saved in the conversation, but the email did not go out just now.',
      err_generic: 'Something went wrong. Try again.'
      ,err_rate: 'Too many attempts from this device. Try again in a little while.'
      ,err_otp_cap: 'The login codes have reached today\'s limit. Try again after midnight UTC.'
      ,err_contact_cap: 'The contact form has reached today\'s limit. Try again after midnight UTC.'
    },
    ar: {
      guest: 'إنت بتتصفح كزائر.',
      guest_cta: 'ادخل عشان تشوف محادثاتك.',
      signed_in: 'إنت داخل.',
      down: 'خدمة الكوميونيتي متوقفة مؤقتًا. جرّب بعد شوية.',
      no_threads: 'مفيش محادثات لسه. المحادثات بتبدأ من نموذج التواصل.',
      no_news: 'مفيش جديد في القطاع ده لسه.',
      no_week: 'مفيش أخبار في آخر سبع أيام.',
      open: 'افتح',
      discuss: 'ناقش',
      discuss_guest: 'ادخل الأول، وبعدها محادثتك هتظهر في صندوقك.',
      discuss_owner: 'المحادثات بتبدأ من نموذج التواصل. لما د. رامي يرد، الرد بيظهر في صندوقك.',
      inbox_cta: 'افتح صندوقي',
      hub_private: 'رسايل خاصة',
      hub_community: 'تعليقات الكوميونيتي',
      hub_none_private: 'مفيش رسايل خاصة لسه. اكتب لد. رامي في الصندوق اللي فوق.',
      hub_none_community: 'مفيش تعليقات على الأخبار لسه. افتح أي خبر واضغط «ناقش».',
      hub_unread_no_rows: 'فيه {n} تحديث جديد مستني. القايمة نفسها مش راضية تتحمّل دلوقتي — افتح صندوق الرسايل تقراها.',
      hub_open_inbox: 'افتح صندوق الرسايل',
      hub_no_notifs: 'مفيش جديد لسه. أي رد أو تعليق جديد بيظهر هنا.',
      hub_sent: 'اتبعتت. د. رامي استلمها، ورده هيوصلك على الإيميل وهنا كمان.',
      hub_send: 'ابعت لد. رامي',
      hub_need_name: 'اكتب اسمك وبريدك عشان يقدر يرد عليك.',
      hub_need_body: 'اكتب رسالتك الأول.',
      hub_signin_first: 'ادخل الأول عشان تشوف محادثاتك هنا.',
      hub_most_discussed_none: 'مفيش مناقشات لسه. أول تعليق على أي خبر هيظهر هنا.',
      hub_discussions: '{n} مناقشات',
      hub_discussion_one: 'مناقشة واحدة',
      hub_reply_from: 'رد من د. رامي',
      hub_new_comment: 'تعليق جديد',
      hub_activity: 'حركة جديدة',
      loading: 'بيحمّل…',
      sending: 'بيبعت…',
      reply_saved: 'اتحفظ في المحادثة، ووصل للدكتور رامي على الإيميل.',
      code_sent: 'بعتنا كود ٦ أرقام على {email}. صالح ١٠ دقايق و٥ محاولات.',
      code_again: 'كود جديد في السكة.',
      signed_ok: 'دخلت. بنفتح صندوقك…',
      only_you: 'إنت بس اللي تقدر تفتح ده.',
      msg_from: 'من',
      msg_you: 'إنت',
      count_one: 'رسالة واحدة',
      count_many: '{n} رسايل',
      err_network: 'الاتصال فشل. اتأكد من النت وجرّب تاني.',
      err_bad_email: 'الإيميل ده مش مظبوط.',
      err_no_code: 'مفيش كود مستني. اطلب كود جديد.',
      err_code_expired: 'الكود انتهى. اطلب كود جديد.',
      err_too_many_tries: 'المحاولات كترت على الكود ده. اطلب كود جديد.',
      err_bad_code: 'الكود غلط.',
      err_csrf: 'الصفحة فقدت رمز الأمان. اعمل تحديث وجرّب تاني.',
      err_not_owner: 'خانة الرد دي للمالك بس.',
      err_not_found: 'المحادثة دي مش متاحة.',
      err_empty: 'اكتب حاجة الأول.',
      err_session: 'جلستك انتهت. ادخل تاني.',
      err_down: 'خدمة الكوميونيتي متوقفة مؤقتًا.',
      err_mail_disabled: 'اتحفظ في المحادثة، بس الإيميل مخرجش دلوقتي.',
      err_generic: 'حصلت مشكلة. جرّب تاني.'
      ,err_rate: 'محاولات كتير من نفس الجهاز، جرّب بعد شوية.'
      ,err_otp_cap: 'وصلنا حد أكواد الدخول النهاردة، جرّب بعد منتصف الليل.'
      ,err_contact_cap: 'وصلنا حد الرسايل النهاردة، جرّب بعد منتصف الليل.'
    },
    fr: {
      guest: 'Vous êtes en visiteur.',
      guest_cta: 'Connectez-vous pour voir vos conversations.',
      signed_in: 'Vous êtes connecté.',
      down: "Le service communautaire est en pause. Réessayez plus tard.",
      no_threads: 'Aucune conversation. Elles commencent par le formulaire de contact.',
      no_news: 'Rien de nouveau dans ce secteur.',
      no_week: 'Aucun élément ces sept derniers jours.',
      open: 'Ouvrir',
      discuss: 'Discuter',
      discuss_guest: "Connectez-vous d'abord, votre conversation apparaîtra dans votre boîte.",
      discuss_owner: 'Les conversations commencent par le formulaire de contact. La réponse du Dr Yousry arrive dans votre boîte.',
      inbox_cta: 'Ouvrir ma boîte',
      hub_private: 'Privé',
      hub_community: 'Communauté',
      hub_none_private: 'Aucun message privé. Écrivez au Dr Yousry dans la case ci-dessus.',
      hub_none_community: "Aucun commentaire sur l'actualité. Ouvrez une actualité et touchez « Discuter ».",
      hub_unread_no_rows: '{n} nouveautés vous attendent. La liste n\'a pas pu être chargée — ouvrez la boîte de réception.',
      hub_open_inbox: 'Ouvrir la boîte',
      hub_no_notifs: 'Rien de nouveau. Une réponse ou un commentaire apparaît ici.',
      hub_sent: 'Envoyé. Le Dr Yousry l’a reçu, et sa réponse vous arrive par e-mail et ici.',
      hub_send: 'Envoyer au Dr Yousry',
      hub_need_name: 'Écrivez votre nom et votre e-mail pour qu’il puisse répondre.',
      hub_need_body: 'Écrivez d’abord votre message.',
      hub_signin_first: 'Connectez-vous pour voir vos conversations ici.',
      hub_most_discussed_none: "Rien n'est encore discuté. Le premier commentaire apparaîtra ici.",
      hub_discussions: '{n} discussions',
      hub_discussion_one: '1 discussion',
      hub_reply_from: 'Réponse du Dr Yousry',
      hub_new_comment: 'Nouveau commentaire',
      hub_activity: 'Activité',
      loading: 'Chargement…',
      sending: 'Envoi…',
      reply_saved: "Enregistré dans la conversation, et le Dr Yousry l'a reçu par e-mail.",
      code_sent: 'Un code à 6 chiffres est parti vers {email}. Valable 10 minutes et 5 essais.',
      code_again: 'Un nouveau code arrive.',
      signed_ok: 'Connecté. Ouverture de votre boîte…',
      only_you: 'Vous seul pouvez ouvrir ceci.',
      msg_from: 'De',
      msg_you: 'Vous',
      count_one: '1 message',
      count_many: '{n} messages',
      err_network: 'La connexion a échoué. Vérifiez votre réseau.',
      err_bad_email: 'Cet e-mail ne semble pas valide.',
      err_no_code: 'Aucun code en attente. Demandez-en un nouveau.',
      err_code_expired: 'Ce code a expiré. Demandez-en un nouveau.',
      err_too_many_tries: 'Trop d’essais sur ce code. Demandez-en un nouveau.',
      err_bad_code: "Ce code n'est pas correct.",
      err_csrf: 'Le jeton de sécurité est perdu. Rechargez la page.',
      err_not_owner: 'Cette zone de réponse est réservée au propriétaire.',
      err_not_found: "Cette conversation n'est pas disponible.",
      err_empty: "Écrivez d'abord un message.",
      err_session: 'Votre session a pris fin. Reconnectez-vous.',
      err_down: 'Le service communautaire est en pause.',
      err_mail_disabled: "Enregistré dans la conversation, mais l'e-mail n'est pas parti.",
      err_generic: 'Une erreur est survenue. Réessayez.'
      ,err_rate: 'Trop de tentatives depuis cet appareil. Réessayez dans un moment.'
      ,err_otp_cap: 'La limite quotidienne de codes est atteinte. Réessayez après minuit UTC.'
      ,err_contact_cap: 'La limite quotidienne du formulaire est atteinte. Réessayez après minuit UTC.'
    }
  };
  var ERR_KEY = {
    bad_email: 'err_bad_email', no_code: 'err_no_code', code_expired: 'err_code_expired',
    too_many_tries: 'err_too_many_tries', bad_code: 'err_bad_code', csrf: 'err_csrf',
    not_owner: 'err_not_owner', not_found: 'err_not_found', empty: 'err_empty',
    session_invalid: 'err_session', session_revoked: 'err_session', session_expired: 'err_session',
    user_inactive: 'err_session', private_backend_unavailable: 'err_down',
    mail_disabled: 'err_mail_disabled', network: 'err_network',
    rate_limited: 'err_rate', otp_daily_cap: 'err_otp_cap', contact_daily_cap: 'err_contact_cap'
  };

  CM.lang = function () {
    var l = '';
    try { l = (localStorage.getItem('drr_lang') || sessionStorage.getItem('drr_lang') || 'en'); } catch (e) { l = 'en'; }
    l = String(l).toLowerCase().slice(0, 2);
    return T[l] ? l : 'en';
  };
  CM.t = function (k, vars) {
    var l = CM.lang(), s = (T[l] && T[l][k]) || T.en[k] || k;
    if (vars) Object.keys(vars).forEach(function (n) { s = s.replace('{' + n + '}', vars[n]); });
    return s;
  };
  CM.errText = function (code) { return CM.t(ERR_KEY[code] || 'err_generic'); };

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  function request(path, opts) {
    opts = opts || {};
    var headers = { 'accept': 'application/json' };
    var init = { method: opts.method || 'GET', credentials: 'include', headers: headers, cache: 'no-store' };
    if (opts.body !== undefined) {
      headers['content-type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    if (opts.csrf) headers['x-csrf'] = cookie('drr_csrf');
    return fetch(path, init).then(function (res) {
      return res.json().catch(function () { return { ok: false, error: 'bad_response' }; }).then(function (data) {
        if (res.ok && data && data.ok) return data;
        var err = new Error((data && data.error) || 'http_' + res.status);
        err.status = res.status; err.code = (data && data.error) || '';
        throw err;
      });
    }, function () {
      var err = new Error('network'); err.status = 0; err.code = 'network'; throw err;
    });
  }
  CM.get = function (p) { return request(p); };
  CM.post = function (p, body, csrf) { return request(p, { method: 'POST', body: body || {}, csrf: !!csrf }); };

  /* who is this visitor: signed in, guest, or the service is paused */
  CM.session = function () {
    return CM.get('/api/inbox').then(function (d) { return { state: 'in', data: d }; },
      function (e) {
        if (e.status === 401) return { state: 'guest' };
        if (e.status === 503) return { state: 'down' };
        throw e;
      });
  };

  /* the public news feed, same JSONP call the news page already uses */
  var cbSeq = 0;
  function jsonp(params) {
    var base = (window.SITE_CONFIG && window.SITE_CONFIG.apiUrl) || '';
    if (!base) return Promise.reject(new Error('no_feed'));
    return new Promise(function (resolve, reject) {
      var name = '__cmFeed' + (++cbSeq);
      var qs = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
      var s = document.createElement('script');
      var done = false;
      var timer = setTimeout(function () { finish(); reject(new Error('timeout')); }, 12000);
      function finish() {
        if (done) return; done = true; clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (s.parentNode) s.parentNode.removeChild(s);
      }
      window[name] = function (data) { finish(); resolve(data); };
      s.onerror = function () { finish(); reject(new Error('network')); };
      s.src = base + (base.indexOf('?') > -1 ? '&' : '?') + qs + '&callback=' + name;
      document.head.appendChild(s);
    });
  }
  CM.feed = function (sector, limit) {
    return jsonp({ action: 'news', sector: sector || 'all', limit: limit || 20 }).then(function (d) {
      var items = (d && d.items) || [];
      return items.filter(function (it) { return it && it.t; });
    });
  };

  /* ---------- shared rendering ---------- */
  CM.dateText = function (ms) {
    var d = new Date(typeof ms === 'number' ? ms : Date.parse(ms));
    if (isNaN(d.getTime())) return '';
    var l = CM.lang();
    var loc = l === 'ar' ? 'ar-EG-u-nu-latn' : (l === 'fr' ? 'fr-FR' : 'en-GB');
    try {
      return d.toLocaleDateString(loc, { day: 'numeric', month: 'short' }) + ' · ' +
        d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch (e) { return d.toISOString().slice(0, 16).replace('T', ' '); }
  };
  CM.el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  };
  CM.state = function (node, text, kind) {
    if (!node) return;
    if (!text) { node.hidden = true; node.textContent = ''; return; }
    node.hidden = false; node.textContent = text;
    if (kind) node.setAttribute('data-kind', kind); else node.removeAttribute('data-kind');
  };
  /* The picture of a feed row, under the same names the collector has shipped
     over the months (see feeds.js). These pages do not load feeds.js, so the
     helper lives here too; an http image is upgraded to https for iOS. */
  CM.imgOf = function (it) {
    if (!it) return '';
    var names = ['img', 'imageUrl', 'image', 'Image', 'Image URL', 'image_url', 'thumb', 'photo', 'media'];
    for (var i = 0; i < names.length; i++) {
      var v = it[names[i]];
      if (typeof v === 'string' && /^(https?:)?\/\//i.test(v.trim())) return v.trim().replace(/^http:\/\//i, 'https://');
    }
    return '';
  };

  /* the list version of his news card: the same markup the news page uses, so
     the room, the community panel and the news list all read as one family.
     Dark navy, a thin glowing gold frame, the red accent, a small thumbnail,
     a two-line headline, the source and the date, and "Discuss". */
  /* the page does not load feeds.js, which owns the shared Arabic test */
  CM.isAr = function (v) {
    var t = String(v == null ? '' : v);
    var ar = (t.match(/[\u0600-\u06FF]/g) || []).length;
    var letters = (t.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
    return letters > 0 && ar / letters > 0.3;
  };

  CM.compactCard = function (it, onDiscuss) {
    var sector = String(it.s || 'ai').toLowerCase();
    if (['ai', 'cyber', 'tech'].indexOf(sector) < 0) sector = 'ai';
    var label = sector === 'cyber' ? 'CYBER' : (sector === 'tech' ? 'TECH' : 'AI');

    var card = CM.el('article', 'ncc');
    card.setAttribute('data-sector', sector);

    var hit = CM.el('a', 'ncc-hit');
    hit.href = it.u || '#';
    hit.target = '_blank';
    hit.rel = 'noopener noreferrer';
    hit.setAttribute('aria-label', it.t || '');
    card.appendChild(hit);

    var thumb = CM.el('span', 'ncc-thumb');
    var pic = CM.imgOf(it);
    if (pic) {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = function () {
        /* an http picture is tried once more at its original address (iOS
           blocks http, but the browser here may not), then the tile stands in */
        if (/^http:\/\//i.test(pic) && img.getAttribute('src') !== pic) {
          img.onerror = function () {
            img.remove();
            thumb.appendChild(CM.el('span', 'ncc-tile ncc-tile--' + sector, label));
          };
          img.src = pic;
          return;
        }
        img.remove();
        thumb.appendChild(CM.el('span', 'ncc-tile ncc-tile--' + sector, label));
      };
      img.src = pic;
      thumb.appendChild(img);
    } else {
      thumb.appendChild(CM.el('span', 'ncc-tile ncc-tile--' + sector, label));
    }
    card.appendChild(thumb);

    var body = CM.el('div', 'ncc-body');
    var top = CM.el('div', 'ncc-top');
    top.appendChild(CM.el('span', 'ncc-pill ncc-pill--' + sector, label));
    /* the country the story came from, drawn with the flag classes the site
       already ships (images/flags.css). The name map lives in feeds.js, which
       these pages do not load, so here the flag carries the ISO code and the
       full name sits in the tooltip. */
    var cc = String(it.country || it.Country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) {
      var names = (window.DRR_COUNTRY_NAMES && window.DRR_COUNTRY_NAMES[cc]) || null;
      var full = names ? (names[CM.lang()] || names.en) : cc;
      var shown = names ? (names.short && CM.lang() !== 'ar' ? names.short : full) : cc;
      var flag = CM.el('span', 'ncc-flag');
      flag.title = full;
      /* flags.css is loaded on every community page, so the class is always
         worth setting; a code it does not ship simply draws nothing */
      if (true) {
        var fi = CM.el('span', 'ncc-flagimg fl-' + cc.toLowerCase());
        fi.setAttribute('role', 'img');
        fi.setAttribute('aria-label', full);
        flag.appendChild(fi);
      }
      flag.appendChild(CM.el('span', 'ncc-flag-name', shown));
      top.appendChild(flag);
    }
    if (it.src) top.appendChild(CM.el('span', 'ncc-src', it.src));
    body.appendChild(top);
    var titleEl = CM.el('h3', 'ncc-title', it.t || '');
    titleEl.setAttribute('dir', CM.isAr(it.t) ? 'rtl' : 'ltr');
    body.appendChild(titleEl);
    /* the item's own details, inside the card: the Arabic rendering of a
       foreign headline, then the summary (Dec 2026) */
    var arT = String(it.ar || it.Ar || '').trim();
    if (arT && arT !== String(it.t || '').trim()) {
      var arLine = CM.el('p', 'ncc-title-ar', arT);
      arLine.setAttribute('dir', 'rtl');
      body.appendChild(arLine);
    }
    var sum = String(it.summary || it.Summary || it.excerpt || it.desc || '').trim();
    if (sum) {
      var sumEl = CM.el('p', 'ncc-sum', sum);
      sumEl.setAttribute('dir', 'rtl');
      body.appendChild(sumEl);
    }

    var foot = CM.el('div', 'ncc-foot');
    var when = it.d || it.pub;
    if (when) foot.appendChild(CM.el('span', 'ncc-date', CM.dateText(when)));
    var d = CM.el('button', 'ncc-discuss', CM.t('discuss'));
    d.type = 'button';
    d.addEventListener('click', function () { onDiscuss(it, d); });
    foot.appendChild(d);
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  };

  /* The card template, the bigger one, for the community page: that page never
     holds more than a handful of stories, so the card keeps the room it needs.
     Same structure as the news page's single-post card a step smaller: the
     shield in the corner, the sector pill, the picture panel, the headline, the
     Arabic line under it, the source and date chips, and the country block at
     the foot in the empty area exactly as that card carries it. "Discuss" sits
     where the read button sits, because here the story is there to be argued
     about. */
  CM.templateCard = function (it, onDiscuss) {
    var card = CM.el('article', 'nc nc--sm');
    var titleText = String(it.t || '');
    var arTitle = CM.isAr(titleText);
    var sector = String(it.s || 'ai').toLowerCase();
    if (['ai', 'cyber', 'tech'].indexOf(sector) < 0) sector = 'ai';
    var label = sector === 'cyber' ? 'CYBER' : (sector === 'tech' ? 'TECH' : 'AI');
    card.setAttribute('dir', arTitle ? 'rtl' : 'ltr');

    var head = CM.el('div', 'nc-head');
    var left = CM.el('div', 'nc-head-left');
    var shield = document.createElement('img');
    shield.className = 'nc-shield';
    shield.src = 'images/ry-shield.png';
    shield.alt = '';
    shield.setAttribute('aria-hidden', 'true');
    shield.width = 46; shield.height = 40; shield.loading = 'lazy';
    left.appendChild(shield);
    left.appendChild(CM.el('span', 'nc-pill ' + sector, label));
    head.appendChild(left);
    var dis = CM.el('button', 'nc-cta nc-cta--discuss', CM.t('discuss'));
    dis.type = 'button';
    dis.addEventListener('click', function () { onDiscuss(it, dis); });
    head.appendChild(dis);
    card.appendChild(head);

    var body = CM.el('div', 'nc-body');

    var media = CM.el('a', 'nc-media');
    media.href = it.u || '#';
    media.target = '_blank';
    media.rel = 'noopener noreferrer';
    function tile() {
      media.innerHTML = '';
      media.classList.add('is-empty');
      var tl = CM.el('div', 'nc-tile nc-tile-' + sector);
      var mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      mark.setAttribute('class', 'nc-tile-mark');
      mark.setAttribute('viewBox', '0 0 24 24');
      mark.setAttribute('fill', 'none');
      mark.setAttribute('stroke', 'currentColor');
      mark.setAttribute('stroke-width', '1.6');
      mark.setAttribute('stroke-linecap', 'round');
      mark.setAttribute('stroke-linejoin', 'round');
      mark.setAttribute('aria-hidden', 'true');
      mark.innerHTML = sector === 'cyber'
        ? '<path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6"/>'
        : sector === 'tech'
          ? '<path d="M13 2L4.5 13.5H11l-1 8.5L19.5 10H13l0-8z"/>'
          : '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/><circle cx="12" cy="12" r="3.2"/>';
      tl.appendChild(mark);
      tl.appendChild(CM.el('span', 'nc-tile-sector', label));
      var srcName = it.src || '';
      if (srcName) tl.appendChild(CM.el('span', 'nc-tile-src', srcName));
      media.appendChild(tl);
    }
    var pic = CM.imgOf(it);
    if (pic) {
      var im = document.createElement('img');
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      /* the frame is never left empty: a dead address, a host that answers
         with something that is not a picture, and a request that never
         finishes all end on the sector tile */
      var settled = false;
      function fail() {
        if (settled) return;
        settled = true;
        tile();
      }
      im.onerror = function () {
        if (/^http:\/\//i.test(pic) && im.getAttribute('src') !== pic) {
          im.onerror = fail;
          im.src = pic;
          return;
        }
        fail();
      };
      im.onload = function () {
        if (!im.naturalWidth || !im.naturalHeight) fail(); else settled = true;
      };
      setTimeout(function () {
        if (!settled && (!im.complete || !im.naturalWidth)) fail();
      }, 6000);
      im.src = pic;
      media.appendChild(im);
    } else {
      tile();
    }
    body.appendChild(media);

    var text = CM.el('div', 'nc-text');
    var h = CM.el('a', 'nc-title nc-title-link', titleText);
    h.href = it.u || '#';
    h.target = '_blank';
    h.rel = 'noopener noreferrer';
    h.setAttribute('dir', arTitle ? 'rtl' : 'ltr');
    text.appendChild(h);
    var arT = String(it.ar || it.Ar || '').trim();
    if (arT && arT !== titleText.trim()) {
      var arLine = CM.el('p', 'nc-title-ar', arT);
      arLine.setAttribute('dir', 'rtl');
      arLine.setAttribute('lang', 'ar');
      text.appendChild(arLine);
    }

    var boxes = CM.el('div', 'nc-boxes');
    var src = it.src || '';
    if (src) boxes.appendChild(CM.el('span', 'nc-box', src));
    var when = it.d || it.pub;
    if (when) boxes.appendChild(CM.el('span', 'nc-box', CM.dateText(when)));
    /* the country block: the same block the news card carries, at the foot of
       the card in the empty area beside the chips. A row with no country gets
       no block at all. */
    var cc = String(it.country || it.Country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) {
      var names = (window.DRR_COUNTRY_NAMES && window.DRR_COUNTRY_NAMES[cc]) || null;
      var l = CM.lang();
      var full = names ? (names[l] || names.en) : cc;
      var short = (l !== 'ar' && names && names.short) ? names.short : full;
      var block = CM.el('span', 'nc-flagblock nc-flagblock--named nc-flagblock--orange');
      block.title = full;
      var fi = CM.el('span', 'nc-flagimg fl-' + cc.toLowerCase());
      fi.setAttribute('role', 'img');
      fi.setAttribute('aria-label', short);
      block.appendChild(fi);
      var ln = short.length;
      var step = (l === 'ar') ? (ln >= 10 ? ' is-sm' : (ln >= 7 ? ' is-md' : ''))
                              : (ln >= 12 ? ' is-sm' : (ln >= 9 ? ' is-md' : ''));
      var nm = CM.el('span', 'nc-flagblock-name' + step, short);
      nm.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
      block.appendChild(nm);
      boxes.appendChild(block);
    }
    if (boxes.children.length) text.appendChild(boxes);
    body.appendChild(text);
    card.appendChild(body);

    var foot = CM.el('div', 'nc-foot');
    foot.appendChild(CM.el('span', 'nc-handle', '@dr_ramy_yousry'));
    foot.appendChild(CM.el('span', 'nc-sign', 'د. رامي يسري'));
    card.appendChild(foot);
    return card;
  };

  /* one place decides where «ناقش» goes: that story's discussion page, with
     the choice of writing with an email or without one */
  /* The address of one story's discussion. It carries what the card shows —
     the headline, the address, the summary, the picture, the sector and the
     country — because the discussion page prints that card from these fields,
     and the card is what carries the three reactions there. A link with the
     headline and the address only opened on a card without its picture and
     summary, and on the old page without any card at all (Dec 2026). */
  CM.discussHref = function (it) {
    it = it || {};
    var q = 'discuss.html?t=' + encodeURIComponent(String(it.t || '').trim()) +
            '&u=' + encodeURIComponent(String(it.u || ''));
    var sum = String(it.summary || it.Summary || it.excerpt || it.desc || it.description || '').trim();
    if (sum) q += '&s=' + encodeURIComponent(sum.slice(0, 400));
    var pic = CM.imgOf(it);
    if (pic) q += '&i=' + encodeURIComponent(pic);
    var sec = String(it.s || it.sector || '').toLowerCase();
    if (sec === 'ai' || sec === 'cyber' || sec === 'tech') q += '&k=' + encodeURIComponent(sec);
    var cc = String(it.country || it.Country || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(cc)) q += '&c=' + encodeURIComponent(cc);
    return q;
  };

  CM.discuss = function (it) {
    location.href = CM.discussHref(it);
  };

  /* the room's news list: the news card itself, so a story published into a
     room looks exactly like it does on the news page — picture, Arabic
     summary, the shield in the corner (Dec 2026). The small text card below
     stays only as the fallback for a page that did not load newscard.js. */
  CM.newsCard = function (it, onDiscuss) {
    if (window.DRRStoryCard && typeof window.DRRStoryCard.build === 'function') {
      return window.DRRStoryCard.build(it, {
        sector: it.s || it.sector,
        onDiscuss: function (item, btn) { onDiscuss(item, btn); }
      });
    }
    var card = CM.el('div', 'cm-item');
    var top = CM.el('div', 'cm-item-top');
    if (it.s) { var b = CM.el('span', 'cm-sec', String(it.s).toUpperCase()); b.setAttribute('data-s', it.s); top.appendChild(b); }
    if (it.src) top.appendChild(CM.el('span', '', it.src));
    var when = it.d || it.pub;
    if (when) top.appendChild(CM.el('span', '', CM.dateText(when)));
    card.appendChild(top);
    var a = CM.el('a', 'cm-item-title', it.t);
    a.href = it.u || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
    card.appendChild(a);
    var foot = CM.el('div', 'cm-item-foot');
    var d = CM.el('button', 'cm-btn cm-btn-ghost cm-btn-sm', CM.t('discuss'));
    d.type = 'button';
    d.addEventListener('click', function () { onDiscuss(it, d); });
    foot.appendChild(d);
    card.appendChild(foot);
    return card;
  };
  CM.threadCard = function (th, onOpen) {
    var card = CM.el('div', 'cm-item' + (th.unread ? ' is-new' : ''));
    var top = CM.el('div', 'cm-item-top');
    top.appendChild(CM.el('span', '', CM.dateText(th.last_at)));
    var n = th.count === 1 ? CM.t('count_one') : CM.t('count_many', { n: th.count });
    top.appendChild(CM.el('span', '', n));
    if (th.last_dir === 'out') top.appendChild(CM.el('span', 'cm-sec', '↩'));
    card.appendChild(top);
    var t = CM.el('a', 'cm-item-title', th.subject || '');
    t.href = '#thread=' + encodeURIComponent(th.thread_id);
    t.addEventListener('click', function (e) { e.preventDefault(); onOpen(th); });
    card.appendChild(t);
    if (th.last_from) card.appendChild(CM.el('div', 'cm-hint', th.last_from));
    return card;
  };
  CM.loginHref = function () {
    var next = location.pathname.split('/').pop() + location.search;
    return 'login.html?next=' + encodeURIComponent(next);
  };

  /* ---------- the two streams, and what counts as new ---------- */

  /* A conversation that started from a news item in the community is a comment
     on that news; anything written to Dr. Yousry directly is a private message.
     The feed carries the headlines, so a thread whose subject is one of them is
     sorted into the community stream, and everything else stays private. When
     the backend starts storing the source of a thread, only this function has
     to change. */
  CM.norm = function (v) {
    return String(v == null ? '' : v)
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  CM.streamOf = function (th, titles) {
    if (!th || !titles || !titles.length) return 'private';
    var subj = CM.norm(th.subject);
    if (subj.length < 12) return 'private';
    for (var i = 0; i < titles.length; i++) {
      var t = CM.norm(titles[i]);
      if (t.length < 12) continue;
      if (t === subj || t.indexOf(subj) > -1 || subj.indexOf(t) > -1) return 'community';
    }
    return 'private';
  };

  /* ---------- notifications: the server's read state, not a local copy ----------
     A notification is a message the other side wrote that has no row in the
     reads table. The Worker owns that; this page only asks and draws. */
  CM.notifs = function (since, limit) {
    var q = '?limit=' + (limit || 30);
    if (since) q += '&since=' + encodeURIComponent(since);
    return CM.get('/api/notifications' + q);
  };

  /* marks one conversation read, or everything when no id is given */
  CM.markRead = function (threadId) {
    return CM.post('/api/notifications/read', threadId ? { thread_id: threadId } : {}, true);
  };

  /* the count that rides on the Community entry and on the notifications panel:
     one place decides it, every page shows the same number */
  CM.badges = [];
  CM.setUnread = function (n) {
    var total = Number(n) || 0;
    CM.unreadTotal = total;
    if (!CM.badges.length) {
      Array.prototype.forEach.call(document.querySelectorAll('a[href="community.html"], a[href="account.html"]'), function (a) {
        if (a.querySelector('.cm-badge')) { CM.badges.push(a.querySelector('.cm-badge')); return; }
        var b = CM.el('span', 'cm-badge');
        b.hidden = true;
        a.appendChild(b);
        CM.badges.push(b);
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-unread-badge]'), function (b) { CM.badges.push(b); });
    }
    CM.badges.forEach(function (b) {
      if (!b) return;
      b.textContent = total > 99 ? '99+' : String(total);
      b.hidden = total === 0;
    });
  };
  CM.refreshUnread = function () {
    return CM.notifs(null, 1).then(function (d) {
      CM.setUnread(d && d.unread_total);
      return d;
    }).catch(function () {});
  };

  /* one notification row: who wrote, on which conversation, when, and the
     first line of what they said */
  /* A row must never print an id or a URL fragment where a title belongs. The
     backend sometimes falls back to the story's slug (his screenshot, Dec 2026:
     «قبل 30 دقيقة · x92xo9ik»), so anything that looks like an id, a slug or an
     address becomes the neutral label instead. */
  CM.readable = function (v, fallbackKey) {
    var s = String(v == null ? '' : v).trim();
    var label = CM.t(fallbackKey || 'hub_activity');
    if (!s) return label;
    var looksUrl = /^(https?:\/\/|www\.)/i.test(s);
    var looksSlug = !/\s/.test(s) && /^[A-Za-z0-9_-]{5,}$/.test(s) && !/^[A-Z][a-z]/.test(s);
    var looksDomain = /^[A-Za-z0-9-]+\.[A-Za-z]{2,}(\/|$)/.test(s);
    return (looksUrl || looksSlug || looksDomain) ? label : s;
  };

  CM.notifItem = function (n, onOpen) {
    var row = CM.el('a', 'cm-notif' + (n.unread ? ' is-new' : ''));
    row.href = 'inbox.html#thread=' + encodeURIComponent(n.thread_id || '');
    row.appendChild(CM.el('span', 'cm-notif-dot'));
    var main = CM.el('span', 'cm-notif-main');
    main.appendChild(CM.el('span', 'cm-notif-what', CM.readable(n.thread_subject)));
    var sub = String(n.who || '');
    if (n.preview) sub += (sub ? ' · ' : '') + String(n.preview);
    main.appendChild(CM.el('span', 'cm-notif-sub', sub));
    row.appendChild(main);
    row.appendChild(CM.el('span', 'cm-notif-when', CM.dateText(n.at)));
    row.addEventListener('click', function (e) {
      e.preventDefault();
      /* opening it is what clears it: the read call is the thing that moves the
         badge, not the navigation */
      CM.markRead(n.thread_id).then(function () { CM.refreshUnread(); }).catch(function () {});
      if (onOpen) onOpen(n); else location.href = row.getAttribute('href');
    });
    return row;
  };

  /* notifications.html: the activity list, newest first */
  CM.pageNotifs = function () {
    var list = document.getElementById('cm-notifs');
    var state = document.getElementById('cm-state');
    if (!list) return;
    list.innerHTML = '';
    CM.notifs(null, 50).then(function (d) {
      var rows = (d && d.notifications) || [];
      CM.setUnread(d && d.unread_total);
      if (!rows.length) {
        /* the bell said there is something new, so the page must not answer
           "nothing new": it says how much is waiting and where it is (Dec 2026) */
        var unread = Number(d && d.unread_total) || 0;
        if (unread > 0) {
          var note = CM.el('p', 'cm-note', CM.t('hub_unread_no_rows').replace('{n}', String(unread)));
          list.appendChild(note);
          var go = CM.el('a', 'cm-btn cm-btn-sm', CM.t('hub_open_inbox'));
          go.href = 'inbox.html';
          list.appendChild(go);
        } else {
          list.appendChild(CM.el('p', 'cm-note', CM.t('hub_no_notifs')));
        }
        return;
      }
      rows.forEach(function (n) {
        list.appendChild(CM.notifItem(n, function () {
          location.href = 'inbox.html#thread=' + encodeURIComponent(n.thread_id || '');
        }));
      });
    }).catch(function (e) {
      list.innerHTML = '';
      if (e.status === 401) {
        CM.state(state, CM.t('guest') + ' ', '');
        var a = CM.el('a', 'cm-btn cm-btn-sm', CM.t('guest_cta'));
        a.href = CM.loginHref();
        state.appendChild(a);
        return;
      }
      CM.state(state, CM.errText(e.code), 'error');
    });
  };

  /* a page that shows the count keeps it current: on return to the tab, and
     once a minute while it stays open */
  CM.startPolling = function () {
    CM.refreshUnread();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) CM.refreshUnread();
    });
    window.addEventListener('focus', function () { CM.refreshUnread(); });
    setInterval(function () { if (!document.hidden) CM.refreshUnread(); }, 45000);
  };

  /* ---------- account.html: the visitor's hub ---------- */
  CM.pageHub = function () {
    var list = document.getElementById('hub-list');
    var notifs = document.getElementById('hub-notifs');
    var topBox = document.getElementById('hub-top');
    var newsBox = document.getElementById('hub-news');
    var sess = document.getElementById('cm-session');
    var tabsBox = document.getElementById('hub-tabs');
    var form = document.getElementById('hub-contact-form');
    var state = document.getElementById('hub-state');
    var who = document.getElementById('hub-who');
    var nameEl = document.getElementById('hub-name');
    var mailEl = document.getElementById('hub-email');
    var subjEl = document.getElementById('hub-subject');
    var bodyEl = document.getElementById('hub-body');
    var sendBtn = document.getElementById('hub-send');

    var threads = [];
    var feedItems = [];
    var titles = [];
    var activeStream = 'private';
    var signedIn = false;

    function openThread(th) {
      location.href = 'inbox.html#thread=' + encodeURIComponent(th.thread_id || '');
    }

    function setCounts() {
      var n = { private: 0, community: 0 }, fresh = { private: 0, community: 0 };
      threads.forEach(function (th) {
        var st = CM.streamOf(th, titles);
        n[st] += 1;
        if (th.unread) fresh[st] += 1;   /* the server's count, not a local guess */
      });
      var np = document.getElementById('hub-n-private');
      var nc = document.getElementById('hub-n-community');
      if (np) np.textContent = String(n.private);
      if (nc) nc.textContent = String(n.community);
      if (tabsBox) Array.prototype.forEach.call(tabsBox.querySelectorAll('.cm-tab'), function (b) {
        var st = b.getAttribute('data-stream') === 'community' ? 'community' : 'private';
        b.classList.toggle('has-new', fresh[st] > 0);
      });
    }

    function paintList() {
      if (!list) return;
      list.innerHTML = '';
      if (!signedIn) {
        list.appendChild(CM.el('p', 'cm-note', CM.t('hub_signin_first')));
        var a = CM.el('a', 'cm-btn cm-btn-sm', CM.t('guest_cta'));
        a.href = CM.loginHref();
        list.appendChild(a);
        return;
      }
      var rows = threads.filter(function (th) { return CM.streamOf(th, titles) === activeStream; });
      if (!rows.length) {
        list.appendChild(CM.el('p', 'cm-note', CM.t(activeStream === 'private' ? 'hub_none_private' : 'hub_none_community')));
        return;
      }
      rows.forEach(function (th) { list.appendChild(CM.threadCard(th, openThread)); });
    }

    function paintNotifs() {
      if (!notifs) return;
      notifs.innerHTML = '';
      CM.notifs(null, 4).then(function (d) {
        var rows = (d && d.notifications) || [];
        CM.setUnread(d && d.unread_total);
        notifs.innerHTML = '';
        if (!rows.length) { notifs.appendChild(CM.el('p', 'cm-note', CM.t('hub_no_notifs'))); return; }
        rows.forEach(function (n) {
          notifs.appendChild(CM.notifItem(n, function () {
            location.href = 'inbox.html#thread=' + encodeURIComponent(n.thread_id || '');
          }));
        });
      }).catch(function () {
        notifs.innerHTML = '';
        notifs.appendChild(CM.el('p', 'cm-note', CM.t('hub_no_notifs')));
      });
    }

    function paintMostDiscussed() {
      if (!topBox) return;
      topBox.innerHTML = '';
      var byTitle = {};
      threads.forEach(function (th) {
        var st = CM.streamOf(th, titles);
        if (st !== 'community') return;
        var key = CM.norm(th.subject);
        if (!key) return;
        byTitle[key] = (byTitle[key] || 0) + 1;
      });
      var ranked = [];
      feedItems.forEach(function (it) {
        var k = CM.norm(it.t);
        for (var key in byTitle) {
          if (key === k || k.indexOf(key) > -1 || key.indexOf(k) > -1) { ranked.push({ it: it, n: byTitle[key] }); break; }
        }
      });
      ranked.sort(function (a, b) { return b.n - a.n; });
      if (!ranked.length) {
        topBox.appendChild(CM.el('p', 'cm-note', CM.t('hub_most_discussed_none')));
        return;
      }
      ranked.slice(0, 3).forEach(function (r) {
        var card = CM.compactCard(r.it, CM.discuss);
        var top = card.querySelector('.ncc-top');
        if (top) top.appendChild(CM.el('span', 'cm-hub-count', r.n === 1 ? CM.t('hub_discussion_one') : CM.t('hub_discussions', { n: r.n })));
        topBox.appendChild(card);
      });
    }

    function paintNews() {
      if (!newsBox) return;
      newsBox.innerHTML = '';
      var items = feedItems.slice(0, 6);
      if (!items.length) { newsBox.appendChild(CM.el('p', 'cm-note', CM.t('no_news'))); return; }
      items.forEach(function (it) {
        newsBox.appendChild(CM.compactCard(it, function (item) {
          CM.discuss(item);
        }));
      });
    }

    /* the tabs: the two streams never mix */
    if (tabsBox) {
      Array.prototype.forEach.call(tabsBox.querySelectorAll('.cm-tab'), function (b) {
        b.addEventListener('click', function () {
          activeStream = b.getAttribute('data-stream') === 'community' ? 'community' : 'private';
          Array.prototype.forEach.call(tabsBox.querySelectorAll('.cm-tab'), function (x) {
            var on = x === b;
            x.classList.toggle('is-on', on);
            x.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          paintList();
        });
      });
    }

    /* the direct-contact box */
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = String(nameEl && nameEl.value || '').trim();
        var mail = String(mailEl && mailEl.value || '').trim();
        var body = String(bodyEl && bodyEl.value || '').trim();
        if (!body) { CM.state(state, CM.t('hub_need_body'), 'error'); return; }
        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { CM.state(state, CM.t('hub_need_name'), 'error'); return; }
        if (sendBtn) sendBtn.disabled = true;
        CM.state(state, CM.t('sending'));
        CM.post('/api/contact', {
          name: name,
          email: mail,
          subject: String(subjEl && subjEl.value || '').trim(),
          body: body,
          kind: 'contact',
          hp: ''
        }).then(function () {
          CM.state(state, CM.t('hub_sent'), 'ok');
          if (bodyEl) bodyEl.value = '';
          if (subjEl) subjEl.value = '';
          if (signedIn) loadThreads();
        }).catch(function (err) {
          CM.state(state, CM.errText(err.code), 'error');
        }).then(function () {
          if (sendBtn) sendBtn.disabled = false;
        });
      });
    }

    function loadThreads() {
      return CM.session().then(function (s) {
        if (s.state === 'in') {
          signedIn = true;
          var me = (s.data && (s.data.user || s.data.me)) || {};
          if (who) who.hidden = true;
          if (nameEl && me.name) nameEl.value = me.name;
          if (mailEl && me.email) mailEl.value = me.email;
          if (nameEl && !nameEl.value && me.email && !me.name) nameEl.value = String(me.email).split('@')[0];
          if (mailEl && me.email) mailEl.value = me.email;
          CM.state(sess, CM.t('signed_in'), 'ok');
          threads = (s.data && s.data.threads) || [];
        } else if (s.state === 'guest') {
          signedIn = false;
          threads = [];
          CM.state(sess, CM.t('guest') + ' ', '');
          var a = CM.el('a', 'cm-btn cm-btn-sm', CM.t('guest_cta'));
          a.href = CM.loginHref();
          sess.appendChild(a);
        } else {
          CM.state(sess, CM.t('down'));
        }
        setCounts(); paintList(); paintNotifs(); paintMostDiscussed();
      }).catch(function (e) {
        if (sess) CM.state(sess, CM.errText(e.code), 'error');
        paintList(); paintNotifs();
      });
    }

    /* the news fills the page whether or not the visitor has conversations */
    CM.feed('all', 40).then(function (items) {
      feedItems = items;
      titles = items.map(function (it) { return it.t; });
      paintNews();
      setCounts(); paintList(); paintMostDiscussed(); paintNotifs();
    }).catch(function () {
      paintNews();
    });

    loadThreads();
  };

  /* ---------- boot ---------- */
  function applyLangAttrs() {
    var l = CM.lang();
    document.documentElement.lang = l;
    document.documentElement.dir = (l === 'ar') ? 'rtl' : 'ltr';
    document.body.classList.toggle('rtl-mode', l === 'ar');
    document.body.classList.toggle('ltr-mode', l !== 'ar');
    var title = document.body.getAttribute('data-title-' + l);
    if (title) document.title = title;
  }

  function boot() {
    applyLangAttrs();
    Array.prototype.forEach.call(document.querySelectorAll('.lang-btn'), function (b) {
      b.addEventListener('click', function () { setTimeout(function () { applyLangAttrs(); if (CM.render) CM.render(); }, 90); });
    });
    if (CM.render) CM.render();
    /* the badge belongs to every community page, not only the notifications one */
    CM.startPolling();
  }

  /* ---------- community.html ---------- */
  CM.pageCommunity = function () {
    var box = document.getElementById('cm-session');
    var week = document.getElementById('cm-week');
    if (!box) return;
    box.hidden = false; box.textContent = CM.t('loading');
    CM.session().then(function (s) {
      if (s.state === 'in') {
        box.textContent = '';
        box.appendChild(CM.el('span', '', CM.t('signed_in') + ' '));
        var a = CM.el('a', 'cm-btn cm-btn-sm', CM.t('inbox_cta'));
        a.href = 'inbox.html';
        box.appendChild(a);
      } else if (s.state === 'guest') {
        box.textContent = CM.t('guest') + ' ';
        var b = CM.el('a', 'cm-btn cm-btn-sm', CM.t('guest_cta'));
        b.href = CM.loginHref();
        box.appendChild(b);
      } else {
        CM.state(box, CM.t('down'));
      }
    }).catch(function (e) { CM.state(box, CM.errText(e.code), 'error'); });

    if (!week) return;
    /* The community never fills itself. The list here is exactly the items he
       promoted from the dashboard: GET /api/featured returns their ids newest
       added first, and the stories themselves come from the same feed. A story
       nobody promoted does not appear, however much it is discussed. */
    Promise.all([
      CM.get('/api/featured').catch(function () { return { items: [] }; }),
      CM.feed('all', 60).catch(function () { return []; })
    ]).then(function (out) {
      var feat = (out[0] && (out[0].items || out[0].featured)) || [];
      var items = out[1] || [];
      var byId = {};
      items.forEach(function (it) { byId[String(it.id || it.u || '')] = it; });
      var fresh = [];
      feat.forEach(function (f) {
        var id = String((f && (f.id || f.key)) || '');
        var it = byId[id];
        if (it) fresh.push(it);
      });
      week.innerHTML = '';
      if (!fresh.length) { week.appendChild(CM.el('p', 'cm-note', CM.t('no_week'))); return; }
      fresh.forEach(function (it) {
        week.appendChild(CM.templateCard(it, CM.discuss));
      });
    }).catch(function () { week.innerHTML = ''; week.appendChild(CM.el('p', 'cm-note', CM.t('no_week'))); });
  };

  /* ---------- room.html ---------- */
  CM.pageRoom = function () {
    var root = document.getElementById('cm-room');
    if (!root) return;
    var sector = (new URLSearchParams(location.search).get('sector') || 'ai').toLowerCase();
    if (['ai', 'cyber', 'tech'].indexOf(sector) < 0) sector = 'ai';
    var names = { ai: ['AI', 'الذكاء الاصطناعي', 'IA'], cyber: ['Cybersecurity', 'الأمن السيبراني', 'Cybersécurité'], tech: ['Technology', 'التكنولوجي', 'Technologie'] };
    var li = { en: 0, ar: 1, fr: 2 }[CM.lang()];
    document.getElementById('cm-room-title').textContent = names[sector][li];
    Array.prototype.forEach.call(document.querySelectorAll('.cm-tab'), function (t) {
      t.classList.toggle('is-on', t.getAttribute('data-sector') === sector);
    });
    var list = document.getElementById('cm-news');
    var state = document.getElementById('cm-state');
    var note = document.getElementById('cm-discuss-note');

    /* "Discuss" opens a real conversation: the contact form creates the thread
       on the Worker, Dr. Ramy is notified, and the reply reaches the visitor by
       email. The item's headline travels as the subject so he knows the context. */
    function discuss(item, btn) {
      /* the same address everywhere: picture and summary travel with it */
      location.href = CM.discussHref(item);
      if (btn) btn.disabled = false;
    }

    list.innerHTML = '';
    CM.feed(sector, 20).then(function (items) {
      list.innerHTML = '';
      if (!items.length) { list.appendChild(CM.el('p', 'cm-note', CM.t('no_news'))); return; }
      items.forEach(function (it) {
        list.appendChild(CM.newsCard(it, function (item, btn) { btn.disabled = true; discuss(item, btn); }));
      });
    }).catch(function () {
      list.innerHTML = '';
      CM.state(state, CM.t('no_news'));
    });
  };

  /* ---------- inbox.html + notifications.html ---------- */
  CM.pageThreads = function (opts) {
    var list = document.getElementById(opts.listId);
    var state = document.getElementById('cm-state');
    if (!list) return;
    var panel = document.getElementById('cm-thread');
    var msgs = document.getElementById('cm-msgs');
    var form = document.getElementById('cm-reply');
    var subjectEl = document.getElementById('cm-thread-subject');
    /* an empty heading is a hole in the page: it only exists once a thread is
       open (audit, Dec 2026) */
    if (subjectEl && !subjectEl.textContent.trim()) subjectEl.hidden = true;
    var current = null;

    function showThread(th) {
      if (!panel || !msgs) return;
      current = th;
      if (subjectEl) {
        var subj = CM.readable(th.thread_subject, 'hub_activity');
        subjectEl.textContent = subj;
        subjectEl.hidden = !subj;
        var panelTitle = document.getElementById('cm-thread');
        if (panelTitle) panelTitle.hidden = false;
      }
      /* the server owns "read": this is the call that clears the badge */
      CM.markRead(th.thread_id).then(function () {
        th.unread = 0;
        var card = list.querySelector('.cm-item.is-new');
        if (card) card.classList.remove('is-new');
        CM.refreshUnread();
      }).catch(function () {});
      panel.hidden = false;
      if (subjectEl) subjectEl.textContent = th.subject || '';
      msgs.innerHTML = '';
      msgs.appendChild(CM.el('p', 'cm-note', CM.t('loading')));
      CM.get('/api/thread/' + encodeURIComponent(th.thread_id)).then(function (d) {
        msgs.innerHTML = '';
        (d.messages || []).forEach(function (m) {
          var b = CM.el('div', 'cm-msg ' + (m.dir === 'out' ? 'out' : 'in'));
          b.appendChild(CM.el('span', 'cm-msg-who', (m.dir === 'out' ? CM.t('msg_from') + ': ' + (m.who || '') : (m.who || '')) + ' · ' + CM.dateText(m.at)));
          b.appendChild(CM.el('span', '', m.body || ''));
          msgs.appendChild(b);
        });
        if (form) form.hidden = false;
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }).catch(function (e) {
        msgs.innerHTML = '';
        CM.state(state, CM.errText(e.code), e.status === 401 ? 'error' : 'error');
        if (e.status === 401) { panel.hidden = true; CM.state(state, CM.t('err_session') + ' ', 'error'); }
      });
    }

    if (document.getElementById('cm-thread-back')) {
      document.getElementById('cm-thread-back').addEventListener('click', function () {
        if (panel) panel.hidden = true;
        if (form) form.hidden = true;
      });
    }

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var body = document.getElementById('cm-reply-body');
        var text = (body && body.value || '').trim();
        var send = document.getElementById('cm-reply-send');
        if (!text) { CM.state(state, CM.t('err_empty'), 'error'); return; }
        if (!current) return;
        send.disabled = true; send.textContent = CM.t('sending');
        CM.post('/api/reply', { thread_id: current.thread_id, body: text }, true).then(function () {
          var b = CM.el('div', 'cm-msg out');
          b.appendChild(CM.el('span', 'cm-msg-who', CM.t('msg_you') + ' · ' + CM.dateText(Date.now())));
          b.appendChild(CM.el('span', '', text));
          msgs.appendChild(b);
          if (body) body.value = '';
          CM.state(state, CM.t('reply_saved'), 'ok');
        }).catch(function (err) {
          if (err.status === 403 && err.code === 'not_owner') { form.hidden = true; }
          CM.state(state, CM.errText(err.code), 'error');
        }).then(function () {
          send.disabled = false; send.textContent = CM.t('open') === 'افتح' ? 'ابعت الرد' : 'Send reply';
          send.textContent = CM.lang() === 'ar' ? 'ابعت الرد' : (CM.lang() === 'fr' ? 'Envoyer' : 'Send reply');
        });
      });
    }

    /* the two streams, when the page carries the tab bar (inbox.html): the
       private messages Dr. Yousry receives on their own, and the comments that
       came in through the community's news, each with its own count */
    var tabsBox = document.getElementById('cm-tabs');
    var activeStream = 'private';
    var allThreads = [];
    var feedTitles = [];

    function paint() {
      if (!list) return;
      list.innerHTML = '';
      var rows = allThreads.filter(function (th) {
        return !tabsBox || CM.streamOf(th, feedTitles) === activeStream;
      });
      if (!rows.length) {
        list.appendChild(CM.el('p', 'cm-note', CM.t(activeStream === 'private' ? 'hub_none_private' : 'hub_none_community')));
        return;
      }
      rows.forEach(function (th) {
        list.appendChild(opts.notify ? CM.notifRow(th, function () { showThread(th); })
                                     : CM.threadCard(th, showThread));
      });
    }

    function counts() {
      if (!tabsBox) return;
      var n = { private: 0, community: 0 };
      allThreads.forEach(function (th) { n[CM.streamOf(th, feedTitles)] += 1; });
      var np = document.getElementById('cm-n-private');
      var nc = document.getElementById('cm-n-community');
      if (np) np.textContent = String(n.private);
      if (nc) nc.textContent = String(n.community);
    }

    if (tabsBox) {
      Array.prototype.forEach.call(tabsBox.querySelectorAll('.cm-tab'), function (b) {
        b.addEventListener('click', function () {
          activeStream = b.getAttribute('data-stream') === 'community' ? 'community' : 'private';
          Array.prototype.forEach.call(tabsBox.querySelectorAll('.cm-tab'), function (x) {
            var on = x === b;
            x.classList.toggle('is-on', on);
            x.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          paint();
        });
      });
    }

    CM.session().then(function (s) {
      if (s.state === 'guest') {
        list.innerHTML = '';
        CM.state(state, CM.t('guest') + ' ', '');
        var a = CM.el('a', 'cm-btn cm-btn-sm', CM.t('guest_cta'));
        a.href = CM.loginHref();
        state.appendChild(a);
        return;
      }
      if (s.state === 'down') { list.innerHTML = ''; CM.state(state, CM.t('down')); return; }
      var threads = (s.data && s.data.threads) || [];
      allThreads = threads;
      list.innerHTML = '';
      if (!threads.length) { list.appendChild(CM.el('p', 'cm-note', CM.t('no_threads'))); return; }
      /* the headlines decide which stream a thread belongs to; without them
         every thread falls into the private stream, which is the safe side */
      var done = function () {
        counts();
        paint();
        if (panel && location.hash.indexOf('#thread=') === 0) {
          var id = decodeURIComponent(location.hash.slice(8));
          var hit = threads.filter(function (t) { return t.thread_id === id; })[0];
          if (hit) showThread(hit);
        }
      };
      if (tabsBox || opts.notify) {
        CM.feed('all', 60).then(function (items) {
          feedTitles = items.map(function (it) { return it.t; });
          done();
        }).catch(done);
      } else { done(); }
    }).catch(function (e) {
      list.innerHTML = '';
      CM.state(state, CM.errText(e.code), 'error');
    });
  };

  /* ---------- login.html ---------- */
  CM.pageLogin = function () {
    var stepEmail = document.getElementById('cm-step-email');
    if (!stepEmail) return;
    var stepCode = document.getElementById('cm-step-code');
    var state = document.getElementById('cm-state');
    var emailEl = document.getElementById('cm-email');
    var codeEl = document.getElementById('cm-code');
    var sentTo = document.getElementById('cm-sent-to');
    var email = '';

    function device() {
      var k = 'drr_cm_device', v = '';
      try { v = localStorage.getItem(k) || ''; } catch (e) {}
      if (!v) {
        v = 'web-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        try { localStorage.setItem(k, v); } catch (e) {}
      }
      return v;
    }

    /* who just signed in decides the page, and the server says who that is.
       The owner's own email opens the dashboard; every other email goes to the
       page it asked for. There is no owner choice on screen to get wrong. */
    function withTimeout(p, ms, fallback) {
      return new Promise(function (resolve) {
        var done = false;
        var t = setTimeout(function () { if (!done) { done = true; resolve(fallback); } }, ms);
        p.then(function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } },
               function () { if (!done) { done = true; clearTimeout(t); resolve(fallback); } });
      });
    }

    function ownerNow() {
      /* the owner route answers 200 for the owner only: the second, independent
         answer when the session route is not answering at all */
      function probe() {
        return fetch('/api/owner/summary', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
          .then(function (r) { return r.status === 200; })
          .catch(function () { return false; });
      }
      var ask = fetch('/api/inbox', { credentials: 'include', cache: 'no-store', headers: { accept: 'application/json' } })
        .then(function (r) {
          if (r.status !== 200) return probe();
          return r.json().catch(function () { return null; }).then(function (d) {
            if (!d) return probe();
            return d.is_owner === true;
          });
        })
        .catch(function () { return false; });
      return withTimeout(ask, 5000, false);
    }

    function go() {
      var next = new URLSearchParams(location.search).get('next') || 'community.html?tab=messages';
      if (!/^[a-z0-9._-]+\.html(\?.*)?$/i.test(next)) next = 'community.html?tab=messages';
      ownerNow().then(function (owner) {
        location.href = owner ? 'dashboard.html' : next;
      });
    }

    stepEmail.addEventListener('submit', function (e) {
      e.preventDefault();
      email = (emailEl.value || '').trim();
      if (email.indexOf('@') < 1) { CM.state(state, CM.t('err_bad_email'), 'error'); return; }
      var btn = document.getElementById('cm-send-code');
      btn.disabled = true; btn.textContent = CM.t('sending');
      CM.post('/api/auth/request-code', { email: email }).then(function () {
        stepEmail.hidden = true; stepCode.hidden = false;
        sentTo.textContent = CM.t('code_sent', { email: email });
        CM.state(state, '');
        codeEl.focus();
      }).catch(function (err) {
        CM.state(state, CM.errText(err.code), 'error');
      }).then(function () {
        btn.disabled = false;
        btn.textContent = CM.lang() === 'ar' ? 'ابعتلي كود' : (CM.lang() === 'fr' ? 'Envoyer un code' : 'Send me a code');
      });
    });

    stepCode.addEventListener('submit', function (e) {
      e.preventDefault();
      var code = (codeEl.value || '').replace(/\D/g, '');
      if (code.length !== 6) { CM.state(state, CM.t('err_bad_code'), 'error'); return; }
      var btn = document.getElementById('cm-verify');
      btn.disabled = true; btn.textContent = CM.t('sending');
      CM.post('/api/auth/verify', { email: email, code: code, device: device() }).then(function () {
        CM.state(state, CM.t('signed_ok'), 'ok');
        go();
      }).catch(function (err) {
        CM.state(state, CM.errText(err.code), 'error');
        btn.disabled = false;
        btn.textContent = CM.lang() === 'ar' ? 'دخول' : (CM.lang() === 'fr' ? 'Se connecter' : 'Sign in');
      });
    });

    document.getElementById('cm-again').addEventListener('click', function () {
      CM.post('/api/auth/request-code', { email: email }).then(function () {
        CM.state(state, CM.t('code_again'), 'ok');
      }).catch(function (err) { CM.state(state, CM.errText(err.code), 'error'); });
    });
    document.getElementById('cm-change').addEventListener('click', function () {
      stepCode.hidden = true; stepEmail.hidden = false; CM.state(state, ''); emailEl.focus();
    });
  };

  /* ---------- render dispatch ---------- */
  CM.render = function () {
    applyLangAttrs();
    if (document.getElementById('hub-list')) CM.pageHub();
    else if (document.getElementById('cm-week')) CM.pageCommunity();
    else if (document.getElementById('cm-news')) CM.pageRoom();
    else if (document.getElementById('cm-threads')) CM.pageThreads({ listId: 'cm-threads' });
    else if (document.getElementById('cm-notifs')) CM.pageNotifs();
    else if (document.getElementById('cm-step-email')) CM.pageLogin();
  };

  /* boot last: CM.render is only complete once the whole file has run */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* Follow / news signup transport.

   The follow is a request like any other: it goes to the worker's POST /api/follow,
   which writes it into the owner's dashboard as a request of its own kind and
   refuses a second follow from an address that has already followed (409
   already_following). That route is the one that decides the outcome.

   The Apps Script row is still posted beside it, with the same fields it always
   got, so the subscribers sheet keeps filling and the digest keeps working. It
   is fire-and-forget: a sheet failure never costs the visitor their follow, and
   it is never reported as success on its own.

   FOLLOW_ENDPOINT is the DRR Follow project's own /exec, a separate Apps Script
   deployment from the site API. Contract: multipart/form-data, always HTTP 200,
   verdict in the JSON body, and action=subscribe must be in the body or the
   router answers unknown_action. */
var FOLLOW_ENDPOINT = 'https://script.google.com/macros/s/AKfycbz4Gleb3gN0nNrZPPT2ZQmQAaJ26tkz92ykRJBL94D6ugSnh6JhEWWuQPWKRqKhpemX3A/exec';

(function (w) {
  function lang() {
    return (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  }
  function t(en, ar, fr) {
    var l = (document.documentElement.getAttribute('lang') || 'en').toLowerCase().slice(0, 2);
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }

  /* the sheet's copy of the row: unchanged fields, unchanged endpoint */
  function sheetCopy(fields) {
    if (!FOLLOW_ENDPOINT) return;
    try {
      var fd = new FormData();
      fd.append('action', 'subscribe');
      fd.append('name', String(fields.name || '').slice(0, 80));
      fd.append('email', String(fields.email || ''));
      fd.append('interests', String(fields.interests || ''));
      fd.append('slot', String(fields.slot || fields.time || ''));
      fd.append('time', String(fields.time || fields.slot || ''));
      fd.append('channel', String(fields.channel || 'email'));
      fd.append('phone', String(fields.phone || ''));
      fd.append('consent', String(fields.consent || ''));
      fd.append('lang', fields.lang || lang());
      fd.append('type', 'follow');
      fd.append('page', fields.page || (location.pathname + location.hash));
      fd.append('phone_code', String(fields.phoneCode || ''));
      fd.append('source', fields.source || (location.pathname + location.hash));
      fd.append('website', String(fields.website || ''));
      fetch(FOLLOW_ENDPOINT, { method: 'POST', body: fd }).catch(function () {});
    } catch (e) {}
  }

  /* fields: name, email (always required: the digest goes there),
     phone (optional WhatsApp number, kept rather than used for delivery),
     interests ('ai,cyber'), slot ('morning'|'night'), channel ('email'),
     consent (the sentence the person actually saw), website (honeypot) */
  function submit(fields) {
    fields = fields || {};

    var payload = {
      name: String(fields.name || '').slice(0, 80),
      email: String(fields.email || ''),
      interests: String(fields.interests || ''),
      slot: String(fields.slot || fields.time || ''),
      channel: String(fields.channel || 'email'),
      phone: String(fields.phone || ''),
      page: String(fields.page || (location.pathname + location.hash)),
      hp: String(fields.website || '')
    };

    var request = fetch('/api/follow', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        return { status: r.status, body: j || {} };
      });
    }).then(function (res) {
      var body = res.body || {};
      if (body.ok === true) return body;
      var code = body.error || (res.status === 409 ? 'already_following' : 'server_error');
      var err = new Error(code);
      err.code = code;
      err.status = res.status;
      err.since = body.since || null;
      throw err;
    });

    /* the sheet keeps its own copy of the row; the dashboard request decides
       whether the visitor is told it went through */
    request.then(function () { sheetCopy(fields); }, function () {});

    return request;
  }

  w.FollowSubmit = { submit: submit, configured: function () { return true; } };
})(window);

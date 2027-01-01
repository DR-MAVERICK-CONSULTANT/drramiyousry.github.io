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

  function formData(fields) {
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
    return fd;
  }

  /* the sheet's copy + confirmation email trigger */
  function sheetCopy(fields) {
    if (!FOLLOW_ENDPOINT) return Promise.resolve();
    try {
      return fetch(FOLLOW_ENDPOINT, { method: 'POST', body: formData(fields) })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .catch(function () { return null; });
    } catch (e) { return Promise.resolve(); }
  }

  /* the old path, whole: when the deployed worker does not carry /api/follow
     yet, this is the subscribe request the site has always sent, and its own
     answer is the outcome. */
  function sheetSubmit(fields) {
    if (!FOLLOW_ENDPOINT) return Promise.reject(new Error('not-configured'));
    return fetch(FOLLOW_ENDPOINT, { method: 'POST', body: formData(fields) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        if (!j || j.ok !== true) throw new Error((j && j.error) || 'server_error');
        return j;
      });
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
      alt_proof: String(fields.alt_proof || ''),
      hp: String(fields.website || '')
    };

    var csrf = '';
    try { var cm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/); if (cm && cm[1]) csrf = decodeURIComponent(cm[1]); } catch (e) {}
    var request = fetch('/api/follow', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json', accept: 'application/json', 'x-csrf': csrf },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        return { status: r.status, body: j || {} };
      });
    }).then(function (res) {
      var body = res.body || {};
      /* landed in the dashboard: also ensure the follow confirmation link email goes out */
      if (body.ok === true) {
        return Promise.race([
          sheetCopy(fields),
          new Promise(function (resolve) { setTimeout(resolve, 2500); })
        ]).then(function (mailRes) {
          if (mailRes && typeof mailRes === 'object') body.confirm_mail = mailRes;
          return body;
        });
      }
      /* the route is not on the deployed worker yet: the old subscribe path
         answers instead, and a success there is a success here */
      if (res.status === 404 || body.error === 'no_route') return sheetSubmit(fields);
      var code = body.error || (res.status === 409 ? 'already_following' : 'server_error');
      var err = new Error(code);
      err.code = code;
      err.status = res.status;
      err.since = body.since || null;
      throw err;
    });

    return request;
  }

  w.FollowSubmit = { submit: submit, configured: function () { return true; } };
})(window);

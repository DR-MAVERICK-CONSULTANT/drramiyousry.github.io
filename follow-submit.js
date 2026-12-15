/* Follow / news signup transport.
   The endpoint is the DRR Follow project's own /exec, a separate Apps Script
   deployment from the site API the news and stats feeds call. It is not read
   from SITE_CONFIG and must never point at the site API: a subscribe request
   sent there comes back unknown_action.
   FOLLOW_ENDPOINT is that project's deployed /exec, filled in here and
   nowhere else.
   Contract: multipart/form-data (no custom headers, so no CORS preflight),
   always HTTP 200, verdict in the JSON body as ok plus status or error, and
   action=subscribe must be in the body or the router answers unknown_action. */
var FOLLOW_ENDPOINT = 'https://script.google.com/macros/s/AKfycbz4Gleb3gN0nNrZPPT2ZQmQAaJ26tkz92ykRJBL94D6ugSnh6JhEWWuQPWKRqKhpemX3A/exec';

(function (w) {
  function lang() {
    return (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  }

  /* fields: name, email (always required: the digest goes there),
     phone (optional WhatsApp number, kept rather than used for delivery),
     interests ('ai,cyber'), slot ('morning'|'night'), channel ('email'),
     consent (the sentence the person actually saw), source, website (honeypot) */
  function submit(fields) {
    fields = fields || {};
    if (!FOLLOW_ENDPOINT) return Promise.reject(new Error('not-configured'));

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
    /* the same sheet takes every request, so each row says which kind it is,
       which page it came from, and the dialling code the visitor chose */
    fd.append('type', 'follow');
    fd.append('page', fields.page || (location.pathname + location.hash));
    fd.append('phone_code', String(fields.phoneCode || ''));
    fd.append('source', fields.source || (location.pathname + location.hash));
    fd.append('website', String(fields.website || ''));

    return fetch(FOLLOW_ENDPOINT, { method: 'POST', body: fd })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        if (!j || j.ok !== true) throw new Error((j && j.error) || 'server_error');
        return j;
      });
  }

  w.FollowSubmit = { submit: submit, configured: function () { return !!FOLLOW_ENDPOINT; } };
})(window);

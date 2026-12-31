/* =====================================================================
   Deleting a comment or a room message — the owner's control.

   Only his account sees it, and the server decides that: the button is a
   convenience, the route refuses anyone else (401 signed out, 403 not the
   owner). Two taps: the first turns the button into a confirmation, the
   second sends the delete. The same CSRF header the other owner calls use.

   Routes (confirmed by the backend, Dec 2026):
     POST /api/owner/comment/delete       {id:'cmt_…'}   -> 200 {ok, deleted:{id,story_url}}
     POST /api/owner/room-message/delete  {id:'rmsg_…'}  -> 200 {ok, deleted:{id,slug,story_url}}
   401 signed out, 403 not_owner or csrf, 404 already gone.
     x-csrf: <drr_csrf>
   ===================================================================== */
(function () {
  'use strict';

  function lang() {
    var l = '';
    try { l = localStorage.getItem('drr_lang') || ''; } catch (e) {}
    l = l || document.documentElement.getAttribute('lang') || 'ar';
    return String(l).toLowerCase().slice(0, 2);
  }
  function t(en, ar, fr) {
    var l = lang();
    return l === 'ar' ? ar : (l === 'fr' ? fr : en);
  }
  /* The token the server issues lives in the readable `drr_csrf` cookie —
     the same one the dashboard and the community pages read. The stored
     copies are only a fallback for a page that still wrote them. */
  function csrf() {
    var mm = document.cookie.match(/(?:^|;\s*)drr_csrf=([^;]+)/);
    if (mm && mm[1]) return decodeURIComponent(mm[1]);
    try {
      var m = document.querySelector('meta[name="csrf"]');
      if (m && m.content) return m.content;
    } catch (e) {}
    try { return localStorage.getItem('drr_csrf') || sessionStorage.getItem('drr_csrf') || ''; } catch (e) {}
    return '';
  }

  /* the entry button carries the answer the API gave: owner, user, guest */
  function isOwner() {
    try {
      if (document.querySelector('.entry-in [data-state="owner"], .entry-in[data-state="owner"]')) return true;
      if (document.body && document.body.getAttribute('data-owner') === '1') return true;
    } catch (e) {}
    return false;
  }

  /* the control exists in the markup but stays out of sight until the API
     has answered; it is never drawn for a visitor */
  function reveal() {
    var owner = isOwner();
    var nodes = document.querySelectorAll('[data-owner-only]');
    for (var i = 0; i < nodes.length; i++) nodes[i].hidden = !owner;
  }
  var tries = 0;
  var timer = setInterval(function () {
    tries++;
    reveal();
    if (isOwner() || tries > 24) clearInterval(timer);
  }, 500);
  document.addEventListener('DOMContentLoaded', reveal);
  window.addEventListener('load', reveal);

  var ROUTE = {
    comment: '/api/owner/comment/delete',
    room_message: '/api/owner/room-message/delete'
  };

  function del(kind, id) {
    return fetch(ROUTE[kind] || ROUTE.comment, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf': csrf() },
      body: JSON.stringify({ id: id })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        return { ok: r.ok, status: r.status, d: d || {} };
      });
    });
  }

  /* kind: 'comment' | 'room_message'; onDone(ok, message) */
  function button(kind, id, onDone) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'own-del';
    b.setAttribute('data-owner-only', '');
    b.hidden = true;
    b.textContent = t('Delete', 'احذف', 'Supprimer');
    b.setAttribute('aria-label', t('Delete', 'احذف', 'Supprimer'));
    var armed = false;
    var armTimer = null;
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!armed) {
        armed = true;
        b.classList.add('is-armed');
        b.textContent = t('Tap again to delete', 'دوس تاني للتأكيد', 'Touchez encore');
        clearTimeout(armTimer);
        armTimer = setTimeout(function () {
          armed = false;
          b.classList.remove('is-armed');
          b.textContent = t('Delete', 'احذف', 'Supprimer');
        }, 5000);
        return;
      }
      clearTimeout(armTimer);
      b.disabled = true;
      b.textContent = t('Deleting…', 'بنحذف…', 'Suppression…');
      del(kind, id).then(function (res) {
        var ok = res.ok && res.d.ok !== false;
        if (ok) { if (onDone) onDone(true, t('Deleted.', 'اتحذف.', 'Supprimé.')); return; }
        /* already gone is the same result from here: take it off the page */
        if (res.status === 404) { if (onDone) onDone(true, t('It was already gone.', 'كان محذوف أصلًا.', 'Déjà supprimé.')); return; }
        b.disabled = false;
        armed = false;
        b.classList.remove('is-armed');
        b.textContent = t('Delete', 'احذف', 'Supprimer');
        /* FIX 2026-12-30 — the csrf line below was unreachable: the chain tested
           res.status === 403 twice, so the second test could never run and a
           visitor whose token had expired was told "this account is not the
           owner". One 403 branch, and the reason decides the sentence. */
        var msg = res.status === 401 ? t('Sign in first.', 'سجّل الدخول الأول.', 'Connectez-vous.')
          : res.status === 403 ? ((res.d && (res.d.error === 'csrf' || res.d.error === 'csrf_invalid' || res.d.error === 'csrf_missing'))
            ? t('The security token expired. Reload and try again.', 'التوكن انتهى. اعمل تحديث وجرّب تاني.', 'Jeton expiré. Rechargez.')
            : t('This account is not the owner.', 'الحساب ده مش حساب المالك.', 'Ce compte n’est pas le propriétaire.'))
          : t('The server refused the delete.', 'السيرفر رفض الحذف.', 'Le serveur a refusé.');
        if (onDone) onDone(false, msg);
      }).catch(function () {
        b.disabled = false;
        armed = false;
        b.textContent = t('Delete', 'احذف', 'Supprimer');
        if (onDone) onDone(false, t('No connection.', 'مفيش اتصال.', 'Pas de connexion.'));
      });
    });
    return b;
  }

  window.DRROwnerDelete = { isOwner: isOwner, button: button, reveal: reveal, csrf: csrf };
})();

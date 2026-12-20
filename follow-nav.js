/* follow-nav.js — إشعار تأكيد الاشتراك داخل الموقع (PulseCompass)
   ملف بتاع الموقع، مش Apps Script. الصفحات عندك بتستدعيه أصلاً
   (<script src="follow-nav.js"></script>).
   لو الملف موجود عندك وفيه كود تاني، ضيف البلوك اللي تحت في آخره بس.
   لو مش موجود، ارفع الملف ده زي ما هو في جذر الموقع.
   بيشتغل مرة واحدة: لما صفحة التأكيد ترجّع للموقع بـ ?sub=confirmed
   بيظهر إشعار صغير تحت ٧ ثواني وبعدها بيشيل العلامة من العنوان. */

/* إشعار تأكيد الاشتراك داخل الموقع — يظهر مرة واحدة ويشيل العلامة من العنوان */
(function () {
  try {
    var u = new URL(window.location.href);
    if (u.searchParams.get('sub') !== 'confirmed') return;
    var box = document.createElement('div');
    box.setAttribute('dir', 'rtl');
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;z-index:9999;inset-inline:16px;bottom:20px;max-width:420px;margin:auto;' +
      'background:#081321;border:1px solid #F2C14E;border-radius:14px;padding:14px 16px;display:flex;gap:12px;' +
      'align-items:center;box-shadow:0 18px 50px rgba(0,0,0,.55);transition:opacity .35s;';
    box.innerHTML =
      '<span style="flex:0 0 32px;width:32px;height:32px;border-radius:50%;background:#4FC3F7;color:#04101f;' +
      'font-weight:800;display:flex;align-items:center;justify-content:center;">\u2713</span>' +
      '<span style="color:#e6f1f8;font-size:14px;line-height:1.7;font-family:inherit;">' +
      'تم تأكيد اشتراكك في PulseCompass — أول ملخص هيوصلك في ميعادك.</span>';
    document.body.appendChild(box);
    setTimeout(function () {
      box.style.opacity = '0';
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 400);
    }, 7000);
    u.searchParams.delete('sub');
    window.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
  } catch (e) {}
})();

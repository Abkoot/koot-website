/* Koot shared behaviour: chrome, language, selection tray, motion. */
(function () {
  var K = window.KOOT, doc = document, root = doc.documentElement;
  root.classList.add('js');
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };

  /* ---------- language ---------- */
  K.lang = 'en';   /* English only: the Arabic version was removed */
  K.L = function (en, ar) { return '<span data-ar="' + ar + '">' + en + '</span>'; };
  K.t = function (o) { return K.lang === 'ar' ? o.ar : o.en; };
  K.applyLang = function (scope) {
    root.lang = K.lang; root.dir = K.lang === 'ar' ? 'rtl' : 'ltr';
    $$('[data-ar]', scope).forEach(function (el) {
      if (el.dataset.en === undefined) { el.dataset.en = el.innerHTML; el.dataset.lng = 'en'; }
      if (el.dataset.lng === K.lang) return;   /* only rewrite when the language really changes */
      el.innerHTML = K.lang === 'ar' ? el.dataset.ar : el.dataset.en; el.dataset.lng = K.lang;
    });
    $$('[data-ar-ph]', scope).forEach(function (el) {
      if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder;
      el.placeholder = K.lang === 'ar' ? el.dataset.arPh : el.dataset.enPh;
    });
    var lb = $('.lang'); if (lb) lb.textContent = K.lang === 'ar' ? 'English' : 'العربية';
  };

  /* ---------- chrome ---------- */
  var L = K.L;
  var home = /(\/|index\.html)$/.test(location.pathname);
  var nav = [['index.html#about', 'About us', 'من نحن'], ['index.html#range', 'Products', 'المنتجات'], ['index.html#downloads', 'Downloads', 'التنزيلات'], ['index.html#contact', 'Contact us', 'تواصل معنا']];
  doc.body.insertAdjacentHTML('afterbegin',
    '<a class="skip" href="#main">Skip to content</a><header class="hdr"><a class="logo" href="index.html" aria-label="Koot home"><img src="assets/img/koot-logo@2x.png" alt="Koot, food that matters" width="112" height="48" decoding="async"></a>' +
    '<nav class="nav" id="nav" aria-label="Main">' + nav.map(function (n) { return '<a href="' + n[0] + '" data-ar="' + n[2] + '">' + n[1] + '</a>'; }).join('') + '</nav>' +
    '<div class="tools"><div class="srch"><button class="ico srch-btn" type="button" aria-label="Search products" aria-expanded="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg></button></div>' +
        '<a class="selbtn" href="index.html#contact">' + L('Contact sales', 'تواصل مع المبيعات') + '</a>' +
    '<button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="nav"><i></i><i></i></button></div></header>');
  doc.body.insertAdjacentHTML('beforeend',
    '<footer class="ftr"><div class="wrap ftr-grid"><div><span class="logo"><img src="assets/img/koot-logo.webp" alt="Koot" width="168" height="72"></span><p class="ftr-line" data-ar="طعام له معنى.">Food that matters.</p><p data-ar="كوت · علامة أغذية من كوت إكسبرت للتجارة العامة ذ.م.م · دبي، الإمارات العربية المتحدة">Koot · a food brand of Koot Expert General Trading LLC · Dubai, United Arab Emirates<br><a href="mailto:sales@koot.ae">sales@koot.ae</a></p></div>' +
    '<div><h4 data-ar="استكشف">Explore</h4>' + nav.map(function (n) { return '<a href="' + n[0] + '" data-ar="' + n[2] + '">' + n[1] + '</a>'; }).join('') + '</div></div>' +
    '<div class="wrap ftr-note"><p data-ar="© 2026 كوت إكسبرت للتجارة العامة ذ.م.م. جميع الحقوق محفوظة.">© 2026 Koot Expert General Trading LLC. All rights reserved.</p><nav class="socials" aria-label="Social media"><a href="https://www.facebook.com/people/KootUAE/100092333833482/" target="_blank" rel="noopener">Facebook</a><a href="https://www.instagram.com/koot.uae/" target="_blank" rel="noopener">Instagram</a><a href="https://www.linkedin.com/company/koot-uae/" target="_blank" rel="noopener">LinkedIn</a><a href="https://www.tiktok.com/@koot.uae" target="_blank" rel="noopener">TikTok</a></nav></div></footer>' +
    '<div class="toast" role="status"></div>');

  if (home) $$('a[href^="index.html#"]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').slice(10)); });

  /* ---------- request for quotation (RFQ) ----------
     The RFQ is a list of SKUs stored in localStorage 'koot-sel' as [{id: <sku>, qty, unit}].
     Visitors add whole categories, then trim products on rfq.html. */
  var sel = store.get('koot-sel', []);
  /* Enquiries go to our Google Apps Script (tools/enquiry-google, runs in the sales@koot.ae Google account): it emails
     sales@koot.ae through Gmail with the visitor as reply-to and saves a row in a Google Sheet. It answers in ~1-3 s; with
     a 20 s limit the form never hangs, and if it fails the form offers a pre-filled email to sales@koot.ae instead.
     enquiryEndpoint (FormSubmit) is an optional backup, off since Dec 2026: it was so slow that visitors saw an error
     while their enquiry still arrived. See HANDOFF.md. */
  K.config = { scriptUrl: 'https://script.google.com/macros/s/AKfycbzJpOGfygOtJ_v__SuCXFyj7O_rnjbsc7lt_snM4UHQdAJhEISDwiNjvbnwzZ4Yqiuj/exec', enquiryEndpoint: '', rfqTo: ['sales@koot.ae'], timeoutMs: 20000 };
  /* plain: send as text/plain, which needs no CORS preflight (Apps Script cannot answer one) */
  function post(url, body, plain) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, K.config.timeoutMs);
    return Promise.race([
      fetch(url, { method: 'POST', headers: { 'Content-Type': plain ? 'text/plain;charset=utf-8' : 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { throw new Error('HTTP ' + r.status); }); })
        .then(function (j) { if (String(j.success) !== 'true') throw new Error(j.message || 'not sent'); return j; }),
      new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, K.config.timeoutMs + 500); })
    ]).then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }
  K.send = function (data) {
    var c = data.customer || {};
    /* readable fields only, with the visitor as reply-to */
    var fields = { Reference: data.reference, Company: c.company, Name: c.name, Email: c.email, Phone: c.phone,
      Business: c.business, Destination: c.destination, Volume: c.volume,
      'Product lines': (data.productLines || []).join(', '), Message: data.notes };
    var tries = [];
    if (K.config.scriptUrl) tries.push(function () {
      return post(K.config.scriptUrl, Object.assign({ subject: data._subject, Language: K.lang, Page: location.href }, fields), true);
    });
    if (K.config.enquiryEndpoint) tries.push(function () {
      return post(K.config.enquiryEndpoint, Object.assign({ _subject: data._subject, _replyto: data.replyTo, _template: 'table', _captcha: 'false' }, fields));
    });
    if (!tries.length) return Promise.reject(new Error('not configured'));
    return tries.reduce(function (p, t) { return p.catch(t); }, Promise.reject(new Error('start')));
  };
  function skusOf(cat) { var o = []; K.list.forEach(function (p) { if (p.cat === cat) p.variants.forEach(function (v) { o.push(v.sku); }); }); return o; }
  function catOn(cat) { var ids = skusOf(cat); return ids.length && ids.every(function (id) { return sel.some(function (s) { return s.id === id; }); }); }
  function catAny(cat) { var ids = skusOf(cat); return ids.some(function (id) { return sel.some(function (s) { return s.id === id; }); }); }
  K.sel = function () { return sel; };
  K.catOn = catOn; K.catAny = catAny; K.skusOf = skusOf;
  function render() {
    var n = K.cats.filter(function (c) { return catAny(c.id); }).length;
    $$('[data-count]').forEach(function (b) { b.textContent = n; b.classList.toggle('on', n > 0); });
    $$('[data-addcat]').forEach(function (b) {
      var on = catOn(b.dataset.addcat);
      b.innerHTML = b.dataset.addp ? L('Enquire about this product', 'استفسر عن هذا المنتج') : L('Enquire about this range', 'استفسر عن هذه الفئة');
    });
    $$('[data-sel-summary]').forEach(function (el) {
      el.innerHTML = n ? L(n + (n === 1 ? ' category' : ' categories') + ' in your RFQ', n + ' فئات في طلبك') : L('Your RFQ is empty. Add a category to start.', 'طلبك فارغ. أضف فئة للبدء.');
    });
    K.applyLang(doc);
  }
  function save() { store.set('koot-sel', sel); render(); doc.dispatchEvent(new CustomEvent('koot:sel')); }
  K.save = save;
  function toast(html) { var t = $('.toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 3200); K.applyLang(t); }
  K.addCat = function (cat) { skusOf(cat).forEach(function (id) { if (!sel.some(function (s) { return s.id === id; })) sel.push({ id: id, qty: 1, unit: 'cartons' }); }); save(); };
  K.removeCat = function (cat) { var ids = skusOf(cat); sel = sel.filter(function (s) { return ids.indexOf(s.id) < 0; }); save(); };
  K.remove = function (id) { sel = sel.filter(function (s) { return s.id !== id; }); save(); };
  K.clear = function () { sel = []; save(); };

  doc.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.dataset.addcat) {
      if (K.enquire) K.enquire(t.dataset.addcat, t.dataset.addp); else location.href = 'index.html#contact';
      /* a check mark draws on the button for a moment */
      if (K.TICK && !t.classList.contains('is-added')) {
        var was = t.innerHTML; t.classList.add('is-added');
        t.innerHTML = K.TICK + L(t.dataset.addp ? 'Product added' : 'Range added', t.dataset.addp ? 'تمت إضافة المنتج' : 'تمت إضافة الفئة'); K.applyLang(t);
        setTimeout(function () { t.classList.remove('is-added'); t.innerHTML = was; }, 2200);
      }
    }
    else if (t.hasAttribute('data-tray-open')) location.href = 'index.html#contact';
    else if (t.classList.contains('lang')) { K.lang = K.lang === 'ar' ? 'en' : 'ar'; store.set('koot-lang', K.lang); render(); doc.dispatchEvent(new CustomEvent('koot:lang')); }
    else if (t.classList.contains('burger')) { var o = doc.body.classList.toggle('nav-open'); t.setAttribute('aria-expanded', o); }
    else if (t.closest('.nav')) doc.body.classList.remove('nav-open');
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') doc.body.classList.remove('nav-open'); });

  /* ---------- motion ---------- */
  K.reveal = function (scope) {
    if (!('IntersectionObserver' in window)) { $$('[data-reveal]', scope).forEach(function (el) { el.classList.add('in'); }); return; }
    var io = K._io || (K._io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -8% 0px' }));
    $$('[data-reveal]:not(.in)', scope).forEach(function (el) { io.observe(el); });
  };
  var hdr = $('.hdr'), p2p = $('.p2p'), tick = false, lastY = 0;
  var film = $('.hv');   /* homepage hero film: no header blur while over it (blurring live video stutters) */
  function onScroll() {
    tick = false;
    var y = window.scrollY;
    hdr.classList.toggle('scrolled', y > 12);
    if (film) hdr.classList.toggle('hdr--film', y < film.offsetTop + film.offsetHeight);
    /* header gets out of the way while reading down, comes back on any scroll up */
    if (!doc.body.classList.contains('nav-open')) {
      if (y > lastY + 6 && y > 240) hdr.classList.add('hdr--hide');
      else if (y < lastY - 6 || y < 240) hdr.classList.remove('hdr--hide');
    }
    lastY = y;
    /* blend: turn dark over the green sections and the footer */
    var under = doc.elementFromPoint(window.innerWidth / 2, hdr.offsetHeight + 2);
    hdr.classList.toggle('hdr--dark', !!(under && under.closest('.sec--green, .ftr')));
    if (p2p) {
      var r = p2p.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      p2p.dataset.stage = Math.min(2, Math.floor(p * 3)); p2p.style.setProperty('--p', p.toFixed(3));
    }
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });

  K.refresh = render;
  K.boot = function () { K.paint(); render(); K.reveal(); onScroll(); };
})();

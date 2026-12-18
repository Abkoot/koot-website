/* Koot extras: expanding search, magnetic buttons, photo zoom, count-up numbers, hero parallax.
   Load after koot.js. */
(function () {
  var K = window.KOOT, doc = document;
  function T(en, ar) { return K.lang === 'ar' ? ar : en; }
  function nm(x) { return K.lang === 'ar' ? x.ar : x.en; }
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- instant search: the header icon expands into a search field, results drop down under it ---------- */
  var srch = doc.querySelector('.srch'), hbtn = srch && srch.querySelector('.srch-btn'), input, res;
  function build() {
    srch.insertAdjacentHTML('beforeend', '<div class="srch-field"><input type="search" autocomplete="off" spellcheck="false" aria-label="Search products"><button class="srch-x" type="button" aria-label="Close search">×</button></div><div class="srch-res" role="region" aria-label="Search results"></div>');
    input = srch.querySelector('input'); res = srch.querySelector('.srch-res');
    input.addEventListener('input', function () { draw(input.value.trim()); });
    srch.querySelector('.srch-x').addEventListener('click', function () { close(true); });
    srch.addEventListener('keydown', function (e) {
      var items = Array.prototype.slice.call(res.querySelectorAll('a')), i = items.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0] || input).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : input).focus(); }
      else if (e.key === 'Enter' && doc.activeElement === input && items[0]) { e.preventDefault(); items[0].click(); }
    });
  }
  function hay(p) { return (p.en + ' ' + p.ar + ' ' + K.cat(p.cat).en + ' ' + K.cat(p.cat).ar + ' ' + p.variants.map(function (v) { return v.sku + ' ' + v.desc_en + ' ' + v.origin; }).join(' ')).toLowerCase(); }
  function draw(q) {
    input.placeholder = T('Search products or item codes', 'ابحث عن منتج أو رمز صنف');
    if (!q) {
      res.innerHTML = '<p class="so-h">' + T('Product lines', 'خطوط المنتجات') + '</p><div class="so-chips">' + K.cats.map(function (c) { return '<a class="chip" href="#range">' + nm(c) + '</a>'; }).join('') + '</div>' +
        '<p class="so-h">' + T('Shortcuts', 'اختصارات') + '</p><div class="so-chips"><a class="chip" href="#contact">' + T('Contact us', 'استفسار تجاري') + '</a><a class="chip" href="#downloads">' + T('Downloads', 'التنزيلات') + '</a></div>';
      return;
    }
    var terms = q.toLowerCase().split(/\s+/), hits = K.list.filter(function (p) { var h = hay(p); return terms.every(function (t) { return h.indexOf(t) > -1; }); });
    res.innerHTML = hits.length ? hits.slice(0, 8).map(function (p) {
      return '<a class="so-item" href="#range" data-product="' + p.id + '"><img src="' + K.src(p.image, 600) + '" alt=""><span><strong>' + nm(p) + '</strong><small>' + nm(K.cat(p.cat)) + ' · <bdi dir="ltr">' + K.packs(p).join(' · ') + '</bdi></small></span><span class="arr">→</span></a>';
    }).join('') + (hits.length > 8 ? '<p class="so-h">' + T('Showing 8 of ' + hits.length + '. Keep typing to narrow it down.', 'عرض 8 من ' + hits.length + '. تابع الكتابة للتضييق.') + '</p>' : '')
      : '<p class="so-none">' + T('No products match “' + q.replace(/</g, '&lt;') + '”.', 'لا توجد منتجات مطابقة.') + ' <a href="#range">' + T('Browse all products', 'تصفّح كل المنتجات') + '</a></p>';
  }
  function isOpen() { return srch && srch.classList.contains('on'); }
  function open() {
    if (!srch) return;
    if (!input) build();
    /* grow from the icon towards the logo, but stop 12 px short of it so the logo stays visible (max 440 px) */
    var r = srch.getBoundingClientRect(), logo = doc.querySelector('.hdr .logo'), lr = logo ? logo.getBoundingClientRect() : { left: innerWidth, right: 0 };
    var room = (doc.dir === 'rtl' || doc.documentElement.dir === 'rtl') ? lr.left - r.left - 12 : r.right - lr.right - 12;
    srch.style.setProperty('--srch-w', Math.max(120, Math.min(440, room)) + 'px');
    srch.classList.add('on'); doc.body.classList.add('srch-open'); hbtn.setAttribute('aria-expanded', 'true');
    input.value = ''; draw('');
    setTimeout(function () { input.focus(); }, calm ? 0 : 120);
  }
  function close(refocus) {
    if (!isOpen()) return;
    srch.classList.remove('on'); doc.body.classList.remove('srch-open'); hbtn.setAttribute('aria-expanded', 'false');
    if (refocus) hbtn.focus();
  }
  doc.addEventListener('click', function (e) {
    if (e.target.closest('.srch-btn')) { e.preventDefault(); isOpen() ? close() : open(); }
    else if (isOpen() && (e.target.closest('.srch-res a') || !e.target.closest('.srch'))) close();
    var ph = e.target.closest('.pdp-photo');
    if (ph) zoom(ph.querySelector('img'));
  });
  doc.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''));
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && isOpen()) close(true);
  });
  doc.addEventListener('koot:lang', function () { if (isOpen()) draw(input.value.trim()); });

  /* ---------- magnetic buttons: [data-magnetic] leans towards the cursor (mouse only, not with reduced motion) ---------- */
  var sb = doc.querySelector('.selbtn'); if (sb) sb.setAttribute('data-magnetic', '');
  if (!calm && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    Array.prototype.forEach.call(doc.querySelectorAll('[data-magnetic]'), function (b) {
      b.addEventListener('pointermove', function (e) {
        if (b.disabled || b.classList.contains('is-sending')) return;
        var r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        b.classList.add('mag-on');
        b.style.setProperty('--mx', Math.max(-14, Math.min(14, x * .3)).toFixed(1) + 'px'); b.style.setProperty('--my', Math.max(-9, Math.min(9, y * .4)).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.classList.remove('mag-on'); b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------- photo zoom ---------- */
  function zoom(img) {
    if (!img || !img.src) return;
    var d = doc.querySelector('dialog.zoom');
    if (!d) { doc.body.insertAdjacentHTML('beforeend', '<dialog class="zoom" aria-label="Pack photo"><img alt=""></dialog>'); d = doc.querySelector('dialog.zoom'); d.addEventListener('click', function () { d.close(); }); }
    d.querySelector('img').src = img.src.replace('-600.webp', '-1200.webp');
    d.showModal();
  }

  /* ---------- count-up numbers ---------- */
  K.countUp = function (scope) {
    var els = Array.prototype.slice.call((scope || doc).querySelectorAll('[data-count-to]'));
    if (!els.length) return;
    function run(el) {
      var to = +el.dataset.countTo, from = to > 3 ? Math.round(to * .7) : to, t0 = null;   /* start near the end so it never shows things like "1 origins" */
      if (calm) { el.textContent = to; return; }
      function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / 1100); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    }
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } }); }, { threshold: .4 });
    els.forEach(function (el) { io.observe(el); });
  };

  /* ---------- hero parallax ---------- */
  var art = doc.querySelector('.hero-art');
  if (art && !calm) window.addEventListener('scroll', function () { if (window.scrollY < 1200) art.style.setProperty('--sy', window.scrollY); }, { passive: true });
})();

/* ---------- modern motion layer: scroll progress and card tilt ---------- */
(function () {
  var doc = document, hdr = doc.querySelector('.hdr'), t = false;
  function sp() { t = false; var h = doc.documentElement.scrollHeight - innerHeight; if (hdr) hdr.style.setProperty('--sp', h > 0 ? (scrollY / h).toFixed(4) : 0); }
  addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(sp); } }, { passive: true }); sp();
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  doc.addEventListener('pointermove', function (e) {
    var a = e.target.closest && e.target.closest('.pcard-art'); if (!a) return;
    var r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    a.style.setProperty('--ry', (x * 10).toFixed(1) + 'deg'); a.style.setProperty('--rx', (-y * 8).toFixed(1) + 'deg');
  });
  doc.addEventListener('pointerout', function (e) { var a = e.target.closest && e.target.closest('.pcard-art'); if (a && !a.contains(e.relatedTarget)) { a.style.setProperty('--ry', '0deg'); a.style.setProperty('--rx', '0deg'); } });
})();

/* ---------- pinned sideways category scroll ---------- */
(function () {
  var K = window.KOOT, hs = document.querySelector('.hs'); if (!hs) return;
  var track = hs.querySelector('.hs-track'), mq = matchMedia('(max-width: 860px), (prefers-reduced-motion: reduce)'), tick = false;
  function mode() { hs.classList.toggle('static', mq.matches); hs.style.setProperty('--n', K.cats.length); update(); }
  function mark(i) {
    hs.querySelectorAll('.hs-panel').forEach(function (p, k) { p.classList.toggle('on', k === i); });
    hs.querySelectorAll('.hs-dots i').forEach(function (d, k) { d.classList.toggle('on', k === i); });
  }
  function update() {
    tick = false;
    var panels = hs.querySelectorAll('.hs-panel'); if (!panels.length) return;
    if (mq.matches) { track.style.transform = ''; var w = panels[0].offsetWidth + 24; mark(Math.round(Math.abs(track.scrollLeft) / w)); return; }
    var r = hs.getBoundingClientRect(), span = hs.offsetHeight - innerHeight, p = Math.min(1, Math.max(0, -r.top / span));
    var dist = track.scrollWidth - track.clientWidth, rtl = document.documentElement.dir === 'rtl';
    track.style.transform = 'translate3d(' + ((rtl ? 1 : -1) * p * dist).toFixed(1) + 'px,0,0)';
    mark(Math.min(panels.length - 1, Math.round(p * (panels.length - 1))));
  }
  K.hsUpdate = update;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update); track.addEventListener('scroll', update, { passive: true });
  if (mq.addEventListener) mq.addEventListener('change', mode);
  mode();
})();

/* ---------- add-to-selection flight ---------- */
(function () {
  var K = window.KOOT;
  K.fly = function (btn) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var scope = btn.closest('.pcard, .scene-card, .pdp, .stick, .fd-stage, li') || document;
    var img = scope.querySelector('img') || document.querySelector('.p-img');
    var targets = [document.querySelector('.bnav [data-tray-open]'), document.querySelector('.selbtn')].filter(function (t) { return t && t.offsetParent; });
    var to = targets[0]; if (!img || !to) return;
    var a = img.getBoundingClientRect(), b = to.getBoundingClientRect(); if (!a.width) return;
    if (a.bottom < 0 || a.top > innerHeight) { var br = btn.getBoundingClientRect(); a = { left: br.left, top: br.top - 60, width: 70, height: 90 }; }
    var c = document.createElement('img'); c.src = img.currentSrc || img.src; c.className = 'fly';
    var w = Math.min(a.width, 140), h = w * (a.height / a.width) || w;
    c.style.cssText = 'left:' + (a.left + a.width / 2 - w / 2) + 'px;top:' + (a.top + a.height / 2 - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
    document.body.appendChild(c);
    var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + dx * .55 + 'px,' + (dy * .55 - 90) + 'px) scale(.55)', opacity: 1, offset: .55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.12)', opacity: .3 }], { duration: 750, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () {
      c.remove(); to.classList.remove('bump'); void to.offsetWidth; to.classList.add('bump');
    };
  };
})();

/* ---------- phone bottom navigation ---------- */
(function () {
  function ico(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var items = [
    ['#range', 'Products', 'المنتجات', '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'],
    ['#contact', 'Contact', 'تواصل', '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>'],
    ['#downloads', 'Downloads', 'التنزيلات', '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>']
  ];
  document.body.insertAdjacentHTML('beforeend', '<nav class="bnav" aria-label="Quick links">' + items.map(function (it) {
    var label = '<span data-ar="' + it[2] + '">' + it[1] + '</span>';
    var here = false;
    return '<a href="' + it[0] + '"' + (here ? ' class="here" aria-current="page"' : '') + '>' + ico(it[3]) + label + '' + '</a>';
  }).join('') + '</nav>');
})();

/* ---------- headline word reveal ---------- */
(function () {
  var K = window.KOOT, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SEL = '.hero h1, .sec h2, .chero h1, .about-hero h1, .shelf h2, .fb h2, .p2p h2';
  function wrapNode(node, i) {
    if (node.nodeType === 3) {
      var parts = node.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
      parts.forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        var o = document.createElement('span'); o.className = 'wr'; var n = document.createElement('span'); n.textContent = w; n.style.setProperty('--i', i.n++); o.appendChild(n); frag.appendChild(o);
      });
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === 1 && node.tagName === 'EM') {
      var o2 = document.createElement('span'); o2.className = 'wr'; node.parentNode.insertBefore(o2, node);
      var n2 = document.createElement('span'); n2.style.setProperty('--i', i.n++); o2.appendChild(n2); n2.appendChild(node);
    } else if (node.nodeType === 1) Array.prototype.slice.call(node.childNodes).forEach(function (c) { wrapNode(c, i); });
  }
  function split(scope) {
    if (calm) return;
    var io = split.io || (split.io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -6% 0px' }));
    (scope || document).querySelectorAll(SEL).forEach(function (h) {
      if (h.querySelector('.wr') || h.closest('.hs-panel')) return;
      var seen = h.dataset.wrSeen === '1';
      Array.prototype.slice.call(h.childNodes).forEach(function (c) { wrapNode(c, { n: 0 }); });
      h.classList.add('wsplit'); h.dataset.wrSeen = '1';
      if (seen) h.classList.add('in'); else io.observe(h);
    });
  }
  var boot = K.boot;
  K.boot = function () { boot.apply(this, arguments); split(); };
  document.addEventListener('koot:lang', function () { setTimeout(split, 0); });
})();

/* ---------- rubber band: the page stretches past its top and bottom edge and springs back ----------
   Mouse and trackpad only: phones already do this themselves. Moves <main> and the footer, never the fixed header. */
(function () {
  var doc = document, root = doc.documentElement;
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var els = [doc.getElementById('main'), doc.querySelector('.ftr')].filter(Boolean); if (!els.length) return;
  var D = 140, pull = 0, timer = 0;
  root.style.overscrollBehaviorY = 'none';   /* turn off the browser's own bounce so the two do not stack */
  function paint(v, ease) {
    els.forEach(function (el) { el.style.transition = ease ? 'transform .6s cubic-bezier(.2,.8,.2,1)' : 'none'; el.style.transform = v ? 'translate3d(0,' + v.toFixed(1) + 'px,0)' : ''; });
  }
  /* the further you pull, the harder it gets (same curve as iOS) */
  function band(x) { var s = x < 0 ? -1 : 1; return s * (1 - 1 / (Math.abs(x) * .55 / D + 1)) * D; }
  function release() { pull = 0; paint(0, true); }
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (e.target.closest && e.target.closest('dialog, .srch-res, .nav, .tray, textarea, select')) return;
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, max = root.scrollHeight - innerHeight;
    var top = scrollY <= 0, bottom = scrollY >= max - 1;
    if (pull === 0 && !(top && dy < 0) && !(bottom && dy > 0)) return;
    pull -= dy;
    if ((top && !bottom && pull < 0) || (bottom && !top && pull > 0)) pull = 0;
    paint(band(pull), false);
    clearTimeout(timer); timer = setTimeout(release, 140);
  }, { passive: true });
})();

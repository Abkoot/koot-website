/* Single-page behaviour: enquiry form, specification list, product pop-up. */
KOOT.onepage = function () {
  var K = KOOT, f = document.querySelector('.enq-form'), box = f.querySelector('.enq-chips');
  function ar() { return K.lang === 'ar'; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var picked = {}, prods = {}, fresh = {};
  /* chip tick box: the check mark draws itself when ticked (CSS .tick) */
  var TICK = '<svg class="tick" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="14" height="14" rx="4"/><path d="M4.2 8.4l2.5 2.5 5.1-5.6"/></svg>';
  K.TICK = TICK;
  function draw() {
    box.innerHTML = K.cats.map(function (c) {
      return '<label class="enq-chip"><input type="checkbox" name="lines" value="' + c.id + '"' + (picked[c.id] ? ' checked' : '') + '><span' + (fresh[c.id] ? ' class="fresh"' : '') + '>' + TICK + (ar() ? c.ar : c.en) + '</span></label>';
    }).join('');
    drawProds();
  }
  /* Under each ticked line, its products: tick one or a few, or none for the whole range */
  var pbox = f.querySelector('.enq-prods');
  function drawProds() {
    pbox.innerHTML = K.cats.filter(function (c) { return picked[c.id]; }).map(function (c) {
      var ps = K.list.filter(function (p) { return p.cat === c.id; });
      return '<div class="enq-pgroup"><p>' + (ar() ? c.ar + ': اختر منتجات محددة أو اتركها فارغة للاستفسار عن الفئة كاملة' : c.en + ': pick specific products, or leave all unticked for the whole range') + '</p><div class="enq-chips">' + ps.map(function (p) {
        return '<label class="enq-chip enq-chip--sm"><input type="checkbox" name="prods" value="' + p.id + '"' + (prods[p.id] ? ' checked' : '') + '><span' + (fresh[p.id] ? ' class="fresh"' : '') + '>' + TICK + (ar() ? p.ar : p.en) + '</span></label>';
      }).join('') + '</div></div>';
    }).join('');
  }
  box.addEventListener('change', function (e) { picked[e.target.value] = e.target.checked; fresh = {}; drawProds(); check(); });
  pbox.addEventListener('change', function (e) { prods[e.target.value] = e.target.checked; });
  document.addEventListener('koot:lang', draw);

  /* ---------- inline validation: each required field says what is wrong right under it ---------- */
  var rules = {
    name: function (v) { return v ? '' : (ar() ? 'أدخل اسمك.' : 'Please enter your name.'); },
    company: function (v) { return v ? '' : (ar() ? 'أدخل اسم الشركة.' : 'Please enter your company name.'); },
    email: function (v) { return !v ? (ar() ? 'أدخل بريدك الإلكتروني.' : 'Please enter your email address.') : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : (ar() ? 'هذا البريد غير صحيح، مثال: name@company.com' : 'This email looks incomplete, e.g. name@company.com'); },
    dest: function (v) { return v ? '' : (ar() ? 'أدخل الدولة ووجهة الشحن.' : 'Please enter the country and delivery destination.'); }
  };
  function hint(el, text) {
    var wrap = el.closest('label, fieldset'), h = wrap.querySelector('.fld-err');
    if (!h) { h = document.createElement('span'); h.className = 'fld-err'; h.id = 'err-' + (el.name || 'lines'); h.setAttribute('aria-live', 'polite'); wrap.appendChild(h); }
    h.textContent = text; wrap.classList.toggle('is-bad', !!text);
    if (el.tagName === 'INPUT' && el.type !== 'checkbox') { el.setAttribute('aria-invalid', text ? 'true' : 'false'); el.setAttribute('aria-describedby', h.id); wrap.classList.toggle('is-ok', !text); }
  }
  function field(name) { var el = f[name]; hint(el, rules[name](el.value.trim())); return !rules[name](el.value.trim()); }
  var linesTouched = false;
  function check() { if (linesTouched) hint(box, K.cats.some(function (c) { return picked[c.id]; }) ? '' : (ar() ? 'اختر خط منتجات واحداً على الأقل.' : 'Choose at least one product line.')); }
  Object.keys(rules).forEach(function (n) {
    var el = f[n];
    el.addEventListener('blur', function () { if (el.value.trim() || el.dataset.touched) { el.dataset.touched = 1; field(n); } });
    el.addEventListener('input', function () { if (el.dataset.touched) field(n); });
  });
  function validate() {
    linesTouched = true; check();
    var bad = Object.keys(rules).filter(function (n) { f[n].dataset.touched = 1; return !field(n); });
    var noLines = !K.cats.some(function (c) { return picked[c.id]; });
    var first = noLines ? box.querySelector('input') : bad.length ? f[bad[0]] : null;
    if (first) { first.focus({ preventScroll: true }); first.closest('label, fieldset').scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    return !first;
  }
  document.addEventListener('koot:lang', function () { Object.keys(rules).forEach(function (n) { if (f[n].dataset.touched) field(n); }); check(); });

  /* The enquiry leaves the site as JSON through K.send (see HANDOFF.md). No basket and no quantities per SKU:
     the sales team replies with an offer. */
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = f.querySelector('.form-msg'), btn = f.querySelector('[type=submit]');
    if (f.website.value) return;
    var lines = K.cats.filter(function (c) { return picked[c.id]; }).map(function (c) {
      var ps = K.list.filter(function (p) { return p.cat === c.id && prods[p.id]; }).map(function (p) { return p.en; });
      return c.en + (ps.length ? ' (' + ps.join(', ') + ')' : ' (whole range)');
    });
    if (!validate()) { msg.textContent = ''; return; }
    /* short reference, e.g. KT-7H3QX: 5 characters without look-alikes (0/O, 1/I/L) */
    var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rnd = new Uint32Array(5), ref = 'KT-';
    (window.crypto || window.msCrypto).getRandomValues(rnd); for (var r = 0; r < 5; r++) ref += abc[rnd[r] % abc.length];
    var c = { name: f.name.value, company: f.company.value, email: f.email.value, phone: f.phone.value, destination: f.dest.value, business: f.biz.value, volume: f.volume.value };
    var text = ['Reference: ' + ref, 'Company: ' + c.company, 'Contact: ' + c.name + ' <' + c.email + '> ' + c.phone, 'Business: ' + c.business, 'Destination: ' + c.destination, 'Volume: ' + c.volume, 'Product lines: ' + lines.join(', '), '', f.msg.value].join('\n');
    /* progress inside the button: creeps towards 90 % while we wait, fills to 100 % when the enquiry is in */
    var label = btn.textContent, pct = 0, tick = setInterval(function () { pct += (90 - pct) * .08; btn.style.setProperty('--p', pct.toFixed(1) + '%'); }, 120);
    btn.disabled = true; btn.classList.add('is-sending'); btn.setAttribute('aria-busy', 'true'); btn.style.setProperty('--p', '0%');
    btn.innerHTML = '<span class="btn-spin" aria-hidden="true"></span><span>' + (ar() ? 'جارٍ الإرسال…' : 'Sending your enquiry…') + '</span>'; msg.textContent = '';
    K.send({ type: 'enquiry', reference: ref, _subject: 'Koot trade enquiry ' + ref + ' · ' + c.company, to: K.config.rfqTo, replyTo: c.email, customer: c, productLines: lines, notes: f.msg.value, text: text, html: '<pre>' + esc(text) + '</pre>' }).then(function () {
      clearInterval(tick); btn.style.setProperty('--p', '100%');
      return new Promise(function (ok) { setTimeout(ok, 450); });
    }).then(function () {
      f.outerHTML = '<div class="tray-done"><h3>' + (ar() ? 'شكراً لاستفسارك.' : 'Thank you for your enquiry.') + '</h3><p>' + (ar() ? 'سنتواصل معك قريباً.' : 'We will be in touch with you shortly.') + '</p><p>' + (ar() ? 'رقم المرجع: ' : 'Your reference: ') + '<bdi><strong>' + ref + '</strong></bdi></p></div>';
      var done = document.querySelector('.tray-done'); if (done) done.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }).catch(function () {
      clearInterval(tick); btn.classList.remove('is-sending'); btn.removeAttribute('aria-busy'); btn.textContent = label;
      btn.disabled = false; msg.innerHTML = (ar() ? 'تعذّر الإرسال من الموقع. راسلنا مباشرة على ' : 'We could not send this from the website. Please email us directly at ') + '<a href="mailto:sales@koot.ae?subject=' + encodeURIComponent('Trade enquiry ' + ref) + '&body=' + encodeURIComponent(text) + '">sales@koot.ae</a>' + (ar() ? ' (سيفتح بريدك ومعه تفاصيل الاستفسار).' : ' (this opens your email with the enquiry filled in).');
    });
  });
  draw();

  /* specification sheet picker: one choice per product, grouped by category; products without a sheet ask sales for it */
  var sel = document.querySelector('.spec-select'), open = document.querySelector('.spec-open');
  sel.innerHTML = '<option value="">Choose a product…</option>' + K.cats.map(function (c) {
    return '<optgroup label="' + c.en + '">' + K.list.filter(function (p) { return p.cat === c.id; }).map(function (p) {
      var href = K.spec(p);
      return '<option value="' + (href || 'req:' + p.id) + '">' + p.en + (href ? '' : ' (on request)') + '</option>';
    }).concat(K.extraSpecs.filter(function (x) { return x.cat === c.id; }).map(function (x) {
      return '<option value="assets/docs/specs/' + x.id + '.pdf">' + x.en + '</option>';
    })).join('') + '</optgroup>';
  }).join('');
  function pickSpec() {
    var v = sel.value, req = v.indexOf('req:') === 0;
    open.classList.toggle('off', !v);
    open.href = !v ? '#' : req ? '#contact' : v;
    if (req) { open.dataset.spec = v.slice(4); open.removeAttribute('target'); } else { delete open.dataset.spec; open.target = '_blank'; }
    open.firstElementChild.textContent = req ? 'Request this sheet' : 'Open the sheet';
  }
  sel.addEventListener('change', pickSpec); pickSpec();
  open.addEventListener('click', function (e) { if (!sel.value) { e.preventDefault(); sel.focus(); } });
  
  /* slow, eased scroll to a section (browsers' built-in smooth scroll is too quick and can't be slowed) */
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, anim = 0;
  /* next frame, with a timer fallback for when the browser pauses frames (some embedded or background views) */
  function next(fn) { var done = false; function run() { if (!done) { done = true; fn(performance.now()); } } requestAnimationFrame(run); setTimeout(run, 50); }
  function go(id) {
    var t = document.getElementById(id); if (!t) return;
    if (t.hasAttribute('data-snap')) { var hd = t.querySelector('h2') || t; return glide(hd.getBoundingClientRect().top + scrollY - (document.querySelector('.hdr').offsetHeight + 8)); }
    /* centre the section on screen (below the header); a section taller than the screen starts at the top */
    /* measure the section's content, not its padding, so the empty space around it doesn't count */
    var kids = Array.prototype.filter.call(t.children, function (k) { return k.offsetHeight; });
    var a = kids[0].getBoundingClientRect().top, b = kids[kids.length - 1].getBoundingClientRect().bottom;
    var hdr = 84, room = innerHeight - hdr, h = b - a;
    /* too tall to fit: centre the section's main block instead (e.g. the category switcher) */
    var f = t.querySelector('[data-focus]');
    if (h > room * 1.3 && f) { var fr = f.getBoundingClientRect(); a = fr.top; h = fr.height; }
    var off = h < room ? hdr + (room - h) / 2 : hdr + 12;
    glide(a + scrollY - off);
  }
  function glide(to) {
    to = Math.max(0, Math.min(to, document.documentElement.scrollHeight - innerHeight));
    var from = scrollY, d = to - from;
    if (calm || !d) { scrollTo(0, to); return; }
    var dur = Math.min(1800, Math.max(900, Math.abs(d) * 0.35)), t0 = null, me = ++anim;
    function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    function step(now) {
      if (me !== anim) return;
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      scrollTo({ top: from + d * ease(p), behavior: 'instant' });
      if (p < 1) next(step);
    }
    next(step);
  }
  /* stop the animation if the visitor scrolls themselves */
  ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { anim++; }, { passive: true }); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || a.dataset.product || a.dataset.spec) return;
    var id = a.getAttribute('href').slice(1); if (!id || !document.getElementById(id)) return;
    e.preventDefault(); document.body.classList.remove('nav-open'); go(id);
  });
  /* tick a range (and optionally one product) on the form, then scroll to it */
  K.enquire = function (cat, pid) { fresh = {}; if (!picked[cat]) fresh[cat] = true; if (pid && !prods[pid]) fresh[pid] = true; picked[cat] = true; if (pid) prods[pid] = true; if (box.isConnected) { draw(); check(); } fresh = {}; go('contact'); };

  document.body.insertAdjacentHTML('beforeend', '<dialog class="pop" aria-label="Product details"></dialog>');
  var pop = document.querySelector('.pop');
  K.openProduct = function (id) {
    var p = K.byId(id); if (!p) return;
    var spec = K.spec(p), SH = K.sheet || {}, sh = SH[p.id], fries = p.cat === 'fries', coated = p.id === 'fries-coated';
    pop.dataset.id = id;
    pop.innerHTML = '<div class="pop-xw"><button class="pop-x" type="button" aria-label="Close">×</button></div>' +
      '<div class="pop-top"><div class="pop-photo"><img alt="' + esc(p.en) + '"></div><div class="pop-body"><span class="eyebrow">' + K.cat(p.cat).en + '</span><h3>' + p.en + '</h3>' +
      '<table><thead><tr><th>Item code</th><th>Option</th><th>Pack</th><th>Origin</th></tr></thead><tbody>' + p.variants.map(function (v) {
        return '<tr><td>' + v.sku + '</td><td>' + (v.label || '—') + '</td><td>' + v.pack + '</td><td>' + v.origin + '</td></tr>';
      }).join('') + '</tbody></table><p>Shelf life ' + K.shelf(p) + '</p><div class="btns"><button class="btn btn--orange btn--sm" type="button" data-addcat="' + p.cat + '" data-addp="' + p.id + '">Enquire about this product</button></div></div></div>' +
      '<div class="pop-sec"><span class="eyebrow">Pack options</span><h2>Everything <em>we offer.</em></h2><div class="tbl-wrap"><table class="opts"><thead><tr><th>Item code</th><th>Option</th><th>Pack</th><th>Carton (net / gross)</th><th>Origin</th><th></th></tr></thead><tbody>' + p.variants.map(function (v, i) {
        return '<tr data-row="' + i + '"><td>' + v.sku + '</td><td>' + (v.label || '—') + '</td><td>' + v.pack + '</td><td>' + v.net_carton_kg + ' / ' + v.gross_carton_kg + ' kg</td><td>' + v.origin + '</td><td>' + (p.variants.length > 1 ? '<button class="chip" type="button" data-pv="' + i + '">View</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="pop-sec"><span class="eyebrow">Specifications</span><h2>Every <em>detail.</em></h2><p class="lead">The details update with the option you choose.</p><table class="specs"><tbody></tbody></table></div>' +
      '<div class="pop-sec pop-sec--dl"><span class="eyebrow">Downloads</span><h2>Take it <em>with you.</em></h2><div class="dl">' +
      (spec ? '<a class="btn-row" href="' + spec + '" target="_blank" rel="noopener"><span>' + esc(fries && !coated ? 'French fries' : p.en) + ' specification sheet</span><small>PDF · EN</small></a>'
        : '<a class="btn-row" href="#contact" data-spec="' + p.id + '"><span>Request the specification sheet</span><small>ENQUIRY</small></a>') +
      '<a class="btn-row pop-photo-dl" target="_blank" rel="noopener"><span>Pack photo</span><small>WEBP</small></a></div></div>';
    function show(i) {
      var v = p.variants[i];
      pop.querySelectorAll('[data-pv]').forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); });
      pop.querySelectorAll('[data-row]').forEach(function (r, k) { r.classList.toggle('on', k === i); });
      pop.querySelector('.pop-photo img').src = K.src(v.image || p.image, 600);
      pop.querySelector('.pop-photo-dl').href = K.src(v.image || p.image, 1200);
      var rows = [['Item code', v.sku], ['Pack', v.pack + (v.packaging ? ' · ' + v.packaging : '')],
        ['Carton weight (net / gross)', v.net_carton_kg + ' / ' + v.gross_carton_kg + ' kg'], ['Origin', v.origin],
        ['Storage', fries || sh ? 'Frozen, −18 °C or below' : (v.storage || '—')], ['Shelf life', K.shelf(p)],
        ['Certifications', 'BRCGS · HACCP · ISO 9001 · ISO 22000']];
      if (coated) rows.push(['Ingredients', 'Potatoes, refined sunflower oil, modified potato starch, rice flour, salt, potato dextrin, maltodextrin, raising agents, xanthan gum, colourings (paprika extract, curcumin)'], ['Allergens', 'None in the product. Gluten and milk are handled in the factory']);
      else if (fries) rows.push(['Ingredients', 'Potatoes, vegetable oil (for pre-frying if applicable)'], ['Allergens', 'Free from allergens']);
      else if (sh && sh.ing) rows.push(['Ingredients', sh.ing.en], ['Allergens', 'Free from allergens, GMO free' + (sh.extra ? sh.extra.en : '')]);
      else rows.push(['Ingredients and allergens', spec ? 'Listed in the specification sheet below' : 'In the specification sheet on request']);
      pop.querySelector('.specs tbody').innerHTML = rows.map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('');
    }
    pop._show = show; show(0);
    pop.showModal(); pop.scrollTop = 0;
  };
  pop.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pv]'); if (b) { pop._show(+b.dataset.pv); pop.querySelector('.specs').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (e.target === pop || e.target.closest('.pop-x, [data-addcat], [data-spec]')) pop.close();
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-product]');
    if (a) { e.preventDefault(); K.openProduct(a.dataset.product); return; }
    var s = e.target.closest('[data-spec]');
    if (s) {
      var p = K.byId(s.dataset.spec); if (!p) return; e.preventDefault();
      if (box.isConnected && !f.msg.value) f.msg.value = 'Please send the specification sheet for ' + p.en + '.';
      K.enquire(p.cat, p.id);
    }
  });

  /* links from the old separate pages arrive with ?product= and/or #section */
  var want = new URLSearchParams(location.search).get('product');
  /* a refresh always starts at the top; a link from elsewhere with #section still lands there once */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  var hash = location.hash.slice(1);
  if (hash) history.replaceState(null, '', location.pathname + location.search);
  addEventListener('load', function () { var t = hash && document.getElementById(hash); if (t) t.scrollIntoView(); else scrollTo({ top: 0, behavior: 'instant' }); });
  if (want) K.openProduct(want);
};

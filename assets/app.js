/* ثقة ستور — صفحة الطلب (منتجات وأقسام من قاعدة البيانات) */
(function () {
  'use strict';

  var money = function (n) { return (Math.round(Number(n) || 0)).toLocaleString('en-US') + ' ج.م'; };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function api(path) {
    return fetch(window.SUPA.url + '/rest/v1/' + path, {
      headers: { 'apikey': window.SUPA.key, 'Authorization': 'Bearer ' + window.SUPA.key }
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  function shipFor(gov) {
    for (var i = 0; i < window.GOVS.length; i++) if (window.GOVS[i].name === gov) return window.GOVS[i].ship;
    return null;
  }

  /* منتجات السعر بتاعها شامل الشحن — مفيش شحن بيتضاف عليها */
  var SHIP_INCLUDED = { 'jacket-leather': true };
  function shipIncluded(p) {
    return !!(p && p.slug && SHIP_INCLUDED[String(p.slug).toLowerCase()] === true);
  }

  function buildProduct(p, index) {
    var sec = el('section', 'product');
    sec.id = p.slug;
    sec.setAttribute('data-cat', p.category_slug || '');

    var head = el('div', 'p-head');
    head.appendChild(el('h2', '', p.name));
    head.appendChild(el('span', 'p-badge', money(p.price)));
    sec.appendChild(head);

    var images = Array.isArray(p.images) ? p.images : [];
    var gal = el('div', 'gallery');
    var main = el('div', 'g-main');
    var mainImg = el('img');
    mainImg.src = images[0] || '';
    mainImg.alt = p.name;
    mainImg.loading = index === 0 ? 'eager' : 'lazy';
    main.appendChild(mainImg);
    var counter = el('span', 'g-count', '1 / ' + images.length);
    main.appendChild(counter);
    gal.appendChild(main);

    var thumbs = el('div', 'g-thumbs');
    images.forEach(function (src, i) {
      var b = el('button');
      b.type = 'button';
      b.className = i === 0 ? 'on' : '';
      b.setAttribute('aria-label', 'صورة ' + (i + 1));
      var im = el('img');
      im.src = src; im.alt = p.name + ' ' + (i + 1); im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () {
        mainImg.src = src;
        counter.textContent = (i + 1) + ' / ' + images.length;
        Array.prototype.forEach.call(thumbs.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
      });
      thumbs.appendChild(b);
    });
    gal.appendChild(thumbs);
    sec.appendChild(gal);

    var info = el('div', 'p-info');
    var inc = shipIncluded(p);
    info.appendChild(el('div', 'price', '<b>' + money(p.price) + '</b><span>' + (inc ? 'السعر شامل الشحن' : '+ الشحن حسب المحافظة') + '</span>'));
    if (p.description) info.appendChild(el('p', 'p-desc', p.description));

    var state = { color: '', size: '' };
    var colors = Array.isArray(p.colors) ? p.colors : [];
    var sizes = Array.isArray(p.sizes) ? p.sizes : [];

    if (colors.length) {
      info.appendChild(el('div', 'opt-label', '<b>اللون</b>'));
      var colorBox = el('div', 'chips');
      colors.forEach(function (c) {
        var b = el('button', 'chip');
        b.type = 'button';
        b.innerHTML = '<span class="sw" style="background:' + (c.hex || '#888') + '"></span>' + c.name;
        b.addEventListener('click', function () {
          state.color = c.name;
          Array.prototype.forEach.call(colorBox.children, function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
        colorBox.appendChild(b);
      });
      info.appendChild(colorBox);
    }

    if (sizes.length) {
      info.appendChild(el('div', 'opt-label', '<b>المقاس</b>'));
      var sizeBox = el('div', 'chips');
      sizes.forEach(function (s) {
        var b = el('button', 'chip', s);
        b.type = 'button';
        b.addEventListener('click', function () {
          state.size = s;
          Array.prototype.forEach.call(sizeBox.children, function (x) { x.classList.remove('on'); });
          b.classList.add('on');
        });
        sizeBox.appendChild(b);
      });
      info.appendChild(sizeBox);
    }

    var form = el('form', 'form');
    form.setAttribute('novalidate', 'novalidate');
    form.innerHTML =
      '<h3>اطلب الآن</h3>' +
      '<p class="hint">اكتب بياناتك وهنكلمك لتأكيد الطلب. الدفع عند الاستلام.</p>' +
      '<div class="two">' +
        '<div class="field"><label for="n-' + p.slug + '">الاسم</label><input id="n-' + p.slug + '" name="name" type="text" autocomplete="name" placeholder="الاسم بالكامل"></div>' +
        '<div class="field"><label for="ph-' + p.slug + '">رقم الموبايل</label><input id="ph-' + p.slug + '" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="01xxxxxxxxx"></div>' +
      '</div>' +
      '<div class="field"><label for="g-' + p.slug + '">المحافظة</label><select id="g-' + p.slug + '" name="gov"><option value="">اختار المحافظة</option></select></div>' +
      '<div class="field"><label for="a-' + p.slug + '">العنوان بالتفصيل</label><textarea id="a-' + p.slug + '" name="address" placeholder="المدينة، الشارع، رقم العمارة، الدور، علامة مميزة"></textarea></div>' +
      '<div class="summary">' +
        '<div class="row"><span>' + (inc ? 'سعر المنتج (شامل الشحن)' : 'سعر المنتج') + '</span><span>' + money(p.price) + '</span></div>' +
        '<div class="row"><span>الشحن</span><span class="ship">' + (inc ? 'مشمول' : '—') + '</span></div>' +
        '<div class="row total"><span>الإجمالي</span><b class="total-v">' + money(p.price) + '</b></div>' +
      '</div>' +
      '<div class="ship-note">' + (inc ? 'السعر شامل الشحن لكل المحافظات — مفيش أي مبلغ بيتضاف.' : 'الشحن ٨٠ ج.م للقاهرة والجيزة والإسكندرية والدلتا والقناة، و٩٠ ج.م لباقي المحافظات.') + '</div>' +
      '<button class="submit" type="submit">تأكيد الطلب</button>' +
      '<div class="err-msg"></div>';

    var govSel = form.querySelector('select[name=gov]');
    window.GOVS.forEach(function (g) {
      var o = document.createElement('option');
      o.value = g.name;
      o.textContent = inc ? g.name : (g.name + ' — ' + g.ship + ' ج.م شحن');
      govSel.appendChild(o);
    });

    var shipEl = form.querySelector('.ship');
    var totalEl = form.querySelector('.total-v');
    var errEl = form.querySelector('.err-msg');

    function refresh() {
      if (inc) { shipEl.textContent = 'مشمول'; totalEl.textContent = money(p.price); return; }
      var s = shipFor(govSel.value);
      shipEl.textContent = s === null ? '—' : money(s);
      totalEl.textContent = money(Number(p.price) + (s || 0));
    }
    govSel.addEventListener('change', refresh);

    function showErr(msg) { errEl.textContent = msg; errEl.classList.add('show'); }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      errEl.classList.remove('show');
      Array.prototype.forEach.call(form.querySelectorAll('.field'), function (f) { f.classList.remove('bad'); });

      var name = form.querySelector('input[name=name]').value.trim();
      var phone = form.querySelector('input[name=phone]').value.replace(/[\s\-()]/g, '');
      var gov = govSel.value;
      var addr = form.querySelector('textarea[name=address]').value.trim();

      if (name.length < 3) { form.querySelector('input[name=name]').closest('.field').classList.add('bad'); return showErr('اكتب الاسم بالكامل.'); }
      if (!/^01[0-9]{9}$/.test(phone)) { form.querySelector('input[name=phone]').closest('.field').classList.add('bad'); return showErr('رقم الموبايل لازم يبقى ١١ رقم ويبدأ بـ 01.'); }
      if (!gov) { govSel.closest('.field').classList.add('bad'); return showErr(inc ? 'اختار المحافظة.' : 'اختار المحافظة عشان نحسب الشحن.'); }
      if (addr.length < 8) { form.querySelector('textarea[name=address]').closest('.field').classList.add('bad'); return showErr('اكتب العنوان بالتفصيل (المدينة والشارع ورقم العمارة).'); }
      if (colors.length && !state.color) return showErr('اختار اللون.');
      if (sizes.length && !state.size) return showErr('اختار المقاس.');

      var ship = inc ? 0 : shipFor(gov);
      var body = {
        customer_name: name,
        phone: phone,
        governorate: gov,
        address: addr,
        product_slug: p.slug,
        product_name: p.name,
        size: state.size || '-',
        color: state.color || '-',
        quantity: 1,
        unit_price: Number(p.price),
        shipping: ship,
        total: Number(p.price) + (ship || 0)
      };

      var btn = form.querySelector('.submit');
      btn.disabled = true;
      btn.textContent = 'بنحفظ طلبك...';

      fetch(window.SUPA.url + '/rest/v1/thiqa_orders', {
        method: 'POST',
        headers: {
          'apikey': window.SUPA.key,
          'Authorization': 'Bearer ' + window.SUPA.key,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(body)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
        var done = el('div', 'done show');
        done.innerHTML =
          '<div class="tick">✓</div>' +
          '<h4>تم استلام طلبك</h4>' +
          '<p>هنكلمك على ' + phone + ' لتأكيد الطلب والشحن.</p>' +
          '<span class="ord">' + p.name + (state.size ? ' · مقاس ' + state.size : '') + (state.color ? ' · لون ' + state.color : '') + '</span>';
        form.parentNode.insertBefore(done, form);
        form.style.display = 'none';
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }).catch(function (e) {
        btn.disabled = false;
        btn.textContent = 'تأكيد الطلب';
        showErr('مش عارفين نحفظ الطلب دلوقتي. جرّب تاني كمان شوية.');
        if (window.console) console.error(e);
      });
    });

    info.appendChild(form);
    sec.appendChild(info);
    return sec;
  }

  /* ---------- deep links (?p=slug) ---------- */
  /* سلاجز قديمة/قصيرة اتكتبت في لينكات قبل كده — تتترجم للسلاج الصحيح */
  var SLUG_ALIASES = {
    'jacket': 'jacket-leather',
    'jackets': 'jacket-leather',
    'leather-jacket': 'jacket-leather',
    'jacket-leathers': 'jacket-leather',
    'jaaket': 'jacket-leather',
    'wide-leg': 'wide',
    'tracksuits': 'tracksuit'
  };

  function normSlug(v) {
    var s = String(v == null ? '' : v);
    try { s = decodeURIComponent(s); } catch (e) {}
    return s.trim().toLowerCase()
      .replace(/^[#?]+/, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /* ---------- render ---------- */
  function render(cats, products) {
    var host = document.getElementById('products');
    host.innerHTML = '';
    var secBySlug = {};

    /* filter bar */
    var bar = document.getElementById('filters');
    bar.innerHTML = '';
    var all = el('button', 'fchip on', 'الكل');
    all.type = 'button';
    bar.appendChild(all);
    var chips = [all];

    cats.forEach(function (c) {
      var b = el('button', 'fchip', c.name);
      b.type = 'button';
      b.setAttribute('data-cat', c.slug);
      bar.appendChild(b);
      chips.push(b);
    });

    function applyFilter(slug) {
      chips.forEach(function (ch) { ch.classList.toggle('on', (ch.getAttribute('data-cat') || '') === (slug || '')); });
      Array.prototype.forEach.call(document.querySelectorAll('.product'), function (s) {
        s.style.display = (!slug || s.getAttribute('data-cat') === slug) ? '' : 'none';
      });
      Array.prototype.forEach.call(document.querySelectorAll('.cat-head'), function (h) {
        h.style.display = (!slug || h.getAttribute('data-cat') === slug) ? '' : 'none';
      });
    }

    all.addEventListener('click', function () { applyFilter(''); });
    cats.forEach(function (c, i) {
      chips[i + 1].addEventListener('click', function () { applyFilter(c.slug); });
    });

    /* group products by category */
    var bySlug = {};
    cats.forEach(function (c) { bySlug[c.slug] = { cat: c, items: [] }; });
    var orphan = { cat: { name: 'منتجات تانية', slug: '__other' }, items: [] };

    products.forEach(function (p) {
      var g = bySlug[p.category_slug];
      if (g) g.items.push(p); else orphan.items.push(p);
    });

    var idx = 0;
    cats.forEach(function (c) {
      var g = bySlug[c.slug];
      if (!g.items.length) return;
      var h = el('div', 'cat-head');
      h.setAttribute('data-cat', c.slug);
      h.innerHTML = '<h2>' + c.name + '</h2><span>' + g.items.length + ' منتج</span>';
      host.appendChild(h);
      g.items.forEach(function (p) { var sec = buildProduct(p, idx++); secBySlug[normSlug(p.slug)] = sec; host.appendChild(sec); });
    });

    if (orphan.items.length) {
      var h2 = el('div', 'cat-head');
      h2.setAttribute('data-cat', '__other');
      h2.innerHTML = '<h2>منتجات تانية</h2><span>' + orphan.items.length + ' منتج</span>';
      host.appendChild(h2);
      orphan.items.forEach(function (p) { var sec = buildProduct(p, idx++); secBySlug[normSlug(p.slug)] = sec; host.appendChild(sec); });
    }

    if (!products.length) {
      host.innerHTML = '<div class="empty-store">مفيش منتجات معروضة دلوقتي.</div>';
    }

    /* deep link ?p=slug or ?cat=slug */
    function findProduct(raw) {
      var want = normSlug(raw);
      if (!want) return null;
      if (secBySlug[want]) return secBySlug[want];
      var alias = SLUG_ALIASES[want];
      if (alias && secBySlug[alias]) return secBySlug[alias];
      var keys = Object.keys(secBySlug);
      if (want.length >= 4) {
        for (var i = 0; i < keys.length; i++) {
          if (keys[i].indexOf(want) === 0) return secBySlug[keys[i]];
          if (keys[i].length >= 4 && want.indexOf(keys[i]) === 0) return secBySlug[keys[i]];
        }
      }
      return null;
    }

    /* ثبّت الصفحة على المنتج لحد ما الصور والخطوط تستقر (الموبايل بيفضل يتحرك) */
    function anchor(target) {
      var stick = function () {
        if (!document.body.contains(target)) return;
        target.scrollIntoView({ block: 'start' });
      };
      stick();
      [60, 200, 450, 900, 1500].forEach(function (ms) { setTimeout(stick, ms); });
      if (document.readyState !== 'complete') window.addEventListener('load', stick);
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(stick, function () {});
      }
    }

    var qs = new URLSearchParams(location.search);
    var pp = qs.get('p');
    var pc = qs.get('cat');
    if (!pp) {
      var h = normSlug(location.hash);
      if (h.indexOf('p=') === 0) pp = h.slice(2);
    }
    var target = pp ? findProduct(pp) : null;
    if (target) {
      if (window.history && history.scrollRestoration) history.scrollRestoration = 'manual';
      applyFilter('');              /* ما يبقاش المنتج مخفي ورا فلتر قسم */
      anchor(target);
    } else if (pc) {
      applyFilter(pc);
    }
  }

  function fail(msg) {
    var host = document.getElementById('products');
    host.innerHTML = '<div class="empty-store">' + msg + '</div>';
  }

  Promise.all([
    api('thiqa_categories?select=name,slug,sort&order=sort.asc'),
    api('thiqa_products?select=slug,name,price,description,colors,sizes,images,category_slug,sort&active=eq.true&order=sort.asc')
  ]).then(function (res) {
    render(res[0], res[1]);
  }).catch(function (e) {
    if (window.console) console.error(e);
    fail('مش قادرين نحمّل المنتجات دلوقتي. جرّب تحدّث الصفحة.');
  });
})();


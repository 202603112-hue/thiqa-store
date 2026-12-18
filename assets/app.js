/* ثقة ستور — صفحة الطلب */
(function () {
  'use strict';

  var money = function (n) { return n.toLocaleString('ar-EG') + ' ج.م'; };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function shipFor(gov) {
    var g = window.GOVS.filter(function (x) { return x.name === gov; })[0];
    return g ? g.ship : null;
  }

  function buildProduct(p, index) {
    var sec = el('section', 'product');
    sec.id = p.slug;

    /* head */
    var head = el('div', 'p-head');
    head.appendChild(el('h2', '', p.name));
    if (p.badge) head.appendChild(el('span', 'p-badge', p.badge));
    sec.appendChild(head);

    /* gallery */
    var gal = el('div', 'gallery');
    var main = el('div', 'g-main');
    var mainImg = el('img');
    mainImg.src = p.images[0];
    mainImg.alt = p.name;
    mainImg.loading = index === 0 ? 'eager' : 'lazy';
    main.appendChild(mainImg);
    var counter = el('span', 'g-count', '1 / ' + p.images.length);
    main.appendChild(counter);
    gal.appendChild(main);

    var thumbs = el('div', 'g-thumbs');
    p.images.forEach(function (src, i) {
      var b = el('button');
      b.type = 'button';
      b.className = i === 0 ? 'on' : '';
      b.setAttribute('aria-label', 'صورة ' + (i + 1));
      var im = el('img');
      im.src = src;
      im.alt = p.name + ' ' + (i + 1);
      im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () {
        mainImg.src = src;
        counter.textContent = (i + 1) + ' / ' + p.images.length;
        Array.prototype.forEach.call(thumbs.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
      });
      thumbs.appendChild(b);
    });
    gal.appendChild(thumbs);
    sec.appendChild(gal);

    /* info + form */
    var info = el('div', 'p-info');
    info.appendChild(el('div', 'price', '<b>' + money(p.price) + '</b><span>+ الشحن حسب المحافظة</span>'));
    info.appendChild(el('p', 'p-desc', p.desc));

    /* colour chips */
    var state = { color: '', size: '' };
    info.appendChild(el('div', 'opt-label', '<b>اللون</b>'));
    var colors = el('div', 'chips');
    p.colors.forEach(function (c) {
      var b = el('button', 'chip');
      b.type = 'button';
      b.innerHTML = '<span class="sw" style="background:' + c.hex + '"></span>' + c.name;
      b.addEventListener('click', function () {
        state.color = c.name;
        Array.prototype.forEach.call(colors.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        refresh();
      });
      colors.appendChild(b);
    });
    info.appendChild(colors);

    /* size chips */
    info.appendChild(el('div', 'opt-label', '<b>المقاس</b>'));
    var sizes = el('div', 'chips');
    p.sizes.forEach(function (s) {
      var b = el('button', 'chip', s);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.size = s;
        Array.prototype.forEach.call(sizes.children, function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        refresh();
      });
      sizes.appendChild(b);
    });
    info.appendChild(sizes);

    /* form */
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
        '<div class="row"><span>سعر المنتج</span><span>' + money(p.price) + '</span></div>' +
        '<div class="row"><span>الشحن</span><span class="ship">—</span></div>' +
        '<div class="row total"><span>الإجمالي</span><b class="total-v">' + money(p.price) + '</b></div>' +
      '</div>' +
      '<div class="ship-note">الشحن ٨٠ ج.م للقاهرة والجيزة والإسكندرية والدلتا والقناة، و٩٠ ج.م لباقي المحافظات.</div>' +
      '<button class="submit" type="submit">تأكيد الطلب</button>' +
      '<div class="err-msg"></div>';

    var govSel = form.querySelector('select[name=gov]');
    window.GOVS.forEach(function (g) {
      var o = document.createElement('option');
      o.value = g.name;
      o.textContent = g.name + ' — ' + g.ship + ' ج.م شحن';
      govSel.appendChild(o);
    });

    var shipEl = form.querySelector('.ship');
    var totalEl = form.querySelector('.total-v');
    var errEl = form.querySelector('.err-msg');

    function refresh() {
      var s = shipFor(govSel.value);
      shipEl.textContent = s === null ? '—' : money(s);
      totalEl.textContent = money(p.price + (s || 0));
    }
    govSel.addEventListener('change', refresh);

    function showErr(msg) {
      errEl.textContent = msg;
      errEl.classList.add('show');
    }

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
      if (!gov) { govSel.closest('.field').classList.add('bad'); return showErr('اختار المحافظة عشان نحسب الشحن.'); }
      if (addr.length < 8) { form.querySelector('textarea[name=address]').closest('.field').classList.add('bad'); return showErr('اكتب العنوان بالتفصيل (المدينة والشارع ورقم العمارة).'); }
      if (!state.color) return showErr('اختار اللون.');
      if (!state.size) return showErr('اختار المقاس.');

      var ship = shipFor(gov);
      var body = {
        customer_name: name,
        phone: phone,
        governorate: gov,
        address: addr,
        product_slug: p.slug,
        product_name: p.name,
        size: state.size,
        color: state.color,
        quantity: 1,
        unit_price: p.price,
        shipping: ship,
        total: p.price + ship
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
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(body)
      }).then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
        return r.json();
      }).then(function (rows) {
        var id = rows && rows[0] && rows[0].id ? String(rows[0].id).slice(0, 8).toUpperCase() : '';
        var done = el('div', 'done show');
        done.innerHTML =
          '<div class="tick">✓</div>' +
          '<h4>تم استلام طلبك</h4>' +
          '<p>هنكلمك على ' + phone + ' لتأكيد الطلب والشحن.</p>' +
          (id ? '<span class="ord">رقم الطلب: ' + id + '</span>' : '');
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

  var host = document.getElementById('products');
  window.PRODUCTS.forEach(function (p, i) {
    host.appendChild(buildProduct(p, i));
  });

  /* deep link: index.html?p=slug */
  var q = new URLSearchParams(location.search).get('p');
  if (q) {
    var t = document.getElementById(q);
    if (t) setTimeout(function () { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
  }
})();

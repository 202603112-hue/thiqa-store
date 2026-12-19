/* لوحة الطلبات — ثقة ستور */
(function () {
  'use strict';

  var sb = window.supabase.createClient(window.SUPA.url, window.SUPA.key);
  var orders = [];
  var byGov = {};
  var maxGov = 1;

  var STATUS = [
    { v: 'new', t: 'جديد' },
    { v: 'confirmed', t: 'مؤكد' },
    { v: 'delivered', t: 'اتسلّم' },
    { v: 'returned', t: 'مرتجع' },
    { v: 'cancelled', t: 'ملغي' }
  ];
  function statusLabel(v) {
    for (var i = 0; i < STATUS.length; i++) if (STATUS[i].v === v) return STATUS[i].t;
    return 'جديد';
  }

  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); };

  /* ---------- auth ---------- */
  var loginBox = $('login'), app = $('app'), signoutBtn = $('signout');
  var loginForm = $('login-form'), loginMsg = $('login-msg'), loginBtn = $('login-btn');

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('email').value.trim();
    if (!email) return;
    loginBtn.disabled = true;
    loginBtn.textContent = 'بيبعت...';
    loginMsg.classList.remove('show');
    sb.auth.signInWithOtp({
      email: email,
      options: { emailRedirectTo: location.origin + location.pathname }
    }).then(function (res) {
      loginBtn.disabled = false;
      loginBtn.textContent = 'ابعتلي لينك الدخول';
      if (res.error) {
        loginMsg.textContent = 'مش قادرين نبعت اللينك: ' + res.error.message;
        loginMsg.classList.add('show');
        return;
      }
      loginMsg.textContent = 'بعتنا لينك دخول على ' + email + '. افتحه من نفس الموبايل.';
      loginMsg.classList.add('show');
    });
  });

  signoutBtn.addEventListener('click', function () {
    sb.auth.signOut().then(function () { location.reload(); });
  });

  if (window.DEMO_ORDERS) {
    start();
  } else {
    sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) start(); else showLogin();
    });
  }
  if (!window.DEMO_ORDERS) {
    sb.auth.onAuthStateChange(function (evt, session) {
      if (session) start(); else showLogin();
    });
  }

  function showLogin() {
    loginBox.hidden = false;
    app.hidden = true;
    signoutBtn.hidden = true;
  }

  function start() {
    loginBox.hidden = true;
    app.hidden = false;
    signoutBtn.hidden = false;
    buildMap();
    load();
    loadCatalog();
    subscribe();
  }

  /* ---------- data ---------- */
  function load() {
    if (window.DEMO_ORDERS) { orders = window.DEMO_ORDERS.slice(); renderAll(); return; }
    sb.from('thiqa_orders')
      .select('id,created_at,customer_name,phone,governorate,address,product_name,size,color,quantity,unit_price,shipping,total,commission,status')
      .order('created_at', { ascending: false })
      .limit(300)
      .then(function (res) {
        if (res.error) {
          $('orders').innerHTML = '<div class="empty">مش قادرين نجيب الطلبات: ' + res.error.message + '</div>';
          return;
        }
        orders = res.data || [];
        renderAll();
      });
  }

  function subscribe() {
    if (window.DEMO_ORDERS) return;
    sb.channel('thiqa-orders-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thiqa_orders' }, function (payload) {
        if (payload.eventType === 'INSERT') {
          orders.unshift(payload.new);
          renderAll(payload.new.id);
        } else {
          load();
        }
      })
      .subscribe();
  }

  function isToday(iso) {
    var d = new Date(iso), n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  }

  function renderAll(newId) {
    var total = 0, today = 0, todayCount = 0;
    var earned = 0, pending = 0, deliveredCount = 0, pendingCount = 0;
    byGov = {};

    orders.forEach(function (o) {
      var t = Number(o.total) || 0;
      var c = Number(o.commission) || 0;
      total += t;
      if (isToday(o.created_at)) { today += t; todayCount++; }

      if (o.status === 'delivered') { earned += c; deliveredCount++; }
      else if (o.status === 'new' || o.status === 'confirmed' || !o.status) { pending += c; pendingCount++; }

      var g = o.governorate || 'غير محدد';
      if (!byGov[g]) byGov[g] = { count: 0, money: 0 };
      byGov[g].count++;
      byGov[g].money += t;
    });

    var count = orders.length;
    animateTo($('k-total'), total);
    animateTo($('k-today'), today);
    animateTo($('k-comm-earned'), earned);
    animateTo($('k-comm-pending'), pending);
    $('k-count').textContent = count + ' طلب';
    $('k-today-count').textContent = todayCount + ' طلب النهارده';
    $('k-delivered-count').textContent = deliveredCount + ' طلب متسلم';
    $('k-pending-count').textContent = pendingCount + ' طلب لسه';

    if (count) {
      $('k-avg').innerHTML = 'متوسط الطلب <span class="num">' + money(total / count) + '</span> ج.م';
      var last = orders[0];
      $('k-last').innerHTML = 'آخر طلب: <span class="num">' + money(last.total) + '</span> ج.م · ' + esc(last.governorate || '') + ' · ' + statusLabel(last.status);
      if (newId) {
        var kp = $('k-total').closest('.kpi');
        kp.classList.add('bump');
        setTimeout(function () { kp.classList.remove('bump'); }, 650);
      }
    } else {
      $('k-avg').textContent = '';
      $('k-last').textContent = '';
    }

    paintMap();
    renderOrders(newId);
    $('list-count').textContent = count ? count + ' طلب' : '';
  }

  function animateTo(node, value) {
    var from = Number(node.dataset.v || 0);
    node.dataset.v = value;
    var t0 = performance.now(), dur = 700;
    function step(t) {
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      node.textContent = money(from + (value - from) * e);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- map ---------- */
  var mapBox, tip;
  function buildMap() {
    mapBox = $('map-box');
    tip = $('map-tip');
    if (mapBox.dataset.built) return;
    mapBox.innerHTML = window.EGYPT_SVG;
    mapBox.dataset.built = '1';
    Array.prototype.forEach.call(mapBox.querySelectorAll('path'), function (p) {
      var name = p.getAttribute('data-gov');
      p.addEventListener('mouseenter', function () { showTip(p, name); });
      p.addEventListener('mouseleave', hideTip);
      p.addEventListener('click', function (ev) {
        ev.stopPropagation();
        showTip(p, name);
        Array.prototype.forEach.call(mapBox.querySelectorAll('path.on'), function (x) { x.classList.remove('on'); });
        p.classList.add('on');
      });
    });
    document.addEventListener('click', function () { hideTip(); });
  }

  function norm(s) {
    return String(s || '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, '').trim();
  }

  function paintMap() {
    if (!mapBox) return;
    var byNorm = {};
    Object.keys(byGov).forEach(function (g) { byNorm[norm(g)] = byGov[g]; });
    maxGov = 1;
    Object.keys(byGov).forEach(function (g) { if (byGov[g].count > maxGov) maxGov = byGov[g].count; });
    Array.prototype.forEach.call(mapBox.querySelectorAll('path'), function (p) {
      var name = p.getAttribute('data-gov');
      var d = byGov[name] || byNorm[norm(name)];
      p.classList.remove('l1', 'l2', 'l3', 'l4', 'hot');
      if (d && d.count) {
        var r = d.count / maxGov;
        p.classList.add(r > 0.75 ? 'l4' : r > 0.45 ? 'l3' : r > 0.2 ? 'l2' : 'l1');
        if (d.count === maxGov) p.classList.add('hot');
      }
      var t = p.querySelector('title');
      if (t) t.textContent = name + ' — ' + ((d && d.count) || 0) + ' طلب';
    });
  }

  function showTip(pathEl, name) {
    var d = byGov[name];
    if (!d) { for (var k in byGov) { if (norm(k) === norm(name)) { d = byGov[k]; break; } } }
    d = d || { count: 0, money: 0 };
    tip.innerHTML = '<b>' + name + '</b><br><span class="num">' + d.count + '</span> طلب · <span class="num">' + money(d.money) + '</span> ج.م';
    var r = pathEl.getBoundingClientRect();
    var host = mapBox.parentNode.getBoundingClientRect();
    var left = r.left - host.left + r.width / 2;
    tip.hidden = false;
    var tw = tip.offsetWidth || 140;
    var th = tip.offsetHeight || 44;
    var maxLeft = host.width - tw / 2 - 6;
    left = Math.max(tw / 2 + 6, Math.min(left, maxLeft));
    var top = r.top - host.top - th - 6;          /* above the governorate */
    if (top < 4) top = r.bottom - host.top + 8;   /* no room above: below it */
    tip.style.left = left + 'px';
    tip.style.top = Math.max(4, top) + 'px';
  }
  function hideTip() { if (tip) tip.hidden = true; }

  /* ---------- orders ---------- */
  function renderOrders(newId) {
    var host = $('orders');
    if (!orders.length) {
      host.innerHTML = '<div class="empty">لسه مفيش طلبات. أول ما حد يطلب هتلاقيه هنا على طول.</div>';
      return;
    }
    host.innerHTML = '';
    orders.forEach(function (o) {
      var div = document.createElement('div');
      div.className = 'order st-' + (o.status || 'new') + (o.id === newId ? ' new' : '');
      var when = new Date(o.created_at);
      var hh = String(when.getHours()).padStart(2, '0') + ':' + String(when.getMinutes()).padStart(2, '0');
      var day = (isToday(o.created_at) ? 'النهارده ' : when.toLocaleDateString('en-GB') + ' ') + '<span class="num">' + hh + '</span>';

      var opts = STATUS.map(function (s) {
        return '<option value="' + s.v + '"' + ((o.status || 'new') === s.v ? ' selected' : '') + '>' + s.t + '</option>';
      }).join('');

      div.innerHTML =
        '<div class="o-name">' + esc(o.customer_name) + '</div>' +
        '<div class="o-total"><span class="num">' + money(o.total) + '</span> ج.م</div>' +
        '<div class="o-meta"><span class="num">' + esc(o.phone) + '</span> · ' + esc(o.governorate) + ' · ' + day + '</div>' +
        '<div class="o-line">' +
          '<span class="tag">' + esc(o.product_name) + '</span>' +
          '<span>مقاس: ' + esc(o.size) + '</span>' +
          '<span>لون: ' + esc(o.color) + '</span>' +
          '<span>شحن: <span class="num">' + money(o.shipping) + '</span> ج.م</span>' +
          '<span class="o-comm">عمولتك: <span class="num">' + money(o.commission) + '</span> ج.م</span>' +
        '</div>' +
        '<div class="o-addr">' + esc(o.address) + '</div>' +
        '<div class="o-actions">' +
          '<select class="st-sel" aria-label="حالة الطلب">' + opts + '</select>' +
          '<button class="del" type="button" aria-label="امسح الطلب">امسح</button>' +
        '</div>';

      div.querySelector('.st-sel').addEventListener('change', function (ev) {
        var v = ev.target.value;
        var row = orders.filter(function (x) { return x.id === o.id; })[0];
        if (row) row.status = v;
        ev.target.closest('.order').className = 'order st-' + v;
        renderAll();
        sb.from('thiqa_orders').update({ status: v }).eq('id', o.id).then(function (res) {
          if (res.error) alert('مش قادرين نغيّر الحالة: ' + res.error.message);
        });
      });

      div.querySelector('.del').addEventListener('click', function () {
        if (!confirm('تمسح طلب ' + o.customer_name + ' نهائي؟')) return;
        sb.from('thiqa_orders').delete().eq('id', o.id).then(function (res) {
          if (res.error) return alert('مش قادرين نمسح: ' + res.error.message);
          orders = orders.filter(function (x) { return x.id !== o.id; });
          renderAll();
        });
      });

      host.appendChild(div);
    });
  }

  /* ---------- categories & products ---------- */
  var cats = [], prods = [];

  function loadCatalog() {
    if (window.DEMO_CATS) { cats = window.DEMO_CATS.slice(); prods = window.DEMO_PRODS.slice(); renderCats(); renderProds(); return; }
    Promise.all([
      sb.from('thiqa_categories').select('id,name,slug,sort').order('sort', { ascending: true }),
      sb.from('thiqa_products').select('id,slug,name,price,commission,description,colors,sizes,images,category_slug,active,sort').order('sort', { ascending: true })
    ]).then(function (r) {
      cats = r[0].data || [];
      prods = r[1].data || [];
      renderCats();
      renderProds();
    });
  }

  function catMsg(t, bad) {
    var m = $('cat-msg');
    if (!m) return;
    m.textContent = t;
    m.classList.toggle('show', !!t);
    m.style.color = bad ? 'var(--err)' : 'var(--ok)';
  }

  function renderCats() {
    var host = $('cat-list');
    if (!host) return;
    host.innerHTML = '';
    $('cat-count').textContent = cats.length ? cats.length + ' قسم' : '';

    if (!cats.length) {
      host.innerHTML = '<div class="empty">مفيش أقسام. أضف أول قسم من فوق.</div>';
      return;
    }

    cats.forEach(function (c) {
      var count = prods.filter(function (p) { return p.category_slug === c.slug; }).length;
      var row = document.createElement('div');
      row.className = 'cat-row';
      row.innerHTML =
        '<input class="cat-name-in" value="' + esc(c.name) + '" aria-label="اسم القسم">' +
        '<span class="cat-n">' + count + ' منتج</span>' +
        '<button class="del cat-del" type="button">امسح</button>';

      var input = row.querySelector('.cat-name-in');
      function saveName() {
        var v = input.value.trim();
        if (!v || v === c.name) { input.value = c.name; return; }
        sb.from('thiqa_categories').update({ name: v }).eq('id', c.id).then(function (res) {
          if (res.error) return catMsg('مش قادرين نغيّر الاسم: ' + res.error.message, true);
          c.name = v;
          catMsg('اتغيّر اسم القسم.', false);
          renderProds();
        });
      }
      input.addEventListener('blur', saveName);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });

      row.querySelector('.cat-del').addEventListener('click', function () {
        if (!confirm('تمسح قسم «' + c.name + '»؟ المنتجات اللي فيه هتبقى غير مصنفة.')) return;
        sb.from('thiqa_products').update({ category_slug: null }).eq('category_slug', c.slug).then(function () {
          return sb.from('thiqa_categories').delete().eq('id', c.id);
        }).then(function (res) {
          if (res && res.error) return catMsg('مش قادرين نمسح: ' + res.error.message, true);
          cats = cats.filter(function (x) { return x.id !== c.id; });
          prods.forEach(function (p) { if (p.category_slug === c.slug) p.category_slug = null; });
          catMsg('اتمسح القسم.', false);
          renderCats();
          renderProds();
        });
      });

      host.appendChild(row);
    });

    var sel = document.getElementById('pf-cat');
    if (sel && sel.closest('#prod-form') && !document.getElementById('prod-form').hidden) {
      fillCatSelect(sel, sel.value);
    }
  }

  /* ---------- products manager ---------- */
  var pendingFiles = [];

  function parseColors(v) {
    return v.split(',').map(function (part) {
      var bits = part.split(':');
      var name = (bits[0] || '').trim();
      var hex = (bits[1] || '').trim() || '#888888';
      return name ? { name: name, hex: hex } : null;
    }).filter(Boolean);
  }
  function colorsToText(arr) {
    return (arr || []).map(function (c) { return c.name + ':' + (c.hex || '#888888'); }).join(', ');
  }
  function sizesToText(arr) { return (arr || []).join(', '); }
  function parseSizes(v) {
    return v.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function pfMsg(t, bad) {
    var m = $('pf-msg');
    if (!m) return;
    m.textContent = t;
    m.classList.toggle('show', !!t);
    m.style.color = bad ? 'var(--err)' : 'var(--ok)';
  }

  function fillCatSelect(sel, value) {
    var list = (cats && cats.length) ? cats : (window.DEMO_CATS || []);
    sel.innerHTML = '<option value="">غير مصنف</option>' + list.map(function (c) {
      return '<option value="' + esc(c.slug) + '"' + (value === c.slug ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  }

  function openForm(p) {
    pendingFiles = [];
    $('pf-thumbs').innerHTML = '';
    pfMsg('', false);
    $('pf-id').value = p ? p.id : '';
    $('pf-name').value = p ? p.name : '';
    $('pf-price').value = p ? p.price : '';
    $('pf-comm').value = p ? p.commission : '';
    $('pf-desc').value = p ? (p.description || '') : '';
    $('pf-sizes').value = p ? sizesToText(p.sizes) : '';
    $('pf-colors').value = p ? colorsToText(p.colors) : '';
    $('pf-active').checked = p ? (p.active !== false) : true;
    fillCatSelect($('pf-cat'), p ? (p.category_slug || '') : '');
    /* always refresh the list from the database so a new category shows up */
    sb.from('thiqa_categories').select('id,name,slug,sort').order('sort', { ascending: true }).then(function (res) {
      if (!res.error && res.data && res.data.length) cats = res.data;
      fillCatSelect($('pf-cat'), p ? (p.category_slug || '') : '');
    });
    $('prod-form').hidden = false;
    $('prod-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderThumbs(existing) {
    var host = $('pf-thumbs');
    host.innerHTML = '';
    (existing || []).forEach(function (src) {
      var d = document.createElement('div');
      d.className = 'pf-thumb';
      d.innerHTML = '<img src="' + esc(src) + '" alt=""><button type="button" class="pf-x">×</button>';
      d.querySelector('.pf-x').addEventListener('click', function () {
        d.remove();
      });
      host.appendChild(d);
    });
  }

  function renderProds() {
    var host = $('prod-list');
    if (!host) return;
    host.innerHTML = '';
    if (!prods.length) {
      host.innerHTML = '<div class="empty">مفيش منتجات. اضغط «+ منتج جديد».</div>';
      return;
    }
    prods.forEach(function (p) {
      var cat = cats.filter(function (c) { return c.slug === p.category_slug; })[0];
      var row = document.createElement('div');
      row.className = 'prod-row';
      row.innerHTML =
        '<div class="prod-main">' +
          '<span class="prod-name">' + esc(p.name) + '</span>' +
          '<span class="prod-sub">' + (cat ? esc(cat.name) : 'غير مصنف') + ' · ' + money(p.price) + ' ج.م</span>' +
        '</div>' +
        '<button class="edit" type="button">تعديل</button>' +
        '<button class="del" type="button">امسح</button>';

      row.querySelector('.edit').addEventListener('click', function () {
        sb.from('thiqa_products').select('*').eq('id', p.id).single().then(function (res) {
          if (res.error) return catMsg('مش قادرين نفتح المنتج: ' + res.error.message, true);
          var full = res.data;
          openForm(full);
          renderThumbs(full.images || []);
        });
      });

      row.querySelector('.del').addEventListener('click', function () {
        if (!confirm('تمسح منتج «' + p.name + '»؟')) return;
        sb.from('thiqa_products').delete().eq('id', p.id).then(function (res) {
          if (res.error) return catMsg('مش قادرين نمسح المنتج: ' + res.error.message, true);
          catMsg('اتمسح المنتج.', false);
          loadCatalog();
        });
      });

      host.appendChild(row);
    });
  }

  var prodForm = $('prod-form');
  if (prodForm) {
    $('prod-new').addEventListener('click', function () { openForm(null); });
    $('pf-cancel').addEventListener('click', function () { $('prod-form').hidden = true; pfMsg('', false); });

    $('pf-images').addEventListener('change', function (ev) {
      var files = Array.prototype.slice.call(ev.target.files || []);
      files.forEach(function (f) {
        pendingFiles.push(f);
        var d = document.createElement('div');
        d.className = 'pf-thumb';
        var url = URL.createObjectURL(f);
        d.innerHTML = '<img src="' + url + '" alt=""><button type="button" class="pf-x">×</button>';
        d.querySelector('.pf-x').addEventListener('click', function () {
          pendingFiles = pendingFiles.filter(function (x) { return x !== f; });
          d.remove();
        });
        $('pf-thumbs').appendChild(d);
      });
      ev.target.value = '';
    });

    prodForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = $('pf-name').value.trim();
      var price = Number($('pf-price').value || 0);
      var comm = Number($('pf-comm').value || 0);
      if (name.length < 2) return pfMsg('اكتب اسم المنتج.', true);
      if (!(price > 0)) return pfMsg('اكتب سعر المنتج.', true);

      var btn = $('pf-save');
      btn.disabled = true;
      btn.textContent = 'بيحفظ...';

      var keep = Array.prototype.map.call($('pf-thumbs').querySelectorAll('img'), function (im) {
        return im.getAttribute('src');
      }).filter(function (src) { return src.indexOf('blob:') !== 0; });

      var uploads = pendingFiles.map(function (f, i) {
        var ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
        var path = 'p-' + Date.now() + '-' + i + '.' + ext;
        return sb.storage.from('thiqa-images').upload(path, f, { upsert: false }).then(function (res) {
          if (res.error) throw res.error;
          var pub = sb.storage.from('thiqa-images').getPublicUrl(path);
          return pub.data.publicUrl;
        });
      });

      Promise.all(uploads).then(function (urls) {
        var images = keep.concat(urls);
        var payload = {
          name: name,
          price: price,
          commission: comm,
          description: $('pf-desc').value.trim(),
          sizes: parseSizes($('pf-sizes').value),
          colors: parseColors($('pf-colors').value),
          images: images,
          category_slug: $('pf-cat').value || null,
          active: $('pf-active').checked
        };
        var id = $('pf-id').value;
        var q = id
          ? sb.from('thiqa_products').update(payload).eq('id', id)
          : sb.from('thiqa_products').insert(Object.assign({ slug: 'p-' + Math.random().toString(36).slice(2, 9) }, payload));
        return q;
      }).then(function (res) {
        btn.disabled = false;
        btn.textContent = 'حفظ المنتج';
        if (res && res.error) return pfMsg('مش قادرين نحفظ المنتج: ' + res.error.message, true);
        pfMsg('اتحفظ المنتج. هيظهر في المتجر تحت قسمه.', false);
        $('prod-form').hidden = true;
        loadCatalog();
      }).catch(function (e) {
        btn.disabled = false;
        btn.textContent = 'حفظ المنتج';
        pfMsg('فيه مشكلة في رفع الصور: ' + (e && e.message ? e.message : e), true);
      });
    });
  }

  var catForm = $('cat-add');  var catForm = $('cat-add');
  if (catForm) {
    catForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('cat-name').value.trim();
      if (!name) return;
      var slug = 'cat-' + Math.random().toString(36).slice(2, 8);
      var sort = cats.length ? Math.max.apply(null, cats.map(function (c) { return c.sort || 0; })) + 1 : 1;
      sb.from('thiqa_categories').insert({ name: name, slug: slug, sort: sort }).select().then(function (res) {
        if (res.error) return catMsg('مش قادرين نضيف القسم: ' + res.error.message, true);
        $('cat-name').value = '';
        catMsg('اتضاف القسم «' + name + '».', false);
        loadCatalog();
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();

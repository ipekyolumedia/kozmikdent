/* Kozmikdent v2 — etkileşimler (bağımlılıksız) */
(function () {
  'use strict';
  var WA = '905465453977';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Üst bar + menü */
  var top = $('.top');
  function onScroll() { top.classList.toggle('is-scrolled', window.scrollY > 30); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var burger = $('.burger'), menu = $('#menu');
  burger.addEventListener('click', function () {
    var o = menu.classList.toggle('is-open'); burger.setAttribute('aria-expanded', String(o));
  });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') { menu.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); } });

  /* Kaydırınca belirme */
  var revealEls = $$('.sec-head, .panel-lead, .cards, .doctor-card, .facts li, .steps li, .place-card, .insta-card, .faq');
  if ('IntersectionObserver' in window && !reduce) {
    revealEls.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  }

  /* Sekmeler */
  var tabs = $$('[role=tab]');
  function sel(t, focus) {
    tabs.forEach(function (x) {
      var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) t.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { sel(t); });
    t.addEventListener('keydown', function (e) {
      var n = { ArrowRight: tabs[(i + 1) % tabs.length], ArrowLeft: tabs[(i - 1 + tabs.length) % tabs.length], Home: tabs[0], End: tabs[tabs.length - 1] }[e.key];
      if (n) { e.preventDefault(); sel(n, true); }
    });
  });

  /* Yorum çemberleri: oklar, sürükleme, klavye */
  var track = $('#orbit');
  function step() { var b = $('.bubble', track); return b ? b.offsetWidth + 22 : 320; }
  $$('.reviews-ctrl .round').forEach(function (b) {
    b.addEventListener('click', function () { track.scrollBy({ left: step() * Number(b.dataset.dir), behavior: reduce ? 'auto' : 'smooth' }); });
  });
  track.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
  });
  var drag = null;
  track.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.target.closest('a')) return;
    drag = { x: e.clientX, s: track.scrollLeft }; track.classList.add('is-drag'); track.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', function (e) { if (drag) track.scrollLeft = drag.s - (e.clientX - drag.x); });
  function endDrag() { if (drag) { drag = null; track.classList.remove('is-drag'); } }
  track.addEventListener('pointerup', endDrag); track.addEventListener('pointercancel', endDrag);

  /* Randevu sihirbazı */
  var SERVICES = [
    { id: 'muayene', name: 'Muayene / emin değilim', note: 'İlk değerlendirme', c: 'var(--sun)' },
    { id: 'seffaf', name: 'Şeffaf plak / diş teli', note: 'Ortodonti', c: 'var(--violet)' },
    { id: 'cocuk', name: 'Çocuk ortodontisi', note: '6 yaş ve üzeri', c: 'var(--violet)' },
    { id: 'diseti', name: 'Dişeti tedavisi', note: 'Periodontoloji', c: 'var(--coral)' },
    { id: 'implant', name: 'İmplant / çekim', note: 'Cerrahi', c: 'var(--coral)' },
    { id: 'estetik', name: 'Kaplama / beyazlatma', note: 'Estetik', c: 'var(--mint)' },
    { id: 'genel', name: 'Ağrı, dolgu, kanal', note: 'Genel', c: 'var(--lilac)' },
    { id: 'kontrol', name: 'Kontrol randevusu', note: 'Mevcut hasta', c: 'var(--lilac)' }
  ];
  var GUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  // Google işletme profili: Pzt–Cmt 10:00–19:00 (son slot 18:30)
  function hours() { return [600, 1140]; }
  var STEP = 30, BUFFER = 60;

  var form = $('#wizard'), steps = $$('.step', form), fill = $('#wiz-fill'), msg = $('#wiz-msg');
  var next = $('#next'), back = $('#back'), done = $('#done'), nav = $('#wiz-nav');
  var cur = 1, st = { service: null, day: null, slot: null };

  function radio(cls, name, val, inner, checked) {
    var id = name + '-' + val, w = document.createElement('div');
    w.className = cls;
    w.innerHTML = '<input type="radio" name="' + name + '" id="' + id + '" value="' + val + '"' + (checked ? ' checked' : '') + '><label for="' + id + '">' + inner + '</label>';
    return w;
  }
  function renderServices() {
    var box = $('#o-service'); box.innerHTML = '';
    SERVICES.forEach(function (s) {
      var el = radio('opt', 'service', s.id, '<i style="--oc:' + s.c + '"></i><span>' + esc(s.name) + '<small>' + esc(s.note) + '</small></span>', st.service === s.id);
      box.appendChild(el);
    });
  }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function nowMin() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function days() {
    var out = [], base = new Date(); base.setHours(0, 0, 0, 0);
    for (var i = 0; out.length < 12 && i < 21; i++) {
      var d = new Date(base.getTime() + i * 864e5);
      if (d.getDay() === 0) continue;
      if (i === 0 && nowMin() + BUFFER > hours(d)[1] - STEP) continue;
      out.push(d);
    }
    return out;
  }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function renderDays() {
    var box = $('#o-day'), list = days(); box.innerHTML = '';
    if (!st.day || !list.some(function (d) { return key(d) === st.day; })) { st.day = key(list[0]); st.slot = null; }
    list.forEach(function (d, i) {
      var lbl = (i === 0 && key(d) === key(new Date())) ? 'Bugün' : GUN[d.getDay()].slice(0, 3);
      box.appendChild(radio('day', 'day', key(d), '<small>' + lbl + '</small><b>' + d.getDate() + '</b><small>' + AY[d.getMonth()].slice(0, 3) + '</small>', st.day === key(d)));
    });
    renderSlots();
  }
  function renderSlots() {
    var box = $('#o-slot'); box.innerHTML = '';
    var d = parse(st.day), h = hours(d), min = key(d) === key(new Date()) ? nowMin() + BUFFER : 0, any = false;
    for (var m = h[0]; m < h[1]; m += STEP) {
      if (m < min) continue;
      var t = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2);
      box.appendChild(radio('slot', 'slot', t, t, st.slot === t)); any = true;
    }
    if (!any) box.innerHTML = '<p class="hint">Bu gün için uygun saat kalmadı.</p>';
  }
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'service') { st.service = t.value; msg.textContent = ''; }
    if (t.name === 'day') { st.day = t.value; st.slot = null; renderSlots(); }
    if (t.name === 'slot') { st.slot = t.value; msg.textContent = ''; }
  });

  function setErr(id, text, input) { $('#' + id).textContent = text || ''; input.setAttribute('aria-invalid', text ? 'true' : 'false'); }
  function phone(v) { var d = String(v).replace(/\D/g, ''); if (d.indexOf('90') === 0 && d.length === 12) d = d.slice(2); if (d.charAt(0) === '0') d = d.slice(1); return d; }
  function valid(s) {
    if (s === 1 && !st.service) { msg.textContent = 'Lütfen bir konu seçin.'; return false; }
    if (s === 2 && !form.querySelector('input[name=slot]:checked')) { msg.textContent = 'Lütfen bir saat seçin.'; return false; }
    if (s === 3) {
      var ok = true, ad = $('#f-ad'), tel = $('#f-tel'), kv = $('#f-kvkk'), v = ad.value.trim();
      if (v.length < 3 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(v)) { setErr('e-ad', 'Lütfen adınızı ve soyadınızı yazın.', ad); ok = false; } else setErr('e-ad', '', ad);
      if (!/^[2-5]\d{9}$/.test(phone(tel.value))) { setErr('e-tel', 'Geçerli bir telefon yazın (ör. 0532 123 45 67).', tel); ok = false; } else setErr('e-tel', '', tel);
      if (!kv.checked) { setErr('e-kvkk', 'Devam etmek için aydınlatma metnini onaylayın.', kv); ok = false; } else setErr('e-kvkk', '', kv);
      if (!ok) { var f = form.querySelector('[aria-invalid=true]'); if (f) f.focus(); }
      return ok;
    }
    return true;
  }
  function go(s) {
    cur = s; msg.textContent = '';
    if (s === 2) renderDays();
    steps.forEach(function (el) { el.hidden = Number(el.dataset.step) !== s; });
    fill.style.width = (s / 3 * 100) + '%';
    back.hidden = s === 1;
    next.textContent = s === 3 ? 'Talebi hazırla' : 'Devam';
  }
  function focusStep() { var f = steps[cur - 1].querySelector('input:checked, input, select'); if (f) f.focus({ preventScroll: true }); }
  next.addEventListener('click', function () {
    if (!valid(cur)) return;
    if (cur < 3) { go(cur + 1); focusStep(); } else finish();
  });
  back.addEventListener('click', function () { go(cur - 1); focusStep(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); next.click(); });

  function finish() {
    var s = SERVICES.filter(function (x) { return x.id === st.service; })[0], d = parse(st.day);
    var rows = [
      ['Konu', s.name],
      ['Tercih', d.getDate() + ' ' + AY[d.getMonth()] + ' ' + GUN[d.getDay()] + ', ' + st.slot],
      ['Hekim', $('#f-hekim').value],
      ['Ad soyad', $('#f-ad').value.trim()],
      ['Telefon', '0' + phone($('#f-tel').value)]
    ];
    $('#summary').innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    var text = 'Merhaba, web sitesi üzerinden randevu talebi oluşturdum.\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') + '\nUygunluğa göre dönüşünüzü bekliyorum.';
    $('#wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
    steps.forEach(function (el) { el.hidden = true; });
    nav.hidden = true; fill.style.width = '100%'; done.hidden = false; done.focus();
  }
  $('#new-req').addEventListener('click', function () {
    form.reset(); st = { service: null, day: null, slot: null };
    ['e-ad', 'e-tel', 'e-kvkk'].forEach(function (id) { $('#' + id).textContent = ''; });
    done.hidden = true; nav.hidden = false; renderServices(); go(1); focusStep();
  });

  /* Tedavi kartlarından ön seçim */
  var PICK = { seffaf: 'seffaf', diseti: 'diseti', estetik: 'estetik', genel: 'genel' };
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      st.service = PICK[a.dataset.pick]; done.hidden = true; nav.hidden = false; renderServices(); go(1);
      setTimeout(focusStep, 500);
    });
  });

  renderServices(); go(1);

  /* Harita */
  $('#map-load').addEventListener('click', function () {
    var m = $('#map');
    m.innerHTML = '<iframe title="Kozmikdent konumu" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=' +
      encodeURIComponent('Ergene Apartmanı, Meşrutiyet Cd. 20, Çankaya, Ankara') + '&output=embed"></iframe>';
    m.classList.add('is-loaded');
  });

  $('#yil').textContent = new Date().getFullYear();
})();

/* Kozmikdent — etkileşimler: menü, sekmeler, randevu sihirbazı, harita (bağımlılıksız) */
(function () {
  'use strict';
  var WA_NUMBER = '905465453977';

  /* ---------- Hareket dili (reduced-motion'da hiç çalışmaz) ---------- */
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  var band = document.querySelector('.band');
  if (band) band.addEventListener('click', function () { band.classList.toggle('is-paused'); });
  if (root.classList.contains('js-motion')) {
    root.classList.add('motion-live');
    var ready = function () { root.classList.add('is-ready'); };
    requestAnimationFrame(function () { requestAnimationFrame(ready); });
    setTimeout(ready, 600); /* rAF çalışmazsa (arka plan sekmesi, bazı webview) içerik yine görünür */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal], .steps'), function (n) { io.observe(n); });
    /* Yörüngede dolaşan uydu (logodaki yörünge noktası) */
    var dot = document.querySelector('.orbit-dot');
    if (dot) {
      var NS = 'http://www.w3.org/2000/svg';
      var mo = document.createElementNS(NS, 'animateMotion');
      mo.setAttribute('dur', '46s');
      mo.setAttribute('repeatCount', '3'); mo.setAttribute('fill', 'freeze');
      mo.setAttribute('path', 'M1380 330 A620 190 0 1 1 140 330 A620 190 0 1 1 1380 330');
      dot.setAttribute('cx', '0'); dot.setAttribute('cy', '0');
      dot.appendChild(mo);
    }
  }

  /* ---------- Mobil menü ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- Sekmeler (WAI-ARIA tabs) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role=tab]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ---------- Veri ---------- */
  var DOCTORS = {
    ozan: { name: 'Uzm. Dt. Ozan Acar', role: 'Ortodonti Uzmanı' },
    irem: { name: 'Uzm. Dt. İrem Aşkın Acar', role: 'Dişeti Hastalıkları ve Cerrahisi Uzmanı' },
    meltem: { name: 'Dt. Meltem Güçlü', role: 'Diş Hekimi' },
    any: { name: 'Fark etmez', role: 'Klinik uygun hekime yönlendirsin' }
  };
  var GROUP_DOCTOR = { ortodonti: 'ozan', periodontoloji: 'irem', estetik: null, genel: 'meltem' };
  var SERVICES = [
    { id: 'muayene', name: 'Muayene / emin değilim', note: 'İlk değerlendirme', group: 'genel' },
    { id: 'seffaf-plak', name: 'Şeffaf plak', note: 'Ortodonti', group: 'ortodonti' },
    { id: 'dis-teli', name: 'Diş teli', note: 'Ortodonti', group: 'ortodonti' },
    { id: 'cocuk-orto', name: 'Çocuk ortodontisi', note: '6 yaş ve üzeri', group: 'ortodonti' },
    { id: 'diseti', name: 'Dişeti tedavisi', note: 'Kanama, çekilme', group: 'periodontoloji' },
    { id: 'implant', name: 'İmplant', note: 'Eksik diş', group: 'periodontoloji' },
    { id: 'cekim', name: 'Diş çekimi', note: 'Gömülü / yirmi yaş', group: 'periodontoloji' },
    { id: 'kaplama', name: 'Kaplama / gülüş tasarımı', note: 'Estetik ve protez', group: 'estetik' },
    { id: 'beyazlatma', name: 'Diş beyazlatma', note: 'Estetik', group: 'estetik' },
    { id: 'kanal', name: 'Ağrı / kanal tedavisi', note: 'Genel', group: 'genel' },
    { id: 'dolgu', name: 'Dolgu ve kontrol', note: 'Genel', group: 'genel' },
    { id: 'plak', name: 'Gece / sporcu plağı', note: 'Koruyucu', group: 'genel' }
  ];
  var DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  var MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var OPEN_MIN = 10 * 60, LAST_SLOT_MIN = 18 * 60 + 30, STEP_MIN = 30, BUFFER_MIN = 60;

  /* ---------- Randevu sihirbazı ---------- */
  var form = document.getElementById('wizard');
  if (!form) return;
  var steps = Array.prototype.slice.call(form.querySelectorAll('.wiz-step'));
  var progress = Array.prototype.slice.call(form.querySelectorAll('.wiz-progress li'));
  var btnNext = document.getElementById('wiz-next');
  var btnBack = document.getElementById('wiz-back');
  var live = document.getElementById('wiz-live');
  var done = document.getElementById('wiz-done');
  var navBar = form.querySelector('.wiz-nav');
  var current = 1;
  var state = { service: null, doctor: null, day: null, slot: null };

  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function choice(name, value, title, sub, checked) {
    var id = name + '-' + value;
    var wrap = el('div', { 'class': 'choice' });
    var input = el('input', { type: 'radio', name: name, id: id, value: value });
    if (checked) input.checked = true;
    wrap.appendChild(input);
    wrap.appendChild(el('label', { 'for': id }, '<b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '')));
    return wrap;
  }

  function renderServices(priorityGroup) {
    var box = document.getElementById('choice-service');
    box.innerHTML = '';
    var list = SERVICES.slice();
    if (priorityGroup) {
      list.sort(function (a, b) { return (b.group === priorityGroup) - (a.group === priorityGroup); });
    }
    list.forEach(function (s) { box.appendChild(choice('service', s.id, s.name, s.note, state.service === s.id)); });
  }
  function renderDoctors() {
    var box = document.getElementById('choice-doctor');
    box.innerHTML = '';
    var svc = SERVICES.filter(function (s) { return s.id === state.service; })[0];
    var rec = svc && svc.id !== 'muayene' ? GROUP_DOCTOR[svc.group] : null;
    var order = ['any', 'ozan', 'irem', 'meltem'];
    if (rec) { order = [rec].concat(order.filter(function (d) { return d !== rec; })); }
    if (!state.doctor) state.doctor = rec || 'any';
    order.forEach(function (d) {
      var sub = DOCTORS[d].role + (d === rec ? ' · Bu tedavi için önerilen' : '');
      box.appendChild(choice('doctor', d, DOCTORS[d].name, sub, state.doctor === d));
    });
  }
  function minutesNow() { var n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
  function sameDay(a, b) { return a.toDateString() === b.toDateString(); }
  function availableDays() {
    var out = [], d = new Date(); d.setHours(0, 0, 0, 0);
    var today = new Date();
    for (var i = 0; out.length < 12 && i < 21; i++) {
      var day = new Date(d.getTime() + i * 86400000);
      if (day.getDay() === 0) continue; // Pazar kapalı
      if (sameDay(day, today) && minutesNow() + BUFFER_MIN > LAST_SLOT_MIN) continue;
      out.push(day);
    }
    return out;
  }
  function dayKey(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function renderDays() {
    var box = document.getElementById('choice-day');
    box.innerHTML = '';
    var days = availableDays();
    if (!state.day || !days.some(function (d) { return dayKey(d) === state.day; })) state.day = dayKey(days[0]);
    days.forEach(function (d, i) {
      var title = String(d.getDate());
      var sub = (i === 0 && sameDay(d, new Date()) ? 'Bugün' : DAYS_TR[d.getDay()].slice(0, 3)) + ' · ' + MONTHS_TR[d.getMonth()].slice(0, 3);
      box.appendChild(choice('day', dayKey(d), title, sub, state.day === dayKey(d)));
    });
    renderSlots();
  }
  function renderSlots() {
    var box = document.getElementById('choice-slot');
    box.innerHTML = '';
    var isToday = state.day === dayKey(new Date());
    var min = isToday ? minutesNow() + BUFFER_MIN : 0;
    var any = false;
    for (var m = OPEN_MIN; m <= LAST_SLOT_MIN; m += STEP_MIN) {
      if (m < min) continue;
      var t = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
      box.appendChild(choice('slot', t, t, null, state.slot === t));
      any = true;
    }
    if (!any) box.appendChild(el('p', { 'class': 'hint' }, 'Bu gün için uygun saat kalmadı, başka bir gün seçin.'));
  }
  function dayLabel(key) {
    var p = key.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.getDate() + ' ' + MONTHS_TR[d.getMonth()] + ' ' + DAYS_TR[d.getDay()];
  }

  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'service') { state.service = t.value; state.doctor = null; }
    if (t.name === 'doctor') state.doctor = t.value;
    if (t.name === 'day') { state.day = t.value; state.slot = null; renderSlots(); }
    if (t.name === 'slot') state.slot = t.value;
  });

  function setErr(id, msg, input) {
    document.getElementById(id).textContent = msg || '';
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function normPhone(v) {
    var d = String(v).replace(/\D/g, '');
    if (d.indexOf('90') === 0 && d.length === 12) d = d.slice(2);
    if (d.charAt(0) === '0') d = d.slice(1);
    return d;
  }
  function validate(step) {
    if (step === 1 && !state.service) { live.textContent = 'Lütfen bir tedavi seçin.'; flash('choice-service'); return false; }
    if (step === 2 && !state.doctor) { live.textContent = 'Lütfen hekim tercihi seçin.'; return false; }
    if (step === 3 && !form.querySelector('input[name=slot]:checked')) { live.textContent = 'Lütfen bir saat seçin.'; flash('choice-slot'); return false; }
    if (step === 4) {
      var ok = true;
      var ad = document.getElementById('f-ad'), tel = document.getElementById('f-tel'), kv = document.getElementById('f-kvkk');
      var adV = ad.value.trim();
      if (adV.length < 3 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(adV)) { setErr('e-ad', 'Lütfen adınızı ve soyadınızı yazın.', ad); ok = false; } else setErr('e-ad', '', ad);
      var p = normPhone(tel.value);
      if (!/^[2-5]\d{9}$/.test(p)) { setErr('e-tel', 'Geçerli bir telefon numarası yazın (ör. 0532 123 45 67).', tel); ok = false; } else setErr('e-tel', '', tel);
      if (!kv.checked) { setErr('e-kvkk', 'Devam etmek için aydınlatma metnini onaylayın.', kv); ok = false; } else setErr('e-kvkk', '', kv);
      if (!ok) { var first = form.querySelector('[aria-invalid=true]'); if (first) first.focus(); }
      return ok;
    }
    return true;
  }
  function flash(id) {
    var box = document.getElementById(id);
    box.style.outline = '2px solid #B3261E'; box.style.outlineOffset = '4px';
    setTimeout(function () { box.style.outline = ''; }, 1400);
  }

  function go(step) {
    current = step;
    if (step === 2) renderDoctors();
    if (step === 3) renderDays();
    steps.forEach(function (s) { s.hidden = Number(s.dataset.step) !== step; });
    progress.forEach(function (p, i) {
      p.classList.toggle('is-active', i + 1 === step);
      p.classList.toggle('is-done', i + 1 < step);
    });
    btnBack.hidden = step === 1;
    btnNext.textContent = step === 4 ? 'Talebi hazırla' : 'Devam';
    live.textContent = '';
  }
  function focusStep() {
    var f = steps[current - 1].querySelector('input:checked, input, textarea');
    if (f) f.focus({ preventScroll: true });
  }

  btnNext.addEventListener('click', function () {
    if (!validate(current)) return;
    if (current < 4) { go(current + 1); focusStep(); return; }
    finish();
  });
  btnBack.addEventListener('click', function () { if (current > 1) { go(current - 1); focusStep(); } });

  function finish() {
    var svc = SERVICES.filter(function (s) { return s.id === state.service; })[0];
    var ad = document.getElementById('f-ad').value.trim();
    var tel = '0' + normPhone(document.getElementById('f-tel').value);
    var not = document.getElementById('f-not').value.trim();
    var rows = [
      ['Tedavi', svc.name],
      ['Hekim', DOCTORS[state.doctor].name],
      ['Tercih', dayLabel(state.day) + ', ' + state.slot],
      ['Ad soyad', ad],
      ['Telefon', tel]
    ];
    if (not) rows.push(['Not', not]);
    var sum = document.getElementById('summary');
    sum.innerHTML = rows.map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('');
    var msg = 'Merhaba, web sitesi üzerinden randevu talebi oluşturdum.\n' +
      rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
      '\nUygunluğa göre dönüşünüzü bekliyorum.';
    document.getElementById('wa-send').href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
    steps.forEach(function (s) { s.hidden = true; });
    form.querySelector('.wiz-progress').hidden = true;
    navBar.hidden = true;
    done.hidden = false;
    done.focus();
  }
  document.getElementById('wiz-reset').addEventListener('click', function () {
    form.reset();
    state = { service: null, doctor: null, day: null, slot: null };
    ['e-ad', 'e-tel', 'e-kvkk'].forEach(function (id) { document.getElementById(id).textContent = ''; });
    done.hidden = true; navBar.hidden = false; form.querySelector('.wiz-progress').hidden = false;
    renderServices(); go(1); focusStep();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); btnNext.click(); });

  /* Hero hızlı başlangıç */
  Array.prototype.forEach.call(document.querySelectorAll('[data-quick]'), function (b) {
    b.addEventListener('click', function () {
      var g = b.getAttribute('data-quick');
      done.hidden = true; navBar.hidden = false; form.querySelector('.wiz-progress').hidden = false;
      state = { service: null, doctor: null, day: null, slot: null };
      if (g === 'muayene') { state.service = 'muayene'; renderServices(); go(2); }
      else { renderServices(g); go(1); }
      document.getElementById('randevu').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setTimeout(focusStep, 450);
    });
  });

  renderServices();
  go(1);

  /* ---------- Harita (tıkla-yükle) ---------- */
  var mapBtn = document.getElementById('map-load');
  if (mapBtn) mapBtn.addEventListener('click', function () {
    var map = document.getElementById('map');
    var q = encodeURIComponent('Ergene Apartmanı, Meşrutiyet Cd. 20, Çankaya, Ankara');
    map.innerHTML = '<iframe title="Kozmikdent konum haritası" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=' + q + '&output=embed"></iframe>';
    map.classList.add('is-loaded');
  });

  var y = document.getElementById('yil'); if (y) y.textContent = new Date().getFullYear();
})();

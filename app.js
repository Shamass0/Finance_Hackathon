/* Rent Red Flags v3: screens, theme and motion.
   Content comes from window.RRF_DATA, all logic from window.RRF (logic.js). */
(function () {
  'use strict';

  var D = window.RRF_DATA;
  var R = window.RRF;
  var root = document.documentElement;
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var state = R.loadState();
  var compareSel = [];          // ids ticked on the dashboard
  var sortMode = 'match';       // match | cheap | safe
  var addPhotos = [];           // photos picked on the add screen
  var timers = {};              // feedback timers, cleared on route change

  /* ---------- theme (light / dark) ---------- */

  var THEME_KEY = 'rrf-theme';
  var darkMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function storedTheme() {
    try { var t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : null; } catch (e) { return null; }
  }
  function isDark() { return root.getAttribute('data-theme') === 'dark'; }

  function applyTheme(t, persist) {
    root.setAttribute('data-theme', t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#151517' : '#f2f0ec');
    if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* private mode: not saved */ } }
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="theme"]'), function (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.innerHTML = themeIcon();
    });
  }
  function themeIcon() { return '<span aria-hidden="true">' + (isDark() ? '☀️' : '🌙') + '</span>'; }
  function themeBtn() {
    return '<button type="button" class="icon-btn" data-action="theme" aria-label="Dark mode" aria-pressed="' + isDark() + '">' + themeIcon() + '</button>';
  }
  // follow the system setting until the user picks one
  if (darkMq) {
    var onSys = function (e) { if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light', false); };
    if (darkMq.addEventListener) darkMq.addEventListener('change', onSys); else if (darkMq.addListener) darkMq.addListener(onSys);
  }

  /* ---------- motion: ghost slide-ins, diagonal image reveal, scroll-lit text ---------- */

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io = null;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    root.classList.add('motion');
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        // reveal when visible, or when already scrolled past (so nothing stays hidden above)
        if (en.isIntersecting || en.boundingClientRect.bottom < 0) showEl(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    // fallback: a fast scroll or a jump can skip an element without any observer callback
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        Array.prototype.forEach.call(app.querySelectorAll('.reveal:not(.in), .lit:not(.on), .img-reveal:not(.in)'), function (el) {
          var t = el.classList.contains('img-reveal') ? el.parentElement : el;
          if (t.getBoundingClientRect().top < window.innerHeight) showEl(t);
        });
      });
    }, { passive: true });
  }

  function showEl(t) {
    if (t.classList.contains('lit')) t.classList.add('on');
    if (t.classList.contains('reveal')) t.classList.add('in');
    // images are watched through their parent: a fully clipped element never "intersects"
    Array.prototype.forEach.call(t.children, function (c) { if (c.classList.contains('img-reveal')) c.classList.add('in'); });
    if (io) io.unobserve(t);
  }

  function animate() {
    if (!io) return;
    io.disconnect();
    Array.prototype.forEach.call(app.querySelectorAll('.reveal:not(.in), .lit:not(.on)'), function (el) { io.observe(el); });
    Array.prototype.forEach.call(app.querySelectorAll('.img-reveal:not(.in)'), function (el) { io.observe(el.parentElement); });
  }

  function litHtml(text) {
    return '<p class="lit">' + text.split(' ').map(function (w, i) {
      return '<span class="w" style="--i:' + i + '">' + esc(w) + '</span>';
    }).join(' ') + '</p>';
  }

  /* ---------- small helpers ---------- */

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function has(v) { return v !== null && v !== undefined && v !== ''; }
  function euro(n) { return has(n) ? '€' + Math.round(Number(n)).toLocaleString('en') : '—'; }
  function findFlat(id) { return state.flats.filter(function (f) { return f.id === id; })[0]; }
  function setTimer(key, fn, ms) { clearTimeout(timers[key]); timers[key] = setTimeout(fn, ms); }
  function clearTimers() { Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); }); timers = {}; }
  function go(hash) { location.hash = hash; }
  function worries() { return state.prefs ? state.prefs.worries : []; }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove('show'); }, 3200);
  }

  function save() {
    var ok = R.saveState(state);
    if (!ok) toast('Could not save: your browser storage is full. Try fewer photos or delete an old flat.');
    return ok;
  }

  /* ---------- tap-to-learn words ---------- */

  // Escapes `text` and adds an ⓘ button after the first match of each glossary word.
  // `used` is shared by all texts of one item, so each word gets one ⓘ per card.
  function gloss(text, used) {
    text = String(text == null ? '' : text);
    var hits = [];
    (D.glossary || []).forEach(function (g) {
      if (used[g.id]) return;
      var m = g.match.exec(text);
      if (m) hits.push({ g: g, i: m.index, end: m.index + m[0].length });
    });
    hits.sort(function (a, b) { return a.i - b.i; });
    var out = '', at = 0;
    hits.forEach(function (h) {
      if (h.i < at) return; // overlaps an earlier word
      used[h.g.id] = true;
      var word = text.slice(h.i, h.end);
      out += esc(text.slice(at, h.i)) + '<span class="gl">' + esc(word) +
        '<button type="button" class="gl-btn" data-term="' + esc(h.g.id) + '" aria-expanded="false" aria-controls="glossPop"' +
        ' aria-label="What does ' + esc(h.g.term.toLowerCase()) + ' mean?"><span aria-hidden="true">ⓘ</span></button></span>';
      at = h.end;
    });
    return out + esc(text.slice(at));
  }

  var glossPop = document.createElement('div');
  glossPop.id = 'glossPop';
  glossPop.className = 'gloss-pop';
  glossPop.setAttribute('aria-live', 'polite');
  glossPop.hidden = true;
  document.body.appendChild(glossPop);
  var glossBtn = null;

  function closeGloss(refocus) {
    if (!glossBtn) return;
    var b = glossBtn;
    glossBtn = null;
    b.setAttribute('aria-expanded', 'false');
    b.removeAttribute('aria-describedby');
    glossPop.hidden = true;
    glossPop.innerHTML = '';
    if (refocus && document.body.contains(b)) b.focus();
  }

  function openGloss(btn) {
    var g = (D.glossary || []).filter(function (x) { return x.id === btn.dataset.term; })[0];
    if (!g) return;
    closeGloss(false);
    glossBtn = btn;
    glossPop.innerHTML = '<p id="glossText"><b>' + esc(g.term) + ':</b> ' + esc(g.text) + '</p>';
    glossPop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-describedby', 'glossText');
    // keep the bubble inside the screen, below the word (or above it near the bottom)
    var vw = document.documentElement.clientWidth;
    var w = Math.min(300, vw - 24);
    glossPop.style.width = w + 'px';
    var r = btn.getBoundingClientRect();
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, vw - w - 12));
    var top = r.bottom + 8;
    var h = glossPop.offsetHeight;
    if (top + h > window.innerHeight - 8 && r.top - h - 8 > 8) top = r.top - h - 8;
    glossPop.style.left = (left + window.pageXOffset) + 'px';
    glossPop.style.top = (top + window.pageYOffset) + 'px';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.gl-btn');
    if (b) {
      if (glossBtn === b) closeGloss(false); else openGloss(b);
      return;
    }
    if (glossBtn && !glossPop.contains(e.target)) closeGloss(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && glossBtn) { e.preventDefault(); closeGloss(true); }
  });
  var glossW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth !== glossW) { glossW = window.innerWidth; closeGloss(false); }
  });

  function topbar(opts) {
    opts = opts || {};
    var back = opts.back ? '<a class="btn icon-btn" href="' + opts.back + '" aria-label="Back"><span aria-hidden="true">←</span></a>' : '';
    return '<div class="topbar">' + back +
      '<a class="brand" href="#home">Rent Red Flags<span aria-hidden="true">&nbsp;🚩</span></a>' +
      themeBtn() +
      '<a class="btn icon-btn" href="#prefs" aria-label="Preferences"><span aria-hidden="true">⚙️</span></a></div>';
  }

  function countsHtml(flat) {
    var c = R.counts(flat);
    if (!c.answered) return '<span class="not-checked">Contract not checked</span>';
    var partial = c.answered < c.total ? ' <span>(' + c.answered + '/' + c.total + ')</span>' : '';
    return '<span class="counts"><span class="sr-only">Contract: ' + c.green + ' OK, ' + c.yellow + ' unclear, ' + c.red + (c.red === 1 ? ' red flag' : ' red flags') + '</span>' +
      '<span aria-hidden="true">🟢 ' + c.green + '</span><span aria-hidden="true">🟡 ' + c.yellow + '</span><span aria-hidden="true">🔴 ' + c.red + '</span>' + partial + '</span>';
  }

  function priceInfo(flat) {
    var pv = R.priceVerdict(flat);
    var pill = '<span class="pill pv-' + esc(pv.verdict) + '">' + esc(pv.label) + ' <span class="est">· estimate</span></span>';
    var eurM2 = has(pv.eurM2) && isFinite(pv.eurM2) ? '€' + Number(pv.eurM2).toFixed(1) + '/m²' : '';
    return { pv: pv, pill: pill, eurM2: eurM2 };
  }

  function matchPct(flat) {
    var m = R.match(flat, state.prefs);
    return { m: m, text: m.pct == null ? '—' : m.pct + '%' };
  }

  // "Kaunas · Žaliakalnis"
  function placeLine(flat) {
    return [flat.city ? R.cityName(flat.city) : '', R.districtName(flat.district)].filter(Boolean).join(' · ');
  }

  // first photo, or a dark architectural placeholder
  function mediaHtml(flat) {
    var p = flat.photos && flat.photos[0];
    if (p) return '<img src="' + esc(p) + '" alt="">';
    var h = 0;
    String(flat.id).split('').forEach(function (ch) { h = (h + ch.charCodeAt(0)) % 3; });
    return '<span class="arch v' + h + '"></span>';
  }

  // outside link only: no crime data is fetched, scored or shown
  function safetyLink() {
    // the bare maps.ird.lt address returns 403; this is IRD's public gallery of crime maps
    return '<a class="safety-link" href="https://maps.ird.lt/arcgis/apps/MinimalGallery/index.html?appid=69b89da3ffab452cbb7338db9437db8d" target="_blank" rel="noopener">' +
      '<span aria-hidden="true">🛡️</span> Check district safety <span aria-hidden="true">↗</span>' +
      '<span class="sr-only"> (opens in a new tab)</span></a>';
  }

  function flatTitle(flat) { return flat.street || R.districtName(flat.district) || 'Flat'; }

  function cityOptions(selected, placeholder) {
    return (placeholder ? '<option value="">' + placeholder + '</option>' : '') + D.cities.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
  }

  /* ---------- router ---------- */

  function parseHash() {
    var h = location.hash.replace(/^#/, '');
    var parts = h.split('?');
    var query = {};
    (parts[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var p = kv.split('=');
      query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    var seg = parts[0].split('/');
    return { name: seg[0], id: seg[1] ? decodeURIComponent(seg[1]) : null, query: query };
  }

  function route() {
    clearTimers();
    closeGloss(false);
    var r = parseHash();
    if (!state.prefs && r.name !== 'prefs') { location.replace('#prefs'); return; }
    delete app.dataset.flat;
    if (r.name === 'prefs') renderPrefs();
    else if (r.name === 'add') renderAdd();
    else if (r.name === 'flat' && findFlat(r.id)) renderFlat(findFlat(r.id), r.query.tab);
    else if (r.name === 'compare') renderCompare(r.query.ids ? r.query.ids.split(',') : compareSel);
    else if (r.name !== 'home' && r.name !== '') { location.replace('#home'); return; }
    else renderHome();
    animate();
    var panel = r.name === 'flat' && r.query.tab ? document.getElementById('tabsBar') : null;
    window.scrollTo(0, panel ? panel.getBoundingClientRect().top + window.pageYOffset - 16 : 0);
    var h = app.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function nightHero(back, eyebrow, titleHtml, sub) {
    return '<header class="band band-night"><div class="wrap">' + topbar(back ? { back: back } : {}) +
      '<p class="eyebrow">' + eyebrow + '</p>' +
      '<h1 class="display reveal">' + titleHtml + '</h1>' +
      (sub ? '<p class="lead">' + sub + '</p>' : '') + '</div></header>';
  }

  /* ---------- [1] preferences ---------- */

  function districtChips(cityId, selected) {
    if (!cityId) return '<p class="small muted">Choose a city first to pick districts.</p>';
    return R.districtsOf(cityId).map(function (d) {
      return '<label class="chip"><input type="checkbox" name="districts" value="' + esc(d.id) + '"' +
        (selected.indexOf(d.id) > -1 ? ' checked' : '') + '>' + esc(d.name) + '</label>';
    }).join('');
  }

  function renderPrefs() {
    var p = state.prefs || { city: null, worries: [], districts: [], maxRent: '', m2Min: '', m2Max: '', rooms: 1, type: 'any', income: '' };
    var first = !state.prefs;
    var worryHtml = D.worries.map(function (w) {
      return '<label class="check-tile"><input type="checkbox" name="worries" value="' + esc(w.id) + '"' +
        (p.worries.indexOf(w.id) > -1 ? ' checked' : '') + '><span class="em" aria-hidden="true">' + esc(w.emoji) +
        '</span><span>' + esc(w.label) + '</span></label>';
    }).join('');
    var types = [{ id: 'flat', label: 'Flat' }, { id: 'house', label: 'House' }, { id: 'coliving', label: 'Co-living' }, { id: 'any', label: 'Any' }];
    var typeHtml = types.map(function (t) {
      return '<label><input type="radio" name="type" value="' + t.id + '"' + (p.type === t.id ? ' checked' : '') + '>' + t.label + '</label>';
    }).join('');
    var roomOpts = [1, 2, 3, 4].map(function (n) {
      return '<option value="' + n + '"' + (Number(p.rooms) === n ? ' selected' : '') + '>' + n + (n === 4 ? '+' : '') + '</option>';
    }).join('');

    app.innerHTML =
      nightHero(first ? null : '#home', first ? 'Step 1 · Your preferences' : 'Preferences',
        'What are you <span class="grad">looking for?</span>', 'We use this to match flats and flag what matters to you.') +
      '<section class="band band-paper"><form class="wrap" id="prefsForm" novalidate>' +
      '<div class="card"><label class="field" for="p-city" style="margin:0"><span class="label">City *</span>' +
      '<select id="p-city" name="city" required aria-describedby="e-city">' + cityOptions(p.city, 'Choose a city') + '</select>' +
      '<span class="err" id="e-city"></span></label></div>' +
      '<div class="card"><fieldset><legend>Districts you like</legend><p class="legend-sub">Leave empty for any district in the city.</p>' +
      '<div class="chips" id="distChips">' + districtChips(p.city, p.districts) + '</div></fieldset></div>' +
      '<div class="card"><fieldset><legend>What worries you most?</legend><p class="legend-sub">Pick any. We will point these out first.</p>' +
      '<div class="worry-grid">' + worryHtml + '</div></fieldset></div>' +
      '<div class="card">' +
      '<label class="field"><span class="label">Monthly income after tax (€)</span><input type="number" inputmode="numeric" min="0" name="income" value="' + esc(p.income) + '" placeholder="Optional, e.g. 1200"></label>' +
      '<label class="field"><span class="label">Max rent, € per month</span><input type="number" inputmode="numeric" min="0" name="maxRent" value="' + esc(p.maxRent) + '" placeholder="e.g. 500"></label>' +
      '<div class="row2"><label class="field"><span class="label">Size from, m²</span><input type="number" inputmode="numeric" min="0" name="m2Min" value="' + esc(p.m2Min) + '" placeholder="e.g. 25"></label>' +
      '<label class="field"><span class="label">Size up to, m²</span><input type="number" inputmode="numeric" min="0" name="m2Max" value="' + esc(p.m2Max) + '" placeholder="e.g. 60"></label></div>' +
      '<label class="field"><span class="label">Minimum rooms</span><select name="rooms">' + roomOpts + '</select></label>' +
      '<fieldset><legend class="label">Type</legend><div class="seg">' + typeHtml + '</div></fieldset>' +
      '<p class="err" id="prefsErr" role="alert"></p></div>' +
      '<div style="margin-top:20px"><button type="submit" class="btn-solid btn-block">Save and start</button></div>' +
      '<div style="margin-top:10px"><button type="button" class="btn-outline btn-block" id="skipExample">Skip and try the example flat</button></div>' +
      '</form></section>';

    var citySel = document.getElementById('p-city');
    citySel.addEventListener('change', function () {
      // only districts of the chosen city stay selectable; others are cleared
      document.getElementById('distChips').innerHTML = districtChips(citySel.value, checkedValues(citySel.form, 'districts'));
      document.getElementById('e-city').textContent = '';
      citySel.removeAttribute('aria-invalid');
    });

    document.getElementById('prefsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var num = function (n) { return f[n].value === '' ? null : Number(f[n].value); };
      if (!f.city.value) {
        document.getElementById('e-city').textContent = 'Choose the city you are looking in.';
        f.city.setAttribute('aria-invalid', 'true');
        f.city.focus();
        return;
      }
      var prefs = {
        city: f.city.value,
        worries: checkedValues(f, 'worries'),
        districts: checkedValues(f, 'districts'),
        maxRent: num('maxRent'), m2Min: num('m2Min'), m2Max: num('m2Max'),
        income: num('income') != null && num('income') >= 0 ? num('income') : null,
        rooms: Number(f.rooms.value),
        type: (f.querySelector('input[name="type"]:checked') || { value: 'any' }).value
      };
      if (prefs.m2Min != null && prefs.m2Max != null && prefs.m2Min > prefs.m2Max) {
        document.getElementById('prefsErr').textContent = 'Size "from" should be smaller than size "up to".';
        return;
      }
      state.prefs = prefs;
      save();
      go('#home');
    });

    document.getElementById('skipExample').addEventListener('click', function () {
      var f = document.getElementById('prefsForm');
      var num = function (n) { var v = f[n].value; return v === '' || !isFinite(Number(v)) ? null : Number(v); };
      var city = f.city.value || 'vilnius';
      var prefs = {
        city: city,
        worries: checkedValues(f, 'worries'),
        districts: f.city.value ? checkedValues(f, 'districts') : [],
        maxRent: num('maxRent'), m2Min: num('m2Min'), m2Max: num('m2Max'),
        income: num('income') != null && num('income') >= 0 ? num('income') : null,
        rooms: Number(f.rooms.value) || 1,
        type: (f.querySelector('input[name="type"]:checked') || { value: 'any' }).value
      };
      // an impossible size range would break matching; drop it rather than block the shortcut
      if (prefs.m2Min != null && prefs.m2Max != null && prefs.m2Min > prefs.m2Max) { prefs.m2Min = null; prefs.m2Max = null; }
      state.prefs = prefs;
      save();
      addExample();
    });
  }

  function checkedValues(form, name) {
    return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (i) { return i.value; });
  }

  /* ---------- [2] dashboard ---------- */

  function sortedFlats() {
    var list = state.flats.slice();
    var by = {
      match: function (a, b) { return (R.match(b, state.prefs).pct || -1) - (R.match(a, state.prefs).pct || -1); },
      cheap: function (a, b) { return (Number(a.price) || 1e9) - (Number(b.price) || 1e9); },
      safe: function (a, b) {
        var ca = R.counts(a), cb = R.counts(b);
        // unchecked contracts go last
        if (!ca.answered !== !cb.answered) return ca.answered ? -1 : 1;
        return (ca.red - cb.red) || (ca.yellow - cb.yellow);
      }
    };
    return list.sort(by[sortMode]);
  }

  function renderHome() {
    compareSel = compareSel.filter(findFlat);
    var n = state.flats.length;
    var hero =
      '<header class="band band-paper home-hero"><div class="wrap">' + topbar() +
      '<p class="eyebrow">Check a flat before you sign</p>' +
      '<h1 style="margin-top:12px"><span class="giant grad reveal">' + n + '</span><span class="h1-sub reveal" style="--d:120ms">' +
      (n === 1 ? 'flat' : 'flats') + ' saved</span></h1>' +
      litHtml('Spot contract red flags, compare prices and know exactly what to ask the landlord before you sign.') +
      '<p class="fact small muted">27.4% of renters in Lithuania spend over 40% of their income on housing (<a href="https://ec.europa.eu/eurostat/databrowser/view/ilc_lvho07c/default/table?lang=en" target="_blank" rel="noopener">Eurostat 2023</a>).</p>' +
      '<nav class="actions" aria-label="Actions">' +
      '<a class="btn btn-outline" href="#add">Add a flat <span class="arr" aria-hidden="true">→</span></a>' +
      '<button type="button" class="btn-outline" data-action="compare"' + (compareSel.length >= 2 ? '' : ' aria-disabled="true"') + '>Compare <span class="arr" aria-hidden="true">⇄</span></button>' +
      '<a class="btn btn-outline" href="#prefs">Preferences <span class="arr" aria-hidden="true">→</span></a>' +
      '</nav></div></header>';

    var body;
    if (!n) {
      body = '<section class="band band-night home-list"><div class="wrap"><div class="card empty reveal">' +
        '<h2 class="h2">No flats yet</h2><p>Add a flat you found on aruodas.lt, or try the example to see how it works.</p>' +
        '<div class="stack"><button type="button" class="btn-solid" data-action="example">Try the example flat</button>' +
        '<a class="btn btn-outline" href="#add">Add a flat <span class="arr" aria-hidden="true">→</span></a></div></div></div></section>';
    } else {
      var items = sortedFlats().map(flatCard).join('');
      body = '<section class="band band-night home-list"><div class="wrap wrap-wide"><div class="section-head">' +
        '<h2 class="h2 reveal">Your flats</h2>' +
        '<label class="sort-row"><span class="sr-only">Sort flats by</span><select id="sortSel">' +
        opt('match', 'Best match') + opt('cheap', 'Cheapest') + opt('safe', 'Safest') + '</select></label></div>' +
        '<p class="small muted" style="margin:-6px 0 16px">Tick 2 or 3 flats to compare them.</p>' +
        '<ul class="fgrid">' + items + '</ul>' +
        '<div class="example-row"><button type="button" class="btn-outline" data-action="example">Try the example flat</button></div>' +
        '<div id="cmpCta"></div></div></section>';
    }
    app.innerHTML = hero + body;
    updateCompareCta();

    var sel = document.getElementById('sortSel');
    if (sel) sel.addEventListener('change', function () {
      sortMode = sel.value; renderHome(); animate();
      document.getElementById('sortSel').focus();
    });
  }

  function opt(v, label) { return '<option value="' + v + '"' + (sortMode === v ? ' selected' : '') + '>' + label + '</option>'; }

  function flatCard(flat, i) {
    var pi = priceInfo(flat);
    var mp = matchPct(flat);
    var title = flatTitle(flat);
    var sub = [has(flat.rooms) ? flat.rooms + (Number(flat.rooms) === 1 ? ' room' : ' rooms') : '', has(flat.m2) ? flat.m2 + ' m²' : '']
      .filter(Boolean).join(' · ');
    var checked = compareSel.indexOf(flat.id) > -1;
    var d = 'style="--d:' + (i % 3) * 90 + 'ms"';
    return '<li class="fcard reveal" ' + d + '>' +
      '<div class="fcard-media img-reveal" ' + d + ' aria-hidden="true">' + mediaHtml(flat) + '</div>' +
      '<button type="button" class="fcard-open" data-open="' + esc(flat.id) + '">' +
      '<span class="fcard-match"><b>' + mp.text + '</b> match</span>' +
      '<span class="fcard-body">' +
      '<span class="fcard-title">' + esc(title) + (flat.isExample ? ' <span class="small">(example)</span>' : '') + '</span>' +
      '<span class="fcard-place">' + esc(placeLine(flat)) + '</span>' +
      (sub ? '<span class="fcard-sub">' + esc(sub) + '</span>' : '') +
      '<span class="fcard-price">' + euro(flat.price) + ' <small>/ month</small></span>' +
      '<span class="fcard-sig">' + countsHtml(flat) + pi.pill + (pi.eurM2 ? '<span class="eurm2">' + esc(pi.eurM2) + '</span>' : '') + '</span>' +
      '</span></button>' +
      '<label class="fcard-cmp"><input type="checkbox" data-cmp="' + esc(flat.id) + '"' + (checked ? ' checked' : '') + '>' +
      '<span aria-hidden="true">Compare</span><span class="sr-only">Compare ' + esc(title) + '</span></label>' +
      '</li>';
  }

  function updateCompareCta() {
    var box = document.getElementById('cmpCta');
    var tile = app.querySelector('.actions [data-action="compare"]');
    if (tile) {
      if (compareSel.length >= 2) tile.removeAttribute('aria-disabled'); else tile.setAttribute('aria-disabled', 'true');
    }
    if (!box) return;
    box.innerHTML = compareSel.length >= 2
      ? '<button type="button" class="sticky-cta" data-action="compare">Compare ' + compareSel.length + ' flats <span aria-hidden="true">→</span></button>'
      : '';
  }

  // Adds the example flats that are not saved yet, then compares them side by side.
  function addExample() {
    function saved(key) { return state.flats.filter(function (f) { return f.isExample && f.exampleKey === key; })[0]; }
    var added = 0;
    D.exampleFlats.forEach(function (ex) {
      if (saved(ex.exampleKey)) return;
      var copy = JSON.parse(JSON.stringify(ex));
      copy.id = R.newId() + added;
      copy.createdAt = new Date().toISOString();
      copy.isExample = true;
      state.flats.push(copy);
      added++;
    });
    if (added && !save()) { state.flats.splice(state.flats.length - added, added); return; }
    var ids = D.exampleFlats.map(function (ex) { var f = saved(ex.exampleKey); return f && f.id; }).filter(Boolean);
    if (added) toast(added === 1 ? 'Added 1 example flat.' : 'Added ' + added + ' example flats.');
    if (ids.length >= 2) {
      compareSel = ids.slice(0, 3);
      go('#compare?ids=' + compareSel.map(encodeURIComponent).join(','));
    } else if (ids.length) {
      go('#flat/' + encodeURIComponent(ids[0]) + '?tab=result');
    }
  }

  /* ---------- [3] add a flat ---------- */

  function selectHtml(name, items, placeholder) {
    return '<select name="' + name + '" id="f-' + name + '">' + (placeholder == null ? '' : '<option value="">' + placeholder + '</option>') +
      items.map(function (it) {
        var v = typeof it === 'string' ? it : it.id;
        var l = typeof it === 'string' ? it : (it.label || it.name);
        return '<option value="' + esc(v) + '">' + esc(l) + '</option>';
      }).join('') + '</select>';
  }

  function districtOptions(cityId) {
    return '<option value="">Choose a district</option>' + R.districtsOf(cityId).map(function (d) {
      return '<option value="' + esc(d.id) + '">' + esc(d.name) + '</option>';
    }).join('');
  }

  function inputField(name, label, attrs, required) {
    return '<label class="field" for="f-' + name + '"><span class="label">' + label + (required ? ' *' : '') + '</span>' +
      '<input id="f-' + name + '" name="' + name + '" ' + attrs + (required ? ' required' : '') + ' aria-describedby="e-' + name + '">' +
      '<span class="err" id="e-' + name + '"></span></label>';
  }

  function renderAdd() {
    addPhotos = [];
    var num = 'type="number" inputmode="numeric" min="0"';
    var city = (state.prefs && state.prefs.city) || 'vilnius';
    app.innerHTML =
      nightHero('#home', 'New flat', 'Add a <span class="grad">flat</span>', 'Copy the details from the listing. Fields with * are required.') +
      '<section class="band band-paper">' +
      // the pasted text only fills the form below: it is never saved
      '<div class="wrap paste-wrap"><div class="card paste-card"><h2 class="h3">Paste the listing</h2>' +
      '<p class="small muted paste-help">Open the listing on aruodas.lt or skelbiu.lt, select all, copy, and paste here.</p>' +
      '<label class="field" for="pasteText"><span class="label">Listing text</span>' +
      '<textarea id="pasteText" rows="6" autocomplete="off" spellcheck="false" placeholder="e.g. Vilnius, Jeruzalė, Maumedžių g.&#10;3 kambariai · 73 m²&#10;890 € / mėn."></textarea></label>' +
      '<button type="button" class="btn-solid btn-block" id="autoFillBtn">Auto-fill <span aria-hidden="true">→</span></button>' +
      '<p class="paste-status" id="pasteStatus" role="status" aria-live="polite"></p></div></div>' +
      '<form class="wrap" id="addForm" novalidate>' +
      '<div class="card"><p class="label" id="photosLbl">Photos (optional, up to 3)</p>' +
      '<div class="photo-picker" id="photoPicker"></div>' +
      '<p class="err" id="photoErr" role="alert"></p></div>' +
      '<div class="card">' +
      '<div class="row2"><label class="field" for="f-city"><span class="label">City *</span>' +
      '<select name="city" id="f-city" aria-describedby="e-city">' + cityOptions(city) + '</select><span class="err" id="e-city"></span></label>' +
      '<label class="field" for="f-district"><span class="label">District *</span>' +
      '<select name="district" id="f-district" aria-describedby="e-district">' + districtOptions(city) + '</select>' +
      '<span class="err" id="e-district"></span></label></div>' +
      inputField('street', 'Street', 'type="text" autocomplete="off" placeholder="e.g. Savanorių pr. 12"', true) +
      '<div class="row2">' + inputField('price', 'Price, €/month', num, true) + inputField('deposit', 'Deposit, €', num, true) + '</div>' +
      '<div class="row2">' + inputField('m2', 'Size, m²', num + ' step="0.1"', true) + inputField('rooms', 'Rooms', num + ' step="1"', true) + '</div>' +
      '<div class="row2">' + inputField('floor', 'Floor', 'type="number" inputmode="numeric" step="1"', true) + inputField('floorsTotal', 'Floors in building', num + ' step="1"', true) + '</div>' +
      '<details class="more"><summary>More details</summary>' +
      inputField('availableFrom', 'Available from', 'type="date"') +
      '<div class="row2">' + inputField('minLeaseMonths', 'Min. lease, months', num) + inputField('maxPeople', 'Max people', num) + '</div>' +
      '<div class="row2"><label class="field" for="f-pets"><span class="label">Pets allowed</span>' +
      selectHtml('pets', [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }, { id: 'depends', label: 'Depends' }], 'Not stated') + '</label>' +
      '<label class="field" for="f-declaration"><span class="label">Address declaration</span>' +
      selectHtml('declaration', [{ id: 'yes', label: 'Allowed' }, { id: 'no', label: 'Not allowed' }], 'Not stated') + '</label></div>' +
      '<div class="row2">' + inputField('buildYear', 'Build year', 'type="number" inputmode="numeric" min="1800" max="2100"') +
      '<label class="field" for="f-buildingType"><span class="label">Building type</span>' + selectHtml('buildingType', D.buildingTypes, 'Not stated') + '</label></div>' +
      '<label class="field" for="f-heating"><span class="label">Heating</span>' + selectHtml('heating', D.heatingTypes, 'Not stated') + '</label>' +
      '<div class="row2">' + inputField('utilitiesEst', 'Utilities estimate, €/month', num) + inputField('agencyFee', 'Agency fee, €', num) + '</div>' +
      '<label class="field" for="f-type"><span class="label">Type</span>' + selectHtml('type', D.flatTypes, null) + '</label>' +
      '</details></div>' +
      '<p class="err" id="formErr" role="alert" style="margin-top:14px"></p>' +
      '<div style="margin-top:20px"><button type="submit" class="btn-solid btn-block">Save and check the contract <span aria-hidden="true">→</span></button></div>' +
      '</form></section>';
    renderPhotoPicker();
    var cityEl = document.getElementById('f-city');
    cityEl.addEventListener('change', function () {
      var distEl = document.getElementById('f-district');
      distEl.innerHTML = districtOptions(cityEl.value);
      clearAuto(distEl); // the district list was rebuilt, so its auto value is gone
    });
    var form = document.getElementById('addForm');
    form.addEventListener('submit', onAddSubmit);
    // a field the user edits is no longer "auto-filled"
    var onEdit = function (e) { if (e.target.classList && e.target.classList.contains('is-auto')) clearAuto(e.target); };
    form.addEventListener('input', onEdit);
    form.addEventListener('change', onEdit);
    document.getElementById('autoFillBtn').addEventListener('click', onAutoFill);
  }

  /* ---------- auto-fill from pasted listing text ---------- */

  var OPTIONAL_FIELDS = ['availableFrom', 'minLeaseMonths', 'maxPeople', 'pets', 'declaration', 'buildYear',
    'buildingType', 'heating', 'utilitiesEst', 'agencyFee', 'type'];
  var FILL_ORDER = ['street', 'price', 'deposit', 'm2', 'rooms', 'floor', 'floorsTotal'].concat(OPTIONAL_FIELDS);

  function clearAuto(el) {
    if (!el) return;
    el.classList.remove('is-auto');
    var lbl = el.closest('.field');
    var tag = lbl && lbl.querySelector('.auto-tag');
    if (tag) tag.parentNode.removeChild(tag);
  }

  function markAuto(el) {
    el.classList.add('is-auto');
    var lbl = el.closest('.field');
    if (lbl && !lbl.querySelector('.auto-tag')) {
      var tag = document.createElement('span');
      tag.className = 'auto-tag';
      tag.textContent = 'auto-filled, please check';
      el.insertAdjacentElement('afterend', tag);
    }
  }

  // set a select by option value, or by its visible text as a fallback
  function setSelect(el, v) {
    var s = String(v).trim().toLowerCase();
    var opts = Array.prototype.slice.call(el.options);
    var hit = opts.filter(function (o) { return o.value !== '' && o.value.toLowerCase() === s; })[0] ||
      opts.filter(function (o) { return o.value !== '' && o.textContent.trim().toLowerCase() === s; })[0];
    if (!hit) return false;
    el.value = hit.value;
    return true;
  }

  function setField(el, v) {
    if (!el || !has(v)) return false;
    if (el.tagName === 'SELECT') return setSelect(el, v);
    el.value = String(v);
    if (el.value === '') return false; // e.g. a date the input did not accept
    el.removeAttribute('aria-invalid');
    var msg = document.getElementById('e-' + el.name);
    if (msg) msg.textContent = '';
    return true;
  }

  function onAutoFill() {
    var ta = document.getElementById('pasteText');
    var status = document.getElementById('pasteStatus');
    var text = ta.value.trim();
    if (!text) { status.textContent = 'Paste the listing text first.'; ta.focus(); return; }
    if (/^(https?:\/\/|www\.)\S*$/i.test(text) || /^[\w-]+(\.[\w-]+)+\/\S*$/.test(text)) {
      status.textContent = 'Paste the listing text, not the link.';
      return;
    }
    var res = null;
    try { res = typeof R.parseListing === 'function' ? R.parseListing(text) : null; } catch (e) { res = null; }
    var f = document.getElementById('addForm');
    var fields = (res && res.fields) || {};
    // values from an earlier Auto-fill that the user did not touch are emptied first,
    // so a second paste never leaves old values looking hand-typed
    Array.prototype.forEach.call(f.querySelectorAll('.is-auto'), function (el) {
      if (el.name !== 'city') el.value = '';
      clearAuto(el);
    });

    var filled = [];
    var cityEl = f.city, distEl = f.district;
    if (has(fields.city) && setSelect(cityEl, fields.city)) {
      distEl.innerHTML = districtOptions(cityEl.value);
      filled.push(cityEl);
    }
    if (has(fields.district) && setSelect(distEl, fields.district)) filled.push(distEl);
    FILL_ORDER.forEach(function (n) { if (has(fields[n]) && setField(f[n], fields[n])) filled.push(f[n]); });
    filled.forEach(markAuto);
    if (filled.some(function (el) { return el.name === 'city' || el.name === 'district'; })) {
      ['city', 'district'].forEach(function (n) {
        f[n].removeAttribute('aria-invalid');
        document.getElementById('e-' + n).textContent = '';
      });
    }

    if (!filled.length) {
      status.textContent = 'Couldn\'t read this text. Fill in the form below by hand.';
    } else {
      if (filled.some(function (el) { return OPTIONAL_FIELDS.indexOf(el.name) > -1; })) f.querySelector('details.more').open = true;
      var total = FILL_ORDER.length + 2; // + city and district: every field the form has
      status.textContent = 'Filled ' + filled.length + ' of ' + total + ' fields. Check them and fill in the rest.';
    }
    cityEl.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    cityEl.focus({ preventScroll: true });
  }

  function renderPhotoPicker() {
    var box = document.getElementById('photoPicker');
    if (!box) return;
    var thumbs = addPhotos.map(function (src, i) {
      return '<div class="photo-thumb"><img src="' + esc(src) + '" alt="Photo ' + (i + 1) + '">' +
        '<button type="button" data-rm-photo="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></div>';
    }).join('');
    var add = addPhotos.length < 3
      ? '<label class="photo-add"><span class="plus" aria-hidden="true">+</span>Add photo' +
        '<input type="file" id="photoInput" accept="image/*" multiple capture="environment" aria-labelledby="photosLbl"></label>'
      : '';
    box.innerHTML = thumbs + add;
    var input = document.getElementById('photoInput');
    if (input) input.addEventListener('change', onPhotosPicked);
  }

  function onPhotosPicked(e) {
    var files = Array.prototype.slice.call(e.target.files || [], 0, 3 - addPhotos.length);
    var err = document.getElementById('photoErr');
    err.textContent = files.length < (e.target.files || []).length ? 'Only 3 photos fit, so we kept the first ones.' : '';
    Promise.all(files.map(function (f) { return R.resizePhoto(f).catch(function () { return null; }); }))
      .then(function (urls) {
        urls.forEach(function (u) { if (u && addPhotos.length < 3) addPhotos.push(u); });
        if (urls.some(function (u) { return !u; })) err.textContent = 'One photo could not be read. Try another picture.';
        renderPhotoPicker();
      });
  }

  function validateAdd(f) {
    var errors = {};
    var req = ['street', 'price', 'deposit', 'm2', 'rooms', 'floor', 'floorsTotal'];
    if (!f.city.value) errors.city = 'Choose a city.';
    if (!f.district.value) errors.district = 'Choose a district.';
    req.forEach(function (n) {
      var v = f[n].value.trim();
      if (v === '') errors[n] = 'Please fill this in.';
      else if (n === 'deposit' && !(Number(v) >= 0)) errors[n] = 'Enter 0 or more.';
      else if (n !== 'street' && n !== 'floor' && n !== 'deposit' && !(Number(v) >= 1)) errors[n] = 'Enter a number above 0.';
    });
    if (!errors.floor && !errors.floorsTotal && Number(f.floor.value) > Number(f.floorsTotal.value)) {
      errors.floor = 'Floor can not be higher than the number of floors.';
    }
    var optional = ['minLeaseMonths', 'maxPeople', 'utilitiesEst', 'agencyFee', 'buildYear'];
    optional.forEach(function (n) {
      var v = f[n].value.trim();
      if (v === '') return;
      var x = Number(v);
      if (n === 'buildYear') { if (!(x >= 1800 && x <= new Date().getFullYear() + 3)) errors[n] = 'Enter a year like 1985.'; }
      else if (!(x >= 0)) errors[n] = 'Enter 0 or more.';
    });
    if (optional.some(function (n) { return errors[n]; })) {
      var more = f.querySelector('details.more');
      if (more) more.open = true;
    }
    ['city', 'district'].concat(req, optional).forEach(function (n) {
      var el = f[n];
      var msg = document.getElementById('e-' + n);
      if (errors[n]) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      if (msg) msg.textContent = errors[n] || '';
    });
    return errors;
  }

  function onAddSubmit(e) {
    e.preventDefault();
    var f = e.target;
    var errors = validateAdd(f);
    var keys = Object.keys(errors);
    document.getElementById('formErr').textContent = keys.length ? 'Please fix the ' + keys.length + ' highlighted field' + (keys.length > 1 ? 's' : '') + '.' : '';
    if (keys.length) { f[keys[0]].focus(); return; }

    var num = function (n) { return f[n].value === '' ? null : Number(f[n].value); };
    var str = function (n) { return f[n].value.trim(); };
    var flat = {
      id: R.newId(), createdAt: new Date().toISOString(), photos: addPhotos.slice(),
      city: str('city'), district: str('district'), street: str('street'), price: num('price'), deposit: num('deposit'),
      m2: num('m2'), rooms: num('rooms'), floor: num('floor'), floorsTotal: num('floorsTotal'),
      availableFrom: str('availableFrom'), minLeaseMonths: num('minLeaseMonths'), maxPeople: num('maxPeople'),
      pets: str('pets'), declaration: str('declaration'), buildYear: num('buildYear'),
      buildingType: str('buildingType'), heating: str('heating'), utilitiesEst: num('utilitiesEst'), agencyFee: num('agencyFee'), type: str('type'),
      answers: {}
    };
    state.flats.push(flat);
    if (!save()) {
      state.flats.pop();
      document.getElementById('formErr').textContent = 'Storage is full. Remove a photo or delete an old flat, then try again.';
      return;
    }
    addPhotos = [];
    go('#flat/' + encodeURIComponent(flat.id) + '?tab=check');
  }

  /* ---------- [4] flat page ---------- */

  var TABS = [
    { id: 'check', label: 'Contract check' },
    { id: 'result', label: 'Result' },
    { id: 'ask', label: 'Ask the landlord' },
    { id: 'viewing', label: 'At the viewing' }
  ];

  function renderFlat(flat, tab) {
    if (!TABS.some(function (t) { return t.id === tab; })) tab = 'check';
    var pi = priceInfo(flat);
    var mp = matchPct(flat);
    var photos = flat.photos || [];
    var gallery = photos.length > 1
      ? '<div class="gallery" tabindex="0" role="region" aria-label="Photos, scrolls sideways">' + photos.map(function (src, i) {
          return '<img src="' + esc(src) + '" alt="Photo ' + (i + 1) + ' of ' + photos.length + '">';
        }).join('') + '</div>'
      : '';
    var floor = has(flat.floor) ? flat.floor + (has(flat.floorsTotal) ? ' / ' + flat.floorsTotal : '') : '';
    var typeObj = D.flatTypes.filter(function (t) { return t.id === flat.type; })[0];
    var yn = { yes: 'Yes', no: 'No', depends: 'Depends' };
    var facts = [
      ['Location', placeLine(flat), 'wide'],
      ['Rooms', flat.rooms], ['Size', has(flat.m2) ? flat.m2 + ' m²' : ''], ['Floor', floor],
      ['Deposit', has(flat.deposit) ? euro(flat.deposit) : ''], ['Heating', flat.heating], ['Built', flat.buildYear],
      ['Available', flat.availableFrom], ['Min. lease', has(flat.minLeaseMonths) ? flat.minLeaseMonths + ' mo' : ''],
      ['Max people', flat.maxPeople], ['Pets', yn[flat.pets]], ['Declaration', flat.declaration === 'yes' ? 'Allowed' : flat.declaration === 'no' ? 'Not allowed' : ''],
      ['Building', flat.buildingType], ['Utilities', has(flat.utilitiesEst) ? '~' + euro(flat.utilitiesEst) : ''],
      ['Agency fee', has(flat.agencyFee) ? euro(flat.agencyFee) : ''], ['Type', typeObj && typeObj.label]
    ].filter(function (f) { return has(f[1]); }).map(function (f) {
      return '<div class="fact' + (f[2] ? ' ' + f[2] : '') + '"><div class="label">' + f[0] + '</div><div class="v">' + esc(f[1]) + '</div></div>';
    }).join('');
    var reasons = (mp.m.reasons || []).map(function (r) {
      return '<li><span class="' + (r.ok ? 'ok' : 'no') + '" aria-hidden="true">' + (r.ok ? '✓' : '✗') + '</span>' +
        '<span><span class="sr-only">' + (r.ok ? 'Matches: ' : 'Does not match: ') + '</span>' + esc(r.text) + '</span></li>';
    }).join('');
    var avgLine = has(pi.pv.avg) ? 'District average about €' + Number(pi.pv.avg).toFixed(1) + '/m²' : 'No district average available';
    var diff = has(pi.pv.diffPct) && isFinite(pi.pv.diffPct) ? ' (' + (pi.pv.diffPct > 0 ? '+' : '') + Math.round(pi.pv.diffPct) + '%)' : '';

    app.innerHTML =
      '<header class="photo-hero band-night">' +
      '<div class="ph-media img-reveal" aria-hidden="true">' + mediaHtml(flat) + '</div>' +
      '<div class="wrap ph-inner">' + topbar({ back: '#home' }) +
      '<div class="ph-title"><p class="eyebrow">' + esc(placeLine(flat)) + (flat.isExample ? ' · example flat' : '') + '</p>' +
      safetyLink() + '<p class="safety-help">Official police crime maps (IRD). Pick a map and look up the district (seniūnija) yourself.</p>' +
      '<h1 class="display reveal">' + esc(flatTitle(flat)) + '</h1>' +
      '<p class="ph-price reveal" style="--d:120ms">' + euro(flat.price) + ' <small>/ month</small></p></div></div></header>' +

      '<section class="band band-paper"><div class="wrap">' + gallery +
      '<div class="share-row"><button type="button" class="btn-outline" data-action="share">Share summary <span class="arr" aria-hidden="true">→</span></button>' +
      '<span class="copy-msg" id="shareMsg" aria-live="polite"></span></div>' +
      (facts ? '<div class="card reveal"><div class="facts">' + facts + '</div></div>' : '') +
      '</div></section>' +

      '<section class="band band-night"><div class="wrap">' +
      '<div class="stat"><p class="label">Price per m²</p><span class="stat-num grad reveal">' + (esc(pi.eurM2.replace('/m²', '')) || '—') + '</span>' +
      '<div class="stat-row">' + pi.pill + '</div>' +
      '<p class="small muted" style="margin-top:10px">' + avgLine + diff + '. Rough estimate only.</p></div>' +
      '<div class="stat"><p class="label">Match with your preferences</p><span class="stat-num grad reveal">' + mp.text + '</span>' +
      (reasons ? '<ul class="reasons">' + reasons + '</ul>' : '<p class="small muted" style="margin-top:10px">Set preferences to see a match.</p>') + '</div>' +
      '</div></section>' +

      '<section class="band band-paper"><div class="wrap">' +
      '<div class="card money" id="moneyCard" aria-live="polite">' + moneyHtml(flat) + '</div>' +
      '<div class="tabs" id="tabsBar" role="tablist" aria-label="Flat sections">' + TABS.map(function (t) {
        return '<button type="button" role="tab" id="tab-' + t.id + '" aria-controls="panel" data-tab="' + t.id + '" aria-selected="' + (t.id === tab) + '"' +
          (t.id === tab ? '' : ' tabindex="-1"') + '>' + t.label + '</button>';
      }).join('') + '</div>' +
      '<div class="panel" id="panel" role="tabpanel" tabindex="-1" aria-labelledby="tab-' + tab + '"></div>' +
      '<div class="danger-zone"><button type="button" class="btn-outline btn-block" data-action="delete">Delete this flat</button></div>' +
      '</div></section>';

    app.dataset.flat = flat.id;
    renderPanel(flat, tab);
  }

  function moneyHtml(flat) {
    var m = R.money(flat);
    function parts(list, withWhy) {
      return list.map(function (p) {
        return '<li>' + esc(p.label) + ' ' + euro(p.amount) + (withWhy && p.why ? ' · ' + esc(p.why) : '') + '</li>';
      }).join('');
    }
    var risk = m.atRisk > 0 || m.atRiskParts.length
      ? '<p class="money-num risk"><span class="money-flag" aria-hidden="true">🚩</span>' + euro(m.atRisk) + '<span class="money-tag">at risk from red flags</span></p>' +
        '<ul class="money-parts">' + parts(m.atRiskParts, true) + '</ul>'
      : '<p class="money-num ok">' + euro(0) + '<span class="money-tag">· nothing at risk right now</span></p>';
    return '<h2 class="h3">Money</h2>' +
      '<div class="money-row"><p class="label">Cash needed to move in</p>' +
      '<p class="money-num">' + euro(m.moveIn) + '</p><ul class="money-parts">' + parts(m.moveInParts) + '</ul></div>' +
      '<div class="money-row"><p class="label">Money at risk</p>' + risk + '</div>' +
      '<div class="money-row"><p class="label">Real yearly cost</p>' +
      '<p class="money-num">' + euro(m.yearly) + '</p><p class="small muted">Rent + utilities × 12</p></div>' +
      incomeHtml(flat) +
      '<p class="small muted money-note">All amounts are estimates.' +
      (m.utilitiesMissing ? ' Utilities not entered, so these are lower than real.' : '') + '</p>';
  }

  function incomeHtml(flat) {
    var s = R.incomeShare(flat, state.prefs);
    var body;
    if (!s) {
      body = state.prefs && state.prefs.income > 0
        ? '<p class="small muted">Add the rent price to see this.</p>'
        : '<p><a href="#prefs">Add your income in Preferences</a></p>';
    } else {
      var em = { green: '🟢', yellow: '🟡', red: '🔴' }[s.level];
      body = '<p class="income-line">' + (s.rentOnly ? 'Rent' : 'Rent + bills') + ' = <b>' + s.pct + '%</b> of your income' +
        (s.rentOnly ? ' <span class="small muted">(rent only, bills not entered)</span>' : '') + '</p>' +
        '<p class="income-lvl ' + s.level + '"><span aria-hidden="true">' + em + '</span>&nbsp;' + esc(s.label) + '</p>';
    }
    return '<div class="money-row"><p class="label">Rent vs income</p>' + body +
      '<p class="small muted">Eurostat counts over 40% of income on housing as overburden.</p></div>';
  }

  function selectTab(flat, tab, focusTab) {
    history.replaceState(null, '', '#flat/' + encodeURIComponent(flat.id) + '?tab=' + tab);
    Array.prototype.forEach.call(app.querySelectorAll('[role="tab"]'), function (b) {
      var on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', on);
      if (on) b.removeAttribute('tabindex'); else b.setAttribute('tabindex', '-1');
      if (on && focusTab) b.focus();
    });
    var panel = document.getElementById('panel');
    panel.setAttribute('aria-labelledby', 'tab-' + tab);
    clearTimers();
    renderPanel(flat, tab);
    animate();
  }

  function renderPanel(flat, tab) {
    var panel = document.getElementById('panel');
    closeGloss(false);
    if (tab === 'check') panel.innerHTML = checkPanel(flat);
    else if (tab === 'result') panel.innerHTML = resultPanel(flat);
    else if (tab === 'viewing') panel.innerHTML = viewingPanel(flat);
    else panel.innerHTML = askPanel(flat);
  }

  function checkPanel(flat) {
    var labels = { yes: 'Yes', no: 'No', unsure: 'Not sure' };
    var qs = D.questions.map(function (q, i) {
      var a = flat.answers && flat.answers[q.id];
      var used = {};
      return '<div class="card" data-q="' + q.id + '"><p class="q-num">Question ' + (i + 1) + ' of ' + D.questions.length + '</p>' +
        '<h3 class="q-text" id="qt-' + q.id + '">' + gloss(q.text, used) + '</h3><p class="q-hint">' + gloss(q.hint, used) + '</p>' +
        '<div class="answers" role="group" aria-label="' + esc(q.text) + '">' + ['yes', 'no', 'unsure'].map(function (v) {
          return '<button type="button" data-answer="' + q.id + '" data-val="' + v + '" aria-pressed="' + (a === v) + '">' + labels[v] + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    return '<p class="small muted" style="margin-bottom:12px">Open the contract and answer each question. Answers save automatically.</p>' +
      '<div class="q-progress" id="qProg">' + progressHtml(flat) + '</div>' + qs +
      '<div style="margin-top:20px"><button type="button" class="btn-solid btn-block" data-goto-tab="result">See the result <span aria-hidden="true">→</span></button></div>';
  }

  function progressHtml(flat) {
    var c = R.counts(flat);
    var pct = c.total ? Math.round(c.answered / c.total * 100) : 0;
    return '<span>' + c.answered + ' of ' + c.total + ' answered</span><span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>';
  }

  function resultPanel(flat) {
    var c = R.counts(flat);
    var vd = R.verdict(flat);
    var overall = vd.level;
    var words = [vd.emoji, vd.title, vd.text];
    var problems = R.problems(flat, worries());
    var fixed = R.fixedItems(flat, worries());
    var incomplete = c.answered < c.total
      ? '<div class="notice"><span>You answered ' + c.answered + ' of ' + c.total + ' contract questions. Finish the check for a full result.</span>' +
        '<button type="button" class="btn-solid" data-goto-tab="check">Finish the contract check</button></div>'
      : '';
    var list = problems.map(function (p, i) {
      var lvl = p.level === 'red' ? '🔴 Red flag' : '🟡 Unclear';
      var tags = (p.worried ? '<span class="tag">👀 you worried about this</span>' : '') +
        (p.source === 'listing' ? '<span class="tag">from the listing</span>' : '');
      var boxId = 'ask-' + i;
      var used = {};
      return '<div class="card problem ' + esc(p.level) + '">' +
        '<span class="lvl ' + esc(p.level) + '">' + lvl + '</span>' +
        '<h3>' + gloss(p.title, used) + '</h3>' +
        (tags ? '<div class="tags">' + tags + '</div>' : '') +
        (p.why ? '<p class="why">' + gloss(p.why, used) + '</p>' : '') +
        (p.ask ? '<button type="button" class="btn-outline ask-toggle" data-ask-toggle="' + boxId + '" aria-expanded="false" aria-controls="' + boxId + '">' +
          'What to ask <span class="chev" aria-hidden="true">→</span></button>' +
          '<div class="ask-box" id="' + boxId + '" hidden><p class="q">“' + esc(p.ask) + '”</p>' +
          '<div class="copy-row"><button type="button" class="btn-outline" data-copy-one="' + i + '">Copy question</button>' +
          '<span class="copy-msg" id="' + boxId + '-msg" aria-live="polite"></span></div></div>' : '') +
        '<button type="button" class="btn-outline agree-btn" data-agree="' + esc(p.id) + '" aria-pressed="false">' +
          '<span aria-hidden="true">✓</span> Landlord agreed in writing</button>' +
        '</div>';
    }).join('');
    var fixedList = fixed.map(function (p) {
      return '<div class="card problem green fixed">' +
        '<span class="lvl green">🟢 Fixed in writing</span>' +
        '<h3>' + gloss(p.title, {}) + '</h3>' +
        '<p class="why">The landlord agreed to this in writing. Keep that message or the signed change.</p>' +
        '<button type="button" class="btn-outline agree-btn" data-agree="' + esc(p.id) + '" aria-pressed="true">' +
          'Undo<span class="sr-only">: landlord agreed in writing</span></button>' +
        '</div>';
    }).join('');
    return '<div aria-live="polite">' +
      '<div class="card light ' + overall + '"><div class="dot" aria-hidden="true">' + words[0] + '</div>' +
      '<h2>' + words[1] + '</h2><p class="lede">' + words[2] + '</p>' +
      (c.answered ? '<span class="counts">Contract: 🟢 ' + c.green + ' OK · 🟡 ' + c.yellow + ' unclear · 🔴 ' + c.red + ' red</span>' : '') +
      incomplete + '</div>' +
      (problems.length ? '<h2 class="result-h">What to look at (' + problems.length + ')</h2>' +
        (worries().length ? '<p class="small muted sort-note">Sorted by your biggest worries first</p>' : '') + list
        : (c.answered ? '<p class="muted" style="margin-top:16px">Nothing to flag so far.</p>' : '')) +
      (fixed.length ? '<h2 class="result-h">Fixed in writing (' + fixed.length + ')</h2>' + fixedList : '') +
      '</div>';
  }

  function askPanel(flat) {
    var asks = R.askList(flat, worries());
    if (!asks.length) {
      return '<div class="card"><h2 class="h3">Nothing to ask yet</h2><p class="muted" style="margin-top:6px">' +
        'When the contract check finds something unclear, the questions for your landlord appear here.</p>' +
        '<div style="margin-top:16px"><button type="button" class="btn-outline" data-goto-tab="check">Go to the contract check <span class="arr" aria-hidden="true">→</span></button></div></div>';
    }
    return '<div class="card"><h2 class="h3" style="margin-bottom:14px">Send these to the landlord</h2>' +
      '<ol class="ask-list">' + asks.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
      '<div class="copy-row"><button type="button" class="btn-solid" data-action="copyAsk">Copy all</button>' +
      '<span class="copy-msg" id="askMsg" aria-live="polite"></span></div></div>';
  }

  function viewingCount(flat) {
    var v = flat.viewing || {};
    var n = D.viewing.filter(function (it) { return v[it.id] === true; }).length;
    return n + ' of ' + D.viewing.length + ' checked';
  }

  function viewingPanel(flat) {
    var v = flat.viewing || {};
    var items = D.viewing.map(function (it) {
      return '<li><label class="check-tile view-item"><input type="checkbox" data-view="' + esc(it.id) + '"' +
        (v[it.id] === true ? ' checked' : '') + '><span class="view-box" aria-hidden="true"></span><span>' + esc(it.label) + '</span></label></li>';
    }).join('');
    return '<div class="card"><h2 class="h3">At the viewing</h2>' +
      '<p class="small muted" style="margin-top:6px">Tick each thing once you have checked it in the flat. Ticks save automatically.</p>' +
      '<p class="view-count" id="viewCount" aria-live="polite">' + viewingCount(flat) + '</p>' +
      '<ul class="view-list">' + items + '</ul></div>';
  }

  /* ---------- clipboard ---------- */

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyWithFeedback(text, msgId) {
    copyText(text).then(function (ok) {
      var el = document.getElementById(msgId);
      if (!el) return;
      el.textContent = ok ? 'Copied!' : 'Could not copy. Select the text and copy it by hand.';
      setTimer(msgId, function () { var e2 = document.getElementById(msgId); if (e2) e2.textContent = ''; }, 2500);
    });
  }

  /* ---------- [5] compare ---------- */

  function renderCompare(ids) {
    var flats = ids.filter(function (id, i) { return ids.indexOf(id) === i; }).map(findFlat).filter(Boolean).slice(0, 3);
    var head = nightHero('#home', 'Side by side', '<span class="grad">Compare</span> flats', 'Best value in each row is marked ★ Best.');
    if (flats.length < 2) {
      app.innerHTML = head + '<section class="band band-paper"><div class="wrap"><div class="card empty"><h2 class="h2">Pick 2 or 3 flats</h2>' +
        '<p>Tick flats on the dashboard to compare them.</p><a class="btn btn-outline" href="#home">Back to my flats <span class="arr" aria-hidden="true">→</span></a></div></div></section>';
      return;
    }
    var w = worries();
    var data = flats.map(function (f) {
      var pv = R.priceVerdict(f);
      return { f: f, pi: priceInfo(f), pv: pv, m: R.match(f, state.prefs), c: R.counts(f) };
    });
    function best(getter, dir) {
      var vals = data.map(getter).filter(function (v) { return has(v) && isFinite(v); });
      if (vals.length < 2) return null;
      return dir === 'min' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
    }
    function row(label, cells, getter, dir) {
      var b = getter ? best(getter, dir) : null;
      var same = getter && data.every(function (d) { return getter(d) === b; });
      return '<tr><th scope="row">' + label + '</th>' + cells.map(function (html, i) {
        var isBest = b != null && !same && getter(data[i]) === b;
        return '<td' + (isBest ? ' class="best"' : '') + '>' + html + (isBest ? '<span class="best-badge">★ Best</span>' : '') + '</td>';
      }).join('') + '</tr>';
    }
    var cols = function (fn) { return data.map(fn); };
    var rows =
      '<tr><th scope="row"><span class="sr-only">Photo</span></th>' + cols(function (d) { return '<td><span class="cmp-thumb" aria-hidden="true">' + mediaHtml(d.f) + '</span></td>'; }).join('') + '</tr>' +
      row('Address', cols(function (d) { return '<a href="#flat/' + encodeURIComponent(d.f.id) + '">' + esc(flatTitle(d.f)) + '</a><br><span class="small muted">' + esc(placeLine(d.f)) + '</span>'; })) +
      row('District safety', cols(function () { return safetyLink(); })) +
      row('Price', cols(function (d) { return euro(d.f.price); }), function (d) { return Number(d.f.price); }, 'min') +
      row('€/m²', cols(function (d) { return esc(d.pi.eurM2) || '—'; }), function (d) { return d.pv.eurM2 == null ? null : Math.round(d.pv.eurM2 * 10) / 10; }, 'min') +
      row('Price check', cols(function (d) { return d.pi.pill; })) +
      row('Match', cols(function (d) { return d.m.pct == null ? '—' : d.m.pct + '%'; }), function (d) { return d.m.pct; }, 'max') +
      row('Contract', cols(function (d) { return countsHtml(d.f); }), function (d) { return d.c.answered ? d.c.red : null; }, 'min') +
      row('Deposit', cols(function (d) { return euro(d.f.deposit); }), function (d) { return has(d.f.deposit) ? Number(d.f.deposit) : null; }, 'min') +
      row('Heating', cols(function (d) { return esc(d.f.heating) || '—'; })) +
      row('Biggest red flag', cols(function (d) { var b = R.biggestRedFlag(d.f, w);
        if (!b) return '<span class="muted">None found</span>';
        // biggestRedFlag can return an "unclear" item, so show its real level
        var p = R.problems(d.f, w).filter(function (x) { return x.title === b; })[0];
        return (p && p.level === 'yellow' ? '🟡 Unclear: ' : '🔴 Red flag: ') + esc(b); }));

    app.innerHTML = head + '<section class="band band-paper"><div class="wrap"><div class="cmp-wrap reveal" tabindex="0" role="region" aria-label="Comparison table, scrolls sideways">' +
      '<table class="cmp-table"><caption class="sr-only">Comparison of ' + flats.length + ' flats</caption><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small muted" style="margin-top:12px">The Contract row only compares flats whose contract was checked (fewest red wins).</p>' +
      '<p class="small muted" style="margin-top:6px">District safety opens the official police crime map (IRD). Look up each district (seniūnija) yourself.</p>' +
      '<div style="margin-top:20px"><a class="btn btn-outline btn-block" href="#home">Back to my flats <span class="arr" aria-hidden="true">→</span></a></div></div></section>';
  }

  /* ---------- events (delegated) ---------- */

  app.addEventListener('click', function (e) {
    var t = e.target.closest('button, [data-action]');
    if (!t || !app.contains(t)) return;
    var flat = app.dataset.flat ? findFlat(app.dataset.flat) : null;
    var r = parseHash();
    if (r.name !== 'flat') flat = null;

    if (t.dataset.open) { go('#flat/' + encodeURIComponent(t.dataset.open)); return; }
    if (t.dataset.rmPhoto != null) { addPhotos.splice(Number(t.dataset.rmPhoto), 1); renderPhotoPicker(); return; }
    if (t.dataset.tab && flat) { selectTab(flat, t.dataset.tab); return; }
    if (t.dataset.gotoTab && flat) {
      selectTab(flat, t.dataset.gotoTab, true);
      window.scrollTo(0, document.getElementById('tabsBar').getBoundingClientRect().top + window.pageYOffset - 16);
      return;
    }
    if (t.dataset.answer && flat) { answer(flat, t.dataset.answer, t.dataset.val); return; }
    if (t.dataset.agree && flat) { toggleAgreed(flat, t.dataset.agree); return; }
    if (t.dataset.askToggle) {
      var box = document.getElementById(t.dataset.askToggle);
      var open = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', String(open));
      box.hidden = !open;
      return;
    }
    if (t.dataset.copyOne != null && flat) {
      var p = R.problems(flat, worries())[Number(t.dataset.copyOne)];
      if (p) copyWithFeedback(p.ask, 'ask-' + t.dataset.copyOne + '-msg');
      return;
    }

    switch (t.dataset.action) {
      case 'theme': applyTheme(isDark() ? 'light' : 'dark', true); break;
      case 'example': addExample(); break;
      case 'compare':
        if (compareSel.length >= 2) go('#compare?ids=' + compareSel.map(encodeURIComponent).join(','));
        else toast('Tick 2 or 3 flats in the list to compare them.');
        break;
      case 'share': if (flat) copyWithFeedback(R.summaryText(flat, state.prefs), 'shareMsg'); break;
      case 'copyAsk':
        if (flat) {
          var asks = R.askList(flat, worries());
          copyWithFeedback(asks.map(function (a, i) { return (i + 1) + '. ' + a; }).join('\n'), 'askMsg');
        }
        break;
      case 'delete':
        if (flat && window.confirm('Delete "' + flatTitle(flat) + '"? This can not be undone.')) {
          state.flats = state.flats.filter(function (f) { return f.id !== flat.id; });
          compareSel = compareSel.filter(function (id) { return id !== flat.id; });
          save();
          go('#home');
        }
        break;
    }
  });

  app.addEventListener('change', function (e) {
    var cb = e.target;
    if (cb.dataset && cb.dataset.view) {
      var vf = app.dataset.flat ? findFlat(app.dataset.flat) : null;
      if (!vf) return;
      vf.viewing = vf.viewing || {};
      if (cb.checked) vf.viewing[cb.dataset.view] = true; else delete vf.viewing[cb.dataset.view];
      if (!save()) {
        if (cb.checked) delete vf.viewing[cb.dataset.view]; else vf.viewing[cb.dataset.view] = true;
        cb.checked = !cb.checked;
      }
      var vc = document.getElementById('viewCount');
      if (vc) vc.textContent = viewingCount(vf);
      return;
    }
    if (!cb.dataset || !cb.dataset.cmp) return;
    var id = cb.dataset.cmp;
    if (cb.checked) {
      if (compareSel.length >= 3) { cb.checked = false; toast('You can compare up to 3 flats.'); return; }
      compareSel.push(id);
    } else {
      compareSel = compareSel.filter(function (x) { return x !== id; });
    }
    updateCompareCta();
  });

  // arrow keys move between tabs
  app.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t.getAttribute('role') !== 'tab' || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var flat = findFlat(app.dataset.flat);
    var i = TABS.map(function (x) { return x.id; }).indexOf(t.dataset.tab);
    var next = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    if (flat) selectTab(flat, next.id, true);
    e.preventDefault();
  });

  function toggleAgreed(flat, id) {
    flat.agreed = flat.agreed || {};
    var on = !flat.agreed[id];
    if (on) flat.agreed[id] = true; else delete flat.agreed[id];
    if (!save()) { if (on) delete flat.agreed[id]; else flat.agreed[id] = true; return; }
    renderPanel(flat, 'result');
    animate();
    var mc = document.getElementById('moneyCard');
    if (mc) mc.innerHTML = moneyHtml(flat);
    var btn = app.querySelector('[data-agree="' + id + '"]');
    if (btn) { btn.focus({ preventScroll: true }); btn.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); }
    toast(on ? 'Marked as fixed in writing.' : 'Moved back to the list.');
  }

  function answer(flat, qid, val) {
    flat.answers = flat.answers || {};
    // a changed answer is a new problem: the old written agreement no longer applies
    if (flat.answers[qid] !== val && flat.agreed) delete flat.agreed[qid];
    flat.answers[qid] = val;
    save();
    var card = app.querySelector('[data-q="' + qid + '"]');
    Array.prototype.forEach.call(card.querySelectorAll('[data-answer]'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.val === val);
    });
    document.getElementById('qProg').innerHTML = progressHtml(flat);
    var mc = document.getElementById('moneyCard');
    if (mc) mc.innerHTML = moneyHtml(flat);
  }

  applyTheme(isDark() ? 'dark' : 'light', false);
  window.addEventListener('hashchange', route);
  route();
})();

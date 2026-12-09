/* Rent Red Flags v2: screens and UI.
   Content comes from window.RRF_DATA, all logic from window.RRF (logic.js). */
(function () {
  'use strict';

  var D = window.RRF_DATA;
  var R = window.RRF;
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var state = R.loadState();
  var compareSel = [];          // ids ticked on the dashboard
  var sortMode = 'match';       // match | cheap | safe
  var addPhotos = [];           // photos picked on the add screen
  var timers = {};              // feedback timers, cleared on route change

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

  function topbar(opts) {
    opts = opts || {};
    var back = opts.back ? '<a class="btn icon-btn" href="' + opts.back + '" aria-label="Back">←</a>' : '';
    return '<div class="topbar">' + back +
      '<a class="brand" href="#home">Rent Red Flags 🚩</a>' +
      '<a class="btn icon-btn" href="#prefs" aria-label="Preferences">⚙️</a></div>';
  }

  function countsHtml(flat) {
    var c = R.counts(flat);
    if (!c.answered) return '<span class="not-checked">Contract not checked</span>';
    var partial = c.answered < c.total ? ' <span class="muted">(' + c.answered + '/' + c.total + ')</span>' : '';
    return '<span class="counts" aria-label="' + c.green + ' green, ' + c.yellow + ' yellow, ' + c.red + ' red">' +
      '<span>🟢 ' + c.green + '</span><span>🟡 ' + c.yellow + '</span><span>🔴 ' + c.red + '</span>' + partial + '</span>';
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

  function thumbHtml(flat) {
    var p = flat.photos && flat.photos[0];
    return '<span class="thumb" aria-hidden="true">' + (p ? '<img src="' + esc(p) + '" alt="">' : '🏠') + '</span>';
  }

  function flatTitle(flat) { return flat.street || R.districtName(flat.district) || 'Flat'; }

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
    var r = parseHash();
    if (!state.prefs && r.name !== 'prefs') { location.replace('#prefs'); return; }
    if (r.name === 'prefs') renderPrefs();
    else if (r.name === 'add') renderAdd();
    else if (r.name === 'flat' && findFlat(r.id)) renderFlat(findFlat(r.id), r.query.tab);
    else if (r.name === 'compare') renderCompare(r.query.ids ? r.query.ids.split(',') : compareSel);
    else if (r.name !== 'home' && r.name !== '') { location.replace('#home'); return; }
    else renderHome();
    var panel = r.name === 'flat' && r.query.tab ? document.getElementById('panel') : null;
    window.scrollTo(0, panel ? panel.offsetTop - 80 : 0);
    var h = app.querySelector('h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  /* ---------- [1] preferences ---------- */

  function renderPrefs() {
    var p = state.prefs || { worries: [], districts: [], maxRent: '', m2Min: '', m2Max: '', rooms: 1, type: 'any' };
    var first = !state.prefs;
    var worries = D.worries.map(function (w) {
      return '<label class="check-tile"><input type="checkbox" name="worries" value="' + esc(w.id) + '"' +
        (p.worries.indexOf(w.id) > -1 ? ' checked' : '') + '><span class="em" aria-hidden="true">' + esc(w.emoji) +
        '</span><span>' + esc(w.label) + '</span></label>';
    }).join('');
    var districts = D.districts.map(function (d) {
      return '<label class="chip"><input type="checkbox" name="districts" value="' + esc(d.id) + '"' +
        (p.districts.indexOf(d.id) > -1 ? ' checked' : '') + '>' + esc(d.name) + '</label>';
    }).join('');
    var types = [{ id: 'flat', label: 'Flat' }, { id: 'house', label: 'House' }, { id: 'coliving', label: 'Co-living' }, { id: 'any', label: 'Any' }];
    var typeHtml = types.map(function (t) {
      return '<label><input type="radio" name="type" value="' + t.id + '"' + (p.type === t.id ? ' checked' : '') + '>' + t.label + '</label>';
    }).join('');
    var roomOpts = [1, 2, 3, 4].map(function (n) {
      return '<option value="' + n + '"' + (Number(p.rooms) === n ? ' selected' : '') + '>' + n + (n === 4 ? '+' : '') + '</option>';
    }).join('');

    app.innerHTML =
      '<header class="hero">' + topbar(first ? {} : { back: '#home' }) +
      '<p class="hero-label">' + (first ? 'Step 1 · Your preferences' : 'Preferences') + '</p>' +
      '<h1 class="hero-title" style="font-size:1.6rem;font-weight:800">What are you looking for?</h1>' +
      '<p class="hero-sub">We use this to match flats and flag what matters to you.</p></header>' +
      '<form class="section" id="prefsForm" novalidate>' +
      '<div class="card"><fieldset><legend>What worries you most?</legend><p class="legend-sub">Pick any. We will point these out first.</p>' +
      '<div class="worry-grid">' + worries + '</div></fieldset></div>' +
      '<div class="card"><fieldset><legend>Districts you like</legend><p class="legend-sub">Leave empty for any district.</p>' +
      '<div class="chips">' + districts + '</div></fieldset></div>' +
      '<div class="card">' +
      '<label class="field"><span class="label">Max rent, € per month</span><input type="number" inputmode="numeric" min="0" name="maxRent" value="' + esc(p.maxRent) + '" placeholder="e.g. 500"></label>' +
      '<div class="row2"><label class="field"><span class="label">Size from, m²</span><input type="number" inputmode="numeric" min="0" name="m2Min" value="' + esc(p.m2Min) + '" placeholder="e.g. 25"></label>' +
      '<label class="field"><span class="label">Size up to, m²</span><input type="number" inputmode="numeric" min="0" name="m2Max" value="' + esc(p.m2Max) + '" placeholder="e.g. 60"></label></div>' +
      '<label class="field"><span class="label">Minimum rooms</span><select name="rooms">' + roomOpts + '</select></label>' +
      '<fieldset style="margin:0"><legend class="label" style="font-weight:600;font-size:.72rem">Type</legend><div class="seg">' + typeHtml + '</div></fieldset>' +
      '<p class="err" id="prefsErr" role="alert"></p></div>' +
      '<div style="margin-top:16px"><button type="submit" class="btn-dark btn-block">Save and start</button></div>' +
      '</form>';

    document.getElementById('prefsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var num = function (n) { return f[n].value === '' ? null : Number(f[n].value); };
      var prefs = {
        worries: checkedValues(f, 'worries'),
        districts: checkedValues(f, 'districts'),
        maxRent: num('maxRent'), m2Min: num('m2Min'), m2Max: num('m2Max'),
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
      '<header class="hero">' + topbar() +
      '<p class="hero-label">Check a flat before you sign</p>' +
      '<h1 class="big-number">' + n + ' <small>' + (n === 1 ? 'flat' : 'flats') + ' saved</small></h1>' +
      '<p class="hero-sub">Spot contract red flags and compare prices.</p>' +
      '<nav class="tiles" aria-label="Actions">' +
      '<a class="btn tile" href="#add"><span class="ti" aria-hidden="true">＋</span>Add a flat</a>' +
      '<button type="button" class="tile" data-action="compare"' + (compareSel.length >= 2 ? '' : ' aria-disabled="true"') + '><span class="ti" aria-hidden="true">⇄</span>Compare</button>' +
      '<a class="btn tile" href="#prefs"><span class="ti" aria-hidden="true">⚙️</span>Preferences</a>' +
      '</nav></header>';

    var body;
    if (!n) {
      body = '<section class="section"><div class="card empty"><div class="em" aria-hidden="true">🏠</div>' +
        '<h2>No flats yet</h2><p>Add a flat you found on aruodas.lt, or try the example to see how it works.</p>' +
        '<div class="stack"><button type="button" class="btn-dark" data-action="example">Try the example flat</button>' +
        '<a class="btn btn-ghost" href="#add">Add a flat</a></div></div></section>';
    } else {
      var items = sortedFlats().map(flatRow).join('');
      body = '<section class="section"><div class="section-head"><h2>Your flats</h2>' +
        '<label class="sort-row"><span class="sr-only">Sort flats by</span><select id="sortSel">' +
        opt('match', 'Best match') + opt('cheap', 'Cheapest') + opt('safe', 'Safest') + '</select></label></div>' +
        '<p class="small muted" style="margin:-4px 0 10px">Tick 2 or 3 flats to compare them.</p>' +
        '<div class="card list-card"><ul class="flat-list">' + items + '</ul></div></section>' +
        '<div id="cmpCta"></div>';
    }
    app.innerHTML = hero + body;
    updateCompareCta();

    var sel = document.getElementById('sortSel');
    if (sel) sel.addEventListener('change', function () { sortMode = sel.value; renderHome(); sel = document.getElementById('sortSel'); sel.focus(); });
  }

  function opt(v, label) { return '<option value="' + v + '"' + (sortMode === v ? ' selected' : '') + '>' + label + '</option>'; }

  function flatRow(flat) {
    var pi = priceInfo(flat);
    var mp = matchPct(flat);
    var title = flatTitle(flat);
    var sub = [R.districtName(flat.district), has(flat.rooms) ? flat.rooms + (Number(flat.rooms) === 1 ? ' room' : ' rooms') : '', has(flat.m2) ? flat.m2 + ' m²' : '']
      .filter(Boolean).join(' · ');
    var checked = compareSel.indexOf(flat.id) > -1;
    return '<li class="flat-item">' +
      '<label class="cmp"><input type="checkbox" data-cmp="' + esc(flat.id) + '"' + (checked ? ' checked' : '') + '>' +
      '<span class="sr-only">Compare ' + esc(title) + '</span></label>' +
      '<button type="button" class="flat-open" data-open="' + esc(flat.id) + '">' + thumbHtml(flat) +
      '<span class="fi-main"><span class="fi-title">' + esc(title) + (flat.isExample ? ' <span class="muted small">(example)</span>' : '') + '</span>' +
      '<span class="fi-sub">' + esc(sub) + '</span>' +
      '<span class="fi-signals">' + countsHtml(flat) + '</span>' +
      '<span class="fi-signals">' + (pi.eurM2 ? '<span class="small muted">' + esc(pi.eurM2) + '</span>' : '') + pi.pill + '</span></span>' +
      '<span class="fi-right"><span class="fi-price">' + euro(flat.price) + '</span><br>' +
      '<span class="fi-match">' + mp.text + ' match</span></span>' +
      '</button></li>';
  }

  function updateCompareCta() {
    var box = document.getElementById('cmpCta');
    var tile = app.querySelector('[data-action="compare"]');
    if (tile) {
      if (compareSel.length >= 2) tile.removeAttribute('aria-disabled'); else tile.setAttribute('aria-disabled', 'true');
    }
    if (!box) return;
    box.innerHTML = compareSel.length >= 2
      ? '<button type="button" class="btn-dark sticky-cta" data-action="compare">Compare (' + compareSel.length + ')</button>'
      : '';
  }

  function addExample() {
    var copy = JSON.parse(JSON.stringify(D.exampleFlat));
    copy.id = R.newId();
    copy.createdAt = new Date().toISOString();
    copy.isExample = true;
    state.flats.push(copy);
    if (!save()) { state.flats.pop(); return; }
    go('#flat/' + encodeURIComponent(copy.id));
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

  function inputField(name, label, attrs, required) {
    return '<label class="field" for="f-' + name + '"><span class="label">' + label + (required ? ' *' : '') + '</span>' +
      '<input id="f-' + name + '" name="' + name + '" ' + attrs + (required ? ' required' : '') + ' aria-describedby="e-' + name + '">' +
      '<span class="err" id="e-' + name + '"></span></label>';
  }

  function renderAdd() {
    addPhotos = [];
    var num = 'type="number" inputmode="numeric" min="0"';
    app.innerHTML =
      '<header class="hero">' + topbar({ back: '#home' }) +
      '<p class="hero-label">New flat</p><h1 class="hero-title" style="font-size:1.6rem;font-weight:800">Add a flat</h1>' +
      '<p class="hero-sub">Copy the details from the listing. Fields with * are required.</p></header>' +
      '<form class="section" id="addForm" novalidate>' +
      '<div class="card"><p class="label" id="photosLbl">Photos (optional, up to 3)</p>' +
      '<div class="photo-picker" id="photoPicker" style="margin-top:8px"></div>' +
      '<p class="err" id="photoErr" role="alert"></p></div>' +
      '<div class="card">' +
      '<label class="field" for="f-district"><span class="label">District *</span>' + selectHtml('district', D.districts, 'Choose a district') +
      '<span class="err" id="e-district"></span></label>' +
      inputField('street', 'Street', 'type="text" autocomplete="off" placeholder="e.g. Žirmūnų g. 12"', true) +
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
      inputField('utilitiesEst', 'Utilities estimate, €/month', num) +
      '<label class="field" for="f-type"><span class="label">Type</span>' + selectHtml('type', D.flatTypes, null) + '</label>' +
      '</details></div>' +
      '<p class="err" id="formErr" role="alert" style="margin-top:12px"></p>' +
      '<div style="margin-top:16px"><button type="submit" class="btn-dark btn-block">Save and check the contract</button></div>' +
      '</form>';
    renderPhotoPicker();
    document.getElementById('addForm').addEventListener('submit', onAddSubmit);
  }

  function renderPhotoPicker() {
    var box = document.getElementById('photoPicker');
    if (!box) return;
    var thumbs = addPhotos.map(function (src, i) {
      return '<div class="photo-thumb"><img src="' + esc(src) + '" alt="Photo ' + (i + 1) + '">' +
        '<button type="button" data-rm-photo="' + i + '" aria-label="Remove photo ' + (i + 1) + '">×</button></div>';
    }).join('');
    var add = addPhotos.length < 3
      ? '<label class="photo-add"><span class="plus" aria-hidden="true">＋</span>Add photo' +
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
    var optional = ['minLeaseMonths', 'maxPeople', 'utilitiesEst', 'buildYear'];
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
    ['district'].concat(req, optional).forEach(function (n) {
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
      district: str('district'), street: str('street'), price: num('price'), deposit: num('deposit'),
      m2: num('m2'), rooms: num('rooms'), floor: num('floor'), floorsTotal: num('floorsTotal'),
      availableFrom: str('availableFrom'), minLeaseMonths: num('minLeaseMonths'), maxPeople: num('maxPeople'),
      pets: str('pets'), declaration: str('declaration'), buildYear: num('buildYear'),
      buildingType: str('buildingType'), heating: str('heating'), utilitiesEst: num('utilitiesEst'), type: str('type'),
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
    { id: 'ask', label: 'Ask the landlord' }
  ];

  function renderFlat(flat, tab) {
    if (!TABS.some(function (t) { return t.id === tab; })) tab = 'check';
    var pi = priceInfo(flat);
    var mp = matchPct(flat);
    var photos = flat.photos || [];
    var gallery = photos.length
      ? photos.map(function (src, i) { return '<img src="' + esc(src) + '" alt="Photo ' + (i + 1) + ' of ' + photos.length + '">'; }).join('')
      : '<div class="ph" aria-hidden="true">🏠</div>';
    var floor = has(flat.floor) ? flat.floor + (has(flat.floorsTotal) ? ' / ' + flat.floorsTotal : '') : '';
    var typeObj = D.flatTypes.filter(function (t) { return t.id === flat.type; })[0];
    var yn = { yes: 'Yes', no: 'No', depends: 'Depends' };
    var facts = [
      ['Rooms', flat.rooms], ['Size', has(flat.m2) ? flat.m2 + ' m²' : ''], ['Floor', floor],
      ['Deposit', has(flat.deposit) ? euro(flat.deposit) : ''], ['Heating', flat.heating], ['Built', flat.buildYear],
      ['Available', flat.availableFrom], ['Min. lease', has(flat.minLeaseMonths) ? flat.minLeaseMonths + ' mo' : ''],
      ['Max people', flat.maxPeople], ['Pets', yn[flat.pets]], ['Declaration', flat.declaration === 'yes' ? 'Allowed' : flat.declaration === 'no' ? 'Not allowed' : ''],
      ['Building', flat.buildingType], ['Utilities', has(flat.utilitiesEst) ? '~' + euro(flat.utilitiesEst) : ''], ['Type', typeObj && typeObj.label]
    ].filter(function (f) { return has(f[1]); }).map(function (f) {
      return '<div class="fact"><div class="label">' + f[0] + '</div><div class="v">' + esc(f[1]) + '</div></div>';
    }).join('');
    var reasons = (mp.m.reasons || []).map(function (r) {
      return '<li><span class="' + (r.ok ? 'ok' : 'no') + '" aria-hidden="true">' + (r.ok ? '✓' : '✗') + '</span>' +
        '<span><span class="sr-only">' + (r.ok ? 'Matches: ' : 'Does not match: ') + '</span>' + esc(r.text) + '</span></li>';
    }).join('');
    var avgLine = has(pi.pv.avg) ? 'District average about €' + Number(pi.pv.avg).toFixed(1) + '/m²' : 'No district average available';
    var diff = has(pi.pv.diffPct) && isFinite(pi.pv.diffPct) ? ' (' + (pi.pv.diffPct > 0 ? '+' : '') + Math.round(pi.pv.diffPct) + '%)' : '';

    app.innerHTML =
      '<header class="hero flat-hero">' + topbar({ back: '#home' }) +
      '<div class="gallery' + (photos.length <= 1 ? ' single' : '') + '" tabindex="0" aria-label="Photos">' + gallery + '</div>' +
      '<h1 class="flat-addr">' + esc(flatTitle(flat)) + '</h1>' +
      '<p class="flat-district">' + esc(R.districtName(flat.district)) + (flat.isExample ? ' · example flat' : '') + '</p>' +
      '<p class="flat-price">' + euro(flat.price) + ' <small>/ month</small></p>' +
      '<div class="hero-actions"><button type="button" class="btn-white" data-action="share">📋 Share summary</button>' +
      '<span class="copy-msg" id="shareMsg" aria-live="polite" style="color:#fff"></span></div></header>' +
      '<section class="section">' +
      (facts ? '<div class="card"><div class="facts">' + facts + '</div></div>' : '') +
      '<div class="card"><div class="price-line"><div><p class="label">Price per m²</p><p style="font-weight:800;font-size:1.3rem">' + (esc(pi.eurM2) || '—') + '</p></div>' + pi.pill + '</div>' +
      '<p class="small muted" style="margin-top:6px">' + avgLine + diff + '. Rough estimate only.</p></div>' +
      '<div class="card"><p class="label">Match with your preferences</p><p class="match-pct">' + mp.text + '</p>' +
      (reasons ? '<ul class="reasons">' + reasons + '</ul>' : '<p class="small muted">Set preferences to see a match.</p>') + '</div>' +
      '</section>' +
      '<div class="tabs" role="tablist" aria-label="Flat sections">' + TABS.map(function (t) {
        return '<button type="button" role="tab" id="tab-' + t.id + '" aria-controls="panel" data-tab="' + t.id + '" aria-selected="' + (t.id === tab) + '"' +
          (t.id === tab ? '' : ' tabindex="-1"') + '>' + t.label + '</button>';
      }).join('') + '</div>' +
      '<section class="panel" id="panel" role="tabpanel" tabindex="-1" aria-labelledby="tab-' + tab + '"></section>' +
      '<div class="danger-zone"><button type="button" class="btn-danger" data-action="delete">Delete this flat</button></div>';

    app.dataset.flat = flat.id;
    renderPanel(flat, tab);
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
  }

  function renderPanel(flat, tab) {
    var panel = document.getElementById('panel');
    if (tab === 'check') panel.innerHTML = checkPanel(flat);
    else if (tab === 'result') panel.innerHTML = resultPanel(flat);
    else panel.innerHTML = askPanel(flat);
  }

  function checkPanel(flat) {
    var labels = { yes: 'Yes', no: 'No', unsure: 'Not sure' };
    var qs = D.questions.map(function (q, i) {
      var a = flat.answers && flat.answers[q.id];
      return '<div class="card" data-q="' + q.id + '"><p class="q-num">Question ' + (i + 1) + ' of ' + D.questions.length + '</p>' +
        '<h3 class="q-text" id="qt-' + q.id + '">' + esc(q.text) + '</h3><p class="q-hint">' + esc(q.hint) + '</p>' +
        '<div class="answers" role="group" aria-labelledby="qt-' + q.id + '">' + ['yes', 'no', 'unsure'].map(function (v) {
          return '<button type="button" data-answer="' + q.id + '" data-val="' + v + '" aria-pressed="' + (a === v) + '">' + labels[v] + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    return '<p class="small muted" style="margin-bottom:10px">Open the contract and answer each question. Answers save automatically.</p>' +
      '<div class="q-progress" id="qProg">' + progressHtml(flat) + '</div>' + qs +
      '<div style="margin-top:16px"><button type="button" class="btn-dark btn-block" data-goto-tab="result">See the result</button></div>';
  }

  function progressHtml(flat) {
    var c = R.counts(flat);
    var pct = c.total ? Math.round(c.answered / c.total * 100) : 0;
    return '<span>' + c.answered + ' of ' + c.total + ' answered</span><span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>';
  }

  function resultPanel(flat) {
    var c = R.counts(flat);
    var overall = R.overall(flat);
    var words = {
      green: ['🟢', 'Looks OK', 'No big red flags found in the contract.'],
      yellow: ['🟡', 'Be careful', 'Some things are unclear. Ask before you sign.'],
      red: ['🔴', 'Red flags', 'Do not sign until these are fixed in writing.'],
      none: ['⚪', 'Not checked yet', 'Answer the contract questions to get a result.']
    }[overall] || ['⚪', 'Not checked yet', ''];
    var problems = R.problems(flat, state.prefs ? state.prefs.worries : []);
    var incomplete = c.answered < c.total
      ? '<div class="notice"><span>You answered ' + c.answered + ' of ' + c.total + ' contract questions. Finish the check for a full result.</span>' +
        '<button type="button" class="btn-dark" data-goto-tab="check">Finish the contract check</button></div>'
      : '';
    var list = problems.map(function (p) {
      var lvl = p.level === 'red' ? '🔴 Red flag' : '🟡 Unclear';
      var tags = (p.worried ? '<span class="tag">👀 you worried about this</span>' : '') +
        (p.source === 'listing' ? '<span class="tag listing">from the listing</span>' : '');
      return '<div class="card problem ' + esc(p.level) + '"><div class="problem-head"><h3>' + esc(p.title) + '</h3>' +
        '<span class="lvl ' + esc(p.level) + '">' + lvl + '</span></div>' +
        (p.why ? '<p>' + esc(p.why) + '</p>' : '') +
        (p.ask ? '<p class="ask">Ask: “' + esc(p.ask) + '”</p>' : '') +
        (tags ? '<div class="tags">' + tags + '</div>' : '') + '</div>';
    }).join('');
    return '<div aria-live="polite">' +
      '<div class="card light ' + overall + '"><div class="dot" aria-hidden="true">' + words[0] + '</div>' +
      '<h2>' + words[1] + '</h2><p class="muted">' + words[2] + '</p>' +
      (c.answered ? '<span class="counts">🟢 ' + c.green + ' OK · 🟡 ' + c.yellow + ' unclear · 🔴 ' + c.red + ' red</span>' : '') +
      incomplete + '</div>' +
      (problems.length ? '<h2 style="font-size:1.1rem;margin:20px 0 10px">What to look at (' + problems.length + ')</h2>' + list
        : (c.answered ? '<p class="muted" style="margin-top:14px">Nothing to flag so far.</p>' : '')) +
      '</div>';
  }

  function askPanel(flat) {
    var asks = R.askList(flat, state.prefs ? state.prefs.worries : []);
    if (!asks.length) {
      return '<div class="card"><h2 style="font-size:1.1rem">Nothing to ask yet</h2><p class="muted" style="margin-top:6px">' +
        'When the contract check finds something unclear, the questions for your landlord appear here.</p>' +
        '<div style="margin-top:14px"><button type="button" class="btn-ghost" data-goto-tab="check">Go to the contract check</button></div></div>';
    }
    return '<div class="card"><h2 style="font-size:1.1rem;margin-bottom:12px">Send these to the landlord</h2>' +
      '<ol class="ask-list">' + asks.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
      '<div class="copy-row"><button type="button" class="btn-dark" data-action="copyAsk">📋 Copy</button>' +
      '<span class="copy-msg" id="askMsg" aria-live="polite"></span></div></div>';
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
    var head = '<header class="hero">' + topbar({ back: '#home' }) +
      '<p class="hero-label">Side by side</p><h1 class="hero-title" style="font-size:1.6rem;font-weight:800">Compare flats</h1>' +
      '<p class="hero-sub">Best value in each row is highlighted.</p></header>';
    if (flats.length < 2) {
      app.innerHTML = head + '<section class="section"><div class="card empty"><h2>Pick 2 or 3 flats</h2>' +
        '<p>Tick flats on the dashboard to compare them.</p><a class="btn btn-dark" href="#home">Back to my flats</a></div></section>';
      return;
    }
    var worries = state.prefs ? state.prefs.worries : [];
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
      '<tr><th scope="row"><span class="sr-only">Photo</span></th>' + cols(function (d) { return '<td>' + thumbHtml(d.f) + '</td>'; }).join('') + '</tr>' +
      row('Address', cols(function (d) { return '<a href="#flat/' + encodeURIComponent(d.f.id) + '">' + esc(flatTitle(d.f)) + '</a><br><span class="small muted">' + esc(R.districtName(d.f.district)) + '</span>'; })) +
      row('Price', cols(function (d) { return euro(d.f.price); }), function (d) { return Number(d.f.price); }, 'min') +
      row('€/m²', cols(function (d) { return esc(d.pi.eurM2) || '—'; }), function (d) { return d.pv.eurM2 == null ? null : Math.round(d.pv.eurM2 * 10) / 10; }, 'min') +
      row('Price check', cols(function (d) { return d.pi.pill; })) +
      row('Match', cols(function (d) { return d.m.pct == null ? '—' : d.m.pct + '%'; }), function (d) { return d.m.pct; }, 'max') +
      row('Contract', cols(function (d) { return countsHtml(d.f); }), function (d) { return d.c.answered ? d.c.red : null; }, 'min') +
      row('Deposit', cols(function (d) { return euro(d.f.deposit); }), function (d) { return has(d.f.deposit) ? Number(d.f.deposit) : null; }, 'min') +
      row('Heating', cols(function (d) { return esc(d.f.heating) || '—'; })) +
      row('Biggest red flag', cols(function (d) { var b = R.biggestRedFlag(d.f, worries);
        if (!b) return '<span class="muted">None found</span>';
        // biggestRedFlag can return an "unclear" item, so show its real level
        var p = R.problems(d.f, worries).filter(function (x) { return x.title === b; })[0];
        return (p && p.level === 'yellow' ? '🟡 ' : '🔴 ') + esc(b); }));

    app.innerHTML = head + '<section class="section"><div class="cmp-wrap" tabindex="0" role="region" aria-label="Comparison table, scrolls sideways">' +
      '<table class="cmp-table"><caption class="sr-only">Comparison of ' + flats.length + ' flats</caption><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small muted" style="margin-top:10px">The Contract row only compares flats whose contract was checked (fewest red wins).</p>' +
      '<div style="margin-top:16px"><a class="btn btn-ghost btn-block" href="#home">Back to my flats</a></div></section>';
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
    if (t.dataset.gotoTab && flat) { selectTab(flat, t.dataset.gotoTab, true); window.scrollTo(0, document.getElementById('panel').offsetTop - 70); return; }
    if (t.dataset.answer && flat) { answer(flat, t.dataset.answer, t.dataset.val); return; }

    switch (t.dataset.action) {
      case 'example': addExample(); break;
      case 'compare':
        if (compareSel.length >= 2) go('#compare?ids=' + compareSel.map(encodeURIComponent).join(','));
        else toast('Tick 2 or 3 flats in the list to compare them.');
        break;
      case 'share': if (flat) copyWithFeedback(R.summaryText(flat, state.prefs), 'shareMsg'); break;
      case 'copyAsk':
        if (flat) {
          var asks = R.askList(flat, state.prefs ? state.prefs.worries : []);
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

  function answer(flat, qid, val) {
    flat.answers = flat.answers || {};
    flat.answers[qid] = val;
    save();
    var card = app.querySelector('[data-q="' + qid + '"]');
    Array.prototype.forEach.call(card.querySelectorAll('[data-answer]'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.val === val);
    });
    document.getElementById('qProg').innerHTML = progressHtml(flat);
  }

  window.addEventListener('hashchange', route);
  route();
})();

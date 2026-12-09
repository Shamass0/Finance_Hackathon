// Rent Red Flags v3: data + logic layer. Load after data.js. Defines window.RRF.
(function () {
  'use strict';

  var DATA = window.RRF_DATA;
  var KEY = 'rrf-v2';
  var Q = DATA.questions;
  var ANS = ['yes', 'no', 'unsure'];
  var TYPES = ['flat', 'house', 'coliving'];

  // ---------- helpers ----------
  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  }
  function nonNeg(n) { return n !== null && n >= 0 ? n : null; }
  function str(v) { return typeof v === 'string' ? v : (v === null || v === undefined ? '' : String(v)); }
  function oneOf(v, list, dflt) { return list.indexOf(v) >= 0 ? v : dflt; }
  function strList(v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; }
  function eur(n) { return '€' + (Math.round(n * 100) / 100); }
  function hasWorry(worries, w) { return (worries || []).indexOf(w) >= 0; }

  function district(id) {
    for (var i = 0; i < DATA.districts.length; i++) if (DATA.districts[i].id === id) return DATA.districts[i];
    return null;
  }
  function city(id) {
    for (var i = 0; i < DATA.cities.length; i++) if (DATA.cities[i].id === id) return DATA.cities[i];
    return null;
  }
  function cityName(id) {
    var c = city(id);
    return c ? c.name : (id || 'Unknown city');
  }
  function districtsOf(cityId) {
    return DATA.districts.filter(function (d) { return d.city === cityId; });
  }
  function cityOfDistrict(id) {
    var d = district(id);
    return d ? d.city : null;
  }

  function cleanAnswers(a) {
    var out = {};
    if (!a || typeof a !== 'object') return out;
    Q.forEach(function (q) { if (ANS.indexOf(a[q.id]) >= 0) out[q.id] = a[q.id]; });
    return out;
  }

  // Problems the landlord agreed to fix in writing: { problemId: true }.
  var LISTING_IDS = ['deposit', 'declaration', 'heating', 'utilities', 'lease'];
  function cleanAgreed(a) {
    var out = {};
    if (!a || typeof a !== 'object' || Array.isArray(a)) return out;
    Object.keys(a).forEach(function (k) {
      if (a[k] !== true) return;
      var ok = Q.some(function (q) { return q.id === k; }) ||
        (k.indexOf('listing-') === 0 && LISTING_IDS.indexOf(k.slice(8)) >= 0);
      if (ok) out[k] = true;
    });
    return out;
  }
  // Viewing checklist ticks: { itemId: true }, only known items.
  function cleanViewing(v) {
    var out = {};
    if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
    (DATA.viewing || []).forEach(function (it) { if (v[it.id] === true) out[it.id] = true; });
    return out;
  }

  function isAgreed(flat, id) { return !!(flat && flat.agreed && flat.agreed[id] === true); }

  function cleanFlat(f) {
    if (!f || typeof f !== 'object') return null;
    var flat = {
      id: str(f.id) || newId(),
      createdAt: str(f.createdAt) || new Date().toISOString(),
      photos: strList(f.photos).filter(function (p) { return p.indexOf('data:image') === 0; }).slice(0, 3),
      city: city(f.city) ? f.city : (cityOfDistrict(str(f.district)) || 'vilnius'),
      district: str(f.district),
      street: str(f.street),
      price: num(f.price),
      deposit: num(f.deposit),
      m2: num(f.m2),
      rooms: num(f.rooms),
      floor: num(f.floor),
      floorsTotal: num(f.floorsTotal),
      availableFrom: str(f.availableFrom),
      minLeaseMonths: num(f.minLeaseMonths),
      maxPeople: num(f.maxPeople),
      pets: oneOf(f.pets, ['yes', 'no', 'depends'], ''),
      declaration: oneOf(f.declaration, ['yes', 'no'], ''),
      buildYear: num(f.buildYear),
      buildingType: str(f.buildingType),
      heating: str(f.heating),
      utilitiesEst: num(f.utilitiesEst),
      agencyFee: nonNeg(num(f.agencyFee)),
      type: oneOf(f.type, TYPES, 'flat'),
      answers: cleanAnswers(f.answers),
      agreed: cleanAgreed(f.agreed),
      viewing: cleanViewing(f.viewing)
    };
    if (f.isExample) {
      flat.isExample = true;
      // older saves had one example flat and no key: that one is ex1
      flat.exampleKey = /^ex\d+$/.test(str(f.exampleKey)) ? f.exampleKey : 'ex1';
    }
    return flat;
  }

  function cleanPrefs(p) {
    if (!p || typeof p !== 'object') return null;
    var ds = strList(p.districts);
    var c = city(p.city) ? p.city
      : (p.city === undefined ? 'vilnius' : null); // old v2 prefs had no city: they were all Vilnius
    return {
      worries: strList(p.worries),
      city: c,
      districts: ds.filter(function (id) { return c !== null && cityOfDistrict(id) === c; }),
      maxRent: num(p.maxRent),
      m2Min: num(p.m2Min),
      m2Max: num(p.m2Max),
      rooms: num(p.rooms),
      type: oneOf(p.type, TYPES.concat('any'), 'any'),
      income: nonNeg(num(p.income))
    };
  }

  // ---------- storage ----------
  function loadState() {
    var state = { prefs: null, flats: [] };
    try {
      var raw = JSON.parse(window.localStorage.getItem(KEY));
      if (raw && typeof raw === 'object') {
        state.prefs = cleanPrefs(raw.prefs);
        if (Array.isArray(raw.flats)) state.flats = raw.flats.map(cleanFlat).filter(Boolean);
      }
    } catch (e) { /* default state */ }
    return state;
  }

  function saveState(state) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function resizePhoto(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read the photo.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('This file is not a photo we can open.')); };
        img.onload = function () {
          var max = 720;
          var scale = Math.min(1, max / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale));
          var h = Math.max(1, Math.round(img.height * scale));
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.7));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function districtName(id) {
    var d = district(id);
    return d ? d.name : (id || 'Unknown district');
  }

  // ---------- contract check ----------
  // An item the landlord agreed to fix in writing counts as green.
  function counts(flat) {
    var c = { green: 0, yellow: 0, red: 0, answered: 0, total: Q.length };
    var a = (flat && flat.answers) || {};
    Q.forEach(function (q) {
      if (a[q.id] === 'yes' || (ANS.indexOf(a[q.id]) >= 0 && isAgreed(flat, q.id))) c.green++;
      else if (a[q.id] === 'unsure') c.yellow++;
      else if (a[q.id] === 'no') c.red++;
      else return;
      c.answered++;
    });
    return c;
  }

  // Uses open (not agreed) contract AND listing items.
  function overall(flat) {
    var c = counts(flat);
    var open = problems(flat, []);
    var anyRed = open.some(function (p) { return p.level === 'red'; });
    if (anyRed) return 'red'; // one red flag is enough, even before the check is finished
    if (c.answered < c.total) return 'none';
    if (open.length) return 'yellow';
    return 'green';
  }

  var VERDICTS = {
    red: { emoji: '🔴', title: 'Do not sign yet', text: 'Get these red flags fixed in writing first.' },
    yellow: { emoji: '🟡', title: 'Ask these first', text: 'Some things are unclear. Ask before you sign.' },
    green: { emoji: '🟢', title: 'OK to sign', text: 'No open red flags. Everything checked or fixed in writing.' },
    none: { emoji: '⚪', title: 'Not checked yet', text: 'Answer the contract questions to get a result.' }
  };
  function verdict(flat) {
    var o = overall(flat);
    var v = VERDICTS[o];
    return { level: o, emoji: v.emoji, title: v.title, text: v.text };
  }

  // ---------- listing flags ----------
  function listingFlags(flat) {
    var out = [];
    if (!flat) return out;
    var price = flat.price, dep = flat.deposit;
    if (price > 0 && dep !== null) {
      if (dep > price * 2) {
        out.push({ id: 'deposit', worry: 'deposit', level: 'red',
          text: 'Deposit is over two months of rent',
          why: 'That is a lot of money to lose in a dispute.',
          ask: 'Could the deposit be about one month of rent?' });
      } else if (dep > price) {
        out.push({ id: 'deposit', worry: 'deposit', level: 'yellow',
          text: 'Deposit is over one month of rent',
          why: 'More of your money is held, so clear return rules matter.',
          ask: 'Could the deposit be one month, or why is it higher?' });
      }
    }
    if (flat.declaration === 'no') {
      out.push({ id: 'declaration', worry: 'eviction', level: 'red',
        text: 'You can\'t register your address here',
        why: 'You may need it for permits, banks and official letters.',
        ask: 'Can I declare my address here (deklaracija)?' });
    }
    if (flat.heating === 'Electric') {
      out.push({ id: 'heating', worry: 'utilities', level: 'yellow',
        text: 'Electric heating: big winter bills',
        why: 'January and February can cost a lot more.',
        ask: 'Could you show me last January\'s bills?' });
    }
    if (flat.utilitiesEst === null || flat.utilitiesEst === undefined) {
      out.push({ id: 'utilities', worry: 'utilities', level: 'yellow',
        text: 'No idea what bills cost',
        why: 'You can\'t tell the real monthly cost.',
        ask: 'About how much are bills in winter and summer?' });
    }
    if (flat.minLeaseMonths !== null && flat.minLeaseMonths >= 12) {
      out.push({ id: 'lease', worry: 'eviction', level: 'yellow',
        text: 'You must stay at least ' + flat.minLeaseMonths + ' months',
        why: 'Leaving early could cost your deposit or extra rent.',
        ask: 'What happens if I need to leave early?' });
    }
    return out;
  }

  // ---------- problems ----------
  // Open problems (agreed ones left out). fixedItems() lists the agreed ones.
  function problems(flat, worries) {
    return allProblems(flat, worries).filter(function (p) { return !p.fixed; });
  }
  function fixedItems(flat, worries) {
    return allProblems(flat, worries).filter(function (p) { return p.fixed; });
  }

  function allProblems(flat, worries) {
    var list = [];
    var a = (flat && flat.answers) || {};
    Q.forEach(function (q, i) {
      var ans = a[q.id];
      if (ans !== 'no' && ans !== 'unsure') return;
      list.push({
        id: q.id,
        level: ans === 'no' ? 'red' : 'yellow',
        title: q.short || q.text,
        why: q.why[ans],
        ask: q.ask,
        worried: q.worries.some(function (w) { return hasWorry(worries, w); }),
        source: 'contract',
        _order: i
      });
    });
    listingFlags(flat).forEach(function (f, i) {
      list.push({
        id: 'listing-' + f.id,
        level: f.level,
        title: f.text,
        why: f.why,
        ask: f.ask,
        worried: hasWorry(worries, f.worry),
        source: 'listing',
        _order: i
      });
    });
    list.sort(function (x, y) {
      if (x.worried !== y.worried) return x.worried ? -1 : 1;
      if (x.level !== y.level) return x.level === 'red' ? -1 : 1;
      if (x.source !== y.source) return x.source === 'contract' ? -1 : 1;
      return x._order - y._order;
    });
    list.forEach(function (p) { delete p._order; p.fixed = isAgreed(flat, p.id); });
    return list;
  }

  function askList(flat, worries) {
    return problems(flat, worries).map(function (p) { return p.ask; });
  }

  function biggestRedFlag(flat, worries) {
    var p = problems(flat, worries);
    return p.length ? p[0].title : null;
  }

  // ---------- price ----------
  function priceVerdict(flat) {
    var d = flat ? district(flat.district) : null;
    var avg = d ? d.avg : null;
    var eurM2 = flat && flat.price > 0 && flat.m2 > 0 ? Math.round(flat.price / flat.m2 * 10) / 10 : null;
    var res = { eurM2: eurM2, avg: avg, diffPct: null, verdict: 'unknown', label: 'No estimate' };
    if (eurM2 === null || avg === null) return res;
    res.diffPct = Math.round((eurM2 / avg - 1) * 100);
    if (eurM2 < avg * 0.9) { res.verdict = 'good'; res.label = 'Good deal'; }
    else if (eurM2 > avg * 1.1) { res.verdict = 'over'; res.label = 'Overpriced'; }
    else { res.verdict = 'fair'; res.label = 'Fair price'; }
    return res;
  }

  // ---------- money ----------
  // Red problems that put money at risk, one entry per category.
  var RISK = [
    { cat: 'deposit', label: 'Deposit',
      reasons: { q1: 'deposit not written down', q2: 'no return rules', 'listing-deposit': 'over two months of rent' } },
    { cat: 'utilities', label: 'Surprise bills (3 months)',
      reasons: { q3: 'bills not named', 'listing-utilities': 'bills unknown', 'listing-heating': 'electric heating' } },
    { cat: 'notice', label: 'One month\'s rent',
      reasons: { q4: 'notice period not equal' } }
  ];

  function money(flat) {
    flat = flat || {};
    var price = flat.price > 0 ? flat.price : 0;
    var dep = flat.deposit > 0 ? flat.deposit : 0;
    var fee = flat.agencyFee > 0 ? flat.agencyFee : 0;
    var hasUtil = flat.utilitiesEst !== null && flat.utilitiesEst !== undefined && flat.utilitiesEst >= 0;
    var util = hasUtil ? flat.utilitiesEst : 0;

    var moveInParts = [{ label: 'First month\'s rent', amount: price }, { label: 'Deposit', amount: dep }];
    if (fee) moveInParts.push({ label: 'Agency fee', amount: fee });
    if (util) moveInParts.push({ label: 'Utilities (1st month)', amount: util });

    var reds = problems(flat, []).filter(function (p) { return p.level === 'red'; })
      .map(function (p) { return p.id; });
    var atRiskParts = [], utilitiesMissing = !hasUtil;
    RISK.forEach(function (r) {
      var hit = null;
      Object.keys(r.reasons).forEach(function (id) { if (!hit && reds.indexOf(id) >= 0) hit = id; });
      if (!hit) return;
      var amount = r.cat === 'deposit' ? dep : r.cat === 'utilities' ? util * 3 : price;
      atRiskParts.push({ label: r.label, amount: amount, why: r.reasons[hit], cat: r.cat });
    });

    function sum(list) { return list.reduce(function (t, x) { return t + x.amount; }, 0); }
    return {
      moveIn: sum(moveInParts),
      moveInParts: moveInParts,
      atRisk: sum(atRiskParts),
      atRiskParts: atRiskParts,
      yearly: (price + util) * 12,
      utilitiesMissing: utilitiesMissing
    };
  }

  // ---------- rent vs income ----------
  // Share of monthly take-home income spent on rent + bills. Eurostat: over 40% = overburden.
  function incomeShare(flat, prefs) {
    var inc = prefs && prefs.income > 0 ? prefs.income : null;
    if (!inc || !flat || !(flat.price > 0)) return null;
    var hasUtil = flat.utilitiesEst !== null && flat.utilitiesEst !== undefined && flat.utilitiesEst >= 0;
    var pct = Math.round((flat.price + (hasUtil ? flat.utilitiesEst : 0)) / inc * 100);
    var level = pct <= 30 ? 'green' : pct <= 40 ? 'yellow' : 'red';
    var label = { green: 'Comfortable', yellow: 'Tight', red: 'Above the 40% danger line' }[level];
    return { pct: pct, level: level, label: label, rentOnly: !hasUtil };
  }

  // ---------- match ----------
  function match(flat, prefs) {
    if (!prefs) return { pct: null, reasons: [] };
    var total = 0, got = 0, reasons = [];
    function add(weight, score, ok, text) {
      total += weight; got += weight * Math.max(0, Math.min(1, score));
      reasons.push({ ok: ok, text: text });
    }

    var flatCity = flat.city || cityOfDistrict(flat.district) || 'vilnius';
    if (prefs.city) {
      var inC = flatCity === prefs.city;
      add(40, inC ? 1 : 0, inC, inC ? 'In ' + cityName(flatCity) + ', your city'
        : 'In ' + cityName(flatCity) + ', you want ' + cityName(prefs.city));
    }

    var myDs = (prefs.districts || []).filter(function (id) { return prefs.city && cityOfDistrict(id) === prefs.city; });
    if (myDs.length) {
      var inD = myDs.indexOf(flat.district) >= 0;
      add(25, inD ? 1 : 0, inD, inD ? districtName(flat.district) + ' is one of your districts'
        : districtName(flat.district) + ' is not one of your districts');
    }

    if (prefs.maxRent > 0) {
      if (flat.price === null) add(35, 0.5, false, 'Price is not filled in');
      else if (flat.price <= prefs.maxRent) add(35, 1, true, eur(flat.price) + ' fits your ' + eur(prefs.maxRent) + ' budget');
      else add(35, 1 - (flat.price - prefs.maxRent) / (prefs.maxRent * 0.15), false,
        eur(flat.price) + ' is over your ' + eur(prefs.maxRent) + ' budget');
    }

    var lo = prefs.m2Min, hi = prefs.m2Max;
    if (lo !== null || hi !== null) {
      var rangeTxt = lo !== null && hi !== null ? lo + '-' + hi + ' m²' : (lo !== null ? 'at least ' + lo + ' m²' : 'up to ' + hi + ' m²');
      if (flat.m2 === null) add(15, 0.5, false, 'Size is not filled in');
      else if ((lo === null || flat.m2 >= lo) && (hi === null || flat.m2 <= hi)) add(15, 1, true, flat.m2 + ' m² is in your ' + rangeTxt + ' range');
      else {
        var bound = lo !== null && flat.m2 < lo ? lo : hi;
        add(15, 1 - Math.abs(flat.m2 - bound) / (bound * 0.2), false,
          flat.m2 + ' m² is ' + (flat.m2 < bound ? 'smaller' : 'bigger') + ' than your ' + rangeTxt + ' range');
      }
    }

    if (prefs.rooms > 0) {
      if (flat.rooms === null) add(15, 0.5, false, 'Number of rooms is not filled in');
      else if (flat.rooms >= prefs.rooms) add(15, 1, true, flat.rooms + ' rooms (you want at least ' + prefs.rooms + ')');
      else add(15, flat.rooms === prefs.rooms - 1 ? 0.5 : 0, false,
        'Only ' + flat.rooms + ' room' + (flat.rooms === 1 ? '' : 's') + ' (you want at least ' + prefs.rooms + ')');
    }

    if (prefs.type && prefs.type !== 'any') {
      var okT = flat.type === prefs.type;
      add(10, okT ? 1 : 0, okT, okT ? 'It is the type you want (' + typeLabel(flat.type) + ')'
        : typeLabel(flat.type) + ', not ' + typeLabel(prefs.type));
    }

    return { pct: total ? Math.round(got / total * 100) : 100, reasons: reasons };
  }

  function typeLabel(id) {
    for (var i = 0; i < DATA.flatTypes.length; i++) if (DATA.flatTypes[i].id === id) return DATA.flatTypes[i].label;
    return id;
  }

  // ---------- share text ----------
  function summaryText(flat, prefs) {
    var worries = prefs ? prefs.worries : [];
    var lines = [];
    lines.push((flat.street || 'Flat') + ', ' + districtName(flat.district) + ', ' +
      cityName(flat.city || cityOfDistrict(flat.district) || 'vilnius'));
    var facts = [];
    if (flat.price !== null) facts.push(eur(flat.price) + '/month');
    if (flat.m2 !== null) facts.push(flat.m2 + ' m²');
    if (flat.rooms !== null) facts.push(flat.rooms + ' rooms');
    if (facts.length) lines.push(facts.join(' · '));
    var m = match(flat, prefs);
    if (m.pct !== null) lines.push('Match with my preferences: ' + m.pct + '%');
    var c = counts(flat);
    var vd = verdict(flat);
    lines.push('Verdict: ' + vd.emoji + ' ' + vd.title);
    lines.push('Contract check: ' + c.green + ' green, ' + c.yellow + ' yellow, ' + c.red + ' red (' + c.answered + '/' + c.total + ' answered)');
    var pv = priceVerdict(flat);
    if (pv.verdict !== 'unknown') {
      lines.push('Price: ' + eur(pv.eurM2) + '/m² vs about ' + eur(pv.avg) + '/m² estimate for the area (' +
        (pv.diffPct > 0 ? '+' : '') + pv.diffPct + '%): ' + pv.label);
    } else {
      lines.push('Price: ' + pv.label);
    }
    var p = problems(flat, worries).slice(0, 3);
    if (p.length) {
      lines.push('Top things to ask about:');
      p.forEach(function (x, i) { lines.push((i + 1) + '. ' + x.title); });
    }
    lines.push('Checked with Rent Red Flags');
    return lines.join('\n');
  }

  // ---------- listing text parser (aruodas.lt / skelbiu.lt paste) ----------
  // Pure text parsing in the browser: no network, no AI. Only fills a field when confident.
  var PARSE_TOTAL = 21;

  // Lowercase + strip diacritics, keeping the string length (so indexes map back to the original).
  function fold(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      var d = c;
      try { d = c.normalize ? c.normalize('NFD').charAt(0) : c; } catch (e) { d = c; }
      var l = d.toLowerCase();
      out += l.length === 1 ? l : d;
    }
    return out;
  }
  function fwords(s) { return fold(s).replace(/[^a-z0-9]+/g, ' ').trim(); }

  // A money/area number: "1 200", "1,200", "1.200", "73,5", "890".
  var NUM_RE = /(\d{1,3}(?:[   '.,]\d{3})+(?!\d)|\d+)(?:[.,](\d{1,2}))?(?!\d)/;
  function toNum(m) {
    var whole = m[1].replace(/[^\d]/g, '');
    return parseFloat(whole + (m[2] ? '.' + m[2] : ''));
  }
  function firstNum(s) {
    var m = NUM_RE.exec(s || '');
    return m ? toNum(m) : null;
  }
  function firstInt(s) {
    var m = /-?\d+/.exec(s || '');
    return m ? parseInt(m[0], 10) : null;
  }

  var LT_MONTHS = ['saus', 'vasar', 'kov', 'baland', 'geguz', 'birzel', 'liep', 'rugpj', 'rugs', 'spal', 'lapkr', 'gruod'];
  var EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function monthIdx(word) {
    var i;
    for (i = 0; i < LT_MONTHS.length; i++) if (word.indexOf(LT_MONTHS[i]) === 0) return i;
    for (i = 0; i < EN_MONTHS.length; i++) if (word.indexOf(EN_MONTHS[i]) === 0) return i;
    return -1;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mkDate(y, m, d) {
    y = +y; m = +m; d = +d;
    if (!(y >= 2000 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1) return null;
    return y + '-' + pad2(m) + '-' + pad2(d);
  }
  function parseDate(n) { // n = folded text
    var m;
    if ((m = /(\d{4})[-.\/ ](\d{1,2})[-.\/ ](\d{1,2})(?!\d)/.exec(n))) return mkDate(m[1], m[2], m[3]);
    if ((m = /(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/.exec(n))) return mkDate(m[3], m[2], m[1]);
    if ((m = /(\d{4})\s*(?:m\.?)?\s*([a-z]{3,})\s*(\d{1,2})/.exec(n)) && monthIdx(m[2]) >= 0) return mkDate(m[1], monthIdx(m[2]) + 1, m[3]);
    if ((m = /(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\.?,?\s+(\d{4})/.exec(n)) && monthIdx(m[2]) >= 0) return mkDate(m[3], monthIdx(m[2]) + 1, m[1]);
    if ((m = /([a-z]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/.exec(n)) && monthIdx(m[1]) >= 0) return mkDate(m[3], monthIdx(m[1]) + 1, m[2]);
    return null;
  }

  function parseListing(text) {
    var fields = {};
    try {
      parseInto(typeof text === 'string' ? text : str(text), fields);
    } catch (e) { /* never throw: return what we have */ }
    var found = Object.keys(fields);
    return { fields: fields, found: found, total: PARSE_TOTAL };
  }

  function parseInto(raw, F) {
    if (!raw) return;
    if (raw.length > 50000) raw = raw.slice(0, 50000);
    raw = raw.replace(/\r\n?/g, '\n').replace(/[   \t]/g, ' ');
    var lines = raw.split('\n').map(function (l) { return l.replace(/ {2,}/g, ' ').trim(); })
      .filter(function (l) { return l.length > 0; });
    if (!lines.length) return;
    var folded = lines.map(fold);
    // Drop "similar listings" / mortgage-calculator noise: from a marker line, skip lines
    // until one that looks like a normal "Label: value" line again.
    var NOISE_RE = /panas(?:us|ios|ius|ūs)|similar|related listings|paskolos skaiciuokl|skaiciuokle|mortgage calc/;
    var keepL = [], keepF = [], skipping = false;
    for (var li = 0; li < lines.length; li++) {
      var fl = folded[li];
      if (keepL.length >= 2 && NOISE_RE.test(fl)) { skipping = true; continue; }
      if (skipping) {
        if (/^[a-z][a-z .]{2,40}:\s*\S/.test(fl) && !/kamb|€\s*\/\s*men|eur\s*\/\s*men/.test(fl)) skipping = false;
        else continue;
      }
      keepL.push(lines[li]); keepF.push(fl);
    }
    lines = keepL; folded = keepF;
    if (!lines.length) return;
    var all = folded.join('\n');
    var allSp = folded.join(' ');
    var nowY = new Date().getFullYear();

    function set(k, v, lo, hi) {
      if (v === null || v === undefined || v === '' || F[k] !== undefined) return;
      if (typeof v === 'number') {
        if (!isFinite(v)) return;
        if (lo !== undefined && v < lo) return;
        if (hi !== undefined && v > hi) return;
      }
      F[k] = v;
    }
    // Value after a label: rest of the same line, or the next line if the rest is empty.
    function after(re) {
      for (var i = 0; i < folded.length; i++) {
        var m = re.exec(folded[i]);
        if (!m) continue;
        var start = m.index + m[0].length;
        var n = folded[i].slice(start), o = lines[i].slice(start);
        var lead = /^[\s:=\-–—|]*/.exec(n)[0].length;
        n = n.slice(lead); o = o.slice(lead);
        if (!n && i + 1 < folded.length) { n = folded[i + 1]; o = lines[i + 1]; }
        if (n) return { n: n.slice(0, 80), o: o.slice(0, 80) };
      }
      return null;
    }
    var B = '(?:^|[\\s,;|•·(])'; // label boundary
    function L(src) { return new RegExp(B + src + '(?=\\s*[:=]|\\s*$|\\s+\\d|\\s*€)'); }
    function yesNo(n, allowDepends) {
      n = n.slice(0, 40);
      if (allowDepends && /priklauso|susitar|depend|by agreement|on request|discuss|aptar/.test(n)) return 'depends';
      if (/negalima|draudz|neleid|^ne\b|^no\b|not allowed|forbidden|^nera|nedeklar/.test(n)) return 'no';
      if (/galima|leidz|^taip|^yes|allowed|^gali|^yra|deklaruoti galima/.test(n)) return 'yes';
      return null;
    }
    var v, m;

    // --- type ---
    if (/kambario nuoma|nuomojamas kambarys|kambarys nuomai|\bco-?living\b|room for rent|room rent|bendrabut/.test(allSp)) set('type', 'coliving');
    else if (/\bbuto nuoma|\bbutas nuomai|\bnuomojamas butas|\bapartment|\bflat for rent|\bbutai\b|\bbutas\b/.test(allSp)) set('type', 'flat');
    else if (/\bnamo nuoma|\bnamas nuomai|\bnuomojamas namas|\bhouse for rent|\bkotedz|\bsodyb|\bnamas\b/.test(allSp)) set('type', 'house');
    else if (/\bkambarys\b|\broom\b/.test(allSp)) set('type', 'coliving');

    // --- price ---
    if ((v = after(L('(?:nuomos\\s+)?(?:kaina|price|rent)')))) {
      if (!/^[^\n]{0,15}\/\s*(?:m2|m²|kv)/.test(v.n)) set('price', firstNum(v.n), 50, 10000);
    }
    var priceRe = /(\d[\d \.,']*)\s*(?:€|eur\b|eur\.)\s*(?:\/|per|i)\s*(?:men|mon|mo\b)/g;
    while (F.price === undefined && (m = priceRe.exec(all))) {
      // skip "Komunaliniai mokesčiai: ~60 €/mėn." and similar
      if (/(?:mokesc|komunal|utilit|bills|sildym|heating|imok|paskol|skaiciuokl|mortgage|loan)[^\n]{0,30}$/.test(all.slice(Math.max(0, m.index - 40), m.index))) continue;
      set('price', firstNum(m[1]), 50, 10000);
    }
    if (F.price === undefined && (v = after(L('(?:nuomos\\s+)?(?:kaina|price|rent)')))) {
      if (!/^[^\n]{0,15}\/\s*(?:m2|m²|kv)/.test(v.n)) set('price', firstNum(v.n), 50, 10000);
    }
    if (F.price === undefined && (m = /(?:€|eur)\s*(\d[\d \.,']*)\s*(?:\/|per)\s*(?:men|mon|mo\b)/.exec(all))) set('price', firstNum(m[1]), 50, 10000);

    // --- deposit ---
    if ((m = /(\d[\d \.,']*)\s*(?:€|eur)\.?\s*(?:uzstat|deposit)/.exec(all))) set('deposit', firstNum(m[1]), 0, 30000);
    if (F.deposit === undefined && (v = after(new RegExp(B + '(?:uzstatas|uzstato suma|deposit|depozitas)')))) {
      if (/^(?:nera|nereikia|be uzstato|none|no\b)/.test(v.n)) set('deposit', 0);
      else if ((m = /^(\d+)\s*(?:men|mon)/.exec(v.n)) && F.price !== undefined) set('deposit', +m[1] * F.price, 0, 30000);
      else set('deposit', firstNum(v.n), 0, 30000);
    }
    if (F.deposit === undefined && /be uzstato|no deposit|uzstato nereikia/.test(allSp)) set('deposit', 0);

    // --- area ---
    if ((v = after(L('(?:bendras\\s+)?(?:plotas|area|size)(?:\\s*,\\s*(?:m²|m2|kv\\.?\\s*m\\.?|sq\\.?\\s*m))?')))) set('m2', firstNum(v.n), 8, 1000);
    if (F.m2 === undefined && (m = /(\d+(?:[.,]\d{1,2})?)\s*(?:m²|m2\b|kv\.?\s*m|sq\.?\s*m)/.exec(all))) set('m2', firstNum(m[1]), 8, 1000);

    // --- rooms ---
    if ((v = after(L('(?:kambariu\\s*(?:sk\\.?|skaicius)|kambariai|rooms|number of rooms)')))) set('rooms', firstInt(v.n), 1, 20);
    if (F.rooms === undefined && (m = /(?:^|[^\d])(\d{1,2})\s*(?:-?\s*)(?:kambar|k\. butas|rooms?\b|room flat)/.exec(all))) set('rooms', +m[1], 1, 20);

    // --- floor / floors total ---
    if ((v = after(L('(?:aukstas|floor)')))) {
      if ((m = /^(-?\d{1,2})\s*(?:\/|is|of)\s*(\d{1,2})/.exec(v.n)) && +m[1] <= +m[2]) { set('floor', +m[1], -2, 60); set('floorsTotal', +m[2], 1, 60); }
      else set('floor', firstInt(v.n), -2, 60);
    }
    if (F.floorsTotal === undefined && (v = after(L('(?:aukstu\\s*(?:sk\\.?|skaicius)|floors total|number of floors|total floors|floors)')))) set('floorsTotal', firstInt(v.n), 1, 60);
    if (F.floor === undefined) {
      if ((m = /(-?\d{1,2})\s*(?:-?as|-?ame)?\s*aukst\w*\s*(?:is|\/)\s*(\d{1,2})/.exec(all)) ||
          (m = /(?:aukstas|floor)\s*:?\s*(-?\d{1,2})\s*(?:\/|is|of)\s*(\d{1,2})/.exec(all)) ||
          (m = /(-?\d{1,2})\s*(?:\/|of)\s*(\d{1,2})\s*(?:aukst|floor)/.exec(all))) {
        if (+m[1] <= +m[2]) { set('floor', +m[1], -2, 60); set('floorsTotal', +m[2], 1, 60); }
      }
    }
    if (F.floor !== undefined && F.floorsTotal !== undefined && F.floor > F.floorsTotal) { delete F.floor; delete F.floorsTotal; }

    // --- available from ---
    if ((v = after(new RegExp(B + '(?:laisvas nuo|laisvas|available from|available|isikelimas|galima isikelti(?: nuo)?)')))) set('availableFrom', parseDate(v.n));

    // --- lease length ---
    if ((v = after(new RegExp(B + '(?:nuomos trukme|minimali nuomos trukme|min\\.? nuomos (?:laikotarpis|trukme)|nuomos laikotarpis|lease term|minimum lease|min\\.? lease|lease)')))) {
      if ((m = /(\d{1,2})\s*(?:men|mon)/.exec(v.n))) set('minLeaseMonths', +m[1], 1, 120);
      else if ((m = /(\d{1,2})\s*(?:metu|metai|metams|m\.|year)/.exec(v.n))) set('minLeaseMonths', 12 * m[1], 1, 120);
    }
    if (F.minLeaseMonths === undefined && (m = /(?:ne trumpiau nei|nuo|min\.?|minimum)\s*(\d{1,2})\s*(?:men|mon)/.exec(allSp))) set('minLeaseMonths', +m[1], 1, 120);

    // --- max people ---
    if ((v = after(new RegExp(B + '(?:gali gyventi|maks\\.? gyventoju|gyventoju sk\\w*|max\\.? (?:people|tenants|occupants)|max people)')))) set('maxPeople', firstInt(v.n), 1, 30);
    if (F.maxPeople === undefined && (m = /iki\s*(\d{1,2})\s*asm/.exec(all))) set('maxPeople', +m[1], 1, 30);

    // --- pets ---
    if ((v = after(new RegExp(B + '(?:gyvunai|naminiai gyvunai|augintiniai|pets|pets allowed)')))) set('pets', yesNo(v.n, true));
    if (F.pets === undefined) {
      if (/be gyvunu|gyvunai negalimi|gyvunu negalima|no pets/.test(allSp)) set('pets', 'no');
      else if (/su gyvunais galima|gyvunai galimi|pets allowed|pet friendly/.test(allSp)) set('pets', 'yes');
    }

    // --- declaration ---
    if ((v = after(new RegExp(B + '(?:gyvenamosios vietos deklaravimas|deklaravimas|deklaracija|galimybe deklaruotis|address declaration|declaration)')))) set('declaration', yesNo(v.n, false));
    if (F.declaration === undefined) {
      if (/(?:deklaruotis|deklaruoti|deklaravimas)\s*(?:yra\s*)?negalima|be deklaravimo|deklaruotis negalima/.test(allSp)) set('declaration', 'no');
      else if (/galima deklaruoti|galima deklaruotis|deklaravimas galimas|galimybe deklaruotis/.test(allSp)) set('declaration', 'yes');
    }

    // --- build year ---
    if ((v = after(new RegExp(B + '(?:statybos metai|pastatymo metai|year built|build year|built in|built)')))) {
      if ((m = /(1[89]\d\d|20\d\d)/.exec(v.n))) set('buildYear', +m[1], 1800, nowY + 3);
    }
    if (F.buildYear === undefined && (v = after(new RegExp(B + 'metai(?=\\s*:)')))) {
      if ((m = /^(1[89]\d\d|20\d\d)(?!\d)/.exec(v.n))) set('buildYear', +m[1], 1800, nowY + 3);
    }
    if (F.buildYear === undefined && (m = /(1[89]\d\d|20\d\d)\s*m\.?\s*(?:statyb|pastat|renov)/.exec(allSp))) set('buildYear', +m[1], 1800, nowY + 3);

    // --- building type ---
    var BT = DATA.buildingTypes;
    function btOf(n) {
      n = n.slice(0, 40);
      if (/murin|brick/.test(n)) return BT[0];
      if (/blokin|block|panel|plokst/.test(n)) return BT[1];
      if (/monolit/.test(n)) return BT[2];
      if (/medin|rastin|wood|timber/.test(n)) return BT[3];
      if (/karkasin|frame|kita|other/.test(n)) return BT[4];
      return null;
    }
    if ((v = after(new RegExp(B + '(?:pastato tipas|namo tipas|building type|construction type|statybos tipas)')))) set('buildingType', btOf(v.n));
    if (F.buildingType === undefined && (m = /\b(murinis|murinio|muriniame|blokinis|blokinio|blokiniame|monolitinis|monolitinio|monolitiniame|medinis|medinio|mediniame|brick|panel|monolithic|wooden)\b/.exec(allSp))) set('buildingType', btOf(m[1]));

    // --- heating ---
    var HT = DATA.heatingTypes;
    function htOf(n) {
      n = n.slice(0, 60);
      var opts = [
        [/centrin|central|district/, HT[0]],
        [/dujin|dujos|\bgas\b/, HT[1]],
        [/elektr|electric/, HT[2]],
        [/geoterm|silumos siurb|siluminis siurb|heat pump|oras[- ]vanduo|oras[- ]oras|geotherm/, HT[3]],
        [/kietu kuru|krosn|zidin|kita|other|granul|malk|solid fuel/, HT[4]]
      ];
      var best = null, bestAt = 1e9;
      opts.forEach(function (o) { var x = o[0].exec(n); if (x && x.index < bestAt) { bestAt = x.index; best = o[1]; } });
      return best;
    }
    if ((v = after(new RegExp(B + '(?:sildymas|sildymo tipas|sildymo budas|heating|heating type)')))) set('heating', htOf(v.n));
    if (F.heating === undefined && (m = /(centrinis|dujinis|elektrinis|geoterminis)\s+sildymas|sildymas\s*[-–]?\s*(centrinis|dujinis|elektra|geoterminis)/.exec(allSp))) set('heating', htOf(m[1] || m[2]));

    // --- utilities ---
    if ((v = after(new RegExp(B + '(?:komunaliniai mokesciai|komunaliniai|mokesciai|utilities|bills)')))) {
      if (!/^(?:iskaiciuot|included|i kaina|ieina)/.test(v.n)) set('utilitiesEst', firstNum(v.n), 0, 2000);
    }
    if (F.utilitiesEst === undefined && (m = /(?:mokesciai|komunaliniai|utilities)[^\n\d]{0,25}(\d[\d.,]*)\s*(?:€|eur)/.exec(all))) set('utilitiesEst', firstNum(m[1]), 0, 2000);
    if (F.utilitiesEst === undefined && (m = /(?:~|apie|iki)?\s*(\d[\d.,]*)\s*(?:€|eur)\.?\s*(?:\+\s*)?(?:komunalin|mokesc|utilities)/.exec(all))) set('utilitiesEst', firstNum(m[1]), 0, 2000);

    // --- agency fee ---
    if ((v = after(new RegExp(B + '(?:tarpininkavimo mokestis|tarpininkavimo|agenturos mokestis|agenturos|agency fee|brokerage fee|komisinis mokestis)')))) {
      if (/^(?:nera|netaikomas|be |0\b|none|no\b)/.test(v.n)) set('agencyFee', 0);
      else if ((m = /(\d{1,3})\s*%/.exec(v.n)) && F.price !== undefined) set('agencyFee', Math.round(F.price * m[1] / 100), 0, 30000);
      else if ((m = /^(\d)\s*(?:men|mon)/.exec(v.n)) && F.price !== undefined) set('agencyFee', +m[1] * F.price, 0, 30000);
      else set('agencyFee', firstNum(v.n), 0, 30000);
    }
    if (F.agencyFee === undefined && /be tarpininku|be tarpininkavimo|no agency fee|tiesiogiai is savininko/.test(allSp)) set('agencyFee', 0);

    // --- city / district / street ---
    parsePlace(lines, folded, allSp, F);
  }

  var CITY_FORMS = {
    vilnius: ['vilnius', 'vilniaus', 'vilniuje'],
    kaunas: ['kaunas', 'kauno', 'kaune'],
    klaipeda: ['klaipeda', 'klaipedos', 'klaipedoje'],
    siauliai: ['siauliai', 'siauliu', 'siauliuose'],
    panevezys: ['panevezys', 'panevezio', 'panevezyje'],
    marijampole: ['marijampole', 'marijampoles', 'marijampoleje'],
    palanga: ['palanga', 'palangos', 'palangoje']
  };
  var STREET_RE = /(?:\bg\.|\bgatve|\bgatv\.|\bpr\.|\bprospektas|\bal\.|\baleja|\bpl\.|\bplentas|\bskg\.|\bskersgatvis|\btak\.|\btakas|\bstreet\b|\bstr\.|\bave\b)/;
  function cleanPart(p) { return fwords(p).replace(/\b(?:m|miestas|sav|savivaldybe|r|raj|rajonas|mkr|mikrorajonas|sen|seniunija)\b/g, ' ').replace(/\s+/g, ' ').trim(); }

  function parsePlace(lines, folded, allSp, F) {
    var cityId = null, distId = null, street = null, i, j, titleCity = false;
    function cityOfPart(p) {
      var w = cleanPart(p);
      for (var id in CITY_FORMS) if (CITY_FORMS[id].indexOf(w) >= 0) return id;
      return null;
    }
    function distOfPart(p, cId) {
      var w = cleanPart(p);
      var ds = DATA.districts.filter(function (d) { return d.city === cId; });
      for (var k = 0; k < ds.length; k++) if (fwords(ds[k].name) === w) return ds[k].id;
      return null;
    }
    // 1) Title-like line "Vilnius, Jeruzalė, Maumedžių g." (comma or / separated parts).
    // Keep scanning comma lines (same city only) until one also names a known district.
    for (i = 0; i < lines.length && !(cityId && distId); i++) {
      var parts = lines[i].split(/\s*[,\/|·•]\s*|\s+[-–]\s+/);
      if (parts.length < 2 || lines[i].length > 200) continue;
      for (j = 0; j < parts.length; j++) {
        var c = cityOfPart(parts[j]);
        if (!c || (cityId && c !== cityId)) continue;
        cityId = c;
        titleCity = true;
        for (var k = 0; k < parts.length; k++) {
          if (k === j) continue;
          if (!distId) distId = distOfPart(parts[k], c);
          if (!street && STREET_RE.test(fold(parts[k])) && parts[k].length <= 60) street = parts[k].trim();
        }
        break;
      }
    }
    // 2) Label "Miestas: Kaunas" / "Mikrorajonas: Šilainiai" / "Gatvė: ..."
    function labelled(re) {
      for (var q = 0; q < folded.length; q++) {
        var mm = re.exec(folded[q]);
        if (!mm) continue;
        var st = mm.index + mm[0].length;
        var o = lines[q].slice(st).replace(/^[\s:=\-–]*/, '');
        if (!o && q + 1 < lines.length) o = lines[q + 1];
        if (o) return o.slice(0, 60);
      }
      return null;
    }
    var lv;
    if (!cityId && (lv = labelled(/(?:^|\s)(?:miestas|savivaldybe|city|vietove|location)(?=\s*:|\s*$)/))) {
      lv.split(/\s*[,\/]\s*/).forEach(function (p) { if (!cityId) cityId = cityOfPart(p); });
    }
    // 3) Bare city mention anywhere (first city found by earliest position).
    if (!cityId) {
      var best = 1e9;
      for (var id in CITY_FORMS) {
        CITY_FORMS[id].forEach(function (form) {
          var mm = new RegExp('(?:^|[^a-z])' + form + '(?![a-z])').exec(allSp);
          // skip "Kauno g." style street names
          if (mm && !/^\s*(?:g\.|gatv|pl\.|pr\.)/.test(allSp.slice(mm.index + mm[0].length)) && mm.index < best) { best = mm.index; cityId = id; }
        });
      }
    }
    if (!distId && (lv = labelled(/(?:^|\s)(?:mikrorajonas|rajonas|seniunija|district|neighbourhood|neighborhood)(?=\s*:|\s*$)/))) {
      if (cityId) distId = distOfPart(lv.split(/\s*,\s*/)[0], cityId);
      else lv.split(/\s*,\s*/).forEach(function (p) { if (!distId) distId = uniqueDistrict(cleanPart(p)); });
    }
    // 4) District name anywhere in the text (within the known city, or unique across all cities).
    if (!distId && !titleCity) {
      var pool = cityId ? DATA.districts.filter(function (d) { return d.city === cityId; }) : DATA.districts;
      var bestAt = 1e9;
      pool.forEach(function (d) {
        var nm = fwords(d.name);
        if (!cityId && !uniqueDistrict(nm)) return;
        var mm = new RegExp('(?:^|[^a-z])' + nm + '(?![a-z])').exec(allSp);
        if (mm && !/^\s*(?:g\.|gatv|pl\.|pr\.)/.test(allSp.slice(mm.index + mm[0].length)) && mm.index < bestAt) { bestAt = mm.index; distId = d.id; }
      });
    }
    if (!cityId && distId) cityId = cityOfDistrict(distId);
    if (distId && cityOfDistrict(distId) !== cityId) distId = null;
    // 5) Street: labelled, or "Xxx g. 12" anywhere.
    if (!street && (lv = labelled(/(?:^|\s)(?:gatve|adresas|address|street)(?=\s*:|\s*$)/))) street = lv.split(/\s*,\s*/)[0].trim();
    if (!street) {
      var sm = /([A-ZĄČĘĖĮŠŲŪŽ][A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž\-]+(?:\s+[A-ZĄČĘĖĮŠŲŪŽ][A-Za-zĄČĘĖĮŠŲŪŽąčęėįšųūž\-]+)?\s+(?:g\.|gatvė|pr\.|al\.|pl\.|skg\.|tak\.)(?:\s*\d+[A-Za-z]?(?:-\d+)?)?)/.exec(lines.join('\n'));
      if (sm) street = sm[1];
    }
    if (street) {
      street = street.replace(/\s+/g, ' ').replace(/[,;\s]+$/, '');
      if (!/\d/.test(street)) {
        var hn = labelled(/(?:^|\s)(?:namo numeris|namo nr\.?|house number|house no\.?)(?=\s*:|\s*$)/);
        var hm = hn && /^\s*(\d{1,4}[a-z]?)\b/i.exec(hn);
        if (hm) street += ' ' + hm[1];
      }
    }
    if (cityId) F.city = cityId;
    if (distId) F.district = distId;
    if (street && street.length >= 3 && street.length <= 80) F.street = street;
  }
  function uniqueDistrict(foldedName) {
    var hits = DATA.districts.filter(function (d) { return fwords(d.name) === foldedName; });
    return hits.length === 1 ? hits[0].id : null;
  }

  window.RRF = {
    loadState: loadState,
    saveState: saveState,
    newId: newId,
    resizePhoto: resizePhoto,
    districtName: districtName,
    cityName: cityName,
    districtsOf: districtsOf,
    counts: counts,
    overall: overall,
    verdict: verdict,
    isAgreed: isAgreed,
    fixedItems: fixedItems,
    listingFlags: listingFlags,
    problems: problems,
    askList: askList,
    biggestRedFlag: biggestRedFlag,
    priceVerdict: priceVerdict,
    money: money,
    incomeShare: incomeShare,
    match: match,
    summaryText: summaryText,
    parseListing: parseListing
  };
})();

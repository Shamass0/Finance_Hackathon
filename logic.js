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
      answers: cleanAnswers(f.answers)
    };
    if (f.isExample) flat.isExample = true;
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
      type: oneOf(p.type, TYPES.concat('any'), 'any')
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
  function counts(flat) {
    var c = { green: 0, yellow: 0, red: 0, answered: 0, total: Q.length };
    var a = (flat && flat.answers) || {};
    Q.forEach(function (q) {
      if (a[q.id] === 'yes') c.green++;
      else if (a[q.id] === 'unsure') c.yellow++;
      else if (a[q.id] === 'no') c.red++;
      else return;
      c.answered++;
    });
    return c;
  }

  function overall(flat) {
    var c = counts(flat);
    if (c.red > 0) return 'red'; // one "No" is already a red flag, even before the check is finished
    if (c.answered < c.total) return 'none';
    if (c.yellow > 0) return 'yellow';
    return 'green';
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
  function problems(flat, worries) {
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
    list.forEach(function (p) { delete p._order; });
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
    listingFlags: listingFlags,
    problems: problems,
    askList: askList,
    biggestRedFlag: biggestRedFlag,
    priceVerdict: priceVerdict,
    money: money,
    match: match,
    summaryText: summaryText
  };
})();

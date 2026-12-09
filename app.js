// Rent Red Flags: step-by-step checklist. All content comes from window.RRF_DATA (data.js).
(function () {
  'use strict';

  var DATA = window.RRF_DATA;
  var stepEl = document.getElementById('step');
  var navEl = document.getElementById('nav');
  var progressEl = document.getElementById('progress');

  if (!DATA) {
    stepEl.innerHTML = '<p class="err">Could not load the checklist data (data.js).</p>';
    return;
  }

  var STORAGE_KEY = 'rrf-state-v1';
  var STEP_NAMES = ['Your worries', 'Checklist', 'Result', 'Questions to ask'];
  var LAST = STEP_NAMES.length - 1;
  var state = { step: 0, worries: [], answers: {} };

  // ---------- storage ----------
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (s && typeof s === 'object') {
        state.step = Math.min(Math.max(parseInt(s.step, 10) || 0, 0), LAST);
        state.worries = Array.isArray(s.worries) ? s.worries : [];
        state.answers = {};
        if (s.answers && typeof s.answers === 'object') {
          DATA.questions.forEach(function (q) {
            var a = s.answers[q.id];
            if (a === 'yes' || a === 'no' || a === 'unsure') state.answers[q.id] = a;
          });
        }
      }
    } catch (e) { /* ignore */ }
  }

  // ---------- helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(label, cls, onClick) {
    var b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function allAnswered() {
    return DATA.questions.every(function (q) { return !!state.answers[q.id]; });
  }

  // Result items: yellow/red only, worried first, red before yellow, then question order.
  function problems() {
    var items = [];
    DATA.questions.forEach(function (q, i) {
      var a = state.answers[q.id];
      if (a !== 'no' && a !== 'unsure') return;
      var worried = (q.worries || []).some(function (w) { return state.worries.indexOf(w) !== -1; });
      items.push({ q: q, level: a === 'no' ? 'red' : 'yellow', worried: worried, order: i });
    });
    items.sort(function (a, b) {
      if (a.worried !== b.worried) return a.worried ? -1 : 1;
      if (a.level !== b.level) return a.level === 'red' ? -1 : 1;
      return a.order - b.order;
    });
    return items;
  }

  function counts() {
    var c = { green: 0, yellow: 0, red: 0 };
    DATA.questions.forEach(function (q) {
      var a = state.answers[q.id];
      if (a === 'yes') c.green++;
      else if (a === 'unsure') c.yellow++;
      else if (a === 'no') c.red++;
    });
    return c;
  }

  // ---------- navigation ----------
  function go(step) {
    state.step = step;
    save();
    render();
    stepEl.focus();
    window.scrollTo(0, 0);
  }

  function hasAnswers() {
    return Object.keys(state.answers).length > 0;
  }

  function startOver() {
    if (hasAnswers() && !window.confirm('Start over? Your answers will be cleared.')) return;
    state = { step: 0, worries: [], answers: {} };
    save();
    render();
    stepEl.focus();
    window.scrollTo(0, 0);
  }

  function loadExample() {
    if (hasAnswers() && !window.confirm('Load the example contract? Your answers will be replaced.')) return;
    state.worries = (DATA.example.worries || []).slice();
    state.answers = Object.assign({}, DATA.example.answers);
    go(2);
  }

  // ---------- rendering ----------
  function renderProgress() {
    progressEl.innerHTML = '';
    progressEl.appendChild(el('div', 'label', 'Step ' + (state.step + 1) + ' of ' + STEP_NAMES.length + ': ' + STEP_NAMES[state.step]));
    for (var i = 0; i < STEP_NAMES.length; i++) {
      progressEl.appendChild(el('div', 'dot' + (i <= state.step ? ' done' : '')));
    }
  }

  function renderWorries() {
    stepEl.appendChild(el('h2', '', 'What worries you about renting?'));
    stepEl.appendChild(el('p', 'sub', 'Tick any that apply. We will show those checks first. You can skip this.'));
    DATA.worries.forEach(function (w) {
      var label = el('label', 'worry');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = state.worries.indexOf(w.id) !== -1;
      cb.addEventListener('change', function () {
        var i = state.worries.indexOf(w.id);
        if (cb.checked && i === -1) state.worries.push(w.id);
        if (!cb.checked && i !== -1) state.worries.splice(i, 1);
        save();
      });
      label.appendChild(cb);
      label.appendChild(el('span', 'emoji', w.emoji));
      label.appendChild(el('span', '', w.label));
      stepEl.appendChild(label);
    });
    var extra = el('div', 'extra');
    extra.appendChild(button('Try the example contract', '', loadExample));
    stepEl.appendChild(extra);
  }

  var CHOICES = [
    { v: 'yes', label: '✅ Yes' },
    { v: 'no', label: '❌ No' },
    { v: 'unsure', label: '❓ Not sure' }
  ];

  function renderChecklist() {
    stepEl.appendChild(el('h2', '', 'Check your contract'));
    stepEl.appendChild(el('p', 'sub', 'Answer each question about the contract or the landlord.'));
    DATA.questions.forEach(function (q, i) {
      var fs = el('fieldset', 'q');
      var lg = el('legend');
      lg.appendChild(el('span', 'num', (i + 1) + '. '));
      lg.appendChild(document.createTextNode(q.text));
      fs.appendChild(lg);
      fs.appendChild(el('p', 'hint', q.hint));
      var row = el('div', 'answers');
      CHOICES.forEach(function (c) {
        var b = button(c.label, c.v, function () {
          state.answers[q.id] = c.v;
          save();
          Array.prototype.forEach.call(row.children, function (x, k) {
            x.setAttribute('aria-pressed', CHOICES[k].v === c.v ? 'true' : 'false');
          });
          updateNav();
        });
        b.setAttribute('aria-pressed', state.answers[q.id] === c.v ? 'true' : 'false');
        row.appendChild(b);
      });
      fs.appendChild(row);
      stepEl.appendChild(fs);
    });
  }

  function worriedTag() {
    return el('span', 'tag', '👀 you worried about this');
  }

  function renderResult() {
    var c = counts();
    var overall = c.red ? 'red' : (c.yellow ? 'yellow' : 'green');
    var info = {
      red: ['🔴', 'Red: do not sign yet'],
      yellow: ['🟡', 'Yellow: check a few things first'],
      green: ['🟢', 'Green: looks good']
    }[overall];

    stepEl.appendChild(el('h2', '', 'Your result'));
    var light = el('div', 'light ' + overall);
    light.setAttribute('role', 'status');
    light.setAttribute('aria-live', 'polite');
    light.appendChild(el('div', 'big', info[0]));
    light.appendChild(el('div', 'verdict', info[1]));
    var cs = el('div', 'counts');
    cs.appendChild(el('span', '', '🟢 ' + c.green + ' green'));
    cs.appendChild(el('span', '', '🟡 ' + c.yellow + ' yellow'));
    cs.appendChild(el('span', '', '🔴 ' + c.red + ' red'));
    light.appendChild(cs);
    stepEl.appendChild(light);

    var items = problems();
    if (!items.length) {
      stepEl.appendChild(el('p', 'sub', 'No problems found. Still read the whole contract before signing.'));
    }
    items.forEach(function (it) {
      var d = el('div', 'issue ' + it.level);
      var t = el('div', 't', (it.level === 'red' ? '🔴 ' : '🟡 ') + it.q.text);
      if (it.worried) t.appendChild(worriedTag());
      d.appendChild(t);
      d.appendChild(el('p', 'w', it.level === 'red' ? it.q.why.no : it.q.why.unsure));
      stepEl.appendChild(d);
    });
    if (c.green && items.length) {
      stepEl.appendChild(el('p', 'ok', '🟢 ' + c.green + ' answered Yes, those look fine.'));
    }
  }

  function askText(items) {
    return 'Questions for my landlord:\n' + items.map(function (it, i) {
      return (i + 1) + '. ' + it.q.ask;
    }).join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }
  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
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
      ok ? resolve() : reject(new Error('copy failed'));
    });
  }

  function renderAsk() {
    stepEl.appendChild(el('h2', '', 'Questions to ask the landlord'));
    var items = problems();
    if (!items.length) {
      var e = el('div', 'empty');
      e.appendChild(el('strong', '', '🎉 No questions needed.'));
      e.appendChild(el('p', '', 'Everything looks green. Still read the whole contract before you sign.'));
      stepEl.appendChild(e);
      return;
    }
    stepEl.appendChild(el('p', 'sub', 'Ask these before you sign, ideally in writing.'));
    var ol = el('ol', 'asklist');
    items.forEach(function (it) {
      var li = el('li', '', it.q.ask);
      if (it.worried) li.appendChild(worriedTag());
      ol.appendChild(li);
    });
    stepEl.appendChild(ol);

    var wrap = el('div');
    var msg = el('span', 'copied');
    msg.setAttribute('role', 'status');
    var msgTimer;
    var btn = button('📋 Copy questions', 'primary', function () {
      clearTimeout(msgTimer);
      copyText(askText(items)).then(function () {
        msg.textContent = 'Copied!';
      }, function () {
        msg.textContent = 'Could not copy, please select the text.';
      });
      msgTimer = setTimeout(function () { msg.textContent = ''; }, 2500);
    });
    wrap.appendChild(btn);
    wrap.appendChild(msg);
    stepEl.appendChild(wrap);
  }

  var nextBtn;
  function updateNav() {
    if (nextBtn && state.step === 1) nextBtn.disabled = !allAnswered();
    var hint = document.getElementById('nav-hint');
    if (hint) hint.textContent = allAnswered() ? '' : 'Answer all questions to continue.';
  }

  function renderNav() {
    navEl.innerHTML = '';
    nextBtn = null;
    if (state.step > 0) navEl.appendChild(button('← Back', '', function () { go(state.step - 1); }));
    navEl.appendChild(el('span', 'spacer'));
    if (state.step < LAST) {
      nextBtn = button(state.step === 1 ? 'See result →' : 'Next →', 'primary', function () { go(state.step + 1); });
      navEl.appendChild(nextBtn);
    } else {
      navEl.appendChild(button('Start over', 'primary', startOver));
    }
    if (state.step === 1) {
      var h = el('p', 'sub', '');
      h.id = 'nav-hint';
      h.style.flexBasis = '100%';
      h.style.margin = '0';
      h.style.textAlign = 'right';
      navEl.appendChild(h);
    }
    updateNav();
  }

  function render() {
    renderProgress();
    stepEl.innerHTML = '';
    [renderWorries, renderChecklist, renderResult, renderAsk][state.step]();
    renderNav();
  }

  load();
  // A restored result/ask step with unanswered questions makes no sense: go back to the checklist.
  if (state.step >= 2 && !allAnswered()) state.step = 1;
  render();
})();

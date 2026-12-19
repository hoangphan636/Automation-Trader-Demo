(function () {
  'use strict';
  var D = JSON.parse(document.getElementById('extent-data').textContent);
  var tests = D.tests;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var state = { status: 'all', tag: '', q: '', sort: 'status', sel: null, internal: false };

  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kid = arguments[i];
      if (Array.isArray(kid)) kid.forEach(function (c) { if (c) el.appendChild(c); });
      else if (kid != null && kid !== false) el.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    }
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function dur(ms) {
    if (ms < 1000) return Math.round(ms) + 'ms';
    if (ms < 60000) return (ms / 1000).toFixed(2) + 's';
    return Math.floor(ms / 60000) + 'm ' + Math.round((ms % 60000) / 1000) + 's';
  }
  function when(iso) { var d = new Date(iso); return d.toLocaleString() + ' (' + d.toISOString() + ')'; }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function isFail(t) { return t.status === 'failed' || t.status === 'timedOut'; }
  function isSkip(t) { return t.status === 'skipped' || t.status === 'interrupted'; }
  function kind(t) { return t.flaky ? 'flaky' : t.status; }
  function bddSteps(t) { return t.steps.filter(function (s) { return s.keyword; }); }
  function find(id) { return tests.filter(function (t) { return t.id === id; })[0]; }
  function sum(arr, fn) { return arr.reduce(function (n, x) { return n + fn(x); }, 0); }

  var totals = {
    all: D.summary.total,
    passed: D.summary.passed,
    failed: D.summary.failed,
    flaky: D.summary.flaky,
    skipped: D.summary.skipped,
    steps: sum(tests, function (t) { return bddSteps(t).length; }),
    shots: sum(tests, function (t) { return t.screenshots.length; })
  };

  function renderHeader() {
    document.title = D.title;
    $('#title').textContent = D.title;
    $('#chipProject').textContent = D.project;
    $('#chipEnv').textContent = 'Env: ' + (D.meta.Environment || 'n/a');
    $('#chipTime').textContent = new Date(D.startTime).toLocaleString();
    $('#chipTime').title = when(D.startTime);
    $('#chipDur').textContent = dur(D.totalDuration);
    $('#chipAuthor').textContent = D.author;
    var v = $('#verdict');
    var rate = totals.all ? Math.round(((totals.passed + totals.flaky) / totals.all) * 100) : 0;
    if (totals.failed) v.appendChild(h('div', { class: 'verdict fail', text: 'FAILED: ' + totals.failed + ' of ' + totals.all + ' tests failed (' + rate + '% pass rate)' }));
    else if (totals.flaky) v.appendChild(h('div', { class: 'verdict warn', text: 'PASSED WITH FLAKY TESTS: ' + totals.flaky + ' needed a retry' }));
    else v.appendChild(h('div', { class: 'verdict pass', text: totals.all ? 'PASSED: all ' + totals.all + ' tests green' : 'No tests were executed' }));
    D.globalErrors.forEach(function (e) { $('#errors').appendChild(h('div', { class: 'banner-err', text: 'Run error: ' + e })); });
    var avg = totals.steps ? sum(tests, function (t) { return sum(bddSteps(t), function (s) { return s.duration; }); }) / totals.steps : 0;
    [['Total', totals.all, ''], ['Passed', totals.passed, 'pass'], ['Failed', totals.failed, 'fail'], ['Flaky', totals.flaky, 'flaky'],
      ['Skipped', totals.skipped, 'skip'], ['Pass rate', rate + '%', ''], ['Duration', dur(D.totalDuration), ''],
      ['Steps', totals.steps, ''], ['Screenshots', totals.shots, ''], ['Avg step', dur(avg), '']].forEach(function (c) {
      $('#cards').appendChild(h('div', { class: 'card' }, h('div', { class: 'k', text: c[0] }), h('div', { class: 'v ' + c[2], text: String(c[1]) })));
    });
  }

  function visibleTests() {
    var q = state.q.toLowerCase();
    var rank = { failed: 0, timedOut: 0, flaky: 1, skipped: 2, interrupted: 2, passed: 3 };
    var list = tests.filter(function (t) {
      var okStatus = state.status === 'all' || (state.status === 'failed' ? isFail(t) : state.status === 'skipped' ? isSkip(t)
        : state.status === 'flaky' ? t.flaky : t.status === 'passed' && !t.flaky);
      var okTag = !state.tag || t.tags.indexOf(state.tag) >= 0;
      var okQ = !q || (t.name + ' ' + t.feature + ' ' + t.tags.join(' ')).toLowerCase().indexOf(q) >= 0;
      return okStatus && okTag && okQ;
    });
    var order = function (t) { return tests.indexOf(t); };
    list.sort(function (a, b) {
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      if (state.sort === 'slow') return b.duration - a.duration;
      if (state.sort === 'status') return (rank[kind(a)] - rank[kind(b)]) || (order(a) - order(b));
      return order(a) - order(b);
    });
    return list;
  }

  function renderToolbar() {
    var seg = clear($('#statusSeg'));
    ['all', 'passed', 'failed', 'flaky', 'skipped'].forEach(function (s) {
      seg.appendChild(h('button', { class: 'btn' + (state.status === s ? ' on' : ''), type: 'button', text: s + ' (' + totals[s] + ')',
        onclick: function () { state.status = s; renderAll(); } }));
    });
    var freq = {};
    tests.forEach(function (t) { t.tags.forEach(function (g) { freq[g] = (freq[g] || 0) + 1; }); });
    var tagSeg = clear($('#tagSeg'));
    Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 14).forEach(function (g) {
      tagSeg.appendChild(h('button', { class: 'tag' + (state.tag === g ? ' on' : ''), type: 'button', text: g + ' ' + freq[g],
        onclick: function () { state.tag = state.tag === g ? '' : g; renderAll(); } }));
    });
  }

  function renderList() {
    var list = clear($('#list'));
    var rows = visibleTests();
    if (!rows.length) list.appendChild(h('div', { class: 'empty', text: 'No tests match the current filters.' }));
    rows.forEach(function (t) {
      var k = kind(t);
      list.appendChild(h('button', { class: 'item ' + k + (t.id === state.sel ? ' sel' : ''), type: 'button', 'data-id': t.id, onclick: function () { select(t.id); } },
        h('div', { class: 'nm', text: t.name, title: t.name }),
        h('div', { class: 'sub' }, h('span', { class: 'badge b-' + k, text: k }), h('span', { text: bddSteps(t).length + ' steps, ' + t.screenshots.length + ' img' }), h('span', { text: dur(t.duration) }))));
    });
  }

  function select(id, stepIndex) {
    state.sel = id;
    history.replaceState(null, '', '#test=' + id + (stepIndex != null ? '&step=' + stepIndex : ''));
    renderList();
    renderDetail(stepIndex);
  }

  function shotFigure(t, i) {
    var s = t.screenshots[i];
    var dims = s.width ? s.width + 'x' + s.height + ' | ' : '';
    return h('figure', { class: 'shot ' + s.status },
      h('img', { src: s.src, loading: 'lazy', alt: s.stepLabel, tabindex: '0', onclick: function () { openLb(t, i); },
        onkeydown: function (e) { if (e.key === 'Enter') openLb(t, i); } }),
      h('figcaption', null, h('span', { text: s.stepLabel }), h('span', { text: dims + kb(s.bytes) })));
  }

  function stepBlock(t, s, n, total) {
    var hasBody = s.error || s.shots.length || s.keyword;
    var body = h('div', { class: 'step-b' + (hasBody ? '' : ' hide') });
    if (s.error) body.appendChild(h('pre', { class: 'err', text: s.error }));
    if (s.shots.length) body.appendChild(h('div', { class: 'shots' }, s.shots.map(function (i) { return shotFigure(t, i); })));
    else if (s.keyword) body.appendChild(h('div', { class: 'noshot', text: 'No screenshot for this step (capture mode is off or on-failure).' }));
    var left = total ? (s.offset / total) * 100 : 0;
    var width = total ? Math.max(0.6, (s.duration / total) * 100) : 0;
    var head = h('button', { class: 'step-h', type: 'button', 'aria-expanded': 'true',
      onclick: function () { body.classList.toggle('hide'); head.setAttribute('aria-expanded', String(!body.classList.contains('hide'))); } },
      h('span', { class: 'step-n', text: s.keyword ? 'Step ' + n : 'Hook' }),
      h('span', { class: 'kw', text: s.keyword }),
      h('span', { class: 'step-t', text: s.keyword ? s.text : s.title }),
      h('span', { class: 'badge b-' + (s.status === 'failed' ? 'failed' : 'passed'), text: s.status === 'failed' ? 'fail' : 'pass' }),
      h('span', { class: 'dur', text: (s.slow ? 'SLOW ' : '') + dur(s.duration) }));
    return h('div', { class: 'step ' + s.status + (s.slow ? ' slow' : '') + (s.keyword ? '' : ' internal'), id: 'step-' + t.id + '-' + s.index },
      head, h('div', { class: 'bar' }, h('i', { style: 'left:' + left.toFixed(2) + '%;width:' + width.toFixed(2) + '%' })), body);
  }

  function renderDetail(stepIndex) {
    var d = clear($('#detail'));
    var t = find(state.sel);
    if (!t) { d.appendChild(h('div', { class: 'empty', text: 'Select a test to see its steps and screenshots.' })); return; }
    var k = kind(t);
    d.appendChild(h('div', null, h('span', { class: 'badge b-' + k, text: k }), ' ',
      t.retries ? h('span', { class: 'badge b-skipped', text: 'retry #' + t.retries + ' of ' + t.attempts.length + ' attempts' }) : null));
    d.appendChild(h('h2', { text: t.name }));
    d.appendChild(h('div', { class: 'meta' }, ['Feature: ' + t.feature, 'Project: ' + (t.project || 'n/a'), 'File: ' + t.file, 'Worker: ' + t.workerIndex,
      'Started: ' + new Date(t.startTime).toLocaleTimeString(), 'Ended: ' + new Date(t.endTime).toLocaleTimeString(), 'Duration: ' + dur(t.duration)]
      .map(function (x) { return h('span', { text: x }); })));
    d.appendChild(h('div', null, t.tags.map(function (g) { return h('button', { class: 'tag', type: 'button', text: g, onclick: function () { state.tag = g; renderAll(); } }); })));
    t.annotations.forEach(function (a) { d.appendChild(h('div', { class: 'meta', text: a.type + ': ' + a.description })); });

    var steps = bddSteps(t);
    var failedStep = steps.filter(function (s) { return s.status === 'failed'; })[0];
    if (isFail(t)) {
      d.appendChild(h('div', { class: 'failbox' }, h('strong', { text: 'Failure' + (t.errorCategory ? ' [' + t.errorCategory + ']' : '') + ': ' }),
        failedStep ? h('button', { class: 'btn', type: 'button', text: 'jump to ' + failedStep.title, onclick: function () { jump(t.id, failedStep.index); } }) : 'no failed step recorded',
        t.errors[0] ? h('pre', { class: 'err', text: t.errors[0].split('\n').slice(0, 6).join('\n') }) : null));
    }

    var internalToggle = h('button', { class: 'btn' + (state.internal ? ' on' : ''), type: 'button', text: 'Hooks & internals', onclick: function () { state.internal = !state.internal; renderDetail(); } });
    var setAll = function (open) { d.querySelectorAll('.step-b').forEach(function (b) { b.classList.toggle('hide', !open); }); };
    d.appendChild(h('div', { class: 'sect' }, h('span', { text: 'Test steps (' + steps.length + ') with screenshot evidence' }), h('span', { class: 'spacer' }),
      internalToggle, h('button', { class: 'btn', type: 'button', text: 'Expand all', onclick: function () { setAll(true); } }),
      h('button', { class: 'btn', type: 'button', text: 'Collapse all', onclick: function () { setAll(false); } })));
    var n = 0;
    t.steps.forEach(function (s) {
      if (s.keyword) n++;
      if (s.keyword || state.internal) d.appendChild(stepBlock(t, s, n, t.duration));
    });
    if (!steps.length) d.appendChild(h('div', { class: 'empty', text: 'No BDD steps recorded for this test.' }));

    var bound = {};
    t.steps.forEach(function (s) { s.shots.forEach(function (i) { bound[i] = true; }); });
    var loose = t.screenshots.map(function (_, i) { return i; }).filter(function (i) { return !bound[i]; });
    if (loose.length) {
      d.appendChild(h('div', { class: 'sect', text: 'Other evidence (' + loose.length + ')' }));
      d.appendChild(h('div', { class: 'shots' }, loose.map(function (i) { return shotFigure(t, i); })));
    }
    t.videos.forEach(function (v) { d.appendChild(h('div', { class: 'sect', text: 'Video' })); d.appendChild(h('video', { src: v, controls: true, preload: 'metadata' })); });
    t.traces.forEach(function (v) {
      d.appendChild(h('div', { class: 'sect', text: 'Trace' }));
      d.appendChild(h('a', { class: 'btn', href: v, download: true, text: 'Download trace (open with: npx playwright show-trace)' }));
    });
    t.textAttachments.forEach(function (a) { d.appendChild(h('details', null, h('summary', { text: 'Attachment: ' + a.name }), h('pre', { class: 'txt', text: a.content }))); });
    if (t.errors.length) {
      d.appendChild(h('details', null, h('summary', { text: 'Full error output (' + t.errors.length + ')' }), t.errors.map(function (e) { return h('pre', { class: 'err', text: e }); })));
    }
    if (stepIndex != null) jump(t.id, stepIndex, true);
  }

  function jump(id, stepIndex, noSelect) {
    if (!noSelect && state.sel !== id) select(id, stepIndex);
    var el = document.getElementById('step-' + id + '-' + stepIndex);
    if (!el) return;
    el.scrollIntoView({ block: 'center' });
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }

  var lb = { t: null, i: 0, zoom: false };
  function openLb(t, i) {
    lb.t = t; lb.i = (i + t.screenshots.length) % t.screenshots.length; lb.zoom = false;
    var s = t.screenshots[lb.i];
    $('#lbImg').src = s.src; $('#lbImg').alt = s.stepLabel; $('#lbImg').className = '';
    $('#lbTitle').textContent = (lb.i + 1) + '/' + t.screenshots.length + '  ' + s.stepLabel;
    $('#lbMeta').textContent = (s.width ? s.width + 'x' + s.height + ' | ' : '') + kb(s.bytes);
    $('#lbDl').href = s.src;
    $('#lbDl').setAttribute('download', s.name.replace(/[^\w.-]+/g, '_') + '.png');
    $('#lb').classList.add('on');
  }
  function closeLb() { $('#lb').classList.remove('on'); }

  function renderDashboard() {
    var p = clear($('#paneDash'));
    var slices = [['passed', totals.passed, '#2e7d32'], ['flaky', totals.flaky, '#8e24aa'], ['failed', totals.failed, '#c62828'], ['skipped', totals.skipped, '#f9a825']];
    var acc = 0;
    var stops = slices.map(function (s) {
      var from = acc; acc += totals.all ? (s[1] / totals.all) * 100 : 0;
      return s[2] + ' ' + from + '% ' + acc + '%';
    }).join(',');
    var donut = h('div', { class: 'donut', style: 'background:conic-gradient(' + (totals.all ? stops : '#ccc 0 100%') + ')' }, h('b', { text: String(totals.all) }));
    var legend = h('div', { class: 'legend' }, slices.map(function (s) { return h('div', null, h('i', { style: 'background:' + s[2] }), s[0] + ': ' + s[1]); }));

    var features = {};
    tests.forEach(function (t) {
      var f = features[t.feature] || (features[t.feature] = { n: 0, pass: 0, fail: 0, ms: 0 });
      f.n++; f.ms += t.duration;
      if (isFail(t)) f.fail++; else if (!isSkip(t)) f.pass++;
    });
    var featRows = Object.keys(features).map(function (name) {
      var f = features[name];
      return h('tr', null, h('td', { text: name }), h('td', { class: 'num', text: String(f.n) }), h('td', { class: 'num t-pass', text: String(f.pass) }),
        h('td', { class: 'num t-fail', text: String(f.fail) }), h('td', { class: 'num', text: dur(f.ms) }),
        h('td', null, h('div', { class: 'hbar' }, h('i', { style: 'width:' + (f.pass / f.n) * 100 + '%;background:#2e7d32' }), h('i', { style: 'width:' + (f.fail / f.n) * 100 + '%;background:#c62828' }))));
    });

    var slowTests = tests.slice().sort(function (a, b) { return b.duration - a.duration; }).slice(0, 10);
    var allSteps = [];
    tests.forEach(function (t) { bddSteps(t).forEach(function (s) { allSteps.push({ t: t, s: s }); }); });
    allSteps.sort(function (a, b) { return b.s.duration - a.s.duration; });

    var cats = {};
    tests.filter(isFail).forEach(function (t) { var c = t.errorCategory || 'Unclassified'; cats[c] = (cats[c] || 0) + 1; });
    var buckets = [['< 1s', 1000], ['1-5s', 5000], ['5-15s', 15000], ['15-60s', 60000], ['> 60s', Infinity]].map(function (b) { return { label: b[0], max: b[1], n: 0 }; });
    tests.forEach(function (t) { for (var i = 0; i < buckets.length; i++) if (t.duration < buckets[i].max) { buckets[i].n++; break; } });
    var maxBucket = Math.max.apply(null, buckets.map(function (b) { return b.n; }).concat([1]));

    var table = function (head, rows) { return h('table', null, h('thead', null, h('tr', null, head.map(function (x) { return h('th', { text: x }); }))), h('tbody', null, rows)); };
    p.appendChild(h('div', { class: 'grid2' },
      h('div', { class: 'panel' }, h('h3', { text: 'Result distribution' }), h('div', { class: 'donut-wrap' }, donut, legend)),
      h('div', { class: 'panel' }, h('h3', { text: 'Duration histogram' }), table(['Bucket', 'Tests', ''], buckets.map(function (b) {
        return h('tr', null, h('td', { text: b.label }), h('td', { class: 'num', text: String(b.n) }), h('td', null, h('div', { class: 'hbar' }, h('i', { style: 'width:' + (b.n / maxBucket) * 100 + '%;background:#1084d0' }))));
      }))),
      h('div', { class: 'panel' }, h('h3', { text: 'Features' }), table(['Feature', 'Tests', 'Pass', 'Fail', 'Time', ''], featRows)),
      h('div', { class: 'panel' }, h('h3', { text: 'Failure categories' }), Object.keys(cats).length
        ? table(['Category', 'Tests'], Object.keys(cats).map(function (c) { return h('tr', null, h('td', { text: c }), h('td', { class: 'num', text: String(cats[c]) })); }))
        : h('div', { class: 'empty', text: 'No failures.' })),
      h('div', { class: 'panel' }, h('h3', { text: 'Top 10 slowest tests' }), table(['Test', 'Time'], slowTests.map(function (t) {
        return h('tr', { class: 'rowlink', onclick: function () { switchPane('paneTests'); select(t.id); } }, h('td', { text: t.name }), h('td', { class: 'num', text: dur(t.duration) }));
      }))),
      h('div', { class: 'panel' }, h('h3', { text: 'Top 10 slowest steps' }), table(['Step', 'Time'], allSteps.slice(0, 10).map(function (x) {
        return h('tr', { class: 'rowlink', onclick: function () { switchPane('paneTests'); jump(x.t.id, x.s.index); } }, h('td', { text: x.s.keyword + ' ' + x.s.text }), h('td', { class: 'num', text: dur(x.s.duration) }));
      })))));
  }

  function renderEnv() {
    var p = clear($('#paneEnv'));
    var rows = Object.keys(D.meta).map(function (k) { return h('tr', null, h('td', { text: k }), h('td', { text: D.meta[k] })); });
    rows.push(h('tr', null, h('td', { text: 'Generated' }), h('td', { text: when(D.generatedAt) })));
    p.appendChild(h('div', { class: 'panel' }, h('h3', { text: 'Environment' }), h('table', null, h('tbody', null, rows))));
  }

  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function exportCsv() {
    var rows = [['feature', 'test', 'test_status', 'step_no', 'keyword', 'step', 'step_status', 'duration_ms', 'screenshot']];
    tests.forEach(function (t) {
      bddSteps(t).forEach(function (s, i) {
        rows.push([t.feature, t.name, kind(t), i + 1, s.keyword, s.text, s.status, Math.round(s.duration), s.shots.map(function (x) { return t.screenshots[x].src; }).join(' | ')]);
      });
    });
    var url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv' }));
    var a = h('a', { href: url, download: 'test-steps.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function switchPane(id) {
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-pane') === id); });
    document.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.id === id); });
  }
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('#btnTheme').textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
    try { localStorage.setItem('extent-theme', theme); } catch (e) { /* storage unavailable on file:// in some browsers */ }
  }
  function renderAll() { renderToolbar(); renderList(); }

  function bind() {
    document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { switchPane(b.getAttribute('data-pane')); }); });
    $('#search').addEventListener('input', function (e) { state.q = e.target.value; renderList(); });
    $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; renderList(); });
    $('#btnTheme').addEventListener('click', function () { setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); });
    $('#btnCsv').addEventListener('click', exportCsv);
    $('#btnPrint').addEventListener('click', function () { window.print(); });
    $('#lbClose').addEventListener('click', closeLb);
    $('#lbPrev').addEventListener('click', function () { openLb(lb.t, lb.i - 1); });
    $('#lbNext').addEventListener('click', function () { openLb(lb.t, lb.i + 1); });
    var zoom = function () { lb.zoom = !lb.zoom; $('#lbImg').className = lb.zoom ? 'z' : ''; };
    $('#lbZoom').addEventListener('click', zoom);
    $('#lbImg').addEventListener('click', zoom);
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
      if ($('#lb').classList.contains('on')) {
        if (e.key === 'Escape') closeLb();
        else if (e.key === 'ArrowRight') openLb(lb.t, lb.i + 1);
        else if (e.key === 'ArrowLeft') openLb(lb.t, lb.i - 1);
        return;
      }
      if (typing) return;
      if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
      else if (e.key === 'j' || e.key === 'k') {
        var rows = visibleTests();
        var at = rows.map(function (t) { return t.id; }).indexOf(state.sel);
        var next = rows[Math.min(rows.length - 1, Math.max(0, at + (e.key === 'j' ? 1 : -1)))];
        if (next) select(next.id);
      }
    });
  }

  renderHeader();
  bind();
  renderDashboard();
  renderEnv();
  var saved = null;
  try { saved = localStorage.getItem('extent-theme'); } catch (e) { saved = null; }
  setTheme(saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  var hash = /test=([^&]+)(?:&step=(\d+))?/.exec(location.hash);
  var first = (hash && find(hash[1])) || visibleTests()[0];
  renderToolbar();
  if (first) select(first.id, hash && hash[2] ? Number(hash[2]) : undefined);
  else { renderList(); renderDetail(); }
})();

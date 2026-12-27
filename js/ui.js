/* MRT UI — HTML renderers and SVG charts (no framework, XSS-safe escaping). */
(function (root) {
  'use strict';

  const K = root.MRT.knowledge;
  const A = root.MRT.analytics;

  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
    check: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    spark: '<path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8 5.8 21.3l2.4-7.4L2 9.4h7.6z"/>',
    arrowUp: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    arrowDown: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>'
  };

  function icon(name, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) +
      '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || ICONS.file) + '</svg>';
  }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function badge(status) {
    return '<span class="badge ' + esc(status) + '"><span class="dot"></span>' + esc(status) + '</span>';
  }

  function trendTag(trend) {
    const label = { improving: '↑ Improving', worsening: '↓ Worsening', stable: '→ Stable', baseline: 'First reading' }[trend] || trend;
    return '<span class="trend-tag ' + esc(trend || 'stable') + '">' + label + '</span>';
  }

  function fmtDate(iso) { return A.dateLabel(iso); }

  function scoreColor(score) {
    return score >= 80 ? '#219c6b' : score >= 60 ? '#e39a1e' : '#e0484d';
  }

  function gauge(score, trajectory) {
    const c = scoreColor(score);
    const r = 52, circ = 2 * Math.PI * r;
    const off = circ * (1 - Math.max(0, Math.min(100, score)) / 100);
    return '<div class="gauge"><svg viewBox="0 0 126 126" width="126" height="126">' +
      '<circle cx="63" cy="63" r="' + r + '" fill="none" stroke="#eaf0f5" stroke-width="10"/>' +
      '<circle cx="63" cy="63" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="10" stroke-linecap="round" ' +
      'stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg><div class="gauge-center"><div class="gauge-num" style="color:' + c + '">' + score + '</div><div class="gauge-den">/ 100</div></div></div>' +
      '<div><div class="gauge-label">Health Trajectory Score</div><div class="gauge-sub">' +
      (trajectory === 'improving' ? 'Moving in the right direction' : trajectory === 'worsening' ? 'Needs renewed focus' :
        trajectory === 'needs attention' ? 'Multiple red flags to address' : 'Broadly steady') + '</div></div>';
  }

  function sparkline(points, status) {
    if (!points || points.length < 2) return '<span class="muted small">—</span>';
    const vals = points.map(function (p) { return p.value; });
    const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    const span = hi - lo || 1;
    const w = 92, h = 26, pad = 3;
    const coords = vals.map(function (v, i) {
      const x = pad + (i / (vals.length - 1)) * (w - 2 * pad);
      const y = h - pad - ((v - lo) / span) * (h - 2 * pad);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    const col = status === 'RED' ? '#e0484d' : status === 'AMBER' ? '#e39a1e' : '#219c6b';
    return '<svg class="sparkline" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<polyline points="' + coords + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + coords.split(' ').pop().split(',')[0] + '" cy="' + coords.split(' ').pop().split(',')[1] + '" r="2.6" fill="' + col + '"/></svg>';
  }

  function lineChart(series, opts) {
    opts = opts || {};
    const W = 720, H = opts.height || 230;
    const ml = 52, mr = 18, mt = 16, mb = 36;
    const pw = W - ml - mr, ph = H - mt - mb;
    const allPts = [];
    series.forEach(function (s) { (s.points || []).forEach(function (p) { allPts.push(p); }); });
    if (!allPts.length) return '<div class="empty small">No data to plot yet.</div>';

    const timestamps = allPts.map(function (p) { return Date.parse(p.date + 'T00:00:00Z'); }).filter(isFinite);
    const minT = Math.min.apply(null, timestamps), maxT = Math.max.apply(null, timestamps);
    const tSpan = maxT - minT || 1;
    const vals = allPts.map(function (p) { return Number(p.value); }).filter(isFinite);
    let yMin = opts.yMin != null ? opts.yMin : Math.min.apply(null, vals);
    let yMax = opts.yMax != null ? opts.yMax : Math.max.apply(null, vals);
    const band = opts.refBand;
    if (band && isFinite(band.low) && isFinite(band.high) && band.high - band.low < (yMax - yMin) * 8) {
      yMin = Math.min(yMin, band.low); yMax = Math.max(yMax, band.high);
    }
    const pad = (yMax - yMin || Math.abs(yMax) * 0.2 || 1) * 0.15;
    yMin = opts.yMin != null ? opts.yMin : yMin - pad;
    yMax = opts.yMax != null ? opts.yMax : yMax + pad;
    const ySpan = yMax - yMin || 1;
    const xOf = function (date) {
      const t = Date.parse(date + 'T00:00:00Z');
      return ml + (isFinite(t) ? ((t - minT) / tSpan) * pw : pw / 2);
    };
    const yOf = function (v) { return mt + ph - ((v - yMin) / ySpan) * ph; };

    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.title || 'Health trend chart') + '">';
    svg += '<defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + (series[0] && series[0].color || '#14958c') + '" stop-opacity=".22"/><stop offset="100%" stop-color="' + (series[0] && series[0].color || '#14958c') + '" stop-opacity="0"/></linearGradient></defs>';
    if (band && isFinite(band.low) && isFinite(band.high)) {
      const by = yOf(Math.min(band.high, yMax)), bh = Math.max(0, yOf(Math.max(band.low, yMin)) - by);
      svg += '<rect x="' + ml + '" y="' + by.toFixed(1) + '" width="' + pw + '" height="' + bh.toFixed(1) + '" fill="#e7f7ef" opacity=".85"/>' +
        '<text x="' + (ml + 6) + '" y="' + (by + 12).toFixed(1) + '" font-size="10" fill="#16794f">reference range</text>';
    }
    for (let i = 0; i <= 4; i++) {
      const y = mt + (ph * i) / 4;
      const v = yMax - (ySpan * i) / 4;
      svg += '<line x1="' + ml + '" y1="' + y.toFixed(1) + '" x2="' + (W - mr) + '" y2="' + y.toFixed(1) + '" stroke="#e9eff5" stroke-width="1"/>';
      svg += '<text x="' + (ml - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="#7b8ca0">' + A.fmt(v) + '</text>';
    }
    const uniqueDates = Array.from(new Set(allPts.map(function (p) { return p.date; }))).sort();
    const step = Math.max(1, Math.ceil(uniqueDates.length / 6));
    uniqueDates.forEach(function (d, i) {
      if (i % step !== 0 && i !== uniqueDates.length - 1) return;
      const x = xOf(d);
      svg += '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10.5" fill="#7b8ca0">' + esc(d.slice(2)) + '</text>';
    });

    series.forEach(function (s, si) {
      const pts = (s.points || []).slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
      if (!pts.length) return;
      const coords = pts.map(function (p) { return { x: xOf(p.date), y: yOf(p.value), p: p }; });
      const color = s.color || '#14958c';
      const d = coords.map(function (c, i) { return (i ? 'L' : 'M') + c.x.toFixed(1) + ' ' + c.y.toFixed(1); }).join(' ');
      if (s.area && coords.length > 1) {
        const area = d + ' L' + coords[coords.length - 1].x.toFixed(1) + ' ' + (mt + ph) + ' L' + coords[0].x.toFixed(1) + ' ' + (mt + ph) + ' Z';
        svg += '<path d="' + area + '" fill="url(#areaGrad)"/>';
      }
      svg += '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (s.width || 2.4) + '" ' +
        (s.dashed ? 'stroke-dasharray="6 5"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>';
      if (!s.noDots) coords.forEach(function (c) {
        const dotColor = c.p.status ? (c.p.status === 'RED' ? '#e0484d' : c.p.status === 'AMBER' ? '#e39a1e' : '#219c6b') : color;
        svg += '<circle class="marker-dot" cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="4.2" fill="#fff" stroke="' + dotColor + '" stroke-width="2.4">' +
          '<title>' + esc(c.p.date + ' · ' + A.fmt(c.p.value) + ' ' + esc(opts.yUnit || '') + (c.p.reportTitle ? ' · ' + c.p.reportTitle : '')) + '</title></circle>';
      });
    });
    svg += '</svg>';
    return '<div class="chart-wrap">' + svg + '</div>';
  }

  function renderEmpty(state) {
    return '<div class="card empty">' +
      '<div class="empty-icon">' + icon('activity', 28) + '</div>' +
      '<h2>Start tracking your health trajectory</h2>' +
      '<p>Upload lab reports (PDF, images, DOCX, TXT, CSV or JSON). Vitalis reads the values, sorts them by body system, flags RED parameters, and builds a longitudinal trend with a personalized lifestyle plan — all inside your browser.</p>' +
      '<div class="row" style="justify-content:center">' +
      '<button class="btn btn-primary" data-action="upload">' + icon('upload') + ' Upload Medical Reports</button>' +
      '<button class="btn btn-ghost" data-action="paste">' + icon('plus') + ' Paste Report Text</button>' +
      '<button class="btn btn-ghost" data-action="demo">' + icon('spark') + ' Load Demo Data</button>' +
      '</div></div>';
  }

  function renderOverview(ctx) {
    const a = ctx.analytics, state = ctx.state;
    if (!state.reports.length) return renderEmpty(state);
    const red = a.byStatus.RED, amber = a.byStatus.AMBER, green = a.byStatus.GREEN;
    const scoreChartHtml = a.scoreHistory.length > 1
      ? lineChart([{ name: 'Health Score', color: '#14958c', area: true, points: a.scoreHistory.map(function (s) { return { date: s.date, value: s.score }; }) }],
        { yMin: 0, yMax: 100, height: 220, title: 'Health score over time', yUnit: 'points' })
      : '<div class="empty small">Upload a second report to see your health score trajectory over time.</div>';

    const redRows = red.length ? red.slice(0, 7).map(function (b) {
      return '<div class="list-row">' +
        '<div class="list-main"><div class="list-title">' + esc(b.name) + ' ' + trendTag(b.trend) + '</div>' +
        '<div class="list-sub">Ref ' + esc(A.rangeText(b.range)) + ' ' + esc(b.latest.unit) + ' · Target ' + esc(b.target || A.rangeText(b.range)) + '</div></div>' +
        '<div style="text-align:right"><div class="value-pill RED">' + A.fmt(b.latest.value) + ' <span class="small">' + esc(b.latest.unit) + '</span></div>' +
        '<button class="btn btn-ghost btn-sm mt-8" data-action="jump-marker" data-key="' + esc(b.key) + '">Fix this</button></div>' +
        '</div>';
    }).join('') : '<div class="prose" style="padding:10px 0"><strong>No RED parameters.</strong> Keep following your current routine and re-test on schedule.</div>';

    const systemRows = a.categoryHealth.slice(0, 7).map(function (c) {
      return '<div class="system-row"><div class="spread"><div><strong>' + esc(c.name) + '</strong> <span class="muted small">· ' + c.total + ' markers</span></div>' +
        '<div class="status-counts">' + (c.red ? '<span class="badge RED">' + c.red + ' RED</span>' : '') +
        (c.amber ? '<span class="badge AMBER">' + c.amber + ' AMBER</span>' : '') +
        (!c.red && !c.amber ? '<span class="badge GREEN">All normal</span>' : '') + '</div></div>' +
        '<div class="bar"><span style="width:' + c.score + '%;background:' + (c.status === 'RED' ? '#e0484d' : c.status === 'AMBER' ? '#e39a1e' : '#219c6b') + '"></span></div></div>';
    }).join('');

    const narrative = a.narrative;
    const recent = a.reports.slice().sort(function (x, y) { return (y.date || '').localeCompare(x.date || ''); }).slice(0, 5);
    const recentRows = recent.map(function (r) {
      return '<div class="list-row"><div class="list-main"><div class="list-title">' + esc(r.title) + '</div>' +
        '<div class="list-sub">' + fmtDate(r.date) + ' · ' + esc(K.CATEGORIES[r.primaryCategory] ? K.CATEGORIES[r.primaryCategory].name : r.primaryCategory) + ' · ' + (r.biomarkers || []).length + ' results</div></div>' +
        badge(r.status) + '<button class="btn btn-ghost btn-sm" data-action="view-report" data-id="' + esc(r.id) + '">' + icon('eye', 14) + '</button></div>';
    }).join('');

    return '<div class="stack">' +
      '<div class="grid grid-hero">' +
        '<div class="card score-hero"><div class="gauge-wrap">' + gauge(a.currentScore, a.trajectory) + '</div>' +
        '<div class="score-meta">' +
          '<div class="mini-stat"><div class="v">' + (a.scoreDelta > 0 ? '+' : '') + a.scoreDelta + '</div><div class="l">Score change since first report</div></div>' +
          '<div class="mini-stat"><div class="v">' + a.reports.length + '</div><div class="l">Reports analyzed</div></div>' +
          '<div class="mini-stat"><div class="v">' + a.biomarkerList.length + '</div><div class="l">Biomarkers tracked</div></div>' +
          '<div class="mini-stat"><div class="v">' + (a.dateRange.last ? fmtDate(a.dateRange.last) : '—') + '</div><div class="l">Most recent report</div></div>' +
        '</div></div>' +
        '<div class="grid grid-2">' +
          kpi('RED parameters', red.length, red.length ? 'Needs action now · see your plan' : 'Nothing in the red zone', 'RED') +
          kpi('AMBER / borderline', amber.length, 'Monitor and fine-tune habits', 'AMBER') +
          kpi('Within range', green.length, 'Healthy reference range', 'GREEN') +
          kpi('Improving markers', a.improving.length, a.normalized.length + ' moved back into range', 'info') +
        '</div>' +
      '</div>' +

      '<div class="grid" style="grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)">' +
        '<div class="card"><div class="card-head"><div><h2>Health Score Trajectory</h2><div class="hint">Composite score from all out-of-range markers and their direction of change</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="nav" data-view="biomarkers">Explore trends</button></div>' +
        '<div class="card-body">' + scoreChartHtml + '</div></div>' +
        '<div class="card"><div class="card-head"><div><h2>RED Parameter Priority List</h2><div class="hint">Sorted by severity and deterioration</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="nav" data-view="actions">Action plan</button></div>' +
        '<div class="card-body"><div class="list">' + redRows + '</div></div></div>' +
      '</div>' +

      '<div class="card"><div class="card-head"><div><h2>In-Depth Health Trend Summary</h2><div class="hint">Generated from ' + a.reports.length + ' reports · ' + (a.dateRange.first ? fmtDate(a.dateRange.first) + ' – ' + fmtDate(a.dateRange.last) : '') + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="print">' + icon('download', 14) + ' Print / Save PDF</button></div>' +
        '<div class="card-body prose">' +
          '<div class="narrative-block"><h4>Overall trajectory</h4><p>' + esc(narrative.overview) + '</p></div>' +
          (narrative.redFocus.length ? '<div class="narrative-block"><h4>Red parameters — what they mean</h4><ul>' +
            narrative.redFocus.map(function (x) { return '<li>' + esc(x.text) + '</li>'; }).join('') + '</ul></div>' : '') +
          (narrative.wins.length ? '<div class="narrative-block"><h4>Improvements &amp; normalized markers</h4><ul>' +
            narrative.wins.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
          (narrative.watchlist.length ? '<div class="narrative-block"><h4>Watchlist · direction of travel</h4><ul>' +
            narrative.watchlist.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') +
          '<div class="narrative-block"><h4>By body system</h4><div class="grid grid-2">' +
            narrative.systems.map(function (s) {
              return '<div class="mini-stat"><div class="spread"><strong>' + esc(s.name) + '</strong>' + badge(s.status) + '</div>' +
                '<div class="small muted mt-8">' + esc(s.text) + '</div></div>';
            }).join('') + '</div></div>' +
          '<div class="disclaimer">' + icon('alert', 14) + ' ' + esc(narrative.disclaimer) + '</div>' +
        '</div></div>' +

      '<div class="grid grid-2">' +
        '<div class="card"><div class="card-head"><h2>Body System Breakdown</h2><span class="hint">' + a.categoryHealth.length + ' systems detected</span></div>' +
        '<div class="card-body">' + systemRows + '</div></div>' +
        '<div class="card"><div class="card-head"><h2>Recent Reports</h2><button class="btn btn-ghost btn-sm" data-action="nav" data-view="reports">All reports</button></div>' +
        '<div class="card-body"><div class="list">' + recentRows + '</div></div></div>' +
      '</div>' +
    '</div>';
  }

  function kpi(label, value, sub, cls) {
    return '<div class="card kpi ' + esc(cls || '') + '"><div class="kpi-label">' + esc(label) + '</div>' +
      '<div class="kpi-value">' + value + '</div><div class="kpi-sub">' + esc(sub) + '</div></div>';
  }

  function renderReports(ctx, ui) {
    const state = ctx.state;
    const q = (ui.reportSearch || '').toLowerCase();
    const cat = ui.reportCategory || 'all';
    const status = ui.reportStatus || 'all';
    const sort = ui.reportSort || 'date-desc';
    let rows = state.reports.slice();
    if (q) rows = rows.filter(function (r) {
      return (r.title + ' ' + r.fileName + ' ' + r.text).toLowerCase().indexOf(q) !== -1;
    });
    if (cat !== 'all') rows = rows.filter(function (r) { return r.categories.indexOf(cat) !== -1; });
    if (status !== 'all') rows = rows.filter(function (r) { return r.status === status; });
    const rank = { RED: 3, AMBER: 2, GREEN: 1 };
    rows.sort(function (a, b) {
      if (sort === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      if (sort === 'date-desc') return (b.date || '').localeCompare(a.date || '');
      if (sort === 'status') return rank[b.status] - rank[a.status] || (b.date || '').localeCompare(a.date || '');
      if (sort === 'category') return a.primaryCategory.localeCompare(b.primaryCategory) || (b.date || '').localeCompare(a.date || '');
      if (sort === 'name') return a.title.localeCompare(b.title);
      return 0;
    });

    const catOptions = '<option value="all">All categories</option>' + Object.keys(K.CATEGORIES).map(function (id) {
      return '<option value="' + id + '"' + (cat === id ? ' selected' : '') + '>' + esc(K.CATEGORIES[id].name) + '</option>';
    }).join('');

    const tableRows = rows.map(function (r) {
      const reds = (r.biomarkers || []).filter(function (f) { return f.status === 'RED'; });
      return '<tr>' +
        '<td style="white-space:nowrap;font-weight:600">' + esc(fmtDate(r.date)) + '</td>' +
        '<td><div style="font-weight:650">' + esc(r.title) + '</div><div class="muted small">' + esc(r.fileName || r.source || '') + '</div></td>' +
        '<td>' + (r.categories || []).map(function (c) { return '<span class="chip">' + esc(K.CATEGORIES[c] ? K.CATEGORIES[c].name : c) + '</span>'; }).join(' ') + '</td>' +
        '<td>' + badge(r.status) + '</td>' +
        '<td class="num">' + (r.biomarkers || []).length + '<div class="muted small">' + (reds.length ? reds.length + ' RED' : 'no RED') + '</div></td>' +
        '<td><div class="row-actions">' +
          '<button class="btn btn-ghost btn-sm" data-action="view-report" data-id="' + esc(r.id) + '">' + icon('eye', 14) + ' Details</button>' +
          '<button class="btn btn-danger btn-sm" data-action="delete-report" data-id="' + esc(r.id) + '" aria-label="Delete report">' + icon('trash', 14) + '</button>' +
        '</div></td></tr>';
    }).join('');

    return '<div class="stack">' +
      '<div class="card"><div class="card-body">' +
        '<div class="dropzone" id="dropzone" data-action="upload">' + icon('upload', 28) +
        '<h3>Drop medical reports here or click to browse</h3>' +
        '<p>PDF · PNG / JPG / WEBP (OCR) · DOCX · TXT · CSV · MD · JSON &nbsp;|&nbsp; Multiple files supported</p>' +
        '<div class="row mt-12" style="justify-content:center"><button type="button" class="btn btn-ghost btn-sm" data-action="paste">' + icon('plus', 14) + ' Paste text instead</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="demo">' + icon('spark', 14) + ' Load demo reports</button></div>' +
        '</div></div></div>' +

      '<div class="card"><div class="card-head"><div><h2>Report Library</h2><div class="hint">' + rows.length + ' of ' + state.reports.length + ' reports · sorted &amp; categorized automatically</div></div></div>' +
        '<div class="card-body">' +
          '<div class="toolbar" style="margin-bottom:14px">' +
            '<input class="input search" id="report-search" placeholder="Search report text, title, file name…" value="' + esc(ui.reportSearch || '') + '">' +
            '<select class="select" id="report-category">' + catOptions + '</select>' +
            '<select class="select" id="report-sort">' +
              [['date-desc', 'Newest first'], ['date-asc', 'Oldest first'], ['status', 'Most abnormal first'], ['category', 'By category'], ['name', 'By name']]
                .map(function (o) { return '<option value="' + o[0] + '"' + (sort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="row" style="margin-bottom:14px">' +
            ['all', 'RED', 'AMBER', 'GREEN'].map(function (s) {
              return '<button class="chip' + (status === s ? ' active' : '') + '" data-action="filter-status" data-status="' + s + '">' + (s === 'all' ? 'All statuses' : s) + '</button>';
            }).join('') +
          '</div>' +
          (rows.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Report</th><th>Categories</th><th>Status</th><th class="num">Results</th><th></th></tr></thead><tbody>' + tableRows + '</tbody></table></div>'
            : '<div class="empty small">No reports match these filters.</div>') +
        '</div></div>' +
    '</div>';
  }

  function renderBiomarkers(ctx, ui) {
    const a = ctx.analytics;
    if (!a.biomarkerList.length) return '<div class="card empty"><h2>No biomarkers extracted yet</h2><p>Upload a lab report to populate the trajectory view.</p><button class="btn btn-primary" data-action="upload">' + icon('upload') + ' Upload Report</button></div>';

    const q = (ui.markerSearch || '').toLowerCase();
    const cat = ui.markerCategory || 'all';
    const status = ui.markerStatus || 'all';
    const list = a.biomarkerList.filter(function (b) {
      if (cat !== 'all' && b.category !== cat) return false;
      if (status !== 'all' && b.status !== status) return false;
      if (q && (b.name + ' ' + b.key + ' ' + (K.CATEGORIES[b.category] || {}).name).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    let selected = a.biomarkers[ui.selectedMarker] || list[0] || a.biomarkerList[0];
    if (list.length && list.indexOf(selected) === -1) selected = list[0];

    const catOptions = '<option value="all">All body systems</option>' + Object.keys(K.CATEGORIES).map(function (id) {
      return '<option value="' + id + '"' + (cat === id ? ' selected' : '') + '>' + esc(K.CATEGORIES[id].name) + '</option>';
    }).join('');

    const pts = selected.points.map(function (p) {
      return { date: p.date, value: p.value, status: p.status, reportTitle: p.reportTitle };
    });
    const chartSeries = [{ name: selected.name, color: '#14958c', area: true, points: pts }];
    if (selected.projection) {
      chartSeries.push({ name: '90-day linear projection', color: '#8a97a8', dashed: true, noDots: true, width: 2,
        points: [pts[pts.length - 1], { date: selected.projection.date, value: selected.projection.value }] });
    }
    const band = isFinite(selected.range.low) && isFinite(selected.range.high) && selected.range.high > selected.range.low
      ? { low: selected.range.low, high: selected.range.high } : null;
    const chart = lineChart(chartSeries, { refBand: band, height: 260, title: selected.name + ' over time', yUnit: selected.latest.unit });

    const historyRows = selected.points.slice().reverse().map(function (p) {
      return '<tr><td>' + fmtDate(p.date) + '</td><td class="num"><strong>' + A.fmt(p.value) + '</strong> ' + esc(p.unit || selected.unit) + '</td>' +
        '<td>' + esc(A.rangeText(p.range)) + '</td><td>' + (p.flag ? esc(p.flag) : '—') + '</td><td>' + badge(p.status) + '</td>' +
        '<td><button class="btn btn-ghost btn-sm" data-action="view-report" data-id="' + esc(p.reportId) + '">Report</button></td></tr>';
    }).join('');

    const tableRows = list.map(function (b) {
      return '<tr class="clickable" data-action="select-marker" data-key="' + esc(b.key) + '"' +
        (b.key === selected.key ? ' style="background:var(--teal-soft)"' : '') + '>' +
        '<td><strong>' + esc(b.name) + '</strong><div class="muted small">' + esc((K.CATEGORIES[b.category] || {}).name || b.category) + '</div></td>' +
        '<td>' + sparkline(b.points, b.status) + '</td>' +
        '<td class="num"><span class="value-pill ' + b.status + '">' + A.fmt(b.latest.value) + '</span> <span class="muted small">' + esc(b.latest.unit) + '</span></td>' +
        '<td class="small muted">' + esc(A.rangeText(b.range)) + '</td>' +
        '<td>' + (b.pctChange ? (b.pctChange > 0 ? '+' : '') + b.pctChange + '%' : '—') + '</td>' +
        '<td>' + trendTag(b.trend) + '</td><td>' + badge(b.status) + '</td></tr>';
    }).join('');

    return '<div class="stack">' +
      '<div class="card"><div class="card-head"><div><h2>' + esc(selected.name) + '</h2><div class="hint">' + esc((K.CATEGORIES[selected.category] || {}).name || '') + ' · ' + selected.points.length + ' reading' + (selected.points.length > 1 ? 's' : '') + '</div></div>' +
        '<div class="row">' + badge(selected.status) + trendTag(selected.trend) + '</div></div>' +
        '<div class="card-body">' +
          '<div class="grid grid-4" style="margin-bottom:16px">' +
            miniBox('Latest value', A.fmt(selected.latest.value) + ' ' + esc(selected.latest.unit)) +
            miniBox('Reference range', esc(A.rangeText(selected.range)) + ' ' + esc(selected.unit)) +
            miniBox('Change from first', (selected.delta > 0 ? '+' : '') + A.fmt(selected.delta) + ' ' + esc(selected.unit) + ' (' + (selected.pctChange > 0 ? '+' : '') + selected.pctChange + '%)') +
            miniBox('Monthly slope', (selected.slopePerMonth > 0 ? '+' : '') + A.fmt(selected.slopePerMonth) + ' ' + esc(selected.unit) + '/mo') +
          '</div>' +
          chart +
          (selected.projection ? '<div class="disclaimer mt-12">' + icon('alert', 14) + ' Simple 90-day linear projection: <strong>' + A.fmt(selected.projection.value) + ' ' + esc(selected.unit) + '</strong> by ' + fmtDate(selected.projection.date) + ' if the recent rate continues. This is a mathematical extrapolation, not a medical prediction.</div>' : '') +
          (selected.why ? '<p class="prose mt-12"><strong>Why it matters:</strong> ' + esc(selected.why) + ' <strong>Target:</strong> ' + esc(selected.target) + '</p>' : '') +
        '</div></div>' +

      '<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)">' +
        '<div class="card"><div class="card-head"><h2>All Tracked Biomarkers</h2><span class="hint">' + list.length + ' shown</span></div>' +
          '<div class="card-body">' +
            '<div class="toolbar" style="margin-bottom:12px">' +
              '<input class="input search" id="marker-search" placeholder="Search biomarkers…" value="' + esc(ui.markerSearch || '') + '">' +
              '<select class="select" id="marker-category">' + catOptions + '</select>' +
            '</div>' +
            '<div class="row" style="margin-bottom:12px">' + ['all', 'RED', 'AMBER', 'GREEN'].map(function (s) {
              return '<button class="chip' + (status === s ? ' active' : '') + '" data-action="filter-marker-status" data-status="' + s + '">' + (s === 'all' ? 'All' : s) + '</button>';
            }).join('') + '</div>' +
            (list.length ? '<div class="table-wrap"><table><thead><tr><th>Biomarker</th><th>Trend</th><th class="num">Latest</th><th>Reference</th><th>Δ total</th><th>Direction</th><th>Status</th></tr></thead><tbody>' + tableRows + '</tbody></table></div>'
              : '<div class="empty small">No biomarkers match these filters.</div>') +
          '</div></div>' +
        '<div class="card"><div class="card-head"><h2>Readings for ' + esc(selected.name) + '</h2></div>' +
          '<div class="card-body"><div class="table-wrap"><table><thead><tr><th>Date</th><th class="num">Value</th><th>Ref range</th><th>Flag</th><th>Status</th><th></th></tr></thead><tbody>' + historyRows + '</tbody></table></div></div></div>' +
      '</div>' +
    '</div>';
  }

  function miniBox(label, value) {
    return '<div class="mini-stat"><div class="l">' + esc(label) + '</div><div class="v" style="font-size:16px;margin-top:4px">' + value + '</div></div>';
  }

  function renderActions(ctx, state) {
    const a = ctx.analytics;
    const plan = a.actionPlan;
    const done = state.doneActions || {};
    const habits = plan.habits;
    const doneCount = habits.filter(function (h) { return !!done[h.id]; }).length;
    const pct = habits.length ? Math.round((doneCount / habits.length) * 100) : 0;

    if (!state.reports.length) return '<div class="card empty"><h2>Your action plan is waiting</h2><p>Upload medical reports first so we can identify your RED parameters and match them to evidence-based lifestyle changes.</p><button class="btn btn-primary" data-action="upload">' + icon('upload') + ' Upload Report</button></div>';

    const habitCards = habits.map(function (h) {
      const isDone = !!done[h.id];
      const markerNames = Array.from(new Set(h.markers.map(function (m) { return m.name; })));
      const reasons = h.markers.slice(0, 3).map(function (m) {
        return m.name + ' ' + A.fmt(m.value) + ' ' + m.unit + (m.target ? ' (target ' + m.target + ')' : '');
      }).join(' · ');
      return '<label class="check-item' + (isDone ? ' done' : '') + '">' +
        '<input type="checkbox" data-action="toggle-action" data-id="' + esc(h.id) + '"' + (isDone ? ' checked' : '') + '>' +
        '<div style="flex:1"><div class="check-type">' + esc(h.type) + (h.urgency === 1 ? ' · Priority for RED markers' : '') + '</div>' +
        '<div class="check-title">' + esc(h.title) + '</div>' +
        '<div class="check-detail">' + esc(h.detail) + '</div>' +
        '<div class="small mt-8" style="color:var(--teal-dark)">Helps with: ' + esc(reasons) + '</div>' +
        '<div class="small muted">Markers: ' + esc(markerNames.join(', ')) + '</div>' +
        '</div></label>';
    }).join('');

    const paramCards = plan.parameters.map(function (p) {
      const checks = p.actions.map(function (act) {
        return '<label class="check-item' + (done[act.id] ? ' done' : '') + '">' +
          '<input type="checkbox" data-action="toggle-action" data-id="' + esc(act.id) + '"' + (done[act.id] ? ' checked' : '') + '>' +
          '<div><div class="check-type">' + esc(act.type) + '</div><div class="check-title">' + esc(act.title) + '</div>' +
          '<div class="check-detail">' + esc(act.detail) + '</div></div></label>';
      }).join('');
      return '<div class="action-card ' + p.status + '">' +
        '<div class="spread"><div><div class="row">' + badge(p.status) + trendTag(p.trend) +
        '<strong style="font-size:15px">' + esc(p.name) + '</strong></div>' +
        '<div class="small muted mt-8">Latest: <strong>' + A.fmt(p.value) + ' ' + esc(p.unit) + '</strong> · Ref ' + esc(A.rangeText(p.range)) +
        (p.target ? ' · Target ' + esc(p.target) : '') + '</div></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="jump-marker" data-key="' + esc(p.key) + '">View trend</button></div>' +
        (p.why ? '<p class="small muted mt-8">' + esc(p.why) + '</p>' : '') +
        '<div class="action-list">' + checks + '</div></div>';
    }).join('');

    return '<div class="stack">' +
      '<div class="card"><div class="card-body">' +
        '<div class="spread"><div><h2 style="font-size:16px">Lifestyle plan for ' + plan.parameters.length + ' flagged parameter' + (plan.parameters.length === 1 ? '' : 's') + '</h2>' +
        '<p class="small muted mt-8">Prioritized by severity and trajectory. Check off habits as you complete them — progress is saved on this device.</p></div>' +
        '<div style="min-width:180px;text-align:right"><div style="font-size:22px;font-weight:780;color:var(--teal)">' + doneCount + ' / ' + habits.length + '</div>' +
        '<div class="small muted">' + pct + '% of habit checklist done</div><div class="progress mt-8"><span style="width:' + pct + '%"></span></div></div></div>' +
      '</div></div>' +

      (habits.length ? '<div class="card"><div class="card-head"><div><h2>De-duplicated Habit Checklist</h2><div class="hint">Each action shown once, linked to every marker it improves</div></div></div>' +
        '<div class="card-body"><div class="action-list">' + habitCards + '</div></div></div>' : '') +

      (paramCards ? '<div class="stack">' + paramCards + '</div>' :
        '<div class="card empty"><div class="empty-icon">' + icon('check', 26) + '</div><h2>All tracked parameters are in range</h2><p>Focus on maintenance: sleep, regular movement, a whole-food diet and periodic check-ups. Upload a new report any time to update your trajectory.</p></div>') +

      '<div class="disclaimer">' + icon('alert', 14) + ' Lifestyle suggestions are educational and cannot replace medical care. Ask your clinician before changing prescribed medication or starting supplements, especially if you have kidney disease, are pregnant, or take prescription drugs. Re-test flagged markers in 8–12 weeks to confirm improvement.</div>' +
    '</div>';
  }

  function renderSettings(state) {
    const s = state.settings, ai = s.ai || {};
    return '<div class="stack" style="max-width:840px">' +
      '<div class="card"><div class="card-head"><h2>Profile &amp; Reference Ranges</h2></div><div class="card-body">' +
        '<div class="field"><label for="setting-sex">Biological sex for sex-specific lab ranges</label>' +
        '<select class="select" id="setting-sex" style="max-width:280px">' +
          '<option value=""' + (!s.sex ? ' selected' : '') + '>Unspecified (general adult ranges)</option>' +
          '<option value="male"' + (s.sex === 'male' ? ' selected' : '') + '>Male</option>' +
          '<option value="female"' + (s.sex === 'female' ? ' selected' : '') + '>Female</option>' +
        '</select><div class="help">Affects Hemoglobin, RBC, Hematocrit, Ferritin, Creatinine, Uric Acid and Waist ranges. Your own lab’s printed range always takes precedence.</div></div>' +
      '</div></div>' +

      '<div class="card"><div class="card-head"><div><h2>Optional AI Report Understanding</h2><div class="hint">Fill gaps in messy or unstructured reports using your own API key</div></div>' +
        '<span class="badge ' + (ai.provider && ai.provider !== 'none' && ai.apiKey ? 'GREEN' : 'neutral') + '">' + (ai.provider && ai.provider !== 'none' && ai.apiKey ? 'Enabled' : 'Off · offline engine active') + '</span></div>' +
        '<div class="card-body stack">' +
          '<div class="grid grid-2">' +
            '<div class="field"><label for="ai-provider">Provider</label><select class="select" id="ai-provider">' +
              [['none', 'None (offline only)'], ['gemini', 'Google Gemini'], ['openai', 'OpenAI-compatible']]
                .map(function (o) { return '<option value="' + o[0] + '"' + ((ai.provider || 'none') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="field"><label for="ai-model">Model</label><input class="input" id="ai-model" placeholder="gemini-2.5-flash / gpt-4o-mini" value="' + esc(ai.model || '') + '"></div>' +
          '</div>' +
          '<div class="grid grid-2">' +
            '<div class="field"><label for="ai-key">API key</label><input class="input" type="password" id="ai-key" autocomplete="off" placeholder="Paste your key" value="' + esc(ai.apiKey || '') + '"></div>' +
            '<div class="field"><label for="ai-base">Base URL (OpenAI-compatible only)</label><input class="input" id="ai-base" placeholder="https://api.openai.com/v1" value="' + esc(ai.baseUrl || '') + '"></div>' +
          '</div>' +
          '<div class="row"><button class="btn btn-primary" data-action="save-settings">Save settings</button>' +
          '<button class="btn btn-ghost" data-action="test-ai">Test connection</button>' +
          '<span class="small muted">Stored only in this browser’s localStorage; sent only to the endpoint you configure.</span></div>' +
        '</div></div>' +

      '<div class="card"><div class="card-head"><h2>Your Data</h2><span class="hint">' + state.reports.length + ' reports stored locally</span></div>' +
        '<div class="card-body"><div class="row">' +
          '<button class="btn btn-ghost" data-action="export">' + icon('download', 14) + ' Export JSON backup</button>' +
          '<button class="btn btn-ghost" data-action="export-csv">Export CSV (all readings)</button>' +
          '<button class="btn btn-ghost" data-action="import">Import backup</button>' +
          '<button class="btn btn-ghost" data-action="demo">' + icon('spark', 14) + ' Load demo data</button>' +
          '<button class="btn btn-danger" data-action="clear">Clear all data</button>' +
        '</div></div></div>' +

      '<div class="card"><div class="card-head"><h2>About Vitalis</h2></div><div class="card-body prose">' +
        '<p>Runs entirely as a static web app — no account, no server, no tracking. Uploaded files are read in your browser and saved to localStorage so your health history stays on your device.</p>' +
        '<p class="mt-8">Supported inputs: <strong>PDF</strong> (text layer via pdf.js, built-in stream parser fallback, or Tesseract.js OCR for scanned pages), <strong>images</strong> (OCR), <strong>DOCX</strong>, <strong>TXT / CSV / MD / JSON / HTML</strong>. Lab ranges printed on your report override the built-in adult reference intervals.</p>' +
        '<p class="mt-8">This is an educational tracking tool, not a diagnostic device. Always discuss abnormal results and treatment decisions with a qualified healthcare professional.</p>' +
      '</div></div>' +
    '</div>';
  }

  function reportModal(report) {
    const rows = (report.biomarkers || []).map(function (f) {
      return '<tr><td><strong>' + esc(f.name) + '</strong><div class="muted small">' + esc((K.CATEGORIES[f.category] || {}).name || '') + '</div></td>' +
        '<td class="num"><span class="value-pill ' + f.status + '">' + A.fmt(f.value) + '</span> ' + esc(f.unit) + '</td>' +
        '<td>' + esc(A.rangeText(f.range)) + (f.labProvidedRange ? ' <span class="badge info">lab</span>' : '') + '</td>' +
        '<td>' + (f.flag ? esc(f.flag) : '—') + '</td><td>' + badge(f.status) + '</td></tr>';
    }).join('');
    return '<div class="modal-backdrop" data-action="close-modal"><div class="modal wide" role="dialog" aria-modal="true" aria-label="Report details">' +
      '<div class="modal-head"><div><div class="row">' + badge(report.status) + '<h2>' + esc(report.title) + '</h2></div>' +
      '<div class="small muted mt-8">' + fmtDate(report.date) + ' · ' + esc(report.fileName || report.source || '') + ' · extracted via ' + esc(report.source || 'document') + '</div></div>' +
      '<button class="icon-btn" data-action="close-modal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
        '<div class="row" style="margin-bottom:14px">' + (report.categories || []).map(function (c) {
          return '<span class="chip">' + esc((K.CATEGORIES[c] || {}).name || c) + '</span>';
        }).join('') +
        '<div class="field" style="margin-left:auto"><label for="edit-date">Report date</label><input type="date" class="input" id="edit-date" value="' + esc(report.date || '') + '"></div>' +
        '<button class="btn btn-ghost btn-sm" data-action="save-report-date" data-id="' + esc(report.id) + '">Save date</button></div>' +
        (report.aiNotes ? '<div class="disclaimer mt-8" style="margin-bottom:14px"><strong>AI clinical note:</strong> ' + esc(report.aiNotes) + '</div>' : '') +
        '<h3 style="font-size:14px;margin-bottom:8px">Extracted Results (' + (report.biomarkers || []).length + ')</h3>' +
        (rows ? '<div class="table-wrap"><table><thead><tr><th>Test</th><th class="num">Result</th><th>Reference Range</th><th>Flag</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<p class="muted small">No numeric lab values were recognized in this document. You can paste the text or enable AI enhancement in Settings.</p>') +
        '<details class="mt-16"><summary style="cursor:pointer;font-weight:650;font-size:13px">View extracted document text</summary><div class="raw-text mt-8">' + esc(report.text || '') + '</div></details>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-danger btn-sm" data-action="delete-report" data-id="' + esc(report.id) + '">' + icon('trash', 14) + ' Delete report</button>' +
      '<button class="btn btn-primary" data-action="close-modal">Done</button></div>' +
    '</div></div>';
  }

  function pasteModal() {
    return '<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog" aria-modal="true" aria-label="Paste report text">' +
      '<div class="modal-head"><h2>Paste Medical Report Text</h2><button class="icon-btn" data-action="close-modal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body stack">' +
        '<div class="grid grid-2">' +
          '<div class="field"><label for="paste-title">Title (optional)</label><input class="input" id="paste-title" placeholder="e.g. Quest Lipid Panel"></div>' +
          '<div class="field"><label for="paste-date">Report date (optional)</label><input class="input" type="date" id="paste-date"></div>' +
        '</div>' +
        '<div class="field"><label for="paste-text">Lab results</label>' +
        '<textarea class="textarea" id="paste-text" placeholder="LDL Cholesterol  162 mg/dL  < 100  H&#10;HbA1c  6.4 %  4.0-5.6  H&#10;Blood Pressure: 138/86 mmHg"></textarea>' +
        '<div class="help">Tabular, colon-separated, CSV or free-form text all work. Dates are detected automatically if left blank.</div></div>' +
      '</div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-action="close-modal">Cancel</button>' +
      '<button class="btn btn-primary" data-action="analyze-paste">' + icon('spark') + ' Analyze Report</button></div>' +
    '</div></div>';
  }

  function exportModal() {
    return '<div class="modal-backdrop" data-action="close-modal"><div class="modal" style="width:min(520px,100%)" role="dialog" aria-modal="true" aria-label="Export data">' +
      '<div class="modal-head"><h2>Export Your Health Data</h2><button class="icon-btn" data-action="close-modal" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body stack">' +
        '<button class="btn btn-ghost btn-block" data-action="export-json">' + icon('download') + ' Download full backup (JSON)</button>' +
        '<button class="btn btn-ghost btn-block" data-action="export-csv">' + icon('download') + ' Download all readings (CSV)</button>' +
        '<button class="btn btn-primary btn-block" data-action="print">' + icon('file') + ' Print / Save Health Summary as PDF</button>' +
      '</div></div></div>';
  }

  function populateIcons(rootEl) {
    (rootEl || document).querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'), el.getAttribute('data-size') || 18);
    });
  }

  const API = {
    ICONS: ICONS, icon: icon, esc: esc, badge: badge, trendTag: trendTag, fmtDate: fmtDate,
    gauge: gauge, sparkline: sparkline, lineChart: lineChart, miniBox: miniBox,
    renderEmpty: renderEmpty, renderOverview: renderOverview, renderReports: renderReports,
    renderBiomarkers: renderBiomarkers, renderActions: renderActions, renderSettings: renderSettings,
    reportModal: reportModal, pasteModal: pasteModal, exportModal: exportModal, populateIcons: populateIcons
  };

  root.MRT = root.MRT || {};
  root.MRT.ui = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

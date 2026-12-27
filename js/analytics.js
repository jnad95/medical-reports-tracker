/* MRT Analytics — biomarker trajectories, health score, narrative summary, action plan. */
(function (root) {
  'use strict';

  const K = root.MRT && root.MRT.knowledge ? root.MRT.knowledge : (typeof require === 'function' ? require('./knowledge.js') : null);

  const STATUS_RANK = { RED: 3, AMBER: 2, GREEN: 1 };
  const PENALTY = { 3: 9, 2: 7, 1: 5, amber: 2.5 };

  function daysBetween(a, b) {
    return (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000;
  }

  function fmt(n) {
    if (n == null || !isFinite(n)) return '—';
    return String(Math.round(n * 100) / 100);
  }

  function dateLabel(iso) {
    if (!iso) return 'Undated';
    const d = new Date(iso + 'T00:00:00Z');
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  }

  function slopePerMonth(points) {
    if (points.length < 2) return 0;
    const t0 = Date.parse(points[0].date + 'T00:00:00Z');
    const xs = points.map(function (p) { return (Date.parse(p.date + 'T00:00:00Z') - t0) / 86400000; });
    const ys = points.map(function (p) { return p.value; });
    const n = xs.length;
    const mx = xs.reduce(function (a, b) { return a + b; }, 0) / n;
    const my = ys.reduce(function (a, b) { return a + b; }, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      num += (xs[i] - mx) * (ys[i] - my);
      den += (xs[i] - mx) * (xs[i] - mx);
    }
    if (den === 0) return 0;
    return (num / den) * 30;
  }

  function assessTrend(def, points, range) {
    if (points.length < 2) return { slopePerMonth: 0, trend: 'baseline', directionText: 'Not enough readings yet' };
    const slope = slopePerMonth(points);
    const width = Math.max(range.high - range.low, Math.abs(range.high) * 0.25, Math.abs(range.low) * 0.25, 1);
    const rel = slope / width;
    if (Math.abs(rel) < 0.015) return { slopePerMonth: slope, trend: 'stable', directionText: 'Holding steady' };

    let improving;
    if (def.direction === 'high') improving = slope < 0;
    else if (def.direction === 'low') improving = slope > 0;
    else {
      const mid = (range.low + range.high) / 2;
      const firstDist = Math.abs(points[0].value - mid);
      const lastDist = Math.abs(points[points.length - 1].value - mid);
      improving = lastDist < firstDist;
    }
    return {
      slopePerMonth: slope,
      trend: improving ? 'improving' : 'worsening',
      directionText: improving ? 'Trending toward target' : 'Moving away from target'
    };
  }

  function scoreAtDate(date, biomarkerMap) {
    let penalty = 0, bonus = 0, worsening = 0;
    Object.keys(biomarkerMap).forEach(function (key) {
      const b = biomarkerMap[key];
      const pts = b.points.filter(function (p) { return p.date <= date; });
      if (!pts.length) return;
      const latest = pts[pts.length - 1];
      const def = K.getBiomarker(key);
      const w = def ? def.weight : 1;
      if (latest.status === 'RED') penalty += PENALTY[w] || 7;
      else if (latest.status === 'AMBER') penalty += (PENALTY[w] || 7) * 0.35;

      if (pts.length >= 2) {
        const tr = assessTrend(def, pts, latest.range);
        const width = Math.max(latest.range.high - latest.range.low, Math.abs(latest.range.high) * 0.25, 1);
        const rel = tr.slopePerMonth / width;
        if (tr.trend === 'improving' && Math.abs(rel) >= 0.03) bonus += 2;
        if (tr.trend === 'worsening' && Math.abs(rel) >= 0.03) worsening += 2.5;
      }
    });
    return Math.max(0, Math.min(100, Math.round(100 - penalty + Math.min(bonus, 8) - Math.min(worsening, 12))));
  }

  function buildBiomarkerMap(reports, sex) {
    const map = {};
    const sorted = reports.slice().sort(function (a, b) {
      return (a.date || '') .localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || '');
    });
    sorted.forEach(function (r) {
      (r.biomarkers || []).forEach(function (f) {
        const def = K.getBiomarker(f.key);
        const range = K.getRange(def, sex);
        if (!map[f.key]) {
          map[f.key] = {
            key: f.key,
            name: def ? def.name : f.name,
            category: def ? def.category : (f.category || 'other'),
            unit: def ? def.unit : (f.unit || ''),
            direction: def ? def.direction : 'high',
            weight: def ? def.weight : 1,
            range: range,
            canonicalRange: range,
            target: def ? def.target : '',
            why: def ? def.why : '',
            actions: def ? def.actions : [],
            points: []
          };
        }
        map[f.key].points.push({
          date: r.date || '',
          value: f.value,
          unit: f.unit || '',
          status: f.status,
          severity: f.severity,
          deviation: f.deviation,
          flag: f.flag || '',
          range: f.range || range,
          reportId: r.id,
          reportTitle: r.title
        });
      });
    });
    Object.keys(map).forEach(function (key) {
      const b = map[key];
      b.points.sort(function (a, c) { return a.date.localeCompare(c.date); });
      const first = b.points[0], latest = b.points[b.points.length - 1];
      const tr = assessTrend(K.getBiomarker(key), b.points, b.range);
      b.first = first;
      b.latest = latest;
      b.delta = Math.round((latest.value - first.value) * 100) / 100;
      b.pctChange = first.value ? Math.round(((latest.value - first.value) / Math.abs(first.value)) * 1000) / 10 : 0;
      b.slopePerMonth = Math.round(tr.slopePerMonth * 100) / 100;
      b.trend = tr.trend;
      b.directionText = tr.directionText;
      b.status = latest.status;
      b.severity = latest.severity;
      b.min = Math.min.apply(null, b.points.map(function (p) { return p.value; }));
      b.max = Math.max.apply(null, b.points.map(function (p) { return p.value; }));
      b.wasOutOfRange = b.points.some(function (p) { return p.status !== 'GREEN'; });
      b.normalized = b.wasOutOfRange && latest.status === 'GREEN';
      b.projection = project(b);
    });
    return map;
  }

  function project(b) {
    if (b.points.length < 3 || b.trend === 'stable' || b.trend === 'baseline') return null;
    const last = b.points[b.points.length - 1];
    const lastMs = Date.parse(last.date + 'T00:00:00Z');
    if (!isFinite(lastMs)) return null;
    const days = 90;
    const targetDate = new Date(lastMs + days * 86400000).toISOString().slice(0, 10);
    const projected = Math.round((last.value + (b.slopePerMonth / 30) * days) * 100) / 100;
    return { date: targetDate, value: projected };
  }

  function computeAnalytics(reports, sex) {
    const valid = (reports || []).filter(function (r) { return r && Array.isArray(r.biomarkers); });
    const dated = valid.filter(function (r) { return !!r.date; }).sort(function (a, b) { return a.date.localeCompare(b.date); });
    const undated = valid.filter(function (r) { return !r.date; });
    const ordered = dated.concat(undated);
    const biomarkerMap = buildBiomarkerMap(valid, sex);
    const all = Object.keys(biomarkerMap).map(function (k) { return biomarkerMap[k]; });
    const byStatus = { RED: [], AMBER: [], GREEN: [] };
    all.forEach(function (b) { byStatus[b.status].push(b); });
    const sortByPriority = function (a, b) {
      return (b.severity - a.severity) || ((b.trend === 'worsening' ? 1 : 0) - (a.trend === 'worsening' ? 1 : 0)) || a.name.localeCompare(b.name);
    };
    byStatus.RED.sort(sortByPriority);
    byStatus.AMBER.sort(sortByPriority);
    byStatus.GREEN.sort(function (a, b) { return a.name.localeCompare(b.name); });

    const dates = dated.map(function (r) { return r.date; });
    const uniqueDates = Array.from(new Set(dates)).sort();
    const scoreHistory = uniqueDates.map(function (d) {
      const rep = dated.filter(function (r) { return r.date === d; }).pop();
      return { date: d, score: scoreAtDate(d, biomarkerMap), reportTitle: rep ? rep.title : '', reportId: rep ? rep.id : '' };
    });
    const currentScore = scoreHistory.length ? scoreHistory[scoreHistory.length - 1].score : (valid.length ? 100 : 0);
    const firstScore = scoreHistory.length ? scoreHistory[0].score : null;
    const scoreDelta = firstScore == null ? 0 : currentScore - firstScore;
    let trajectory = 'stable';
    if (scoreHistory.length >= 2) {
      const slope = slopePerMonth(scoreHistory.map(function (s) { return { date: s.date, value: s.score }; }));
      if (slope > 1.2) trajectory = 'improving';
      else if (slope < -1.2) trajectory = 'worsening';
    } else if (byStatus.RED.length >= 3) trajectory = 'needs attention';

    // Category rollup
    const categoryHealth = Object.keys(K.CATEGORIES).map(function (id) {
      const cat = K.CATEGORIES[id];
      const items = all.filter(function (b) { return b.category === id; });
      if (!items.length) return null;
      const red = items.filter(function (b) { return b.status === 'RED'; }).length;
      const amber = items.filter(function (b) { return b.status === 'AMBER'; }).length;
      const green = items.filter(function (b) { return b.status === 'GREEN'; }).length;
      return {
        id: id, name: cat.name, color: cat.color, icon: cat.icon,
        total: items.length, red: red, amber: amber, green: green,
        status: red ? 'RED' : amber ? 'AMBER' : 'GREEN',
        score: Math.round(((green + amber * 0.5) / items.length) * 100),
        markers: items
      };
    }).filter(Boolean).sort(function (a, b) {
      return (b.red - a.red) || (b.amber - a.amber) || (b.total - a.total);
    });

    const improving = all.filter(function (b) { return b.trend === 'improving'; })
      .sort(function (a, b) { return Math.abs(b.pctChange) - Math.abs(a.pctChange); });
    const worsening = all.filter(function (b) { return b.trend === 'worsening'; })
      .sort(function (a, b) { return Math.abs(b.pctChange) - Math.abs(a.pctChange); });
    const normalized = all.filter(function (b) { return b.normalized; });
    const watchlist = all.filter(function (b) { return b.status === 'AMBER' || (b.status === 'RED' && b.trend === 'worsening'); })
      .sort(sortByPriority);

    const narrative = buildNarrative({
      reports: valid, dated: dated, all: all, byStatus: byStatus, categoryHealth: categoryHealth,
      improving: improving, worsening: worsening, normalized: normalized,
      currentScore: currentScore, firstScore: firstScore, scoreDelta: scoreDelta, trajectory: trajectory
    });

    const actionPlan = buildActionPlan(byStatus.RED.concat(byStatus.AMBER));

    return {
      reports: ordered,
      reportsAsc: dated,
      biomarkers: biomarkerMap,
      biomarkerList: all.sort(function (a, b) {
        return (STATUS_RANK[b.status] - STATUS_RANK[a.status]) || (b.severity - a.severity) || a.name.localeCompare(b.name);
      }),
      byStatus: byStatus,
      scoreHistory: scoreHistory,
      currentScore: currentScore,
      firstScore: firstScore,
      scoreDelta: scoreDelta,
      trajectory: trajectory,
      categoryHealth: categoryHealth,
      improving: improving,
      worsening: worsening,
      normalized: normalized,
      watchlist: watchlist,
      narrative: narrative,
      actionPlan: actionPlan,
      dateRange: { first: uniqueDates[0] || null, last: uniqueDates[uniqueDates.length - 1] || null },
      sex: sex || ''
    };
  }

  function rangeText(range) {
    if (!range) return '';
    const low = isFinite(range.low) ? fmt(range.low) : '';
    const high = isFinite(range.high) ? fmt(range.high) : '';
    return low + '–' + high;
  }

  function statusPhrase(b) {
    const r = b.latest.range;
    if (b.status === 'GREEN') return 'within the ' + rangeText(r) + ' reference range';
    if (b.valueAbove != null) return '';
    let direction = '';
    if (isFinite(r.high) && b.latest.value > r.high) {
      const pct = Math.round(((b.latest.value - r.high) / Math.max(r.high - r.low, r.high * 0.3, 1)) * 100);
      direction = pct + '% above the upper limit (' + fmt(r.high) + ')';
    } else if (isFinite(r.low) && b.latest.value < r.low) {
      const pct = Math.round(((r.low - b.latest.value) / Math.max(r.high - r.low, r.low * 0.3, 1)) * 100);
      direction = pct + '% below the lower limit (' + fmt(r.low) + ')';
    } else {
      direction = 'outside the ' + rangeText(r) + ' reference range';
    }
    return direction;
  }

  function buildNarrative(ctx) {
    const totalReports = ctx.reports.length;
    const totalMarkers = ctx.all.length;
    const red = ctx.byStatus.RED;
    const amber = ctx.byStatus.AMBER;
    const green = ctx.byStatus.GREEN;
    const period = ctx.dateRangeText || (ctx.dated.length ? dateLabel(ctx.dated[0].date) + ' to ' + dateLabel(ctx.dated[ctx.dated.length - 1].date) : 'the uploaded reports');

    let overview = '';
    if (!totalReports || !totalMarkers) {
      overview = 'Upload at least one medical report to generate your personalized health trend summary. The app extracts lab values, classifies them by body system, compares results against reference ranges, and tracks how each marker changes over time.';
    } else {
      const trajWord = ctx.trajectory === 'improving' ? 'an upward (improving) trajectory'
        : ctx.trajectory === 'worsening' ? 'a downward (worsening) trajectory'
          : ctx.trajectory === 'needs attention' ? 'multiple simultaneous red flags needing attention'
            : 'a broadly stable trajectory';
      const deltaSentence = ctx.scoreDelta === 0 ? 'unchanged since your first recorded report'
        : (ctx.scoreDelta > 0 ? 'up ' + ctx.scoreDelta + ' points since your first recorded report' : 'down ' + Math.abs(ctx.scoreDelta) + ' points since your first recorded report');
      overview = 'Across ' + totalReports + ' report' + (totalReports > 1 ? 's' : '') + ' (' + period + '), ' + totalMarkers +
        ' distinct biomarkers were extracted and sorted into ' + ctx.categoryHealth.length + ' health systems. Your current Health Trajectory Score is ' +
        ctx.currentScore + '/100 — ' + deltaSentence + ', indicating ' + trajWord + '. ' +
        red.length + ' parameter' + (red.length === 1 ? ' is' : 's are') + ' in the RED zone, ' + amber.length +
        ' in AMBER, and ' + green.length + ' within normal limits.';
    }

    const systems = ctx.categoryHealth.map(function (c) {
      const redNames = c.markers.filter(function (b) { return b.status === 'RED'; }).map(function (b) { return b.name; });
      const trendNotes = c.markers.filter(function (b) { return b.trend === 'improving' || b.trend === 'worsening'; })
        .map(function (b) { return b.name + ' ' + (b.trend === 'improving' ? 'improving' : 'worsening'); });
      let text = c.total + ' marker' + (c.total > 1 ? 's' : '') + ' tracked: ' + c.green + ' normal, ' + c.amber + ' borderline, ' + c.red + ' out of range.';
      if (redNames.length) text += ' Priority concerns: ' + redNames.join(', ') + '.';
      if (trendNotes.length) text += ' Direction: ' + trendNotes.slice(0, 3).join('; ') + '.';
      return { id: c.id, name: c.name, status: c.status, color: c.color, score: c.score, text: text };
    });

    const redFocus = red.slice(0, 8).map(function (b) {
      let line = b.name + ' is ' + fmt(b.latest.value) + ' ' + b.latest.unit + ' (' + statusPhrase(b) + ')';
      if (b.trend === 'worsening') line += ' and has been trending worse (' + (b.slopePerMonth > 0 ? '+' : '') + fmt(b.slopePerMonth) + ' ' + b.latest.unit + '/month)';
      else if (b.trend === 'improving') line += ' and is improving (' + (b.slopePerMonth > 0 ? '+' : '') + fmt(b.slopePerMonth) + ' ' + b.latest.unit + '/month)';
      line += '. ' + (b.why || '') + ' Target: ' + (b.target || rangeText(b.range)) + '.';
      return { key: b.key, name: b.name, status: b.status, trend: b.trend, value: b.latest.value, unit: b.latest.unit, text: line };
    });

    const wins = [];
    ctx.normalized.slice(0, 5).forEach(function (b) {
      wins.push(b.name + ' moved back into range (' + fmt(b.first.value) + ' → ' + fmt(b.latest.value) + ' ' + b.latest.unit + ').');
    });
    ctx.improving.filter(function (b) { return !b.normalized; }).slice(0, 5 - wins.length).forEach(function (b) {
      wins.push(b.name + ' improved from ' + fmt(b.first.value) + ' to ' + fmt(b.latest.value) + ' ' + b.latest.unit + ' (' + b.pctChange + '%).');
    });

    const watchlist = ctx.worsening.slice(0, 6).map(function (b) {
      const projected = b.projection ? ' At the current linear rate, a simple projection for ~90 days is ' + fmt(b.projection.value) + ' ' + b.latest.unit + ' (not a medical prediction).' : '';
      return b.name + ': ' + fmt(b.first.value) + ' → ' + fmt(b.latest.value) + ' ' + b.latest.unit + ' (' + b.directionText.toLowerCase() + ', ' + (b.slopePerMonth > 0 ? '+' : '') + fmt(b.slopePerMonth) + ' /month).' + projected;
    });

    const disclaimer = 'This tool is for education and personal tracking only. Reference intervals vary by laboratory, age, sex and clinical context; it is not a diagnosis or a substitute for medical advice. Consult a qualified clinician about RED or persistent abnormalities before changing medication or treatment.';

    return {
      overview: overview,
      systems: systems,
      redFocus: redFocus,
      wins: wins,
      watchlist: watchlist,
      disclaimer: disclaimer
    };
  }

  function buildActionPlan(flagged) {
    const merged = {};
    flagged.forEach(function (b) {
      const def = K.getBiomarker(b.key);
      if (!def) return;
      (def.actions || []).forEach(function (act) {
        const key = act.title;
        const urgency = b.status === 'RED' ? (b.severity >= 3 ? 1 : 2) : 3;
        if (!merged[key]) {
          merged[key] = {
            id: slug(act.title),
            type: act.type,
            title: act.title,
            detail: act.detail,
            urgency: urgency,
            markers: []
          };
        }
        merged[key].urgency = Math.min(merged[key].urgency, urgency);
        merged[key].markers.push({
          name: b.name, value: b.latest.value, unit: b.latest.unit,
          status: b.status, target: b.target, trend: b.trend
        });
      });
    });

    const plans = flagged.map(function (b) {
      const def = K.getBiomarker(b.key);
      return {
        key: b.key,
        name: b.name,
        category: b.category,
        status: b.status,
        severity: b.severity,
        trend: b.trend,
        value: b.latest.value,
        unit: b.latest.unit,
        range: b.range,
        target: b.target,
        why: b.why,
        priority: b.status === 'RED' ? (b.severity >= 3 ? 1 : 2) : 3,
        actions: (def && def.actions ? def.actions : []).map(function (a) { return { id: slug(a.title), type: a.type, title: a.title, detail: a.detail }; })
      };
    }).sort(function (a, b) { return a.priority - b.priority || a.name.localeCompare(b.name); });

    return {
      parameters: plans,
      habits: Object.keys(merged).map(function (k) { return merged[k]; })
        .sort(function (a, b) { return a.urgency - b.urgency || a.title.localeCompare(b.title); })
    };
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  const API = {
    computeAnalytics: computeAnalytics,
    scoreAtDate: scoreAtDate,
    buildBiomarkerMap: buildBiomarkerMap,
    assessTrend: assessTrend,
    slopePerMonth: slopePerMonth,
    fmt: fmt,
    dateLabel: dateLabel,
    rangeText: rangeText,
    statusPhrase: statusPhrase,
    slug: slug
  };

  root.MRT = root.MRT || {};
  root.MRT.analytics = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

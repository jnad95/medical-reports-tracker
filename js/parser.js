/* MRT Parser — turns raw document text into structured, categorized lab findings. */
(function (root) {
  'use strict';

  const K = root.MRT && root.MRT.knowledge ? root.MRT.knowledge : (typeof require === 'function' ? require('./knowledge.js') : null);

  const MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
    may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9,
    september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
  };

  const KNOWN_UNITS = [
    'mg/dl', 'mg/l', 'mg/ml', 'µg/dl', 'ug/dl', 'µg/l', 'ug/l', 'ng/ml', 'ng/dl', 'pg/ml',
    'mmol/l', 'umol/l', 'µmol/l', 'nmol/l', 'u/l', 'iu/l', 'miu/l', 'µiu/ml', 'uiu/ml',
    'g/dl', 'g/l', 'mEq/l', 'meq/l', 'ml/min/1.73m2', 'ml/min/1.73m²', 'ml/min',
    '10^3/ul', '10³/µl', '10^6/ul', '10⁶/µl', '10^9/l', 'cells/ul', '/ul', '/µl', '/mm3',
    'fl', 'pg', 'mm/hr', 'mm/h', 'mmhg', 'bpm', 'kg/m2', 'kg/m²', 'cm', 'in', 'inches',
    'ph', 'index', 'x10^3/ul', 'x10³/µl', '%', 'ratio', 'dipstick', 'u/l', 'seconds', 'sec'
  ].sort(function (a, b) { return b.length - a.length; });

  const FLAG_RE = /(?:^|[\s\t|,;\[(])(HH|LL|CRITICAL|PANIC|ABNORMAL|RED|AMBER|BORDERLINE|HIGH|LOW|NORMAL|H|L|↑|↓)(?=[\s\t|,;)$\]])/i;

  function normalizeText(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[\u00a0\u2007\u2009\u202f\u3000]/g, ' ')
      .replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, '-')
      .replace(/[≤]/g, '<=')
      .replace(/[≥]/g, '>=')
      .replace(/[×]/g, 'x')
      .replace(/[ \t]+\n/g, '\n');
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function parseDateParts(y, m, d) {
    y = Number(y); m = Number(m); d = Number(d);
    if (y < 100) y += (y > 40 ? 1900 : 2000);
    if (!m || !d || m < 1 || m > 12 || d < 1 || d > 31 || y < 1950 || y > 2100) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function parseDateToken(token) {
    if (!token) return null;
    token = token.trim().replace(/\s+/g, ' ');
    let m;
    // YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
    m = token.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
    if (m) return parseDateParts(m[1], m[2], m[3]);
    // DD-MM-YYYY / MM/DD/YYYY
    m = token.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      // Ambiguous dates in lab reports commonly follow day-month-year.
      if (a > 12 && b <= 12) return parseDateParts(m[3], b, a);
      if (b > 12 && a <= 12) return parseDateParts(m[3], a, b);
      return parseDateParts(m[3], b, a);
    }
    // 14 Mon 2025 or Mon 14 2025 or Mon 14, 2025
    m = token.match(/^(\d{1,2})\s+([A-Za-z]{3,9}),?\s+(\d{4})$/);
    if (m && MONTHS[m[2].toLowerCase()]) return parseDateParts(m[3], MONTHS[m[2].toLowerCase()], m[1]);
    m = token.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})$/);
    if (m && MONTHS[m[1].toLowerCase()]) return parseDateParts(m[3], MONTHS[m[1].toLowerCase()], m[2]);
    m = token.match(/^(\d{8})$/);
    if (m) return parseDateParts(m[1].slice(0, 4), m[1].slice(4, 6), m[1].slice(6, 8));
    return null;
  }

  function extractDate(text, fileName) {
    const t = normalizeText(text);
    const lines = t.split('\n');
    const labeled = /(?:collection(?:\s+date|\s+time)?|collected|report\s*date|test\s*date|date\s*of\s*(?:test|report|service|collection|exam)|dated?|sample\s*date|exam\s*date|performed)\s*[:\-]?\s*([0-9]{1,4}[\/\-. ][0-9]{1,2}[\/\-. ][0-9]{2,4}|[0-9]{1,2}\s+[A-Za-z]{3,9},?\s+[0-9]{4}|[A-Za-z]{3,9}\s+[0-9]{1,2},?\s+[0-9]{4})/i;
    // Skip date-of-birth labels for primary date.
    for (let i = 0; i < lines.length; i++) {
      if (/\b(?:dob|date\s*of\s*birth|birth\s*date)\b/i.test(lines[i])) continue;
      const m = lines[i].match(labeled);
      if (m) {
        const iso = parseDateToken(m[1]);
        if (iso) return iso;
      }
    }
    const anyDate = /\b([0-9]{4}[\/\-.][0-9]{1,2}[\/\-.][0-9]{1,2}|[0-9]{1,2}[\/\-.][0-9]{1,2}[\/\-.][0-9]{2,4}|[0-9]{1,2}\s+[A-Za-z]{3,9},?\s+[0-9]{4}|[A-Za-z]{3,9}\s+[0-9]{1,2},?\s+[0-9]{4})\b/g;
    let match;
    while ((match = anyDate.exec(t)) !== null) {
      const iso = parseDateToken(match[1]);
      if (iso) return iso;
    }
    if (fileName) {
      const fn = String(fileName).match(/([0-9]{4}[-_.]?[0-9]{2}[-_.]?[0-9]{2}|[0-9]{1,2}[-_.][0-9]{1,2}[-_.][0-9]{2,4})/);
      if (fn) {
        const iso = parseDateToken(fn[1].replace(/[_.]/g, '-'));
        if (iso) return iso;
      }
    }
    return null;
  }

  function detectCategories(text, findings) {
    const t = normalizeText(text).toLowerCase();
    const header = t.split('\n').slice(0, 12).join(' ');
    const scores = {};
    Object.values(K.CATEGORIES).forEach(function (cat) {
      if (!cat.keywords.length) return;
      let s = 0;
      cat.keywords.forEach(function (kw) {
        if (header.indexOf(kw) !== -1) s += 3;
        if (t.indexOf(kw) !== -1) s += 1;
      });
      scores[cat.id] = s;
    });
    findings.forEach(function (f) {
      const def = K.getBiomarker(f.key);
      if (def) scores[def.category] = (scores[def.category] || 0) + 4;
    });
    const ranked = Object.keys(scores)
      .filter(function (id) { return scores[id] > 0; })
      .sort(function (a, b) { return scores[b] - scores[a]; });
    return ranked.length ? ranked.slice(0, 3) : ['other'];
  }

  function classify(value, range, critical, flagText) {
    const flag = String(flagText || '').toUpperCase();
    let outside = 0;
    const width = Math.max(range.high - range.low, Math.abs(range.high) * 0.3, Math.abs(range.low) * 0.3, 1);
    if (range.low === 0 && range.high === 0) {
      outside = value > 0 ? value : 0;
    } else if (value > range.high) {
      outside = (value - range.high) / width;
    } else if (value < range.low) {
      outside = (range.low - value) / width;
    }

    let status = 'GREEN';
    let severity = 0;
    if (/CRITICAL|PANIC|HH|LL|RED/.test(flag)) {
      status = 'RED'; severity = 3;
    } else if (outside > 0) {
      if (outside >= 0.25) { status = 'RED'; severity = outside >= 0.6 ? 3 : 2; }
      else { status = 'AMBER'; severity = 1; }
    } else if (/HIGH|LOW|ABNORMAL|H|L|↑|↓|BORDERLINE/.test(flag)) {
      status = 'AMBER'; severity = 1;
    }
    if (critical) {
      if (critical.high != null && value >= critical.high) { status = 'RED'; severity = 3; }
      if (critical.low != null && value <= critical.low) { status = 'RED'; severity = 3; }
    }
    return { status: status, severity: severity, deviation: Math.round(outside * 100) / 100 };
  }

  function unitFromString(raw) {
    if (!raw) return '';
    const s = raw.trim().replace(/[.,;:]+$/, '');
    const lower = s.toLowerCase();
    for (let i = 0; i < KNOWN_UNITS.length; i++) {
      if (lower === KNOWN_UNITS[i]) return s;
    }
    // Check prefix of known units followed by boundary, e.g. "mg/dL (See range)"
    for (let i = 0; i < KNOWN_UNITS.length; i++) {
      if (lower.indexOf(KNOWN_UNITS[i]) === 0 && /^[\s(\[<]/.test(s.slice(KNOWN_UNITS[i].length))) {
        return s.slice(0, KNOWN_UNITS[i].length);
      }
    }
    if (/^(?:%|mmol|umol|nmol|mg|ug|µg|ng|pg|g|u|iu|miu|fl|mm|cm|kg|bpm|ph|index)\b/i.test(s) && s.length <= 10) return s;
    return '';
  }

  function parseRange(segment) {
    if (!segment) return null;
    const s = segment.replace(/\s+/g, ' ').trim();
    let m;
    m = s.match(/^(?:<=|<|>=|>|~)?\s*(\d+(?:\.\d+)?)\s*(?:-|to)\s*(?:<=|<|>=|>)?\s*(\d+(?:\.\d+)?)/i);
    if (m) return { low: parseFloat(m[1]), high: parseFloat(m[2]) };
    m = s.match(/^(?:<=|<|>=|>)\s*(\d+(?:\.\d+)?)/);
    if (m) {
      const v = parseFloat(m[1]);
      if (s.indexOf('>') === 0) return { low: v, high: Infinity };
      return { low: -Infinity, high: v };
    }
    return null;
  }

  function findRangeInText(tail) {
    if (!tail) return null;
    const patterns = [
      /(?:ref(?:erence)?(?:\s*range)?|normal(?:\s*range)?|range|nl|expected)\s*[:\-]?\s*([<>≤≥~]?\s*\d+(?:\.\d+)?\s*(?:-|to)\s*[<>≤≥~]?\s*\d+(?:\.\d+)?|[<>≤≥]\s*\d+(?:\.\d+)?)/i,
      /[\[(]\s*(?:ref(?:erence)?(?:\s*range)?|normal)?\s*[:\-]?\s*((?:<=|<|>=|>)?\s*\d+(?:\.\d+)?\s*(?:-|to)\s*(?:<=|<|>=|>)?\s*\d+(?:\.\d+)?|(?:<=|<|>=|>)\s*\d+(?:\.\d+)?)\s*[\])]/
    ];
    for (let i = 0; i < patterns.length; i++) {
      const m = tail.match(patterns[i]);
      if (m) {
        const r = parseRange(m[1]);
        if (r) return r;
      }
    }
    // Standalone range column separated by whitespace/tab
    const cols = tail.split(/\t+|\s{2,}/);
    for (let i = 0; i < cols.length; i++) {
      const r = parseRange(cols[i]);
      if (r) return r;
    }
    return null;
  }

  function findFlagInText(tail) {
    if (!tail) return '';
    // Check explicit words/arrows anywhere, then single-letter H/L in final column.
    const words = tail.match(/\b(CRITICAL|PANIC|ABNORMAL|RED|AMBER|BORDERLINE|HIGH|LOW|HH|LL)\b|[↑↓]/i);
    if (words) return words[0];
    const cols = tail.split(/\t+|\s{2,}/);
    for (let i = cols.length - 1; i >= 0; i--) {
      const m = cols[i].trim().match(/^([HL])$/i);
      if (m) return m[1];
    }
    return '';
  }

  function splitLabelAndRest(line) {
    const numRe = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g;
    let m;
    while ((m = numRe.exec(line)) !== null) {
      const before = line.slice(Math.max(0, m.index - 3), m.index);
      const after = line.slice(m.index + m[0].length, m.index + m[0].length + 12);
      // Skip date-like sequences, digits embedded in analyte names (HbA1c, Free T4, 25-OH)
      // and hyphenated chemical prefixes (25-OH Vitamin D).
      if (/[\/\-.]\s*$/.test(before) || /^\s*[\/\-.]/.test(after)) continue;
      if (/[A-Za-z]$/.test(before) || /^[A-Za-z]/.test(after)) continue;
      if (/^\s*-\s*[A-Za-z]/.test(after)) continue;
      if (/\b(?:ref|range|normal)\s*[:=]?\s*$/i.test(line.slice(0, m.index))) continue;
      return { label: line.slice(0, m.index), rest: line.slice(m.index), operator: (/([<>≤≥~])\s*$/.exec(before) || [])[1] || '' };
    }
    return null;
  }

  function parseLine(line, sex) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > 600) return null;

    // Skip obvious header / metadata lines.
    if (/^(?:test|analyte|parameter|investigation|biomarker|result|value|unit|reference|range|flag|status|s\.?no|#)\b[\s\t|]/i.test(trimmed) &&
        !/[:.]/.test(trimmed.slice(0, 20))) return null;

    // Combined BP: "Blood Pressure: 138/86 mmHg" or "BP 138/86"
    const bp = trimmed.match(/(?:blood\s*pressure|\bbp\b)\s*[:\-]?\s*(\d{2,3})\s*\/\s*(\d{2,3})/i);
    if (bp) {
      return [
        makeFinding('systolic_bp', parseFloat(bp[1]), '', '', '', sex),
        makeFinding('diastolic_bp', parseFloat(bp[2]), '', '', '', sex)
      ];
    }

    // Colon format: "Hemoglobin: 11.2 g/dL (12.0-15.5) LOW"
    let labelPart = null;
    let tail = null;
    let operator = '';
    const colon = trimmed.match(/^([^:]{2,80})\s*:\s*(.+)$/);
    if (colon && !/^(?:date|report|patient|name|lab|collection|collected|ref|reference|normal|range|note|comment|sex|age|id|source|physician|hospital|clinic|sample)\b/i.test(colon[1])) {
      labelPart = colon[1];
      tail = colon[2];
    } else {
      const split = splitLabelAndRest(trimmed);
      if (!split) return null;
      labelPart = split.label;
      tail = split.rest;
      operator = split.operator;
    }

    const def = K.findBiomarkerByLabel(labelPart);
    if (!def) return null;

    // Ordinal dipstick values (Negative, Trace, 1+, ...).
    if (def.ordinal) {
      const ordMatch = tail.match(/^\s*(negative|neg|trace|\+?[1-4]\+?|neg(?:ative)?\s*[-/]\s*trace)\b/i);
      if (ordMatch) {
        const token = ordMatch[1].toLowerCase().replace(/^\+/, '');
        if (Object.prototype.hasOwnProperty.call(def.ordinal, token)) {
          const val = def.ordinal[token];
          return [makeFinding(def.key, val, '', tail.slice(ordMatch[0].length), findFlagInText(tail), sex, true)];
        }
      }
    }

    // Numeric result: first number in tail (not part of a range column).
    const valueMatch = tail.match(/^\s*([<>≤≥~]?)\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\.\d+)/);
    if (!valueMatch) return null;
    let value = parseFloat(valueMatch[2].replace(/,/g, ''));
    if (!isFinite(value)) return null;
    let op = valueMatch[1] || operator || '';
    let after = tail.slice(valueMatch[0].length);

    // Unit
    const unitMatch = after.match(/^\s*([A-Za-zµμ%\/²³^·\-.]{1,18})/);
    let unit = unitMatch ? unitFromString(unitMatch[1]) : '';
    if (unit) after = after.slice(unitMatch[0].length);

    // Unit scaling to canonical unit (e.g., nmol/L Vitamin D -> ng/mL)
    let scale = 1;
    if (unit && def.unitScale) {
      const uKey = unit.toLowerCase().replace(/\s+/g, '');
      if (def.unitScale[uKey]) scale = def.unitScale[uKey];
    }
    value = value * scale;

    const labRangeRaw = findRangeInText(tail);
    let labRange = null;
    if (labRangeRaw && scale !== 1) {
      labRange = { low: labRangeRaw.low * scale, high: isFinite(labRangeRaw.high) ? labRangeRaw.high * scale : labRangeRaw.high };
    } else {
      labRange = labRangeRaw;
    }
    const flag = findFlagInText(after + ' ' + tail.slice(-25));
    return [makeFinding(def.key, value, unit, after, flag, sex, false, labRange, op)];
  }

  function makeFinding(key, value, unit, tail, flag, sex, isOrdinal, labRange, operator) {
    const def = K.getBiomarker(key);
    if (!def) return null;
    const canonicalRange = K.getRange(def, sex);
    // One-sided lab ranges ("< 200", "> 40") only override the matching bound.
    const range = labRange ? {
      low: isFinite(labRange.low) ? labRange.low : canonicalRange.low,
      high: isFinite(labRange.high) ? labRange.high : canonicalRange.high
    } : canonicalRange;
    const cls = classify(value, range, def.critical, flag);
    return {
      key: key,
      name: def.name,
      category: def.category,
      value: Math.round(value * 1000) / 1000,
      unit: unit || def.unit || '',
      operator: operator || '',
      range: { low: range.low, high: range.high },
      canonicalRange: { low: canonicalRange.low, high: canonicalRange.high },
      labProvidedRange: !!labRange,
      flag: flag || '',
      status: cls.status,
      severity: cls.severity,
      deviation: cls.deviation,
      ordinal: !!isOrdinal
    };
  }

  function makeTitle(text, fileName, date) {
    const lines = normalizeText(text).split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    for (let i = 0; i < Math.min(lines.length, 8); i++) {
      const l = lines[i];
      if (l.length >= 5 && l.length <= 90 && !/^\d+[\/\-.]/.test(l) &&
          !/^(?:patient|name|dob|sex|age|report|date|lab|collection|id)\s*:/i.test(l) &&
          !/^\d+(\.\d+)?\s*$/.test(l)) return l;
    }
    if (fileName) return String(fileName).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    return date ? 'Lab Report · ' + date : 'Untitled Report';
  }

  function parseReport(input) {
    const text = normalizeText(input.text || '');
    const fileName = input.fileName || '';
    const sex = input.sex || '';
    const date = input.dateHint || extractDate(text, fileName) || null;
    const lines = text.split('\n');
    const findings = [];
    const seen = {};
    const usedLines = {};

    lines.forEach(function (line, idx) {
      // Pipe-delimited CSV/table normalization
      const normalizedLine = line.indexOf('|') !== -1 && !/http/i.test(line) ? line.replace(/\|/g, '\t') : line;
      let parsed = null;
      try { parsed = parseLine(normalizedLine, sex); } catch (e) { parsed = null; }
      if (!parsed) return;
      parsed.forEach(function (f) {
        if (!f) return;
        if (seen[f.key]) {
          // Prefer more abnormal result if the same marker appears twice.
          if (f.severity > seen[f.key].severity) seen[f.key] = f;
          return;
        }
        seen[f.key] = f;
        findings.push(f);
      });
      usedLines[idx] = true;
    });

    // Multi-line fallback: "Test Name\n12.4 mg/dL (10-20)" (runs alongside single-line parsing)
    for (let i = 0; i < lines.length - 1; i++) {
      if (usedLines[i] || usedLines[i + 1]) continue;
      const def = K.findBiomarkerByLabel(lines[i].trim());
      if (!def || seen[def.key]) continue;
      const rest = lines[i + 1].trim();
      const vm = rest.match(/^([<>≤≥~]?)\s*(\d+(?:\.\d+)?)\s*([A-Za-zµμ%\/²³^.-]{0,14})/);
      if (!vm) continue;
      const f = makeFinding(def.key, parseFloat(vm[2]), unitFromString(vm[3] || ''), rest, findFlagInText(rest), sex, false, findRangeInText(rest), vm[1]);
      if (f) { seen[f.key] = f; findings.push(f); usedLines[i] = usedLines[i + 1] = true; }
    }

    findings.sort(function (a, b) { return b.severity - a.severity || a.name.localeCompare(b.name); });
    const categories = detectCategories(text, findings);
    const status = findings.some(function (f) { return f.status === 'RED'; }) ? 'RED'
      : findings.some(function (f) { return f.status === 'AMBER'; }) ? 'AMBER' : 'GREEN';

    return {
      id: input.id || ('rpt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)),
      fileName: fileName,
      title: input.titleHint || makeTitle(text, fileName, date),
      date: date,
      categories: categories,
      primaryCategory: categories[0] || 'other',
      biomarkers: findings,
      status: status,
      text: text,
      source: input.source || 'document',
      aiNotes: input.aiNotes || '',
      createdAt: input.createdAt || new Date().toISOString()
    };
  }

  function reclassifyReport(report, sex) {
    const r = Object.assign({}, report);
    r.biomarkers = (report.biomarkers || []).map(function (f) {
      const def = K.getBiomarker(f.key);
      if (!def) return f;
      const canonicalRange = K.getRange(def, sex);
      const range = f.labProvidedRange && f.range ? f.range : canonicalRange;
      const cls = classify(f.value, range, def.critical, f.flag);
      return Object.assign({}, f, {
        canonicalRange: { low: canonicalRange.low, high: canonicalRange.high },
        range: { low: range.low, high: range.high },
        status: cls.status, severity: cls.severity, deviation: cls.deviation
      });
    });
    r.status = r.biomarkers.some(function (f) { return f.status === 'RED'; }) ? 'RED'
      : r.biomarkers.some(function (f) { return f.status === 'AMBER'; }) ? 'AMBER' : 'GREEN';
    return r;
  }

  const API = {
    reclassifyReport: reclassifyReport,
    normalizeText: normalizeText,
    parseDateToken: parseDateToken,
    extractDate: extractDate,
    detectCategories: detectCategories,
    classify: classify,
    parseRange: parseRange,
    parseLine: parseLine,
    parseReport: parseReport,
    makeFinding: makeFinding
  };

  root.MRT = root.MRT || {};
  root.MRT.parser = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

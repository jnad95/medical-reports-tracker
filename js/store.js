/* MRT Store — localStorage persistence, sample data, import/export. */
(function (root) {
  'use strict';

  const K = root.MRT && root.MRT.knowledge ? root.MRT.knowledge : (typeof require === 'function' ? require('./knowledge.js') : null);
  const P = root.MRT && root.MRT.parser ? root.MRT.parser : (typeof require === 'function' ? require('./parser.js') : null);
  const DEMO = root.MRT && root.MRT.demo ? root.MRT.demo : (typeof require === 'function' ? require('./demo.js') : null);
  const KEY = 'mrt.v1';

  function defaultState() {
    return {
      version: 1,
      reports: [],
      doneActions: {},
      settings: {
        sex: '',
        ai: { provider: 'none', apiKey: '', model: '', baseUrl: '' }
      }
    };
  }

  function load(storage) {
    const s = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return defaultState();
    try {
      const raw = s.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        version: 1,
        reports: Array.isArray(parsed.reports) ? parsed.reports : [],
        doneActions: parsed.doneActions && typeof parsed.doneActions === 'object' ? parsed.doneActions : {},
        settings: {
          sex: parsed.settings && parsed.settings.sex || '',
          ai: Object.assign({}, base.settings.ai, parsed.settings && parsed.settings.ai || {})
        }
      };
    } catch (e) {
      return defaultState();
    }
  }

  function save(state, storage) {
    const s = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!s) return false;
    try { s.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { return false; }
  }

  function addReports(state, reports) {
    const existingKeys = new Set(state.reports.map(function (r) {
      return (r.date || '') + '|' + (r.fileName || r.title || '') + '|' + (r.text || '').slice(0, 200);
    }));
    let added = 0;
    (reports || []).forEach(function (r) {
      const k = (r.date || '') + '|' + (r.fileName || r.title || '') + '|' + (r.text || '').slice(0, 200);
      if (existingKeys.has(k)) return;
      existingKeys.add(k);
      state.reports.push(r);
      added++;
    });
    return added;
  }

  function makeDemoReports(sex) {
    return DEMO.samples.map(function (s) {
      return P.parseReport({ text: s.text, fileName: s.fileName, titleHint: s.title, sex: sex || '', source: 'demo' });
    });
  }

  function loadDemo(state) {
    state.reports = makeDemoReports(state.settings.sex);
    state.doneActions = {};
    save(state);
    return state.reports.length;
  }

  function csvCell(v) {
    const s = v == null ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function exportCsv(state) {
    const head = ['Date', 'Report', 'Category', 'Test', 'Value', 'Unit', 'Reference Low', 'Reference High', 'Flag', 'Status'];
    const rows = [head.join(',')];
    state.reports.slice().sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); }).forEach(function (r) {
      (r.biomarkers || []).forEach(function (f) {
        const cat = K.CATEGORIES[f.category] ? K.CATEGORIES[f.category].name : f.category;
        rows.push([
          r.date || '', r.title || r.fileName || '', cat, f.name, f.value, f.unit,
          isFinite(f.range.low) ? f.range.low : '', isFinite(f.range.high) ? f.range.high : '',
          f.flag || '', f.status
        ].map(csvCell).join(','));
      });
    });
    return rows.join('\n');
  }

  function exportJson(state) {
    return JSON.stringify(state, null, 2);
  }

  function importJson(text) {
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.reports)) throw new Error('Backup file must contain a "reports" array');
    const base = defaultState();
    const state = {
      version: 1,
      reports: parsed.reports.filter(function (r) { return r && Array.isArray(r.biomarkers); }),
      doneActions: parsed.doneActions && typeof parsed.doneActions === 'object' ? parsed.doneActions : {},
      settings: {
        sex: parsed.settings && parsed.settings.sex || '',
        ai: Object.assign({}, base.settings.ai, parsed.settings && parsed.settings.ai || {})
      }
    };
    save(state);
    return state;
  }

  const API = {
    KEY: KEY,
    defaultState: defaultState,
    load: load,
    save: save,
    addReports: addReports,
    makeDemoReports: makeDemoReports,
    loadDemo: loadDemo,
    exportCsv: exportCsv,
    exportJson: exportJson,
    importJson: importJson
  };

  root.MRT = root.MRT || {};
  root.MRT.store = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

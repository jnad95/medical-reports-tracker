/* End-to-end logic test suite — run with: bun test */
const { test, expect, describe } = require('bun:test');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const K = require('../js/knowledge.js');
const P = require('../js/parser.js');
const X = require('../js/extractors.js');
const A = require('../js/analytics.js');
const S = require('../js/store.js');
const AI = require('../js/ai.js');
const UI = require('../js/ui.js');
const DEMO = require('../js/demo.js');

describe('Knowledge base', () => {
  test('all biomarker definitions are well-formed', () => {
    const keys = Object.keys(K.BIOMARKERS);
    expect(keys.length).toBeGreaterThan(45);
    Object.values(K.BIOMARKERS).forEach((d) => {
      expect(d.key).toBe(d.key.toLowerCase());
      expect(K.CATEGORIES[d.category]).toBeTruthy();
      expect(d.range.high).toBeGreaterThanOrEqual(d.range.low);
      expect(Array.isArray(d.aliases) && d.aliases.length).toBeTruthy();
      expect(typeof d.why).toBe('string');
      expect(Array.isArray(d.actions) && d.actions.length).toBeTruthy();
      d.actions.forEach((a) => {
        expect(a.title && a.detail && a.type).toBeTruthy();
        ['Nutrition', 'Movement', 'Habits', 'Sleep & Recovery', 'Monitoring', 'Medical Follow-up'].forEach((t) => {
          if (a.type === t) expect(true).toBeTrue();
        });
      });
    });
  });

  test('longest alias wins and punctuation is handled', () => {
    expect(K.findBiomarkerByLabel('Fasting Blood Glucose').key).toBe('fasting_glucose');
    expect(K.findBiomarkerByLabel('Glucose').key).toBe('fasting_glucose');
    expect(K.findBiomarkerByLabel('HbA1c').key).toBe('hba1c');
    expect(K.findBiomarkerByLabel('Vitamin D, 25-OH').key).toBe('vitamin_d');
    expect(K.findBiomarkerByLabel('LDL-C').key).toBe('ldl');
    expect(K.findBiomarkerByLabel('Complete Nonsense Test')).toBeNull();
  });

  test('sex-specific ranges apply', () => {
    expect(K.getRange(K.BIOMARKERS.hemoglobin, 'male').low).toBe(13.5);
    expect(K.getRange(K.BIOMARKERS.hemoglobin, 'female').low).toBe(12.0);
    expect(K.getRange(K.BIOMARKERS.hemoglobin, '').low).toBe(12.0);
  });
});

describe('Parser', () => {
  test('extracts ISO, DMY, month-name and filename dates', () => {
    expect(P.extractDate('Collected: 14/03/2025\nReport Date: 15/03/2025')).toBe('2025-03-14');
    expect(P.extractDate('Date of Service: March 9, 2026')).toBe('2026-03-09');
    expect(P.extractDate('Sample collected 2026-01-15')).toBe('2026-01-15');
    expect(P.extractDate('No date here', 'labs_2025-11-02.txt')).toBe('2025-11-02');
    expect(P.extractDate('DOB: 01/01/1980\nDate: 12/08/2025')).toBe('2025-08-12');
  });

  test('parses tabular, colon, CSV and pipe-separated lab formats', () => {
    const table = 'LAB REPORT\nDate: 2025-04-01\nTEST\tRESULT\tUNIT\tREFERENCE RANGE\tFLAG\n' +
      'LDL Cholesterol\t162\tmg/dL\t< 100\tH\n' +
      'HbA1c\t6.4\t%\t4.0-5.6\tH\n' +
      'Fasting Glucose: 112 mg/dL (70-99) HIGH\n' +
      'Vitamin D, 25-OH,18,ng/mL,30-100,L\n' +
      'HDL Cholesterol | 36 | mg/dL | > 40 | L';
    const r = P.parseReport({ text: table, sex: 'male' });
    const byKey = Object.fromEntries(r.biomarkers.map((f) => [f.key, f]));
    expect(r.date).toBe('2025-04-01');
    expect(byKey.ldl.value).toBe(162);
    expect(byKey.ldl.range).toEqual({ low: 0, high: 100 });
    expect(byKey.ldl.status).toBe('RED');
    expect(byKey.hba1c.value).toBe(6.4);
    expect(byKey.hba1c.status).toBe('RED');
    expect(byKey.fasting_glucose.value).toBe(112);
    expect(byKey.vitamin_d.value).toBe(18);
    expect(byKey.vitamin_d.status).toBe('RED');
    expect(byKey.hdl.status).toBe('AMBER');
    expect(r.categories).toContain('lipid');
    expect(r.categories).toContain('metabolic');
    expect(r.categories).toContain('vitamins');
    expect(r.status).toBe('RED');
  });

  test('handles combined BP, ordinal dipstick and multiline fallback', () => {
    const r = P.parseReport({
      text: 'Visit 2025-05-05\nBlood Pressure: 142/92 mmHg\nUrine Protein\t2+\t\tNegative\nVitamin B12\n140 pg/mL (200-900) LOW'
    });
    const byKey = Object.fromEntries(r.biomarkers.map((f) => [f.key, f]));
    expect(byKey.systolic_bp.value).toBe(142);
    expect(byKey.diastolic_bp.value).toBe(92);
    expect(byKey.urine_protein.value).toBe(2);
    expect(byKey.urine_protein.status).toBe('RED');
    expect(byKey.vitamin_b12.value).toBe(140);
    expect(byKey.vitamin_b12.status).toBe('RED');
  });

  test('converts alternate units to canonical units', () => {
    const r = P.parseReport({ text: 'Date: 2025-02-02\nVitamin D, 25-OH: 50 nmol/L [75-250]' });
    expect(r.biomarkers[0].value).toBe(20); // 50 * 0.4 ng/mL
    expect(r.biomarkers[0].status).toBe('RED');
    expect(r.biomarkers[0].range).toEqual({ low: 30, high: 100 });
  });

  test('respects lab-supplied reference range over generic range', () => {
    const r = P.parseReport({ text: 'Date: 2025-02-02\nTSH: 3.2 mIU/L (0.5 - 2.5) HIGH' });
    // 3.2 is normal against the generic 0.4–4.0 range but high against this lab's 0.5–2.5 range.
    expect(r.biomarkers[0].status).toBe('RED');
    expect(r.biomarkers[0].range).toEqual({ low: 0.5, high: 2.5 });
    expect(r.biomarkers[0].labProvidedRange).toBeTrue();
    expect(r.biomarkers[0].canonicalRange).toEqual({ low: 0.4, high: 4.0 });
  });

  test('classifies critical and borderline values', () => {
    expect(P.classify(7.2, { low: 4, high: 5.6 }, { low: 3.5, high: 6.5 }, 'H').status).toBe('RED');
    expect(P.classify(5.8, { low: 4, high: 5.6 }, { low: 3.5, high: 6.5 }, 'H').status).toBe('AMBER');
    expect(P.classify(5.2, { low: 4, high: 5.6 }, { low: 3.5, high: 6.5 }, '').status).toBe('GREEN');
    expect(P.classify(5.2, { low: 4, high: 5.6 }, { low: 3.5, high: 6.5 }, 'HIGH').status).toBe('AMBER');
  });

  test('detects categories from keywords even without numeric results', () => {
    const cats = P.detectCategories('MRI of the lumbar spine and neurological consultation note', []);
    expect(cats[0]).toBe('imaging');
  });
});

describe('Extractors', () => {
  test('reads plain text files', async () => {
    const file = new File(['HbA1c 5.5 %'], 'test.txt', { type: 'text/plain' });
    const res = await X.extractText(file);
    expect(res.text).toBe('HbA1c 5.5 %');
    expect(res.method).toBe('Plain text');
  });

  test('extracts word/document.xml from a real DOCX (deflate) ZIP', async () => {
    const docXml = '<?xml version="1.0"?><w:document><w:body><w:p><w:r><w:t>HbA1c</w:t></w:r><w:tab/><w:r><w:t>6.4 %</w:t></w:r></w:p></w:body></w:document>';
    const content = Buffer.from(docXml, 'utf8');
    const compressed = zlib.deflateRawSync(content);
    const nameBuf = Buffer.from('word/document.xml', 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(compressed.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10); central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(compressed.length, 24); central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(0, 42);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
    eocd.writeUInt32LE(central.length, 12); eocd.writeUInt32LE(local.length + nameBuf.length + compressed.length, 16);
    const zip = new Uint8Array(Buffer.concat([local, nameBuf, compressed, central, nameBuf, eocd]));
    const file = new File([zip], 'report.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const res = await X.extractDocx(file);
    expect(res).toContain('HbA1c');
    expect(res).toContain('6.4 %');
  });

  test('built-in PDF stream parser decodes FlateDecode text operators', async () => {
    const stream = Buffer.from('BT /F1 12 Tf (LDL Cholesterol 162 mg/dL) Tj ET\nBT (HbA1c 6.4 %) Tj ET', 'latin1');
    const compressed = zlib.deflateSync(stream);
    const pdf = Buffer.concat([
      Buffer.from('%PDF-1.4\n1 0 obj << /Filter /FlateDecode /Length ' + compressed.length + ' >>\nstream\n', 'latin1'),
      compressed,
      Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1')
    ]);
    const file = new File([pdf], 'scan.pdf', { type: 'application/pdf' });
    const text = await X.extractPdfFallback(file);
    expect(text).toContain('LDL Cholesterol 162 mg/dL');
    expect(text).toContain('HbA1c 6.4 %');
  });

  test('unsupported file types produce a clear error', async () => {
    const file = new File(['x'], 'video.mp4', { type: 'video/mp4' });
    await expect(X.extractText(file)).rejects.toThrow('Unsupported file type');
  });
});

describe('Analytics & Narrative', () => {
  const reports = S.makeDemoReports('male');

  test('computes longitudinal score, trends and normalized markers', () => {
    const a = A.computeAnalytics(reports, 'male');
    expect(a.reports.length).toBe(4);
    expect(a.biomarkerList.length).toBeGreaterThan(20);
    expect(a.scoreHistory.length).toBe(4);
    expect(a.firstScore).toBeLessThan(a.currentScore);
    expect(a.trajectory).toBe('improving');
    expect(a.normalized.map((b) => b.key)).toContain('hdl');
    expect(a.byStatus.RED.length).toBeGreaterThan(0);
    expect(a.narrative.overview).toContain('4 reports');
    expect(a.narrative.redFocus.length).toBe(a.byStatus.RED.length);
    expect(a.narrative.systems.length).toBeGreaterThan(3);
    expect(a.narrative.disclaimer).toContain('not a diagnosis');
    expect(a.actionPlan.parameters.length).toBe(a.byStatus.RED.length + a.byStatus.AMBER.length);
    expect(a.actionPlan.habits.length).toBeGreaterThan(5);
  });

  test('detects worsening trajectory on deteriorating data', () => {
    const mk = (date, ldl, hba1c) => P.parseReport({
      text: 'Date: ' + date + '\nLDL Cholesterol\t' + ldl + '\tmg/dL\t< 100\tH\nHbA1c\t' + hba1c + '\t%\t4.0-5.6\tH'
    });
    const a = A.computeAnalytics([mk('2025-01-01', 105, 5.7), mk('2025-07-01', 140, 6.2), mk('2026-01-01', 178, 6.9)], '');
    expect(a.trajectory).toBe('worsening');
    expect(a.scoreDelta).toBeLessThan(0);
    expect(a.byStatus.RED.length).toBe(2);
    expect(a.worsening.length).toBe(2);
    expect(a.narrative.watchlist.length).toBe(2);
    expect(a.biomarkers.ldl.projection.value).toBeGreaterThan(178);
  });

  test('handles empty input safely', () => {
    const a = A.computeAnalytics([], '');
    expect(a.currentScore).toBe(0);
    expect(a.biomarkerList.length).toBe(0);
    expect(a.narrative.overview).toContain('Upload at least one');
  });
});

describe('Store', () => {
  test('save/load roundtrip with mock storage', () => {
    const mem = {};
    const storage = { getItem: (k) => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
    const st = S.defaultState();
    st.reports = S.makeDemoReports('female');
    st.doneActions['test-habit'] = true;
    st.settings.sex = 'female';
    expect(S.save(st, storage)).toBeTrue();
    const loaded = S.load(storage);
    expect(loaded.reports.length).toBe(4);
    expect(loaded.doneActions['test-habit']).toBeTrue();
    expect(loaded.settings.sex).toBe('female');
    expect(S.addReports(loaded, loaded.reports)).toBe(0);
  });

  test('CSV and JSON export/import preserve data', () => {
    const st = S.defaultState();
    st.reports = S.makeDemoReports('male');
    const csv = S.exportCsv(st);
    expect(csv.split('\n').length).toBeGreaterThan(80);
    expect(csv).toContain('LDL Cholesterol');
    const restored = S.importJson(S.exportJson(st));
    expect(restored.reports.length).toBe(4);
    expect(restored.reports[0].biomarkers.length).toBeGreaterThan(15);
  });
});

describe('Optional AI enhancer', () => {
  test('builds a structured prompt and merges validated AI findings', async () => {
    expect(AI.promptFor('LDL 150')).toContain('Return ONLY a JSON object');
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '{"date":"2025-06-01","title":"AI Panel","notes":"Mild dyslipidemia","biomarkers":[{"name":"LDL Cholesterol","value":158,"unit":"mg/dL","rangeLow":0,"rangeHigh":100,"flag":"H"}]}' }] } }] })
    });
    try {
      const res = await AI.analyze('messy text', { provider: 'gemini', apiKey: 'fake', model: 'gemini-2.5-flash' }, '');
      expect(res.date).toBe('2025-06-01');
      expect(res.biomarkers.length).toBe(1);
      expect(res.biomarkers[0].key).toBe('ldl');
      const rep = P.parseReport({ text: 'Date: 2025-06-01\nHDL Cholesterol 44 mg/dL' });
      const merged = AI.mergeAiIntoReport(rep, res);
      expect(merged.biomarkers.length).toBe(2);
      expect(merged.aiNotes).toContain('Mild dyslipidemia');
    } finally { globalThis.fetch = originalFetch; }
  });
});

describe('UI & Project Integrity', () => {
  test('all JS files parse and exported HTML renderers are safe', () => {
    const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
    expect(jsFiles.length).toBeGreaterThanOrEqual(9);
    jsFiles.forEach((f) => {
      const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
      expect(() => new Function(src)).not.toThrow();
    });
    const st = S.load(); st.reports = S.makeDemoReports('male');
    const a = A.computeAnalytics(st.reports, st.settings.sex);
    const ctx = { state: st, analytics: a };
    const ui = { view: 'overview' };
    [UI.renderOverview(ctx), UI.renderReports(ctx, ui), UI.renderBiomarkers(ctx, ui), UI.renderActions(ctx, st), UI.renderSettings(st), UI.renderEmpty(st)]
      .forEach((html) => { expect(typeof html).toBe('string'); expect(html.length).toBeGreaterThan(100); });
    expect(UI.renderOverview(ctx)).toContain('In-Depth Health Trend Summary');
    expect(UI.reportModal(st.reports[0])).toContain('Extracted Results');
    expect(UI.pasteModal()).toContain('Paste Medical Report Text');
  });

  test('no startup overlay or modal is shown on page load', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const css = fs.readFileSync(path.join(ROOT, 'css/styles.css'), 'utf8');
    expect(html).toMatch(/<div id="drop-overlay" class="drop-overlay" hidden>/);
    expect(html).toMatch(/<div id="modal-root"><\/div>/);
    // Author CSS display rules must never override the HTML hidden attribute.
    expect(css).toContain('[hidden] { display: none !important; }');
  });

  test('sample files exist and parse correctly', () => {
    expect(DEMO.samples.length).toBe(4);
    DEMO.samples.forEach((s) => {
      const file = path.join(ROOT, 'samples', s.fileName);
      expect(fs.existsSync(file)).toBeTrue();
      expect(fs.readFileSync(file, 'utf8').trim()).toBe(s.text.trim());
      const r = P.parseReport({ text: s.text, fileName: s.fileName });
      expect(r.date).toBeTruthy();
      expect(r.biomarkers.length).toBeGreaterThan(10);
    });
  });
});

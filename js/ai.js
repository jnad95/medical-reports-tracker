/* MRT Optional AI Enhancer — uses a user-provided Gemini or OpenAI-compatible key.
 * The deterministic parser always runs first; AI only supplements missing/ambiguous labs.
 * Keys stay in the browser's localStorage and are sent only to the configured endpoint.
 */
(function (root) {
  'use strict';

  const K = root.MRT && root.MRT.knowledge ? root.MRT.knowledge : (typeof require === 'function' ? require('./knowledge.js') : null);
  const P = root.MRT && root.MRT.parser ? root.MRT.parser : (typeof require === 'function' ? require('./parser.js') : null);

  function promptFor(text) {
    return 'You are a medical report structured-data extractor. Extract every lab/test result from the report below.\n' +
      'Return ONLY a JSON object with keys: "date" (YYYY-MM-DD or null), "title" (short string), ' +
      '"notes" (brief clinical summary string), "biomarkers" (array of objects with ' +
      '"name", "value" (number), "unit" (string), "rangeLow" (number or null), "rangeHigh" (number or null), "flag" (string)).\n' +
      'Use canonical names where possible (e.g. "LDL Cholesterol", "HbA1c", "Vitamin D 25-OH"). ' +
      'If no numeric lab results exist, return an empty biomarkers array. Do not invent values.\n\nREPORT:\n' + text.slice(0, 18000);
  }

  function extractJson(raw) {
    const cleaned = (raw || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('AI response did not contain a JSON object');
    return JSON.parse(cleaned.slice(start, end + 1));
  }

  async function callGemini(apiKey, model, prompt, timeoutMs) {
    const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model || 'gemini-2.5-flash') +
      ':generateContent?key=' + encodeURIComponent(apiKey);
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 45000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0 } }),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error('Gemini API error ' + res.status + ': ' + (await res.text()).slice(0, 300));
      const data = await res.json();
      const parts = data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      const text = parts ? parts.map(function (p) { return p.text || ''; }).join('') : '';
      return extractJson(text);
    } finally { clearTimeout(timer); }
  }

  async function callOpenAI(settings, prompt, timeoutMs) {
    const base = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const url = /\/chat\/completions$/.test(base) ? base : base + '/chat/completions';
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs || 45000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + settings.apiKey },
        body: JSON.stringify({
          model: settings.model || 'gpt-4o-mini',
          temperature: 0,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error('AI API error ' + res.status + ': ' + (await res.text()).slice(0, 300));
      const data = await res.json();
      const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      return extractJson(text);
    } finally { clearTimeout(timer); }
  }

  async function analyze(text, settings, sex) {
    const cfg = settings || {};
    if (!cfg.apiKey || !cfg.provider || cfg.provider === 'none') throw new Error('AI enhancement is not configured');
    const json = cfg.provider === 'gemini'
      ? await callGemini(cfg.apiKey, cfg.model, promptFor(text))
      : await callOpenAI(cfg, promptFor(text));

    const findings = [];
    const seen = {};
    (json.biomarkers || []).forEach(function (item) {
      const def = K.findBiomarkerByLabel(item.name) || K.getBiomarker(String(item.name || '').toLowerCase().replace(/\s+/g, '_'));
      if (!def) return;
      const value = Number(item.value);
      if (!isFinite(value)) return;
      const range = (item.rangeLow != null && item.rangeHigh != null)
        ? { low: Number(item.rangeLow), high: Number(item.rangeHigh) }
        : K.getRange(def, sex);
      const cls = P.classify(value, range, def.critical, item.flag || '', def.direction);
      const f = P.makeFinding(def.key, value, item.unit || '', '', item.flag || '', sex, false, range, '');
      if (f && !seen[f.key]) { seen[f.key] = true; findings.push(f); }
    });
    return {
      date: P.parseDateToken(json.date) || null,
      title: json.title || '',
      notes: json.notes || '',
      biomarkers: findings
    };
  }

  function mergeAiIntoReport(report, aiResult) {
    if (!aiResult) return report;
    if (aiResult.date && !report.date) report.date = aiResult.date;
    if (aiResult.title && (!report.title || /untitled|lab report/i.test(report.title))) report.title = aiResult.title;
    if (aiResult.notes) report.aiNotes = String(aiResult.notes).slice(0, 1500);
    const existing = {};
    report.biomarkers.forEach(function (f) { existing[f.key] = f; });
    (aiResult.biomarkers || []).forEach(function (f) { if (!existing[f.key]) { existing[f.key] = f; report.biomarkers.push(f); } });
    report.biomarkers.sort(function (a, b) { return b.severity - a.severity || a.name.localeCompare(b.name); });
    report.categories = P.detectCategories(report.text || '', report.biomarkers);
    report.primaryCategory = report.categories[0] || 'other';
    report.status = report.biomarkers.some(function (f) { return f.status === 'RED'; }) ? 'RED'
      : report.biomarkers.some(function (f) { return f.status === 'AMBER'; }) ? 'AMBER' : 'GREEN';
    return report;
  }

  async function testConnection(settings) {
    const cfg = settings || {};
    if (!cfg.apiKey) throw new Error('Enter an API key first');
    const json = cfg.provider === 'gemini'
      ? await callGemini(cfg.apiKey, cfg.model, 'Reply with exactly {"ok":true}', 15000)
      : await callOpenAI(cfg, 'Reply with exactly {"ok":true}', 15000);
    return json && json.ok === true;
  }

  const API = { analyze: analyze, mergeAiIntoReport: mergeAiIntoReport, testConnection: testConnection, promptFor: promptFor };
  root.MRT = root.MRT || {};
  root.MRT.ai = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

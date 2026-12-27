/* MRT App — bootstrapping, interactions, ingestion pipeline. */
(function (root) {
  'use strict';

  const M = root.MRT;
  const K = M.knowledge, P = M.parser, X = M.extractors, A = M.analytics, S = M.store, AI = M.ai, UI = M.ui;
  const $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };

  let state = S.load();
  let ui = {
    view: 'overview',
    reportSearch: '', reportCategory: 'all', reportStatus: 'all', reportSort: 'date-desc',
    markerSearch: '', markerCategory: 'all', markerStatus: 'all', selectedMarker: null
  };
  let analytics = null;
  let dragDepth = 0;
  let busy = false;

  // File input is created on demand, only after an explicit upload click.
  // This guarantees no file dialog or upload prompt can ever appear on page load.
  function openFilePicker() {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.multiple = true;
    inp.accept = '.pdf,.png,.jpg,.jpeg,.webp,.bmp,.txt,.csv,.tsv,.md,.json,.docx,.html,.htm,' +
      'text/plain,text/csv,application/pdf,application/json,image/*';
    inp.addEventListener('change', function () {
      handleFiles(Array.from(inp.files || []));
      inp.value = '';
    });
    inp.click();
  }

  const TITLES = {
    overview: ['Health Overview', 'A clear picture of where you are and where you’re heading'],
    reports: ['Reports', 'Upload, categorize, sort and inspect your medical documents'],
    biomarkers: ['Biomarkers & Trajectory', 'Follow every lab value over time with reference bands'],
    actions: ['Lifestyle Action Plan', 'Evidence-based steps to bring RED parameters back into range'],
    settings: ['Settings & Data', 'Profile, optional AI enhancement, and your local data']
  };

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = UI.icon(kind === 'error' ? 'alert' : 'check', 16) + '<span>' + UI.esc(msg) + '</span>';
    $('#toast-root').appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; setTimeout(function () { el.remove(); }, 260); }, kind === 'error' ? 6500 : 3800);
  }

  function setBusy(flag, label) {
    busy = flag;
    const btn = $('#btn-upload');
    if (btn) {
      btn.disabled = flag;
      btn.innerHTML = UI.icon('upload') + ' <span class="hide-sm">' + (flag ? UI.esc(label || 'Working…') : 'Upload') + '</span>';
    }
  }

  function openModal(html) {
    $('#modal-root').innerHTML = html;
    $('#modal-root').querySelector('[data-action="close-modal"]');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.style.overflow = '';
  }

  function render() {
    analytics = A.computeAnalytics(state.reports, state.settings.sex);
    const t = TITLES[ui.view] || TITLES.overview;
    $('#page-title').textContent = t[0];
    $('#page-subtitle').textContent = t[1];
    $('#nav-report-count').textContent = state.reports.length;
    $('#nav-red-count').textContent = analytics.byStatus.RED.length;
    document.querySelectorAll('.nav-item').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === ui.view);
    });
    const ctx = { state: state, analytics: analytics };
    const viewEl = $('#view');
    if (ui.view === 'overview') viewEl.innerHTML = UI.renderOverview(ctx);
    else if (ui.view === 'reports') viewEl.innerHTML = UI.renderReports(ctx, ui);
    else if (ui.view === 'biomarkers') viewEl.innerHTML = UI.renderBiomarkers(ctx, ui);
    else if (ui.view === 'actions') viewEl.innerHTML = UI.renderActions(ctx, state);
    else viewEl.innerHTML = UI.renderSettings(state);
    $('#sidebar').classList.remove('open');
  }

  function navigate(view) {
    ui.view = view;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function ingestReport(text, meta) {
    let report = P.parseReport({
      text: text,
      fileName: meta.fileName || '',
      titleHint: meta.titleHint || '',
      dateHint: meta.dateHint || '',
      sex: state.settings.sex,
      source: meta.source || 'document'
    });
    const aiCfg = state.settings.ai || {};
    if (aiCfg.apiKey && aiCfg.provider && aiCfg.provider !== 'none') {
      try {
        const res = await AI.analyze(text, aiCfg, state.settings.sex);
        report = AI.mergeAiIntoReport(report, res);
      } catch (e) {
        toast('AI enhancement skipped (' + e.message + '). Offline extraction kept.', 'error');
      }
    }
    const added = S.addReports(state, [report]);
    if (added) {
      S.save(state);
      render();
      const red = report.biomarkers.filter(function (f) { return f.status === 'RED'; }).length;
      toast('Analyzed "' + report.title + '": ' + report.biomarkers.length + ' results, ' + red + ' RED' + (report.date ? ' · ' + report.date : ''), red ? 'error' : 'success');
    } else {
      toast('Duplicate report skipped: "' + report.title + '"');
    }
    return report;
  }

  async function handleFiles(files) {
    if (!files || !files.length || busy) return;
    setBusy(true, 'Analyzing…');
    let ok = 0, fail = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      try {
        const label = 'Reading ' + f.name + ' (' + (i + 1) + '/' + files.length + ')…';
        setBusy(true, label.slice(0, 26));
        const extracted = await X.extractText(f, function (msg) { setBusy(true, msg.slice(0, 26)); });
        if (!extracted.text || extracted.text.replace(/\s/g, '').length < 5) {
          throw new Error(extracted.warning || 'No readable text found. Try a text-based PDF or paste the values.');
        }
        await ingestReport(extracted.text, { fileName: f.name, source: extracted.method });
        ok++;
      } catch (e) {
        fail++;
        toast(f.name + ': ' + e.message, 'error');
      }
    }
    setBusy(false);
    if (ok && fail) toast('Finished: ' + ok + ' analyzed, ' + fail + ' could not be read.', 'error');
  }

  function download(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function saveSettingsFromForm() {
    const sex = $('#setting-sex') ? $('#setting-sex').value : state.settings.sex;
    const provider = $('#ai-provider') ? $('#ai-provider').value : state.settings.ai.provider;
    const model = $('#ai-model') ? $('#ai-model').value.trim() : state.settings.ai.model;
    const apiKey = $('#ai-key') ? $('#ai-key').value.trim() : state.settings.ai.apiKey;
    const baseUrl = $('#ai-base') ? $('#ai-base').value.trim() : state.settings.ai.baseUrl;
    state.settings = { sex: sex, ai: { provider: provider, model: model, apiKey: apiKey, baseUrl: baseUrl } };
    S.save(state);
    // Reclassify existing findings with updated sex-specific ranges (preserves AI-added findings).
    state.reports = state.reports.map(function (r) { return P.reclassifyReport(r, sex); });
    S.save(state);
    render();
    toast('Settings saved and reference ranges updated.', 'success');
  }

  function handleAction(el, ev) {
    const action = el.getAttribute('data-action');
    if (!action) return false;
    if (action === 'close-modal') {
      if (ev.target === el || el.tagName === 'BUTTON') closeModal();
      return true;
    }
    switch (action) {
      case 'upload': openFilePicker(); return true;
      case 'paste': openModal(UI.pasteModal()); return true;
      case 'export': openModal(UI.exportModal()); return true;
      case 'print': closeModal(); window.print(); return true;
      case 'demo': {
        const n = S.loadDemo(state);
        render();
        toast('Loaded ' + n + ' demo reports spanning 18 months.', 'success');
        return true;
      }
      case 'nav': navigate(el.getAttribute('data-view')); return true;
      case 'view-report': {
        const r = state.reports.find(function (x) { return x.id === el.getAttribute('data-id'); });
        if (r) openModal(UI.reportModal(r));
        return true;
      }
      case 'save-report-date': {
        const r = state.reports.find(function (x) { return x.id === el.getAttribute('data-id'); });
        const d = $('#edit-date') ? $('#edit-date').value : '';
        if (r) { r.date = d || null; S.save(state); render(); toast('Report date updated.', 'success'); }
        closeModal();
        return true;
      }
      case 'delete-report': {
        const id = el.getAttribute('data-id');
        if (!confirm('Delete this report from your device?')) return true;
        state.reports = state.reports.filter(function (r) { return r.id !== id; });
        S.save(state);
        closeModal(); render();
        toast('Report deleted.');
        return true;
      }
      case 'filter-status': ui.reportStatus = el.getAttribute('data-status'); render(); return true;
      case 'filter-marker-status': ui.markerStatus = el.getAttribute('data-status'); render(); return true;
      case 'select-marker': ui.selectedMarker = el.getAttribute('data-key'); render(); return true;
      case 'jump-marker': ui.selectedMarker = el.getAttribute('data-key'); navigate('biomarkers'); return true;
      case 'toggle-action': {
        const id = el.getAttribute('data-id');
        state.doneActions[id] = el.checked;
        S.save(state);
        const item = el.closest('.check-item');
        if (item) item.classList.toggle('done', el.checked);
        const pct = analytics.actionPlan.habits.length ? Math.round(analytics.actionPlan.habits.filter(function (h) { return state.doneActions[h.id]; }).length / analytics.actionPlan.habits.length * 100) : 0;
        const p = $('#view .progress > span');
        if (p) p.style.width = pct + '%';
        return true;
      }
      case 'save-settings': saveSettingsFromForm(); return true;
      case 'test-ai': {
        const cfg = {
          provider: $('#ai-provider').value, apiKey: $('#ai-key').value.trim(),
          model: $('#ai-model').value.trim(), baseUrl: $('#ai-base').value.trim()
        };
        setBusy(true, 'Testing…');
        AI.testConnection(cfg).then(function () { toast('AI connection successful.', 'success'); })
          .catch(function (e) { toast('Connection failed: ' + e.message, 'error'); })
          .finally(function () { setBusy(false); });
        return true;
      }
      case 'export-json': closeModal(); download('vitalis-health-backup.json', S.exportJson(state), 'application/json'); return true;
      case 'export-csv': closeModal(); download('vitalis-biomarkers.csv', S.exportCsv(state), 'text/csv'); return true;
      case 'import': {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = function () {
          const f = inp.files[0];
          if (!f) return;
          f.text().then(function (t) {
            state = S.importJson(t);
            render();
            toast('Imported ' + state.reports.length + ' reports.', 'success');
          }).catch(function (e) { toast('Import failed: ' + e.message, 'error'); });
        };
        inp.click();
        return true;
      }
      case 'clear': {
        if (!confirm('Clear all reports, habits and settings from this device? This cannot be undone.')) return true;
        state = S.defaultState();
        S.save(state);
        ui.selectedMarker = null;
        render();
        toast('All local data cleared.');
        return true;
      }
      case 'analyze-paste': {
        const text = $('#paste-text').value.trim();
        if (!text) { toast('Paste some lab results first.', 'error'); return true; }
        const meta = { titleHint: $('#paste-title').value.trim(), dateHint: $('#paste-date').value, source: 'pasted text' };
        closeModal();
        setBusy(true, 'Analyzing…');
        ingestReport(text, meta).finally(function () { setBusy(false); });
        return true;
      }
      default: return false;
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      const el = ev.target.closest('[data-action], .nav-item');
      if (!el) return;
      if (el.classList.contains('nav-item')) { navigate(el.getAttribute('data-view')); return; }
      if (handleAction(el, ev)) { ev.preventDefault(); return; }
      // Dropzone click opens file picker (unless a nested button handled it).
      if (el.id === 'dropzone') openFilePicker();
    });

    document.addEventListener('change', function (ev) {
      const el = ev.target;
      if (el.getAttribute('data-action') === 'toggle-action') handleAction(el, ev);
    });

    document.addEventListener('input', function (ev) {
      const el = ev.target;
      if (el.id === 'report-search') { ui.reportSearch = el.value; renderAndFocus('report-search'); }
      else if (el.id === 'marker-search') { ui.markerSearch = el.value; renderAndFocus('marker-search'); }
    });

    document.addEventListener('change', function (ev) {
      const el = ev.target;
      if (el.id === 'report-category') { ui.reportCategory = el.value; render(); }
      else if (el.id === 'report-sort') { ui.reportSort = el.value; render(); }
      else if (el.id === 'marker-category') { ui.markerCategory = el.value; render(); }
      else if (el.id === 'setting-sex') { saveSettingsFromForm(); }
    });

    $('#mobile-menu').addEventListener('click', function () { $('#sidebar').classList.toggle('open'); });
    $('#btn-upload').addEventListener('click', openFilePicker);
    $('#sidebar-upload').addEventListener('click', openFilePicker);
    $('#btn-export').addEventListener('click', function () { openModal(UI.exportModal()); });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeModal();
    });

    // Global drag & drop (no overlay — only a subtle highlight on the in-page dropzone).
    window.addEventListener('dragenter', function (ev) {
      if (!ev.dataTransfer || Array.from(ev.dataTransfer.types || []).indexOf('Files') === -1) return;
      ev.preventDefault(); dragDepth++;
      document.body.classList.add('dragging-files');
    });
    window.addEventListener('dragover', function (ev) {
      if (dragDepth > 0) ev.preventDefault();
    });
    window.addEventListener('dragleave', function (ev) {
      ev.preventDefault(); dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) document.body.classList.remove('dragging-files');
    });
    window.addEventListener('drop', function (ev) {
      ev.preventDefault(); dragDepth = 0;
      document.body.classList.remove('dragging-files');
      if (ev.dataTransfer && ev.dataTransfer.files) handleFiles(Array.from(ev.dataTransfer.files));
    });

    // Dropzone drag styling
    document.addEventListener('dragover', function (ev) {
      const dz = ev.target.closest('#dropzone');
      if (dz) { ev.preventDefault(); dz.classList.add('drag'); }
    });
    document.addEventListener('dragleave', function (ev) {
      const dz = ev.target.closest('#dropzone');
      if (dz) dz.classList.remove('drag');
    });
  }

  function renderAndFocus(inputId) {
    const el = document.getElementById(inputId);
    const pos = el ? el.selectionStart : 0;
    render();
    const next = document.getElementById(inputId);
    if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch (e) {} }
  }

  function init() {
    UI.populateIcons(document);
    bindEvents();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  root.MRT.app = { getState: function () { return state; }, getAnalytics: function () { return analytics; }, render: render, ingestReport: ingestReport };
})(typeof globalThis !== 'undefined' ? globalThis : this);

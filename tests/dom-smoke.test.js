/* Lightweight DOM harness to smoke-test app.js wiring end-to-end without a browser. */
const { test, expect, describe } = require('bun:test');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function makeEl(id, attrs) {
  return {
    id: id || '',
    tagName: (attrs && attrs.tag) || 'DIV',
    attrs: attrs || {},
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    hidden: false,
    style: {},
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      toggle(c, f) { if (f == null) f = !this._s.has(c); f ? this._s.add(c) : this._s.delete(c); },
      contains(c) { return this._s.has(c); }
    },
    getAttribute(k) { return (this.attrs && this.attrs[k]) != null ? this.attrs[k] : null; },
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    appendChild() {}, remove() {}, click() {}, focus() {}, setSelectionRange() {}
  };
}

describe('App wiring smoke test', () => {
  test('initializes, ingests a report, navigates all views and runs actions', async () => {
    const ids = ['view', 'sidebar', 'nav-report-count', 'nav-red-count', 'page-title', 'page-subtitle',
      'modal-root', 'toast-root', 'drop-overlay', 'file-input', 'mobile-menu', 'btn-upload', 'sidebar-upload', 'btn-export'];
    const elements = {};
    ids.forEach((id) => { elements[id] = makeEl(id); });
    // Matches the `hidden` attribute on #drop-overlay in index.html.
    elements['drop-overlay'].hidden = true;
    const navItems = ['overview', 'reports', 'biomarkers', 'actions', 'settings'].map((v) => makeEl('', { 'data-view': v }));
    navItems.forEach((n) => n.classList.add('nav-item'));
    const docListeners = {};
    const addDocListener = (type, fn) => { (docListeners[type] = docListeners[type] || []).push(fn); };
    const emitDoc = (type, ev) => (docListeners[type] || []).forEach((fn) => fn(ev));
    const globalThisAny = globalThis;
    globalThisAny.document = {
      readyState: 'complete',
      body: { style: {} },
      getElementById: (id) => elements[id] || null,
      querySelector: (sel) => sel[0] === '#' ? (elements[sel.slice(1)] || null) : null,
      querySelectorAll: (sel) => sel === '.nav-item' ? navItems : [],
      addEventListener: addDocListener,
      createElement: (tag) => makeEl('', { tag: tag }),
      addEventListenerToDoc: () => {}
    };
    globalThisAny.window = { addEventListener() {}, scrollTo() {} };
    globalThisAny.confirm = () => true;

    require('../js/app.js');
    const app = globalThisAny.MRT.app;

    // Initial empty state renders with no startup overlay/modal.
    expect(app.getState().reports.length).toBe(0);
    expect(elements.view.innerHTML).toContain('Start tracking your health trajectory');
    expect(elements['drop-overlay'].hidden).toBeTrue();
    expect(elements['modal-root'].innerHTML).toBe('');

    // Ingest a report via pipeline.
    const demo = require('../js/demo.js').samples[0];
    await app.ingestReport(demo.text, { fileName: demo.fileName, titleHint: demo.title, source: 'test' });
    expect(app.getState().reports.length).toBe(1);
    expect(app.getAnalytics().byStatus.RED.length).toBeGreaterThan(0);
    expect(elements['nav-report-count'].textContent).toBe(1);
    expect(elements.view.innerHTML).toContain('In-Depth Health Trend Summary');

    // Simulate action clicks: load demo data and navigate each view.
    const fire = (attrs, target) => {
      const el = makeEl('', attrs);
      el.closest = (sel) => (sel && sel.indexOf('data-action') !== -1 ? el : (target || null));
      emitDoc('click', { target: el, preventDefault() {} });
    };
    fire({ 'data-action': 'demo' });
    expect(app.getState().reports.length).toBe(4);
    expect(elements.view.innerHTML).toContain('Health Score Trajectory');

    fire({ 'data-action': 'nav', 'data-view': 'reports' });
    expect(elements.view.innerHTML).toContain('Report Library');
    fire({ 'data-action': 'filter-status', 'data-status': 'RED' });
    expect(elements.view.innerHTML).toContain('All statuses');

    fire({ 'data-action': 'nav', 'data-view': 'biomarkers' });
    expect(elements.view.innerHTML).toContain('All Tracked Biomarkers');
    expect(elements.view.innerHTML).toContain('reference range');

    fire({ 'data-action': 'nav', 'data-view': 'actions' });
    expect(elements.view.innerHTML).toContain('De-duplicated Habit Checklist');
    const plan = app.getAnalytics().actionPlan.habits[0];
    const box = makeEl('', { 'data-action': 'toggle-action', 'data-id': plan.id });
    box.checked = true;
    box.closest = () => makeEl('');
    emitDoc('change', { target: box });
    expect(app.getState().doneActions[plan.id]).toBeTrue();

    fire({ 'data-action': 'nav', 'data-view': 'settings' });
    expect(elements.view.innerHTML).toContain('Optional AI Report Understanding');

    fire({ 'data-action': 'paste' });
    expect(elements['modal-root'].innerHTML).toContain('Paste Medical Report Text');
    fire({ 'data-action': 'close-modal' });
    expect(elements['modal-root'].innerHTML).toBe('');

    expect(() => new Function(fs.readFileSync(path.join(ROOT, 'js', 'app.js'), 'utf8'))).not.toThrow();
  });
});

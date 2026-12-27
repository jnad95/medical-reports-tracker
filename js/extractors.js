/* MRT Extractors — read text from TXT/CSV/JSON/MD, PDF, DOCX and images (OCR).
 * PDF/DOCX have built-in pure-browser fallbacks so the app still works without CDNs.
 * OCR uses Tesseract.js when available (loaded from CDN in index.html).
 */
(function (root) {
  'use strict';

  async function inflate(bytes, raw) {
    if (typeof DecompressionStream === 'undefined') throw new Error('DecompressionStream unavailable in this browser');
    const ds = new DecompressionStream(raw ? 'deflate-raw' : 'deflate');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function decodeBytes(bytes) {
    try { return new TextDecoder('utf-8', { fatal: false }).decode(bytes); }
    catch (e) { return new TextDecoder('latin1').decode(bytes); }
  }

  async function readPlain(file) {
    return await file.text();
  }

  // ---------- DOCX (ZIP) ----------
  async function extractDocx(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    // Find End of Central Directory
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Invalid DOCX (ZIP central directory not found)');
    const count = dv.getUint16(eocd + 10, true);
    let ptr = dv.getUint32(eocd + 16, true);
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(ptr, true) !== 0x02014b50) break;
      const method = dv.getUint16(ptr + 10, true);
      const compSize = dv.getUint32(ptr + 20, true);
      const nameLen = dv.getUint16(ptr + 28, true);
      const extraLen = dv.getUint16(ptr + 30, true);
      const commentLen = dv.getUint16(ptr + 32, true);
      const localOffset = dv.getUint32(ptr + 42, true);
      const name = await decodeBytes(buf.subarray(ptr + 46, ptr + 46 + nameLen));
      if (name === 'word/document.xml') {
        if (dv.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Invalid DOCX local header');
        const lNameLen = dv.getUint16(localOffset + 26, true);
        const lExtraLen = dv.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + lNameLen + lExtraLen;
        const data = buf.subarray(dataStart, dataStart + compSize);
        const xml = await decodeBytes(method === 8 ? await inflate(data, true) : data);
        return xmlToText(xml);
      }
      ptr += 46 + nameLen + extraLen + commentLen;
    }
    throw new Error('DOCX is missing word/document.xml');
  }

  function xmlToText(xml) {
    return xml
      .replace(/<w:tab\b[^>]*\/?>/g, '\t')
      .replace(/<\/w:tc>/g, '\t')
      .replace(/<\/w:tr>|<\/w:p>/g, '\n')
      .replace(/<w:br\b[^>]*\/?>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // ---------- PDF pure-JS fallback ----------
  function pdfUnescape(s) {
    return s.replace(/\\([nrtbf()\\])/g, function (_, ch) {
      return ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[ch] || ch;
    }).replace(/\\([0-7]{1,3})/g, function (_, oct) { return String.fromCharCode(parseInt(oct, 8)); });
  }

  function pdfHexToText(hex) {
    const clean = hex.replace(/[^0-9a-fA-F]/g, '');
    let out = '';
    for (let i = 0; i + 1 < clean.length; i += 2) out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
    // UTF-16BE BOM
    if (out.charCodeAt(0) === 0xfe && out.charCodeAt(1) === 0xff) {
      let u = '';
      for (let i = 2; i + 1 < out.length; i += 2) u += String.fromCharCode((out.charCodeAt(i) << 8) | out.charCodeAt(i + 1));
      return u;
    }
    return out;
  }

  function extractPdfTextOperators(content) {
    const lines = [];
    const re = /\((?:\\.|[^\\)])*\)|<[0-9a-fA-F\s]+>\s*Tj|\[(?:[^\[\]]|\\.)*\]\s*TJ|BT|ET|T\*|Td|TD|Tm/g;
    let m;
    let cur = '';
    while ((m = re.exec(content)) !== null) {
      const tok = m[0];
      if (tok === 'BT') { cur = ''; continue; }
      if (tok === 'ET' || tok === 'T*' || /^(Td|TD|Tm)$/.test(tok)) {
        if (cur.trim()) lines.push(cur.trim());
        cur = '';
        continue;
      }
      if (/\]\s*TJ$/.test(tok)) {
        const arr = tok.slice(0, tok.lastIndexOf(']') + 1);
        const strRe = /\((?:\\.|[^\\)])*\)|<[0-9a-fA-F\s]+>/g;
        let sm;
        while ((sm = strRe.exec(arr)) !== null) {
          const s = sm[0];
          cur += s[0] === '(' ? pdfUnescape(s.slice(1, -1)) : pdfHexToText(s.slice(1, -1));
        }
      } else if (/Tj$/.test(tok)) {
        const s = tok.replace(/\s*Tj$/, '');
        cur += s[0] === '(' ? pdfUnescape(s.slice(1, -1)) : pdfHexToText(s.slice(1, -1));
      } else if (tok[0] === '(' || tok[0] === '<') {
        cur += tok[0] === '(' ? pdfUnescape(tok.slice(1, -1)) : pdfHexToText(tok.slice(1, -1));
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    return lines.join('\n');
  }

  async function extractPdfFallback(file) {
    const buf = new Uint8Array(await file.arrayBuffer());
    let text = '';
    // Find all stream ... endstream blocks, inflate FlateDecode ones and look for text operators.
    const latin = new TextDecoder('latin1').decode(buf);
    const streamRe = /stream\r?\n/g;
    let m;
    while ((m = streamRe.exec(latin)) !== null) {
      const start = m.index + m[0].length;
      let end = latin.indexOf('endstream', start);
      if (end < 0) break;
      while (end > start && (latin.charCodeAt(end - 1) === 10 || latin.charCodeAt(end - 1) === 13)) end--;
      const dict = latin.slice(Math.max(0, m.index - 400), m.index);
      const raw = buf.subarray(start, end);
      let content = null;
      if (/FlateDecode/.test(dict) && typeof DecompressionStream !== 'undefined') {
        try { content = await decodeBytes(await inflate(raw, false)); } catch (e) { content = null; }
      }
      if (!content && !/FlateDecode/.test(dict)) content = new TextDecoder('latin1').decode(raw);
      if (!content || content.indexOf('Tj') === -1 && content.indexOf('TJ') === -1) continue;
      const piece = extractPdfTextOperators(content);
      if (piece) text += (text ? '\n' : '') + piece;
    }
    return text.trim();
  }

  async function extractPdfWithPdfJs(file, onProgress) {
    const lib = root.pdfjsLib;
    if (!lib) return null;
    if (lib.GlobalWorkerOptions) {
      lib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
    }
    const buf = await file.arrayBuffer();
    const pdf = await lib.getDocument({ data: buf, useSystemFonts: true }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress('Reading PDF page ' + i + ' of ' + pdf.numPages);
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      let lastY = null;
      let pageText = '';
      tc.items.forEach(function (it) {
        const y = it.transform && it.transform[5];
        const s = it.str || '';
        if (!s) return;
        if (lastY != null && Math.abs(y - lastY) > 3) pageText += '\n';
        else if (pageText && !/\s$/.test(pageText) && !/^\s/.test(s)) pageText += ' ';
        pageText += s;
        lastY = y;
      });
      pages.push(pageText);
    }
    return { text: pages.join('\n\n').trim(), numPages: pdf.numPages, pdf: pdf };
  }

  async function ocrPdfWithPdfJs(pdf, onProgress) {
    const T = root.Tesseract;
    if (!T || !pdf) return null;
    const parts = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      if (onProgress) onProgress('OCR on scanned page ' + i + ' of ' + pdf.numPages + '…');
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: viewport }).promise;
      const res = await T.recognize(canvas, 'eng', { logger: function (msg) {
        if (msg.status === 'recognizing text' && onProgress) onProgress('OCR page ' + i + ': ' + Math.round(msg.progress * 100) + '%');
      } });
      parts.push(res.data.text || '');
    }
    return parts.join('\n\n').trim();
  }

  async function extractPdf(file, onProgress) {
    let pdfJsResult = null;
    try { pdfJsResult = await extractPdfWithPdfJs(file, onProgress); } catch (e) { pdfJsResult = null; }
    if (pdfJsResult && pdfJsResult.text.replace(/\s/g, '').length >= 15) {
      return { text: pdfJsResult.text, method: 'PDF text layer (pdf.js)', pages: pdfJsResult.numPages, warning: '' };
    }
    if (onProgress) onProgress('Using built-in PDF text parser…');
    let fallback = '';
    try { fallback = await extractPdfFallback(file); } catch (e) { fallback = ''; }
    if (fallback.replace(/\s/g, '').length >= 15) {
      return { text: fallback, method: 'PDF text stream (built-in)', pages: null, warning: '' };
    }
    if (pdfJsResult && root.Tesseract) {
      const ocr = await ocrPdfWithPdfJs(pdfJsResult.pdf, onProgress);
      if (ocr) return { text: ocr, method: 'PDF OCR (Tesseract.js)', pages: pdfJsResult.numPages, warning: '' };
    }
    return {
      text: '',
      method: 'unreadable PDF',
      warning: 'No selectable text or OCR engine found in this PDF. Install an OCR-enabled browser connection (internet for Tesseract.js) or paste the report text manually.'
    };
  }

  async function extractImage(file, onProgress) {
    if (!root.Tesseract) {
      return {
        text: '', method: 'OCR unavailable',
        warning: 'Image OCR needs Tesseract.js from the CDN (connect to the internet and reload), or paste the report text manually.'
      };
    }
    if (onProgress) onProgress('Running OCR on image…');
    const res = await root.Tesseract.recognize(file, 'eng', {
      logger: function (msg) {
        if (msg.status === 'recognizing text' && onProgress) onProgress('OCR ' + Math.round(msg.progress * 100) + '%');
      }
    });
    return { text: (res.data && res.data.text || '').trim(), method: 'Image OCR (Tesseract.js)', warning: '' };
  }

  async function extractHtml(file) {
    const html = await readPlain(file);
    if (typeof DOMParser !== 'undefined') {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return (doc.body.innerText || doc.body.textContent || '').trim();
    }
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  async function extractText(file, onProgress) {
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    if (/\.(txt|csv|tsv|md|markdown|json|log|xml|hl7|text)$/.test(name) || type.indexOf('text/') === 0 || type === 'application/json') {
      return { text: await readPlain(file), method: 'Plain text', warning: '' };
    }
    if (name.endsWith('.docx') || type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return { text: await extractDocx(file), method: 'DOCX (built-in)', warning: '' };
    }
    if (name.endsWith('.pdf') || type === 'application/pdf') {
      return await extractPdf(file, onProgress);
    }
    if (type.indexOf('image/') === 0 || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/.test(name)) {
      return await extractImage(file, onProgress);
    }
    if (name.endsWith('.html') || name.endsWith('.htm')) {
      return { text: await extractHtml(file), method: 'HTML', warning: '' };
    }
    throw new Error('Unsupported file type: ' + (file.name || type) + '. Supported: PDF, PNG/JPG/WEBP, DOCX, TXT, CSV, MD, JSON, HTML.');
  }

  const API = {
    extractText: extractText,
    extractPdf: extractPdf,
    extractPdfFallback: extractPdfFallback,
    extractDocx: extractDocx,
    extractImage: extractImage,
    xmlToText: xmlToText,
    extractPdfTextOperators: extractPdfTextOperators
  };

  root.MRT = root.MRT || {};
  root.MRT.extractors = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);

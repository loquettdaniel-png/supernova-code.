/* Supernova Code · editor com cores, números de linha e teclado de símbolos */
(function () {
  const { hl, esc } = window.Langs;
  const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
  const OPEN_BLOCK = /[{[(]$/;

  class Editor {
    constructor(host, opts = {}) {
      this.opts = opts; this.lang = 'txt'; this.wrap = false;
      host.innerHTML = `<div class="ed"><div class="ew"><pre class="gut" aria-hidden="true"></pre><div class="ar"><pre class="hl" aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Editor de código"></textarea></div></div></div>`;
      this.box = host.firstChild; this.ta = this.box.querySelector('textarea'); this.pre = this.box.querySelector('.hl'); this.gut = this.box.querySelector('.gut');
      this.ta.addEventListener('input', () => { this.refresh(); opts.onChange && opts.onChange(this.ta.value); });
      this.ta.addEventListener('beforeinput', e => this.before(e));
      this.ta.addEventListener('keydown', e => this.key(e));
      // ao tocar no código, o navegador empurrava tudo para o lado: guarda e devolve a posição
      let keep = null;
      this.ta.addEventListener('pointerdown', () => { if (document.activeElement !== this.ta) keep = [this.box.scrollLeft, this.box.scrollTop]; });
      this.ta.addEventListener('focus', () => {
        if (keep) { const [l, t] = keep; keep = null; const fix = () => { this.box.scrollLeft = l; this.box.scrollTop = t; }; fix(); requestAnimationFrame(fix); setTimeout(fix, 60); }
        opts.onFocus && opts.onFocus(this);
      });
      this.ta.addEventListener('blur', () => opts.onBlur && opts.onBlur(this));
      this.ta.addEventListener('keyup', () => this.cursor());
      this.ta.addEventListener('click', () => this.cursor());
      this.refresh();
    }
    get value() { return this.ta.value; }
    load(code, lang) { this.lang = lang; this.ta.value = code; this.errLine = 0; this.refresh(); this.box.scrollTop = 0; this.box.scrollLeft = 0; }
    setWrap(w) { this.wrap = w; this.box.classList.toggle('wrap', w); this.ta.setAttribute('wrap', w ? 'soft' : 'off'); this.refresh(); }
    insert(text) {
      const ta = this.ta; ta.focus();
      if (!document.execCommand('insertText', false, text)) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    }
    indentSel(back) {
      const ta = this.ta, v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
      const a = v.lastIndexOf('\n', s - 1) + 1, b = e > s && v[e - 1] === '\n' ? e - 1 : e;
      const blk = v.slice(a, b), lines = blk.split('\n');
      const out = lines.map(l => back ? l.replace(/^( {1,4}|\t)/, '') : '    ' + l).join('\n');
      ta.setSelectionRange(a, b); this.insert(out); ta.setSelectionRange(a, a + out.length);
    }
    key(e) {
      const ta = this.ta;
      if (e.key === 'Tab') { e.preventDefault(); if (ta.selectionStart !== ta.selectionEnd && ta.value.slice(ta.selectionStart, ta.selectionEnd).includes('\n')) this.indentSel(e.shiftKey); else if (e.shiftKey) this.indentSel(true); else this.insert('    '); return; }
      if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); this.toggleComment(); return; }
      this.opts.onKey && this.opts.onKey(e);
    }
    toggleComment() {
      const mark = ({ py: '#', rb: '#', sh: '#', yaml: '#', lua: '--', sql: '--', html: null, css: null, md: null, txt: null })[this.lang] ?? '//';
      if (!mark) return;
      const ta = this.ta, v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
      const a = v.lastIndexOf('\n', s - 1) + 1, nb = v.indexOf('\n', e === s ? e : e - 1), b = nb < 0 ? v.length : nb;
      const lines = v.slice(a, b).split('\n'), on = lines.every(l => !l.trim() || l.trim().startsWith(mark));
      const out = lines.map(l => on ? l.replace(new RegExp('^(\\s*)' + mark.replace(/[/]/g, '\\/') + ' ?'), '$1') : (l.trim() ? l.replace(/^(\s*)/, '$1' + mark + ' ') : l)).join('\n');
      ta.setSelectionRange(a, b); this.insert(out);
    }
    before(e) {
      const ta = this.ta, t = e.inputType, s = ta.selectionStart, v = ta.value;
      if (t === 'insertLineBreak' || t === 'insertParagraph' || (t === 'insertText' && e.data === '\n')) {
        e.preventDefault();
        const ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s), ind = line.match(/^[ \t]*/)[0], tr = line.trimEnd();
        let extra = '';
        if (this.lang === 'py' && /:\s*(#.*)?$/.test(tr)) extra = '    ';
        else if (this.lang === 'lua' && (/\b(then|do|else|repeat)\s*$/.test(tr) || /\bfunction\b[^)]*\)\s*$/.test(tr) || OPEN_BLOCK.test(tr))) extra = '    ';
        else if (this.lang === 'rb' && /\b(do|then|else|def .*|class .*|if .*|while .*)\s*$/.test(tr)) extra = '    ';
        else if (OPEN_BLOCK.test(tr)) extra = '    ';
        if (this.lang === 'html' && /<(html|head|body|div|section|ul|ol|nav|header|footer|main|style|script|form|table|tr|article|aside|label|button|select)\b[^>]*>$/i.test(tr)) {
          const tg = tr.match(/<(\w+)[^>]*>$/)[1];
          if (v.slice(s).startsWith('</' + tg)) { this.insert('\n' + ind + '    \n' + ind); const p = s + 1 + ind.length + 4; ta.setSelectionRange(p, p); return; }
          extra = '    ';
        }
        const next = v[s];
        if (extra && /[}\])]/.test(next || '') && OPEN_BLOCK.test(tr)) { this.insert('\n' + ind + extra + '\n' + ind); const p = s + 1 + ind.length + extra.length; ta.setSelectionRange(p, p); return; }
        this.insert('\n' + ind + extra); return;
      }
      if (t === 'insertText' && e.data === '>' && this.lang === 'html' && s === ta.selectionEnd) {
        const m = v.slice(0, s).match(/<([a-zA-Z][\w-]*)(\s[^<>]*)?$/);
        if (m && !/^(br|img|input|meta|link|hr|area|base|col|embed|source|track|wbr)$/i.test(m[1]) && !/\/$/.test(m[2] || '')) { e.preventDefault(); this.insert('></' + m[1] + '>'); ta.setSelectionRange(s + 1, s + 1); return; }
      }
      if (t === 'insertText' && e.data && e.data.length === 1) {
        const c = e.data, next = v[s];
        if ('([{'.includes(c) && s === ta.selectionEnd && (!next || /[\s)\]};,]/.test(next))) { e.preventDefault(); this.insert(c + PAIRS[c]); ta.setSelectionRange(s + 1, s + 1); return; }
        if (')]}"\'`'.includes(c) && next === c && s === ta.selectionEnd) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; }
        if ('"\'`'.includes(c) && s === ta.selectionEnd && (!next || /[\s)\]};,]/.test(next)) && !/\w/.test(v[s - 1] || '') && this.lang !== 'md' && this.lang !== 'txt') { e.preventDefault(); this.insert(c + c); ta.setSelectionRange(s + 1, s + 1); return; }
      }
      if (t === 'deleteContentBackward' && s === ta.selectionEnd && s > 0) {
        const ls = v.lastIndexOf('\n', s - 1) + 1, bef = v.slice(ls, s);
        if (bef.length >= 4 && /^ +$/.test(bef) && bef.length % 4 === 0) { e.preventDefault(); ta.setSelectionRange(s - 4, s); document.execCommand('delete'); return; }
        const pc = v[s - 1], nc = v[s];
        if (PAIRS[pc] && PAIRS[pc] === nc) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); document.execCommand('delete'); }
      }
    }
    refresh() {
      const v = this.ta.value, n = v.split('\n').length;
      this.pre.innerHTML = hl(v, this.lang) + '\n';
      let g = ''; for (let i = 1; i <= n; i++) g += (i === this.errLine ? `<b>${i}</b>` : i) + '\n';
      this.gut.innerHTML = g;
      this.cursor();
    }
    cursor() { const v = this.ta.value.slice(0, this.ta.selectionStart); this.opts.onCursor && this.opts.onCursor(v.split('\n').length, v.length - v.lastIndexOf('\n')); }
    goLine(n) {
      const v = this.ta.value; let p = 0; for (let i = 1; i < n && p >= 0; i++) p = v.indexOf('\n', p) + 1;
      if (p < 0) p = v.length; this.ta.focus(); this.ta.setSelectionRange(p, p);
      const lh = parseFloat(getComputedStyle(this.ta).lineHeight) || 21; this.box.scrollTop = Math.max(0, (n - 4) * lh);
    }
    markError(n) { this.errLine = n || 0; this.refresh(); }
    select(a, b) { this.ta.focus(); this.ta.setSelectionRange(a, b); const lh = parseFloat(getComputedStyle(this.ta).lineHeight) || 21; const line = this.ta.value.slice(0, a).split('\n').length; const top = (line - 1) * lh; if (top < this.box.scrollTop || top > this.box.scrollTop + this.box.clientHeight - 60) this.box.scrollTop = Math.max(0, top - 80); }
  }

  /* teclado de símbolos que fica em cima do teclado do celular */
  const KEYS = {
    js: ['⇥', '(', ')', '{', '}', '[', ']', '"', "'", '`', ';', '=', '=>', '===', '!', '<', '>', '+', '-', '*', '/', '&&', '||', '.', ',', ':', '$', '_'],
    ts: ['⇥', '(', ')', '{', '}', '[', ']', '"', "'", ';', ':', '=', '=>', '<', '>', '|', '?', '.', ',', '+', '-', '*', '/', '!'],
    py: ['⇥', '(', ')', ':', '"', "'", '[', ']', '{', '}', '=', '==', '!=', '<', '>', '+', '-', '*', '/', '.', ',', '#', '_', '%', 'f"'],
    lua: ['⇥', '(', ')', '"', "'", '=', '==', '~=', '..', '{', '}', '[', ']', '<', '>', '#', '+', '-', '*', '/', '.', ',', ':', '_', 'end'],
    zelt: ['⇥', '{', '}', '"', ';', '#', '.', '[', ']', '=', '+', '-', '*', '>', '<', '!=', '//'],
    html: ['⇥', '<', '>', '</', '"', '=', '/', '{', '}', ':', ';', '(', ')', '.', '#', "'", '-', '!'],
    css: ['⇥', '{', '}', ':', ';', '#', '.', '-', '(', ')', '%', '"', ',', '>', '*', '!'],
    c: ['⇥', '(', ')', '{', '}', '[', ']', ';', '"', "'", '=', '==', '<', '>', '+', '-', '*', '/', '&', '|', '!', '.', ',', '#', '::', '->']
  };
  ['cpp', 'java', 'cs', 'go', 'rust', 'kt', 'swift', 'dart', 'php'].forEach(k => { KEYS[k] = KEYS.c; });
  KEYS.json = ['⇥', '{', '}', '[', ']', '"', ':', ',', 'true', 'false', 'null'];
  const keysFor = lang => KEYS[lang] || ['⇥', '(', ')', '{', '}', '[', ']', '"', "'", '=', ':', ';', '.', ',', '#', '-', '/', '*', '<', '>'];

  window.SNEditor = { Editor, keysFor, esc };
})();

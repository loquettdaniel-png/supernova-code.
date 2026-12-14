/* Supernova Code: editor de código para celular */
{
const $ = (s, r = document) => r.querySelector(s);
const T = window.SNC_TEMPLATES;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const extOf = n => (n.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
const langOf = n => ({ html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', json: 'js' }[extOf(n)] || 'txt');
const LANG_COL = { html: '#ff6b9d', css: '#3de0ff', js: '#ffcf6b', txt: '#958cb3' };

let projects = store.get('snc.projects', null);
const settings = Object.assign({ fs: 14, wrap: false, auto: true }, store.get('snc.settings', {}));
function mkProject(name, tpl) { return { id: uid(), name, files: clone(T[tpl].files), updated: Date.now() }; }
if (!Array.isArray(projects)) { projects = [mkProject('Meu primeiro site', 'site')]; }
function saveAll() { const ok = store.set('snc.projects', projects); flashSaved(ok); }
function saveSettings() { store.set('snc.settings', settings); }

const app = $('#app'), ta = $('#ta'), hl = $('#hl'), gut = $('#gut'), ed = $('#ed'), work = $('#work'), frame = $('#frame'), logEl = $('#log');
let cur = null, curFile = null, curPage = 'index.html', errors = 0;

/* ---------- Utilidades de interface ---------- */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
let savedT;
function flashSaved(ok) { const s = $('#saved'); if (!s) return; s.textContent = ok ? 'Salvo' : 'Não salvou'; s.style.opacity = 1; clearTimeout(savedT); savedT = setTimeout(() => s.style.opacity = .45, 1200); }
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

let modalClose = null;
function modal(title, body, actions = [], onOpen) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="mb">${body}</div>${actions.length ? `<div class="ma">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div>`;
  m.hidden = false;
  const close = () => { m.hidden = true; m.innerHTML = ''; modalClose = null; };
  modalClose = close;
  m.onclick = e => {
    if (e.target === m) return close();
    const b = e.target.closest('[data-i]');
    if (b) { const a = actions[+b.dataset.i]; if (!a.fn || a.fn(m) !== false) close(); }
  };
  m.onkeydown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
      e.preventDefault();
      const i = actions.findIndex(a => a.cls && a.cls.includes('pri'));
      if (i > -1) m.querySelector(`[data-i="${i}"]`).click();
    }
  };
  const inp = m.querySelector('input:not([type=radio]):not([type=checkbox]):not([type=range])');
  if (inp) setTimeout(() => { inp.focus(); inp.select && inp.select(); }, 60);
  if (onOpen) onOpen(m, close);
  return close;
}
function menu(title, items) {
  modal(title, `<div class="menu">${items.map((it, i) => `<button data-m="${i}" class="${it.del ? 'del' : ''}">${it.icon || ''}<span>${esc(it.label)}</span></button>`).join('')}</div>`, [], (m, close) => {
    m.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { close(); items[+b.dataset.m].fn(); }));
  });
}
function ask(title, label, value, okLabel, fn) {
  modal(title, `<label>${esc(label)}<input id="askIn" value="${esc(value)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`,
    [{ label: 'Cancelar' }, { label: okLabel, cls: 'pri', fn: m => fn(m.querySelector('#askIn').value.trim()) }]);
}
function confirmBox(title, text, okLabel, fn) {
  modal(title, `<p>${esc(text)}</p>`, [{ label: 'Cancelar' }, { label: okLabel, cls: 'danger', fn }]);
}
function download(name, text, type) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Baixando ' + name);
  } catch (e) { toast('Não foi possível baixar aqui'); }
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Copiado!'); } catch (e) { toast('Não foi possível copiar'); }
}

const IC = {
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z M14 3v5h5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 3v12m0 0-5-5m5 5 5-5M5 21h14"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
  dup: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><rect x="4" y="4" width="12" height="12" rx="2"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3"/></svg>',
  ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'
};

/* ---------- Destaque de sintaxe ---------- */
const span = (c, s) => `<span class="${c}">${esc(s)}</span>`;
const JSRE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\[\s\S]|[^\\`])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b(?:0x[\da-f]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?)\b)|\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|try|catch|finally|throw|async|await|of|in|typeof|instanceof|this|null|undefined|true|false|yield|delete|void|super|static)\b|([A-Za-z_$][\w$]*)(?=\s*\()/gi;
function hlJS(src) {
  let out = '', i = 0, m;
  JSRE.lastIndex = 0;
  while ((m = JSRE.exec(src))) {
    if (m[0] === '') { JSRE.lastIndex++; continue; }
    out += esc(src.slice(i, m.index));
    out += m[1] ? span('c', m[1]) : m[2] ? span('s', m[2]) : m[3] ? span('n', m[3]) : m[4] ? span('k', m[4]) : span('f', m[5]);
    i = JSRE.lastIndex;
  }
  return out + esc(src.slice(i));
}
const CSSRE = /(\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|([{}])|(@[\w-]+)|(#[\da-f]{3,8}\b)|(-?\d*\.?\d+(?:px|em|rem|%|vh|vw|dvh|s|ms|deg|fr|ch)?)|(-?[a-z_][\w-]*)/gi;
function hlCSS(src) {
  let out = '', i = 0, m, depth = 0;
  CSSRE.lastIndex = 0;
  while ((m = CSSRE.exec(src))) {
    out += esc(src.slice(i, m.index));
    i = CSSRE.lastIndex;
    if (m[1]) out += span('c', m[1]);
    else if (m[2]) out += span('s', m[2]);
    else if (m[3]) { depth += m[3] === '{' ? 1 : -1; if (depth < 0) depth = 0; out += span('d', m[3]); }
    else if (m[4]) out += span('k', m[4]);
    else if (m[5]) out += depth ? span('n', m[5]) : span('sl', m[5]);
    else if (m[6]) out += depth ? span('n', m[6]) : esc(m[6]);
    else {
      const rest = src.slice(i);
      if (depth === 0) out += span('sl', m[7]);
      else if (/^\s*:/.test(rest) && !/^\s*:[^;{}]*\{/.test(rest)) out += span('p', m[7]);
      else out += esc(m[7]);
    }
  }
  return out + esc(src.slice(i));
}
const ATTRRE = /([^\s=/>"']+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s>]+)?/g;
function hlAttrs(s) {
  return s.replace(/[^\s]+(?:\s*=\s*(?:"[^"]*"?|'[^']*'?|[^\s>]+))?|\s+/g, part => {
    if (/^\s+$/.test(part)) return part;
    ATTRRE.lastIndex = 0;
    const m = ATTRRE.exec(part);
    if (!m || m.index !== 0) return esc(part);
    return span('a', m[1]) + (m[2] ? esc(m[2]) : '') + (m[3] ? span('s', m[3]) : '') + esc(part.slice(m[0].length));
  });
}
const HTMLRE = /(<!--[\s\S]*?(?:-->|$))|(<!doctype[^>]*>?)|<(\/?)([a-z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)(>?)|(&[#\w]+;)/gi;
function hlHTML(src) {
  let out = '', i = 0, m;
  HTMLRE.lastIndex = 0;
  while ((m = HTMLRE.exec(src))) {
    out += esc(src.slice(i, m.index));
    i = HTMLRE.lastIndex;
    if (m[1]) { out += span('c', m[1]); continue; }
    if (m[2]) { out += span('k', m[2]); continue; }
    if (m[7]) { out += span('n', m[7]); continue; }
    out += span('t', '<' + m[3] + m[4]) + hlAttrs(m[5]) + (m[6] ? span('t', '>') : '');
    const tag = m[4].toLowerCase();
    if (!m[3] && m[6] && (tag === 'script' || tag === 'style')) {
      let end = src.toLowerCase().indexOf('</' + tag, i);
      if (end < 0) end = src.length;
      out += (tag === 'script' ? hlJS : hlCSS)(src.slice(i, end));
      i = end; HTMLRE.lastIndex = end;
    }
  }
  return out + esc(src.slice(i));
}
function highlight(lang, src) {
  if (lang === 'html') return hlHTML(src);
  if (lang === 'css') return hlCSS(src);
  if (lang === 'js') return hlJS(src);
  return esc(src);
}

/* ---------- Construção da página (roda dentro da visualização) ---------- */
function __sncBridge(names, files) {
  var P = window.parent !== window ? window.parent : null;
  function s(v) {
    try {
      if (v instanceof Error) return v.name + ': ' + v.message;
      if (typeof v === 'function') return 'ƒ ' + (v.name || 'anônima') + '()';
      if (v && typeof v === 'object') {
        if (v.nodeType === 1) return '<' + v.tagName.toLowerCase() + (v.id ? '#' + v.id : '') + '>';
        return JSON.stringify(v, null, 1);
      }
      if (v === undefined) return 'undefined';
      return String(v);
    } catch (e) { return String(v); }
  }
  function send(t, a) { if (!P) return; try { P.postMessage({ snc: 1, t: t, m: Array.prototype.map.call(a, s).join(' ') }, '*'); } catch (e) {} }
  if (P) {
    ['log', 'info', 'warn', 'error', 'debug'].forEach(function (k) {
      var o = console[k];
      console[k] = function () { send(k === 'info' || k === 'debug' ? 'log' : k, arguments); if (o) o.apply(console, arguments); };
    });
    window.addEventListener('error', function (e) { send('error', [e.message + (e.lineno ? ' (linha ' + e.lineno + ')' : '')]); });
    window.addEventListener('unhandledrejection', function (e) { send('error', ['Promise: ' + s(e.reason)]); });
    window.addEventListener('message', function (e) {
      if (e.data && e.data.sncEval != null) {
        try { var r = (0, eval)(e.data.sncEval); send('result', [r]); } catch (err) { send('error', [err]); }
      }
    });
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var h = (a.getAttribute('href') || '').replace(/^\.\//, '').split('#')[0];
    if (names.indexOf(h) < 0) return;
    e.preventDefault();
    if (files) { location.href = URL.createObjectURL(new Blob([__sncBuild(files, h, true)], { type: 'text/html' })); }
    else if (P) P.postMessage({ snc: 1, nav: h }, '*');
  }, true);
}
function __sncBridgeSrc(files, win) {
  var names = Object.keys(files).filter(function (n) { return /\.html?$/i.test(n); });
  var call = '__sncBridge(' + JSON.stringify(names).replace(/</g, '\\u003c') + ',' + (win ? JSON.stringify(files).replace(/</g, '\\u003c') : 'null') + ');';
  return win ? String(__sncBridge) + '\n' + String(__sncBuild) + '\n' + String(__sncBridgeSrc) + '\n' + call : String(__sncBridge) + '\n' + call;
}
function __sncBuild(files, page, win) {
  var html = files[page];
  if (html == null) return '<p style="font-family:sans-serif;padding:20px">Página não encontrada: ' + page + '</p>';
  Object.keys(files).forEach(function (n) {
    var c = files[n], q = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (/\.css$/i.test(n)) {
      html = html.replace(new RegExp('<link[^>]*href=["\']\\.?/?' + q + '["\'][^>]*>', 'gi'), function () { return '<style>\n' + c + '\n</style>'; });
    } else if (/\.m?js$/i.test(n)) {
      var safe = c.replace(/<\/script/gi, '<\\/script');
      html = html.replace(new RegExp('<script([^>]*?)\\s+src=["\']\\.?/?' + q + '["\']([^>]*)>\\s*<\\/script>', 'gi'), function (m, a, b) { return '<script' + a + b + '>\n' + safe + '\n<\/script>'; });
    }
  });
  var inj = '<script>' + __sncBridgeSrc(files, win) + '<\/script>';
  var m = html.match(/<head[^>]*>/i);
  return m ? html.replace(m[0], function (x) { return x + inj; }) : inj + html;
}

/* ---------- Tela inicial ---------- */
function renderHome() {
  const ps = [...projects].sort((a, b) => b.updated - a.updated);
  $('#plist').innerHTML = ps.length ? ps.map(p => {
    const n = Object.keys(p.files).length;
    const hue = [...p.id].reduce((h, c) => h + c.charCodeAt(0), 0) % 4;
    const bg = ['linear-gradient(135deg,#ff8a3d,#ff3d8b)', 'linear-gradient(135deg,#3de0ff,#b46eff)', 'linear-gradient(135deg,#ff3d8b,#b46eff)', 'linear-gradient(135deg,#ffcf6b,#ff8a3d)'][hue];
    return `<li><span class="pic" style="background:${bg}">&lt;/&gt;</span><button class="pcard" data-open="${p.id}"><span class="pn">${esc(p.name)}</span><span class="pm">${n} arquivo${n > 1 ? 's' : ''} · ${ago(p.updated)}</span></button><button class="ib" data-more="${p.id}" aria-label="Opções de ${esc(p.name)}"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.4" class="fill"/><circle cx="12" cy="12" r="1.4" class="fill"/><circle cx="12" cy="19" r="1.4" class="fill"/></svg></button></li>`;
  }).join('') : '<li class="empty">Nenhum projeto ainda. Toque em “Novo projeto” para começar.</li>';
}
$('#plist').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), mo = e.target.closest('[data-more]');
  if (o) openProject(o.dataset.open);
  if (mo) projectMenu(projects.find(p => p.id === mo.dataset.more));
});
function projectMenu(p) {
  menu(p.name, [
    { label: 'Abrir', icon: IC.file, fn: () => openProject(p.id) },
    { label: 'Renomear', icon: IC.edit, fn: () => ask('Renomear projeto', 'Nome', p.name, 'Salvar', v => { if (!v) return false; p.name = v; saveAll(); renderHome(); }) },
    { label: 'Duplicar', icon: IC.dup, fn: () => { const c = clone(p); c.id = uid(); c.name = p.name + ' (cópia)'; c.updated = Date.now(); projects.push(c); saveAll(); renderHome(); toast('Projeto duplicado'); } },
    { label: 'Baixar site em um arquivo .html', icon: IC.down, fn: () => download(slug(p.name) + '.html', exportHTML(p), 'text/html') },
    { label: 'Exportar backup (.json)', icon: IC.down, fn: () => download(slug(p.name) + '.supernova.json', JSON.stringify({ supernova: 1, projects: [p] }, null, 1), 'application/json') },
    { label: 'Excluir projeto', icon: IC.trash, del: true, fn: () => confirmBox('Excluir projeto?', `“${p.name}” será apagado deste aparelho. Isso não pode ser desfeito.`, 'Excluir', () => { projects = projects.filter(x => x !== p); saveAll(); renderHome(); toast('Projeto excluído'); }) }
  ]);
}
const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'projeto';
function exportHTML(p) {
  const page = p.files['index.html'] != null ? 'index.html' : Object.keys(p.files).find(n => langOf(n) === 'html');
  return page ? __sncBuild(p.files, page, true) : '';
}

$('#newBtn').addEventListener('click', () => {
  modal('Novo projeto', `<label>Nome do projeto<input id="npName" value="Novo projeto" autocomplete="off"></label>
    <label>Comece a partir de</label>
    <div class="tgrid">${Object.entries(T).map(([k, t], i) => `<label class="tpl"><input type="radio" name="tpl" value="${k}" ${i ? '' : 'checked'}><b>${esc(t.name)}</b><span>${esc(t.desc)}</span></label>`).join('')}</div>`,
    [{ label: 'Cancelar' }, { label: 'Criar projeto', cls: 'pri', fn: m => {
      const name = m.querySelector('#npName').value.trim() || 'Novo projeto';
      const tpl = m.querySelector('input[name=tpl]:checked').value;
      const p = mkProject(name, tpl); projects.push(p); saveAll(); setTimeout(() => openProject(p.id), 0);
    } }]);
});
$('#importBtn').addEventListener('click', () => $('#fileIn').click());
$('#fileIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const list = (data.projects || [data]).filter(p => p && p.files && typeof p.files === 'object');
    if (!list.length) throw 0;
    for (const p of list) {
      const files = {};
      for (const [k, v] of Object.entries(p.files)) files[String(k)] = String(v);
      projects.push({ id: uid(), name: String(p.name || 'Importado'), files, updated: Date.now() });
    }
    saveAll(); renderHome(); toast(`${list.length} projeto(s) importado(s)`);
  } catch (err) { toast('Arquivo de backup inválido'); }
});
$('#setBtnH').addEventListener('click', openSettings);

/* ---------- Instalação (PWA) ---------- */
let deferredPrompt = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const framed = (() => { try { return window.top !== window; } catch (e) { return true; } })();
if (standalone) $('#installBtn').hidden = true;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('Supernova Code instalado!'); });
$('#installBtn').addEventListener('click', async () => {
  if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice.catch(() => {}); deferredPrompt = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (framed) {
    modal('Instalar no celular', `<p>Para instalar como app de verdade, o Supernova Code precisa estar no seu próprio endereço na internet (por exemplo, GitHub Pages ou Netlify). Depois:</p>
      <ol><li>Abra o endereço no Chrome (Android) ou Safari (iPhone).</li><li>Toque em <b>Instalar app</b> ou <b>Adicionar à tela de início</b>.</li><li>O ícone da supernova aparece junto dos seus apps e abre em tela cheia, mesmo sem internet.</li></ol>`, [{ label: 'Entendi', cls: 'pri' }]);
  } else if (ios) {
    modal('Instalar no iPhone', `<ol><li>Toque no botão <b>Compartilhar</b> do Safari (quadrado com seta).</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Toque em <b>Adicionar</b>.</li></ol>`, [{ label: 'Entendi', cls: 'pri' }]);
  } else {
    modal('Instalar no Android', `<ol><li>Toque no menu <b>⋮</b> do Chrome.</li><li>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</li></ol>`, [{ label: 'Entendi', cls: 'pri' }]);
  }
});
if ('serviceWorker' in navigator && !framed && location.protocol !== 'file:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}

/* ---------- Editor ---------- */
function openProject(id) {
  cur = projects.find(p => p.id === id);
  if (!cur) return;
  const names = Object.keys(cur.files);
  curFile = names.includes('index.html') ? 'index.html' : names[0];
  curPage = names.includes('index.html') ? 'index.html' : (names.find(n => langOf(n) === 'html') || '');
  app.dataset.screen = 'editor';
  $('#pname').textContent = cur.name;
  stopNova();
  renderTabs(); loadFile(); renderPages(); clearLog(); run();
  setView(innerWidth >= 900 ? 'code' : 'code');
}
function closeEditor() {
  saveAll(); cur = null; frame.srcdoc = ''; app.dataset.screen = 'home'; $('#find').hidden = true; renderHome(); startNova();
}
$('#backBtn').addEventListener('click', closeEditor);
$('#pname').addEventListener('click', () => ask('Renomear projeto', 'Nome', cur.name, 'Salvar', v => { if (!v) return false; cur.name = v; $('#pname').textContent = v; touch(); }));

function renderTabs() {
  $('#tabs').innerHTML = Object.keys(cur.files).map(n => `<button class="tab" role="tab" data-f="${esc(n)}" aria-selected="${n === curFile}"><i style="background:${LANG_COL[langOf(n)]}"></i>${esc(n)}</button>`).join('') +
    `<button class="tab add" id="addFile" aria-label="Novo arquivo">${IC.plus.replace('<svg', '<svg style="width:18px;height:18px"')}Arquivo</button>`;
  const sel = $('#tabs').querySelector('[aria-selected=true]');
  if (sel) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('#tabs').addEventListener('click', e => {
  const t = e.target.closest('[data-f]');
  if (e.target.closest('#addFile')) return newFile();
  if (!t) return;
  if (t.dataset.f === curFile) return fileMenu();
  curFile = t.dataset.f; renderTabs(); loadFile();
  if (innerWidth < 900) setView('code');
});
function fileMenu() {
  menu(curFile, [
    { label: 'Renomear arquivo', icon: IC.edit, fn: renameFile },
    { label: 'Copiar código', icon: IC.copy, fn: () => copy(ta.value) },
    { label: 'Excluir arquivo', icon: IC.trash, del: true, fn: deleteFile }
  ]);
}
function validName(v) {
  if (!v || /[\\:*?"<>|]/.test(v)) { toast('Nome inválido'); return false; }
  return true;
}
function newFile() {
  ask('Novo arquivo', 'Nome com extensão (ex.: pagina.html, estilo.css, app.js)', 'novo.js', 'Criar', v => {
    if (!validName(v)) return false;
    if (cur.files[v] != null) { toast('Esse arquivo já existe'); return false; }
    const l = langOf(v);
    cur.files[v] = l === 'html' ? `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${v.replace(/\.html?$/, '')}</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  \n</body>\n</html>\n`
      : l === 'css' ? '/* Estilos */\n' : l === 'js' ? '// Código JavaScript\n' : '';
    curFile = v; touch(); renderTabs(); loadFile(); renderPages();
  });
}
function renameFile() {
  ask('Renomear arquivo', 'Novo nome', curFile, 'Renomear', v => {
    if (!validName(v) || v === curFile) return v === curFile;
    if (cur.files[v] != null) { toast('Já existe um arquivo com esse nome'); return false; }
    const files = {};
    for (const [k, c] of Object.entries(cur.files)) files[k === curFile ? v : k] = c;
    if (curPage === curFile) curPage = v;
    cur.files = files; curFile = v; touch(); renderTabs(); loadFile(); renderPages(); run();
  });
}
function deleteFile() {
  if (Object.keys(cur.files).length < 2) return toast('O projeto precisa de pelo menos um arquivo');
  confirmBox('Excluir arquivo?', `“${curFile}” será apagado.`, 'Excluir', () => {
    delete cur.files[curFile];
    curFile = Object.keys(cur.files)[0];
    if (cur.files[curPage] == null) curPage = Object.keys(cur.files).find(n => langOf(n) === 'html') || '';
    touch(); renderTabs(); loadFile(); renderPages(); run();
  });
}

let lang = 'html';
function loadFile() {
  lang = langOf(curFile);
  ta.value = cur.files[curFile];
  ta.scrollTop = 0; ta.scrollLeft = 0;
  paint(); sync();
}
let paintQ = false, lastLines = 0;
function paint() {
  hl.innerHTML = highlight(lang, ta.value) + '\n';
  const lines = ta.value.split('\n').length;
  if (lines !== lastLines) {
    lastLines = lines;
    let s = ''; for (let i = 1; i <= lines; i++) s += i + '\n';
    gut.innerHTML = `<div>${s}</div>`;
  }
  if (settings.wrap) hl.style.width = ta.clientWidth + 'px'; else hl.style.width = '';
}
function sync() {
  hl.style.transform = `translate(${-ta.scrollLeft}px,${-ta.scrollTop}px)`;
  const g = gut.firstChild; if (g) g.style.transform = `translateY(${-ta.scrollTop}px)`;
}
ta.addEventListener('scroll', sync, { passive: true });

let saveT, runT;
function touch() {
  if (!cur) return;
  cur.updated = Date.now();
  clearTimeout(saveT); saveT = setTimeout(saveAll, 400);
}
ta.addEventListener('input', () => {
  if (!cur) return;
  cur.files[curFile] = ta.value;
  touch();
  if (!paintQ) { paintQ = true; requestAnimationFrame(() => { paintQ = false; paint(); sync(); }); }
  if (settings.auto) { clearTimeout(runT); runT = setTimeout(run, 900); }
});

/* inserção que mantém o desfazer */
let busy = false;
function ins(text, back = 0) {
  busy = true;
  ta.focus();
  let ok = false;
  try { ok = document.execCommand('insertText', false, text); } catch (e) {}
  if (!ok) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
  if (back) { const p = ta.selectionEnd - back; ta.setSelectionRange(p, p); }
  busy = false;
}
const PAIRS = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
function typeChar(d) {
  const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, next = v[e] || '', prev = v[s - 1] || '';
  if (s !== e && PAIRS[d]) { const sel = v.slice(s, e); ins(d + sel + PAIRS[d]); return true; }
  if ((')]}'.includes(d) || `"'\``.includes(d)) && next === d && s === e) { ta.setSelectionRange(s + 1, s + 1); return true; }
  if (PAIRS[d] && s === e) {
    if (`"'\``.includes(d) && /\w/.test(prev)) return false;
    if (/[\w$]/.test(next)) return false;
    ins(d + PAIRS[d], 1); return true;
  }
  if (d === '>' && lang === 'html' && s === e) {
    const m = v.slice(0, s).match(/<([a-zA-Z][\w-]*)(?:\s(?:[^<>"']|"[^"]*"|'[^']*')*)?$/);
    if (m && !VOID.test(m[1]) && !v.slice(0, s).endsWith('/')) { const close = `</${m[1]}>`; ins('>' + close, close.length); return true; }
  }
  return false;
}
function newline() {
  const s = ta.selectionStart, v = ta.value;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  const ind = v.slice(lineStart, s).match(/^[ \t]*/)[0];
  const prev = v.slice(lineStart, s).trimEnd().slice(-1), next = v[ta.selectionEnd] || '';
  const opensTag = lang === 'html' && /<([a-zA-Z][\w-]*)[^<>]*>$/.test(v.slice(lineStart, s)) && next === '<' && v[ta.selectionEnd + 1] === '/';
  if (('{[('.includes(prev) && prev && '}])'.includes(next) && next) || opensTag) { const tail = '\n' + ind; ins('\n' + ind + '  ' + tail, tail.length); }
  else if (prev && '{[('.includes(prev)) ins('\n' + ind + '  ');
  else ins('\n' + ind);
}
const BOILER = `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Documento</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  \n  <script src="script.js"></script>\n</body>\n</html>\n`;
function tab() {
  const s = ta.selectionStart, v = ta.value;
  const lineStart = v.lastIndexOf('\n', s - 1) + 1;
  const word = v.slice(lineStart, s);
  if (lang === 'html' && word.trim() === '!' && s === ta.selectionEnd) {
    ta.setSelectionRange(lineStart, s);
    const back = BOILER.length - BOILER.indexOf('<body>\n  ') - 9;
    ins(BOILER, back); return;
  }
  const em = lang === 'html' && s === ta.selectionEnd && word.match(/(?:^|\s)([a-z][a-z0-9]*)((?:[.#][\w-]+)*)$/i);
  if (em) {
    const [, tg, rest] = em;
    const id = (rest.match(/#([\w-]+)/) || [])[1], cls = [...rest.matchAll(/\.([\w-]+)/g)].map(x => x[1]).join(' ');
    const open = `<${tg}${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''}>`;
    ta.setSelectionRange(s - tg.length - rest.length, s);
    if (VOID.test(tg)) ins(open); else ins(open + `</${tg}>`, tg.length + 3);
    return;
  }
  ins('  ');
}
ta.addEventListener('beforeinput', e => {
  if (busy) return;
  if (e.inputType === 'insertText' && e.data && e.data.length === 1) { if (typeChar(e.data)) e.preventDefault(); }
  else if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); newline(); }
  else if (e.inputType === 'deleteContentBackward' && ta.selectionStart === ta.selectionEnd) {
    const s = ta.selectionStart, v = ta.value;
    if (PAIRS[v[s - 1]] && PAIRS[v[s - 1]] === v[s]) { e.preventDefault(); ta.setSelectionRange(s - 1, s + 1); ins(''); }
  }
});
ta.addEventListener('keydown', e => {
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Tab' && !mod) { e.preventDefault(); tab(); }
  else if (mod && e.key === 's') { e.preventDefault(); saveAll(); toast('Projeto salvo'); }
  else if (mod && e.key === 'Enter') { e.preventDefault(); run(true); }
  else if (mod && e.key === 'f') { e.preventDefault(); openFind(); }
});

/* barra de símbolos */
const KEYS = [
  { k: 'tab', w: 'Tab' }, { k: 'undo', i: IC.undo, l: 'Desfazer' }, { k: 'redo', i: IC.redo, l: 'Refazer' },
  '<', '>', '/', '=', '"', "'", '{', '}', '(', ')', '[', ']', ';', ':', '.', ',', '#', '$', '`', '+', '-', '*', '&', '|', '!', '?', '_', '\\', '%', '@',
  { k: 'left', w: '←' }, { k: 'right', w: '→' }, { k: 'find', i: IC.search, l: 'Buscar' }
];
$('#keys').innerHTML = KEYS.map((x, i) => typeof x === 'string' ? `<button data-k="${i}">${esc(x)}</button>` : `<button class="w" data-k="${i}" ${x.l ? `aria-label="${x.l}"` : ''}>${x.i || x.w}</button>`).join('');
$('#keys').addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
$('#keys').addEventListener('mousedown', e => e.preventDefault());
$('#keys').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  const x = KEYS[+b.dataset.k];
  ta.focus();
  if (typeof x === 'string') { if (!typeChar(x)) ins(x); return; }
  if (x.k === 'tab') tab();
  else if (x.k === 'undo') document.execCommand('undo');
  else if (x.k === 'redo') document.execCommand('redo');
  else if (x.k === 'left') { const p = Math.max(0, ta.selectionStart - 1); ta.setSelectionRange(p, p); }
  else if (x.k === 'right') { const p = ta.selectionEnd + 1; ta.setSelectionRange(p, p); }
  else if (x.k === 'find') openFind();
});

/* buscar e substituir */
const fq = $('#fq'), fr = $('#fr');
function openFind() {
  $('#find').hidden = false;
  const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  if (sel && !sel.includes('\n')) fq.value = sel;
  fq.focus(); fq.select();
}
function scrollToPos(i) {
  const line = ta.value.slice(0, i).split('\n').length - 1;
  const lh = parseFloat(getComputedStyle(ta).lineHeight) || 22;
  ta.scrollTop = Math.max(0, line * lh - ta.clientHeight / 3);
}
function findNext(focus = true) {
  const q = fq.value; if (!q) return false;
  let i = ta.value.indexOf(q, ta.selectionEnd);
  if (i < 0) i = ta.value.indexOf(q);
  if (i < 0) { toast('Nada encontrado'); return false; }
  if (focus) ta.focus();
  ta.setSelectionRange(i, i + q.length); scrollToPos(i); sync();
  return true;
}
$('#fNext').addEventListener('click', () => findNext());
fq.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findNext(false); } });
$('#fRep').addEventListener('click', () => {
  const q = fq.value; if (!q) return;
  if (ta.value.slice(ta.selectionStart, ta.selectionEnd) === q) ins(fr.value);
  findNext();
});
$('#fAll').addEventListener('click', () => {
  const q = fq.value; if (!q) return;
  const n = ta.value.split(q).length - 1;
  if (!n) return toast('Nada encontrado');
  ta.focus(); ta.select(); ins(ta.value.split(q).join(fr.value));
  toast(`${n} trocado(s)`);
});
$('#fClose').addEventListener('click', () => { $('#find').hidden = true; });

/* ---------- Visualização e console ---------- */
function renderPages() {
  const pages = Object.keys(cur.files).filter(n => langOf(n) === 'html');
  $('#pageSel').innerHTML = pages.length ? pages.map(n => `<option ${n === curPage ? 'selected' : ''}>${esc(n)}</option>`).join('') : '<option>(sem página HTML)</option>';
}
$('#pageSel').addEventListener('change', e => { curPage = e.target.value; run(); });
function run(show) {
  if (!cur) return;
  clearTimeout(runT);
  if (!curPage || cur.files[curPage] == null) { frame.srcdoc = '<p style="font:16px sans-serif;padding:20px;color:#555">Crie um arquivo .html para ver a visualização.</p>'; return; }
  errors = 0; updErr();
  addLog('sys', `▶ ${curPage} executado às ${new Date().toLocaleTimeString('pt-BR')}`);
  frame.srcdoc = __sncBuild(cur.files, curPage, false);
  if (show && innerWidth < 900) setView('preview');
}
$('#runBtn').addEventListener('click', () => { saveAll(); run(true); });
$('#reloadBtn').addEventListener('click', () => run());
$('#openBtn').addEventListener('click', () => {
  if (!curPage) return toast('Crie um arquivo .html primeiro');
  saveAll();
  const html = __sncBuild(cur.files, curPage, true);
  let w = null;
  try {
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    w = window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (e) {}
  if (!w) {
    if (framed) toast('Aqui dentro não dá para abrir abas. No app instalado, abre no navegador.');
    run(true);
  }
});
window.addEventListener('message', e => {
  if (e.source !== frame.contentWindow || !e.data || !e.data.snc) return;
  if (e.data.nav) { if (cur && cur.files[e.data.nav] != null) { curPage = e.data.nav; renderPages(); run(); } return; }
  addLog(e.data.t, e.data.m);
});
function clearLog() { logEl.innerHTML = ''; errors = 0; updErr(); }
$('#clearCon').addEventListener('click', clearLog);
function addLog(t, m) {
  const d = document.createElement('div');
  d.className = t; d.textContent = (t === 'result' ? '← ' : '') + m;
  logEl.append(d);
  while (logEl.children.length > 400) logEl.firstChild.remove();
  logEl.scrollTop = logEl.scrollHeight;
  if (t === 'error') { errors++; updErr(); }
}
function updErr() { const b = $('#errc'); b.hidden = !errors || work.dataset.view === 'console'; b.textContent = errors; }
const hist = []; let hi = 0;
$('#cform').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('#cin').value.trim(); if (!v) return;
  hist.push(v); hi = hist.length;
  addLog('cmd', '› ' + v);
  try { frame.contentWindow.postMessage({ sncEval: v }, '*'); } catch (err) { addLog('error', String(err)); }
  $('#cin').value = '';
});
$('#cin').addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' && hi > 0) { e.preventDefault(); $('#cin').value = hist[--hi]; }
  if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(hist.length, hi + 1); $('#cin').value = hist[hi] || ''; }
});

function setView(v) {
  work.dataset.view = v;
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  if (v === 'code') requestAnimationFrame(() => { paint(); sync(); });
  updErr();
}
$('#seg').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); });

/* menu do editor */
$('#moreBtn').addEventListener('click', () => menu(cur.name, [
  { label: 'Buscar e substituir', icon: IC.search, fn: () => { setView('code'); openFind(); } },
  { label: 'Novo arquivo', icon: IC.plus, fn: newFile },
  { label: `Renomear ${curFile}`, icon: IC.edit, fn: renameFile },
  { label: 'Abrir no navegador', icon: IC.ext, fn: () => $('#openBtn').click() },
  { label: 'Copiar código deste arquivo', icon: IC.copy, fn: () => copy(ta.value) },
  { label: 'Baixar site em um arquivo .html', icon: IC.down, fn: () => download(slug(cur.name) + '.html', exportHTML(cur), 'text/html') },
  { label: 'Exportar backup (.json)', icon: IC.down, fn: () => download(slug(cur.name) + '.supernova.json', JSON.stringify({ supernova: 1, projects: [cur] }, null, 1), 'application/json') },
  { label: 'Configurações', icon: IC.gear, fn: openSettings },
  { label: `Excluir ${curFile}`, icon: IC.trash, del: true, fn: deleteFile }
]));

/* ---------- Configurações ---------- */
function applySettings() {
  document.documentElement.style.setProperty('--fs', settings.fs + 'px');
  ed.classList.toggle('wrap', settings.wrap);
  ta.setAttribute('wrap', settings.wrap ? 'soft' : 'off');
  if (cur) { paint(); sync(); }
}
function openSettings() {
  modal('Configurações', `
    <label class="opt">Tamanho da letra <span><input type="range" id="sFs" min="11" max="22" value="${settings.fs}"> <b id="sFsV">${settings.fs}</b></span></label>
    <label class="opt">Quebrar linhas longas <input type="checkbox" id="sWrap" ${settings.wrap ? 'checked' : ''}></label>
    <label class="opt">Atualizar visualização enquanto digito <input type="checkbox" id="sAuto" ${settings.auto ? 'checked' : ''}></label>
    <p style="font-size:14px;color:var(--dim);margin-top:12px">Dicas: digite <b>!</b> e toque em <b>Tab</b> para criar uma página HTML pronta. Digite <b>div.caixa</b> e Tab para criar uma tag com classe.</p>`,
    [{ label: 'Pronto', cls: 'pri' }], m => {
      m.querySelector('#sFs').oninput = e => { settings.fs = +e.target.value; m.querySelector('#sFsV').textContent = settings.fs; applySettings(); saveSettings(); };
      m.querySelector('#sWrap').onchange = e => { settings.wrap = e.target.checked; applySettings(); saveSettings(); };
      m.querySelector('#sAuto').onchange = e => { settings.auto = e.target.checked; saveSettings(); };
    });
}

/* ---------- Altura com teclado aberto ---------- */
const vv = window.visualViewport;
function fit() {
  const h = vv ? vv.height : innerHeight;
  document.documentElement.style.setProperty('--app-h', h + 'px');
  app.classList.toggle('kb', !!vv && h < innerHeight * 0.78 && document.activeElement === ta);
  if (vv) app.style.top = vv.offsetTop + 'px';
  if (cur && settings.wrap) paint();
}
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
window.addEventListener('resize', fit);
ta.addEventListener('focus', () => setTimeout(fit, 300));
ta.addEventListener('blur', () => setTimeout(fit, 100));
document.addEventListener('visibilitychange', () => { if (document.hidden && cur) saveAll(); });

/* ---------- Supernova animada ---------- */
const nc = $('#nova'), nctx = nc.getContext('2d'), NS = Nova.create(11);
let raf = 0, t0 = performance.now();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawNova(now) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = nc.clientWidth, H = nc.clientHeight;
  if (!W || !H) return;
  if (nc.width !== Math.round(W * dpr) || nc.height !== Math.round(H * dpr)) { nc.width = Math.round(W * dpr); nc.height = Math.round(H * dpr); }
  nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const wide = W > 760;
  const cx = wide ? W * .72 : W * .62, cy = wide ? H * .45 : H * .34, R = Math.min(wide ? H * .55 : H * .42, wide ? W * .3 : W * .62);
  Nova.draw(nctx, W, H, (now - t0) / 1000, NS, cx, cy, R);
}
function loopNova(now) { drawNova(now); raf = requestAnimationFrame(loopNova); }
function startNova() { cancelAnimationFrame(raf); if (still) drawNova(performance.now() + 4000); else raf = requestAnimationFrame(loopNova); }
function stopNova() { cancelAnimationFrame(raf); }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopNova(); else if (app.dataset.screen === 'home') startNova(); });
window.addEventListener('resize', () => { if (still && app.dataset.screen === 'home') drawNova(performance.now() + 4000); });

/* ---------- Início ---------- */
applySettings();
renderHome();
saveAll();
fit();
startNova();
}

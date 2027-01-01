/* Supernova Code · estúdio de programação no celular e no computador */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { esc, langOf, INFO } = window.Langs;
const app = $('#app'), ide = $('#ide');
const PC = matchMedia('(min-width:900px)');

/* ---------- guardar no aparelho ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
// versão nova começa do zero: apaga os projetos da versão antiga
try { localStorage.removeItem('snc.projects'); localStorage.removeItem('snc.settings'); } catch (e) {}
let projects = store.get('sn.projects', []);
const settings = Object.assign({ fs: 14, wrap: false, side: true, out: true }, store.get('sn.settings', {}));
const saveSettings = () => store.set('sn.settings', settings);
let saveT = 0;
function saveAll(now) {
  clearTimeout(saveT); $('#saved').textContent = 'Salvando...'; $('#saved').style.opacity = 1;
  const go = () => { const ok = store.set('sn.projects', projects); $('#saved').textContent = ok ? 'Salvo' : 'Sem espaço!'; $('#saved').style.opacity = ok ? .8 : 1; };
  if (now) go(); else saveT = setTimeout(go, 400);
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* ---------- avisos e janelas ---------- */
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2200); }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }
function modal(title, body, actions = [], onOpen) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3>${body}${actions.length ? `<div class="ma">${actions.map((a, i) => `<button class="btn ${a.cls || ''}" data-a="${i}">${a.label}</button>`).join('')}</div>` : ''}</div>`;
  m.hidden = false;
  $$('[data-a]', m).forEach(b => b.onclick = () => { const a = actions[+b.dataset.a]; if (a.fn && a.fn(m) === false) return; closeModal(); });
  m.onclick = e => { if (e.target === m) { const c = actions.find(a => a.cancel); c && c.fn && c.fn(m); closeModal(); } };
  const inp = $('input:not([type=radio])', m); if (inp) setTimeout(() => { inp.focus(); inp.select && inp.select(); }, 60);
  $$('input', m).forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { const p = $('.btn.pri', m); p && p.click(); } }));
  onOpen && onOpen(m);
}
function ask(title, label, value, okLabel, check) {
  return new Promise(res => {
    modal(title, `<label>${label}<input id="askIn" value="${esc(value || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="err-t" id="askErr"></div>`,
      [{ label: 'Cancelar', cancel: true, fn: () => res(null) }, { label: okLabel || 'OK', cls: 'pri', fn: m => { const v = $('#askIn', m).value.trim(); const e = check ? check(v) : (v ? '' : 'Escreva alguma coisa.'); if (e) { $('#askErr', m).textContent = e; return false; } res(v); } }]);
  });
}
function menu(title, items) {
  modal(title, `<div class="menu">${items.map((it, i) => `<button data-m="${i}" class="${it.del ? 'del' : ''}"><span>${it.label}</span></button>`).join('')}</div>`, [], m => {
    $$('[data-m]', m).forEach(b => b.onclick = () => { closeModal(); items[+b.dataset.m].fn(); });
  });
}
const confirmDel = (title, text, fn) => modal(title, `<p>${text}</p>`, [{ label: 'Cancelar' }, { label: 'Apagar', cls: 'danger', fn }]);

/* ---------- modelos de projeto ---------- */
// cada projeto começa com UM arquivo vazio: nada escrito, você começa do zero
const TPL = {
  site: { nome: 'Site', icon: '🌐', file: 'index.html' },
  py: { nome: 'Python', icon: '🐍', file: 'main.py' },
  js: { nome: 'JavaScript', icon: '⚡', file: 'main.js' },
  lua: { nome: 'Lua', icon: '🌙', file: 'main.lua' },
  zelt: { nome: 'Zelt', icon: '✨', file: 'site.zelt' },
  outro: { nome: 'Outra', icon: '📄', file: '' }
};

/* ---------- início ---------- */
const ago = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'agora'; if (s < 3600) return `há ${Math.floor(s / 60)} min`; if (s < 86400) return `há ${Math.floor(s / 3600)} h`; const d = Math.floor(s / 86400); return d === 1 ? 'ontem' : `há ${d} dias`; };
const mainLang = p => { for (const l of ['html', 'zelt', 'py', 'js', 'lua']) if (p.files.some(f => langOf(f.name) === l)) return l; return p.files[0] ? langOf(p.files[0].name) : 'txt'; };
const SHORT = { html: 'HTML', css: 'CSS', js: 'JS', ts: 'TS', json: '{ }', py: 'PY', lua: 'LUA', zelt: 'ZELT', md: 'MD', cpp: 'C++', cs: 'C#', java: 'JAVA', rust: 'RS', txt: 'TXT', c: 'C', go: 'GO', sh: 'SH', sql: 'SQL' };
const badge = l => { const [n, c] = INFO[l] || INFO.txt; return `<span class="badge" style="background:${c}">${SHORT[l] || n.slice(0, 3).toUpperCase()}</span>`; };
const DOTS = '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.4" class="fill"/><circle cx="12" cy="12" r="1.4" class="fill"/><circle cx="12" cy="19" r="1.4" class="fill"/></svg>';
function renderHome() {
  const ul = $('#plist');
  if (!projects.length) { ul.innerHTML = `<li class="empty">Nenhum projeto ainda. Toque em <b>Novo projeto</b> para começar!</li>`; return; }
  ul.innerHTML = projects.slice().sort((a, b) => b.at - a.at).map(p => { const l = mainLang(p), [n, c] = INFO[l] || INFO.txt; return `<li><span class="pic" style="background:${c}22;color:${c};border:1px solid ${c}55">${esc(({ html: '</>', zelt: 'Z', py: 'py', js: 'js', lua: 'lua' })[l] || SHORT[l] || l.slice(0, 3))}</span><button class="pcard" data-open="${p.id}"><span class="pn">${esc(p.name)}</span><span class="pm">${n} · ${p.files.length} ${p.files.length === 1 ? 'arquivo' : 'arquivos'} · ${ago(p.at)}</span></button><button class="ib" data-pm="${p.id}" aria-label="Opções do projeto">${DOTS}</button></li>`; }).join('');
  $$('[data-open]', ul).forEach(b => b.onclick = () => openProject(b.dataset.open));
  $$('[data-pm]', ul).forEach(b => b.onclick = () => projectMenu(projects.find(p => p.id === b.dataset.pm)));
}
function projectMenu(p) {
  menu(p.name, [
    { label: '📂 Abrir', fn: () => openProject(p.id) },
    { label: '✏️ Renomear', fn: async () => { const n = await ask('Renomear projeto', 'Nome', p.name, 'Salvar'); if (n) { p.name = n; saveAll(true); renderHome(); } } },
    { label: '📑 Duplicar', fn: () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name = p.name + ' (cópia)'; c.at = Date.now(); projects.push(c); saveAll(true); renderHome(); toast('Projeto duplicado'); } },
    { label: '📦 Baixar (.zip)', fn: () => downloadZip(p) },
    { label: '🗑️ Apagar', del: true, fn: () => confirmDel('Apagar projeto?', `O projeto <b>${esc(p.name)}</b> e todos os arquivos dele vão sumir para sempre.`, () => { projects = projects.filter(x => x !== p); saveAll(true); renderHome(); toast('Projeto apagado'); }) }
  ]);
}
function newProject() {
  const keys = Object.keys(TPL);
  modal('Novo projeto', `<label>Nome do projeto<input id="npName" value="Meu projeto" autocomplete="off"></label><p style="color:var(--dim);font-size:14px;margin:0 0 6px">Linguagem:</p><div class="tgrid lang">${keys.map((k, i) => `<label class="tpl"><input type="radio" name="tpl" value="${k}" ${i === 0 ? 'checked' : ''}><b>${TPL[k].icon} ${TPL[k].nome}</b></label>`).join('')}</div><label id="npOther" hidden style="margin-top:12px">Nome do arquivo<input id="npFile" placeholder="exemplo: Main.java" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="err-t" id="npErr"></div>`,
    [{ label: 'Cancelar' }, { label: 'Criar', cls: 'pri', fn: m => {
      const name = $('#npName', m).value.trim() || 'Meu projeto', k = $('input[name=tpl]:checked', m).value;
      let file = TPL[k].file;
      if (!file) { file = $('#npFile', m).value.trim(); const e = !file ? 'Escreva o nome do arquivo.' : /[\\/:*?"<>|]/.test(file) ? 'Esse nome tem um sinal que não pode.' : !/\.\w+$/.test(file) ? 'Coloque a extensão no final, tipo .java, .cpp ou .txt' : ''; if (e) { $('#npErr', m).textContent = e; return false; } }
      const p = { id: uid(), name, at: Date.now(), files: [{ name: file, code: '' }], open: [file], cur: file };
      projects.push(p); saveAll(true); openProject(p.id);
      setView('code'); setTimeout(() => ed.ta.focus(), 120); // já abre no código, pronto para escrever
    } }], m => $$('input[name=tpl]', m).forEach(r => r.onchange = () => { const o = $('#npOther', m); o.hidden = r.value !== 'outro' || !r.checked; if (!o.hidden) $('#npFile', m).focus(); }));
}

/* ---------- editor ---------- */
let P = null; // projeto aberto
const fileOf = n => P && P.files.find(f => f.name === n);
const ed = new SNEditor.Editor($('#edHost'), {
  onChange: v => { const f = fileOf(P && P.cur); if (!f) return; f.code = v; P.at = Date.now(); saveAll(); if (ed.errLine) ed.markError(0); },
  onCursor: (ln, col) => { if (!P || !P.cur) return; const l = langOf(P.cur), [n, c] = INFO[l] || INFO.txt; $('#status').innerHTML = `<span><i style="background:${c}"></i>${n}</span><span>Linha ${ln}, coluna ${col}</span><span class="sp"></span><span>${P.files.length} ${P.files.length === 1 ? 'arquivo' : 'arquivos'}</span>`; },
  onFocus: () => showKeys(), onBlur: () => setTimeout(() => { if (document.activeElement !== ed.ta) hideKeys(); }, 80),
  onKey: e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); openFind(); } }
});
ed.ta.placeholder = 'Comece a escrever aqui...';
function applySettings() {
  document.documentElement.style.setProperty('--fs', settings.fs + 'px');
  ed.setWrap(settings.wrap);
  ide.classList.toggle('noside', !settings.side); ide.classList.toggle('noout', !settings.out);
}
function setView(v) {
  ide.dataset.view = v;
  $$('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  if (v !== 'code') hideKeys();
}
function openProject(id) {
  P = projects.find(p => p.id === id); if (!P) return;
  P.open = (P.open || []).filter(n => fileOf(n)); if (!P.cur || !fileOf(P.cur)) P.cur = P.open[0] || (P.files[0] && P.files[0].name) || null;
  if (P.cur && !P.open.includes(P.cur)) P.open.push(P.cur);
  app.dataset.screen = 'editor'; stopNova(); closeModal();
  $('#pname').textContent = P.name; $('#find').hidden = true;
  resetOut(); renderFiles(); openFile(P.cur, true); setView(P.cur ? 'code' : 'files');
  history.pushState({ sn: 'ed' }, '');
}
function closeProject() {
  if (!P) return; saveAll(true); killWorker(); P = null; app.dataset.screen = 'home'; hideKeys(); renderHome(); startNova();
}
function renderFiles() {
  const list = P.files.slice().sort((a, b) => a.name.localeCompare(b.name));
  $('#flist').innerHTML = list.length ? list.map(f => `<li class="${f.name === P.cur ? 'on' : ''}"><button class="fbtn" data-f="${esc(f.name)}">${badge(langOf(f.name))}<span>${esc(f.name)}</span></button><button class="ib sm fmore" data-fm="${esc(f.name)}" aria-label="Opções do arquivo">${DOTS}</button></li>`).join('')
    : `<li style="padding:16px;color:var(--dim);display:block">Nenhum arquivo ainda. Toque em <b>+</b> para criar.</li>`;
  $$('[data-f]', $('#flist')).forEach(b => b.onclick = () => { openFile(b.dataset.f); if (!PC.matches) setView('code'); });
  $$('[data-fm]', $('#flist')).forEach(b => b.onclick = () => fileMenu(fileOf(b.dataset.fm)));
  renderTabs();
}
function renderTabs() {
  $('#tabs').innerHTML = P.open.map(n => { const c = (INFO[langOf(n)] || INFO.txt)[1]; return `<div class="tab" role="tab" tabindex="0" aria-selected="${n === P.cur}" data-t="${esc(n)}"><i style="background:${c}"></i>${esc(n)}<button class="x" data-tx="${esc(n)}" aria-label="Fechar ${esc(n)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`; }).join('');
  $('#tabs').hidden = !P.open.length;
  $$('[data-t]', $('#tabs')).forEach(t => t.onclick = e => { if (!e.target.closest('[data-tx]')) openFile(t.dataset.t); });
  $$('[data-tx]', $('#tabs')).forEach(b => b.onclick = () => closeTab(b.dataset.tx));
  const on = $('.tab[aria-selected=true]'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function openFile(name, first) {
  const f = name && fileOf(name);
  $('#emptyEd').hidden = !!f; $('#edHost').style.display = f ? '' : 'none'; $('#status').style.display = f ? '' : 'none';
  if (!f) { P.cur = null; renderTabs(); return; }
  P.cur = name; if (!P.open.includes(name)) P.open.push(name);
  ed.load(f.code, langOf(name)); if (!first) saveAll();
  $$('#flist li').forEach(li => { const b = li.querySelector('[data-f]'); li.classList.toggle('on', !!b && b.dataset.f === name); });
  renderTabs(); if (!$('#find').hidden) countFind();
}
function closeTab(n) {
  const i = P.open.indexOf(n); if (i < 0) return; P.open.splice(i, 1);
  if (P.cur === n) openFile(P.open[Math.max(0, i - 1)] || null); else renderTabs();
  saveAll();
}
const badName = (n, except) => {
  if (!n) return 'Escreva o nome do arquivo.';
  if (/[\\:*?"<>|]/.test(n) || n.startsWith('/') || n.endsWith('/')) return 'Esse nome tem um sinal que não pode.';
  if (!/\.\w+$/.test(n)) return 'Coloque a extensão no final, tipo .html, .py ou .js';
  if (P.files.some(f => f.name.toLowerCase() === n.toLowerCase() && f.name !== except)) return 'Já existe um arquivo com esse nome.';
  return '';
};
const BASES = { '.html': 'pagina', '.css': 'estilo', '.js': 'script', '.py': 'programa', '.lua': 'script', '.zelt': 'site', '.json': 'dados', '.md': 'leia-me', '.txt': 'notas', '.ts': 'codigo', '.java': 'Main', '.cpp': 'main', '.cs': 'Programa' };
function newFile() {
  if (!P) return;
  modal('Novo arquivo', `<label>Nome do arquivo<input id="nfName" placeholder="exemplo.py" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div class="chips">${Object.keys(BASES).map(x => `<button data-x="${x}">${x}</button>`).join('')}</div><div class="err-t" id="nfErr"></div>`,
    [{ label: 'Cancelar' }, { label: 'Criar', cls: 'pri', fn: m => { const n = $('#nfName', m).value.trim(); const e = badName(n); if (e) { $('#nfErr', m).textContent = e; return false; } P.files.push({ name: n, code: starter(n) }); P.at = Date.now(); saveAll(true); renderFiles(); openFile(n); setView('code'); setTimeout(() => ed.ta.focus(), 120); } }],
    m => $$('[data-x]', m).forEach(b => b.onclick = () => { const i = $('#nfName', m); const base = i.value.trim().replace(/\.\w*$/, '') || BASES[b.dataset.x]; i.value = base + b.dataset.x; i.focus(); }));
}
function starter() { return ''; } // arquivo novo sempre vazio
function fileMenu(f) {
  menu(f.name, [
    { label: '✏️ Renomear', fn: async () => { const n = await ask('Renomear arquivo', 'Nome', f.name, 'Salvar', v => badName(v, f.name)); if (!n || n === f.name) return; const old = f.name; f.name = n; P.open = P.open.map(x => x === old ? n : x); if (P.cur === old) P.cur = n; saveAll(true); renderFiles(); if (P.cur === n) openFile(n); } },
    { label: '📑 Duplicar', fn: () => { let n = f.name.replace(/(\.\w+)$/, '-copia$1'), i = 2; while (fileOf(n)) n = f.name.replace(/(\.\w+)$/, `-copia${i++}$1`); P.files.push({ name: n, code: f.code }); saveAll(true); renderFiles(); } },
    { label: '⬇️ Baixar este arquivo', fn: () => download(f.name, f.code) },
    { label: '🗑️ Apagar', del: true, fn: () => confirmDel('Apagar arquivo?', `O arquivo <b>${esc(f.name)}</b> vai sumir para sempre.`, () => { P.files = P.files.filter(x => x !== f); if (P.open.includes(f.name)) closeTab(f.name); saveAll(true); renderFiles(); }) }
  ]);
}

/* ---------- buscar e trocar ---------- */
function openFind() { if (!P || !P.cur) return; $('#find').hidden = false; const sel = ed.ta.value.slice(ed.ta.selectionStart, ed.ta.selectionEnd); if (sel && !sel.includes('\n')) $('#fq').value = sel; $('#fq').focus(); $('#fq').select(); countFind(); }
function matches() { const q = $('#fq').value; if (!q) return []; const v = ed.value.toLowerCase(), k = q.toLowerCase(), out = []; let i = v.indexOf(k); while (i >= 0) { out.push(i); i = v.indexOf(k, i + k.length); } return out; }
function countFind() { const n = matches().length; $('#fcount').textContent = $('#fq').value ? (n ? `${n} ${n === 1 ? 'achado' : 'achados'}` : 'nada') : ''; }
function findNext() { const q = $('#fq').value, ms = matches(); if (!ms.length) { countFind(); return; } const from = ed.ta.selectionEnd, i = ms.find(x => x >= from) ?? ms[0]; ed.select(i, i + q.length); }
$('#fq').addEventListener('input', countFind);
$('#fq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findNext(); } if (e.key === 'Escape') $('#fClose').click(); });
$('#fNext').onclick = findNext;
$('#fRep').onclick = () => { const q = $('#fq').value, ta = ed.ta; if (q && ta.value.slice(ta.selectionStart, ta.selectionEnd).toLowerCase() === q.toLowerCase()) ed.insert($('#fr').value); findNext(); countFind(); };
$('#fAll').onclick = () => { const q = $('#fq').value; if (!q) return; const n = matches().length; if (!n) return; const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); const r = $('#fr').value; ed.ta.focus(); ed.ta.select(); ed.insert(ed.value.replace(re, () => r)); countFind(); toast(`Troquei ${n}`); };
$('#fClose').onclick = () => { $('#find').hidden = true; ed.ta.focus(); };

/* ---------- teclado de símbolos (celular) ---------- */
const touch = matchMedia('(pointer: coarse)');
function showKeys() {
  if (PC.matches || !touch.matches || !P || !P.cur) return;
  const k = $('#keys'), keys = SNEditor.keysFor(langOf(P.cur));
  k.innerHTML = `<button class="w" data-k="undo" aria-label="Desfazer">↶</button><button class="w" data-k="left" aria-label="Esquerda">←</button><button class="w" data-k="right" aria-label="Direita">→</button>` + keys.map(x => `<button data-k="${esc(x)}">${x === '⇥' ? '⇥ Tab' : esc(x)}</button>`).join('') + `<button class="w run" data-k="run">▶ Rodar</button><button class="w" data-k="hide" aria-label="Fechar teclado">⌄</button>`;
  k.hidden = false; app.classList.add('kb'); placeKeys();
}
function hideKeys() { $('#keys').hidden = true; app.classList.remove('kb'); }
function placeKeys() { const k = $('#keys'); if (k.hidden) return; const vv = window.visualViewport; k.style.bottom = (vv ? Math.max(0, innerHeight - (vv.height + vv.offsetTop)) : 0) + 'px'; }
$('#keys').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b) return; e.preventDefault();
  const k = b.dataset.k, ta = ed.ta;
  if (k === 'hide') { ta.blur(); return; }
  if (k === 'run') { ta.blur(); run(); return; }
  if (k === 'undo') { document.execCommand('undo'); return; }
  if (k === 'left' || k === 'right') { const p = Math.max(0, Math.min(ta.value.length, ta.selectionStart + (k === 'left' ? -1 : 1))); ta.setSelectionRange(p, p); return; }
  if (k === '⇥') { ed.insert('    '); return; }
  const pairs = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
  if (pairs[k]) { const s = ta.selectionStart, sel = ta.value.slice(s, ta.selectionEnd); ed.insert(k + sel + pairs[k]); ta.setSelectionRange(s + 1 + sel.length, s + 1 + sel.length); return; }
  if (k === 'f"') { ed.insert('f""'); const p = ta.selectionStart - 1; ta.setSelectionRange(p, p); return; }
  ed.insert(k);
});

/* ---------- rodar ---------- */
let worker = null, runT = 0, lastRun = null, errCount = 0;
const con = $('#con'), obody = $('#obody');
let frame = $('#frame');
// troca o iframe inteiro (mudar o srcdoc cria um passo no histórico e estraga o botão voltar)
function setFrame(html) { const n = frame.cloneNode(false); n.removeAttribute('srcdoc'); if (html != null) n.srcdoc = html; n.hidden = html == null; frame.replaceWith(n); frame = n; }
function resetOut() { killWorker(); if (frame.hasAttribute('srcdoc') || !frame.hidden) setFrame(null); con.hidden = true; con.innerHTML = ''; $('#hint').hidden = false; obody.classList.remove('site'); $('#outTitle').textContent = 'Resultado'; setErr(0); lastRun = null; }
function setErr(n) { errCount = n; $('#errc').textContent = n; $('#errc').hidden = !n; }
function line(t, s) { const d = document.createElement('div'); d.className = 'l ' + t; d.textContent = s; con.appendChild(d); con.scrollTop = con.scrollHeight; }
const sys = s => line('sys', s);
function explain(kind, msg) {
  const m = String(msg), k = String(kind); let t = '';
  if (/IndentationError/.test(k)) t = 'Os espaços no começo da linha estão errados. No Python, o que fica "dentro" de um if, for ou def precisa de 4 espaços.';
  else if (/NameError|ReferenceError/.test(k) || /is not defined/.test(m)) t = 'Você usou um nome que não existe. Confira se escreveu certo (maiúsculas contam!) ou se criou a variável antes.';
  else if (/SyntaxError/.test(k) || /unexpected|invalid syntax|expected/i.test(m)) t = 'Tem algo escrito errado nessa linha: pode faltar fechar um parêntese, aspas, chaves ou dois-pontos.';
  else if (/TypeError/.test(k)) t = 'Você misturou tipos diferentes, tipo somar texto com número. No Python, use str() ou int() para converter.';
  else if (/ZeroDivision/.test(k)) t = 'Não dá para dividir por zero.';
  else if (/IndexError/.test(k)) t = 'Você tentou pegar uma posição da lista que não existe. Lembre: a primeira posição é 0.';
  else if (/Tempo/.test(k)) t = 'O programa demorou demais. Será que tem um laço que nunca termina?';
  return t ? `<br><span class="tip">💡 ${t}</span>` : '';
}
function errBox(kind, msg, ln, file) {
  setErr(errCount + 1); con.hidden = false;
  const d = document.createElement('div'); d.className = 'err';
  d.innerHTML = `<b>${esc(kind)}</b>${ln ? ` na linha <b>${ln}</b>` : ''}${file ? ` de <b>${esc(file)}</b>` : ''}<br>${esc(msg)}${explain(kind, msg)}${ln && file ? `<br><button>Ir para a linha ${ln}</button>` : ''}`;
  const b = d.querySelector('button'); if (b) b.onclick = () => { if (P.cur !== file) openFile(file); setView('code'); setTimeout(() => { ed.goLine(ln); ed.markError(ln); }, 50); };
  con.appendChild(d); con.scrollTop = con.scrollHeight;
  if (file && file === P.cur && ln) ed.markError(ln);
}
function showOut() { if (PC.matches) { if (!settings.out) { settings.out = true; saveSettings(); applySettings(); } } else setView('out'); }
function killWorker() { if (worker) { worker.terminate(); worker = null; } clearTimeout(runT); $('#runBtn').classList.remove('busy'); }

function run() {
  if (!P) return;
  saveAll(true); ed.markError(0);
  const f = P.cur && fileOf(P.cur);
  if (!f) { toast('Abra um arquivo para rodar'); return; }
  const l = langOf(f.name), html = P.files.find(x => langOf(x.name) === 'html');
  showOut();
  if (l === 'html') return runWeb(f.name);
  if (l === 'zelt') return runZelt(f);
  if ((l === 'css' || l === 'js') && html) return runWeb(fileOf('index.html') ? 'index.html' : html.name);
  if (l === 'js' || l === 'py' || l === 'lua') return runConsole(l, f, []);
  resetOut(); $('#hint').hidden = true; con.hidden = false;
  const [nome] = INFO[l] || INFO.txt;
  if (l === 'css') { sys('Esse é um arquivo de estilo (CSS). Para ver ele funcionando, crie um index.html que use ele:'); sys(`<link rel="stylesheet" href="${f.name}">`); return; }
  if (l === 'md' || l === 'txt' || l === 'json') { sys(`${nome} não é um programa, é um arquivo de ${l === 'json' ? 'dados' : 'texto'}. Ele fica guardado no projeto.`); return; }
  sys(`🎨 ${nome} fica colorido aqui no Supernova, mas o navegador não consegue rodar ${nome}.`);
  sys('Aqui dá para rodar: sites (HTML, CSS e JavaScript), Python, JavaScript, Lua e Zelt.');
}

/* sites: junta o HTML com os arquivos CSS e JS do projeto */
const BRIDGE = `<script>(function(){var P=function(t,a){try{parent.postMessage({sn:1,t:t,s:Array.prototype.map.call(a,function(x){try{return typeof x==='object'&&x!==null?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ')},'*')}catch(e){}};['log','info','warn','error'].forEach(function(k){var o=console[k];console[k]=function(){P(k,arguments);o&&o.apply(console,arguments)}});window.addEventListener('error',function(e){parent.postMessage({sn:1,t:'err',s:e.message,line:e.lineno,file:e.filename||''},'*')});window.addEventListener('unhandledrejection',function(e){parent.postMessage({sn:1,t:'err',s:String(e.reason)},'*')});document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href');if(h&&!/^(https?:|mailto:|tel:|#|javascript:|data:)/i.test(h)){e.preventDefault();parent.postMessage({sn:1,t:'nav',s:h},'*')}},true)})();<\/script>`;
const findRef = ref => { try { ref = decodeURI(String(ref).replace(/^\.\//, '').split(/[?#]/)[0]); } catch (e) {} return fileOf(ref); };
function buildSite(page) {
  const f = fileOf(page); let h = f ? f.code : '';
  h = h.replace(/<link\b[^>]*>/gi, all => { if (!/stylesheet/i.test(all)) return all; const m = all.match(/href=["']([^"']+)["']/i); const c = m && findRef(m[1]); return c ? `<style>\n${c.code.replace(/<\/style/gi, '<\\/style')}\n</style>` : all; });
  h = h.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (all, a, src, b) => { const c = findRef(src); if (!c) return all; const mod = /type=["']module["']/i.test(a + b); return `<script${mod ? ' type="module"' : ''}>${c.code.replace(/<\/script/gi, '<\\/script')}\n//# sourceURL=${c.name}\n<\/script>`; });
  h = h.replace(/(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi, (all, a, src, b) => { const c = findRef(src); return c && /\.svg$/i.test(c.name) ? a + 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c.code) + b : all; });
  return /<head[^>]*>/i.test(h) ? h.replace(/<head[^>]*>/i, m => m + BRIDGE) : BRIDGE + h;
}
function runWeb(page) {
  resetOut(); $('#hint').hidden = true; obody.classList.add('site');
  $('#outTitle').textContent = '🌐 ' + page; lastRun = { kind: 'web', page };
  setFrame(buildSite(page));
}
function runZelt(f) {
  resetOut(); $('#hint').hidden = true; lastRun = { kind: 'zelt', file: f.name }; $('#outTitle').textContent = '✨ ' + f.name;
  const r = window.Zelt.compile(f.code);
  if (!r.ok) { errBox('Erro na Zelt', r.error.t.replace(/`/g, '') + (r.error.x ? ' — ' + r.error.x.replace(/`/g, '') : ''), r.error.line, f.name); return; }
  obody.classList.add('site');
  setFrame(r.html.replace(/<head>/i, '<head>' + BRIDGE));
}
addEventListener('message', e => {
  const fullF = $('.full iframe');
  if (e.source !== frame.contentWindow && !(fullF && e.source === fullF.contentWindow)) return;
  const d = e.data; if (!d || !d.sn || !P) return;
  if (d.t === 'nav') { const f = findRef(d.s); if (f && langOf(f.name) === 'html') { if (fullF) { const n = fullF.cloneNode(false); n.srcdoc = buildSite(f.name); fullF.replaceWith(n); } else runWeb(f.name); } else { sys(`Não achei o arquivo "${d.s}" no projeto.`); con.hidden = false; } return; }
  con.hidden = false;
  if (d.t === 'err') { const file = String(d.file || '').replace(/^.*\//, ''); const ok = !!fileOf(file); errBox('Erro no JavaScript', d.s, ok ? d.line : 0, ok ? file : ''); return; }
  line(d.t === 'error' ? 'e' : d.t === 'warn' ? 'w' : 'o', d.s);
});

/* Python, JavaScript e Lua rodam num "worker" separado (se travar, o app não trava) */
function runConsole(l, f, inputs) {
  resetOut(); $('#hint').hidden = true; con.hidden = false; lastRun = { kind: 'con', file: f.name };
  $('#outTitle').textContent = ({ py: '🐍 ', js: '⚡ ', lua: '🌙 ' })[l] + f.name;
  $('#runBtn').classList.add('busy');
  let w; try { w = new Worker(l === 'py' ? 'workers/py.js' : l === 'lua' ? 'workers/lua.js' : 'workers/js.js', l === 'py' ? { type: 'module' } : undefined); } catch (e) { errBox('Erro', 'Não consegui começar: ' + e.message); killWorker(); return; }
  worker = w; let started = l !== 'py', lastQ = '', n = 0;
  const limit = () => { clearTimeout(runT); runT = setTimeout(() => { if (worker !== w) return; killWorker(); errBox('Tempo', 'O programa demorou demais e foi parado.'); }, l === 'py' ? 20000 : 8000); };
  if (l === 'py') { sys('Carregando o Python... (na primeira vez demora um pouquinho e precisa de internet)'); runT = setTimeout(() => { if (worker === w && !started) { killWorker(); errBox('Python', 'O Python demorou demais para carregar. Confira a internet e tente de novo.'); } }, 60000); }
  else limit();
  w.onmessage = e => {
    const d = e.data; if (worker !== w) return;
    if (d.t === 'ready') { if (!started) { started = true; con.innerHTML = ''; limit(); w.postMessage({ code: f.code, input: inputs }); } return; }
    if (d.t === 'fatal') { killWorker(); errBox('Python', 'Não deu para carregar o Python. Confira se tem internet e tente de novo.'); return; }
    if (d.t === 'out') { for (const [t, s] of d.l) { if (t === 'q') lastQ = s; if (++n < 3000) line(t, s); } return; }
    if (d.t === 'done') { killWorker(); const ok = document.createElement('div'); ok.className = 'ok'; ok.textContent = '✔ Terminou'; con.appendChild(ok); con.scrollTop = con.scrollHeight; return; }
    if (d.t === 'err') {
      killWorker();
      if (d.kind === 'SemEntrada') { // o programa pediu uma resposta: pergunta e roda de novo com ela
        ask('O programa está perguntando', esc(lastQ || 'Digite uma resposta:'), '', 'Enviar', () => '').then(v => { if (v === null) { sys('Parado: você não respondeu.'); return; } runConsole(l, f, inputs.concat([v])); });
        return;
      }
      errBox(d.kind || 'Erro', d.msg, d.line, f.name);
    }
  };
  w.onerror = ev => { ev.preventDefault(); if (worker !== w) return; killWorker(); errBox('Erro', ev.message || 'Algo deu errado.'); };
  if (l !== 'py') w.postMessage({ code: f.code, input: inputs });
}

/* tela cheia */
function fullScreen() {
  if (frame.hidden) { toast('Rode um site primeiro'); return; }
  const d = document.createElement('div'); d.className = 'full';
  d.innerHTML = `<iframe sandbox="allow-scripts allow-modals allow-forms allow-popups allow-popups-to-escape-sandbox" title="Seu site"></iframe><button class="fx">✕ Fechar</button>`;
  d.querySelector('iframe').srcdoc = frame.srcdoc; document.body.appendChild(d);
  d.querySelector('.fx').onclick = () => history.back();
  history.pushState({ sn: 'full' }, '');
}

/* ---------- baixar e trazer arquivos ---------- */
function download(name, data, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' }));
  a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.parentNode && a.parentNode.removeChild(a); }, 1500); toast('⬇️ Baixei ' + name);
}
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
function makeZip(files) {
  const enc = new TextEncoder(), parts = [], cent = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), data = enc.encode(f.code), crc = CRC(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(h.buffer, nm, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cent.push(c.buffer, nm); off += 30 + nm.length + data.length;
  }
  const csize = cent.reduce((s, b) => s + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cent, e.buffer], { type: 'application/zip' });
}
async function readZip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder(), out = [];
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const meth = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
    const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u8.subarray(ds, ds + csz);
    let data; if (meth === 0) data = raw; else if (meth === 8) data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); else continue;
    if (data.length > 2e6 || data.subarray(0, 4000).includes(0)) continue; // só arquivos de texto
    out.push({ name, code: dec.decode(data) });
  }
  const top = out.length && out[0].name.includes('/') ? out[0].name.split('/')[0] + '/' : '';
  if (top && out.every(f => f.name.startsWith(top))) out.forEach(f => { f.name = f.name.slice(top.length); });
  return out;
}
function downloadZip(p) { if (!p.files.length) { toast('Esse projeto não tem arquivos'); return; } download((p.name.replace(/[\\/:*?"<>|]/g, '') || 'projeto') + '.zip', makeZip(p.files)); }
let fileMode = 'home';
async function readFiles(list) {
  const got = [];
  for (const file of list) {
    if (/\.zip$/i.test(file.name)) { try { got.push(...await readZip(await file.arrayBuffer())); } catch (e) { toast('Não consegui abrir ' + file.name); } continue; }
    if (file.size > 2e6) { toast(file.name + ' é grande demais'); continue; }
    const txt = await file.text(); if (txt.slice(0, 4000).includes('\u0000')) { toast(file.name + ' não é um arquivo de texto'); continue; }
    got.push({ name: file.name, code: txt });
  }
  return got;
}
$('#fileIn').addEventListener('change', async e => {
  const list = [...e.target.files]; e.target.value = ''; if (!list.length) return;
  if (fileMode === 'home' && list.length === 1 && /\.json$/i.test(list[0].name)) {
    try { const j = JSON.parse(await list[0].text()); if (j && j.supernova && Array.isArray(j.projects)) { let n = 0; for (const p of j.projects) { if (!p || !Array.isArray(p.files)) continue; p.id = uid(); p.at = p.at || Date.now(); projects.push(p); n++; } saveAll(true); renderHome(); toast(`Backup: ${n} ${n === 1 ? 'projeto trazido' : 'projetos trazidos'}`); return; } } catch (er) {}
  }
  const got = await readFiles(list); if (!got.length) return;
  const msg = `${got.length} ${got.length === 1 ? 'arquivo trazido' : 'arquivos trazidos'}`;
  if (fileMode === 'home') {
    const p = { id: uid(), name: list.length === 1 ? list[0].name.replace(/\.[^.]+$/, '') : 'Projeto trazido', at: Date.now(), files: got, open: [], cur: null };
    const main = got.find(f => /(^|\/)index\.html$/i.test(f.name)) || got[0]; p.open = [main.name]; p.cur = main.name;
    projects.push(p); saveAll(true); openProject(p.id); toast(msg);
  } else if (P) {
    let last = null; for (const g of got) { let n = g.name, i = 2; while (fileOf(n)) n = g.name.replace(/(\.\w+)$/, `-${i++}$1`); P.files.push({ name: n, code: g.code }); last = n; }
    saveAll(true); renderFiles(); if (last) { openFile(last); setView('code'); } toast(msg);
  }
});

/* ---------- botões ---------- */
$('#newBtn').onclick = newProject;
$('#importBtn').onclick = () => { fileMode = 'home'; $('#fileIn').click(); };
$('#backupBtn').onclick = () => menu('Backup', [
  { label: '💾 Salvar backup de todos os projetos', fn: () => { if (!projects.length) { toast('Nenhum projeto ainda'); return; } download('supernova-backup.json', JSON.stringify({ supernova: 2, at: Date.now(), projects }), 'application/json'); } },
  { label: '📂 Trazer backup ou arquivos (.json, .zip, código)', fn: () => { fileMode = 'home'; $('#fileIn').click(); } }
]);
$('#backBtn').onclick = () => history.back();
$('#pname').onclick = async () => { const n = await ask('Renomear projeto', 'Nome', P.name, 'Salvar'); if (n) { P.name = n; $('#pname').textContent = n; saveAll(true); } };
$('#runBtn').onclick = run;
$('#reloadBtn').onclick = () => { if (!lastRun) return run(); if (lastRun.kind === 'web') return runWeb(lastRun.page); const f = fileOf(lastRun.file); if (!f) return run(); if (lastRun.kind === 'zelt') runZelt(f); else runConsole(langOf(f.name), f, []); };
$('#fullBtn').onclick = fullScreen;
$('#clearBtn').onclick = () => { con.innerHTML = ''; con.hidden = true; setErr(0); if (frame.hidden) $('#hint').hidden = false; };
$('#addFile').onclick = newFile; $('#emptyAdd').onclick = newFile;
$('#upFile').onclick = () => { fileMode = 'project'; $('#fileIn').click(); };
$('#sideBtn').onclick = () => { settings.side = !settings.side; saveSettings(); applySettings(); };
$('#outBtn').onclick = () => { settings.out = !settings.out; saveSettings(); applySettings(); };
$$('#seg button').forEach(b => b.onclick = () => setView(b.dataset.v));
$('#moreBtn').onclick = () => menu('Opções', [
  { label: '🔎 Buscar e trocar', fn: openFind },
  { label: '➕ Novo arquivo', fn: newFile },
  { label: `🔠 Letra maior (${Math.min(24, settings.fs + 1)})`, fn: () => { settings.fs = Math.min(24, settings.fs + 1); saveSettings(); applySettings(); } },
  { label: `🔡 Letra menor (${Math.max(10, settings.fs - 1)})`, fn: () => { settings.fs = Math.max(10, settings.fs - 1); saveSettings(); applySettings(); } },
  { label: settings.wrap ? '↔️ Não quebrar linhas compridas' : '↩️ Quebrar linhas compridas', fn: () => { settings.wrap = !settings.wrap; saveSettings(); applySettings(); } },
  { label: '💬 Comentar / descomentar linha (Ctrl + /)', fn: () => ed.toggleComment() },
  { label: '⬇️ Baixar este arquivo', fn: () => { const f = P.cur && fileOf(P.cur); if (f) download(f.name, f.code); } },
  { label: '📦 Baixar o projeto (.zip)', fn: () => downloadZip(P) },
  { label: '✏️ Renomear projeto', fn: () => $('#pname').click() }
]);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').hidden) { closeModal(); return; }
  if (app.dataset.screen !== 'editor') return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveAll(true); toast('Salvo 💾'); }
});
// botão voltar do celular
addEventListener('popstate', () => {
  const full = $('.full'); if (full) { full.parentNode.removeChild(full); return; }
  if (!$('#modal').hidden) { closeModal(); if (app.dataset.screen === 'editor') history.pushState({ sn: 'ed' }, ''); return; }
  if (app.dataset.screen === 'editor') closeProject();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && P) saveAll(true); });
PC.addEventListener('change', () => { hideKeys(); setView(ide.dataset.view); });

/* ---------- altura com teclado aberto ---------- */
const vv = window.visualViewport;
function fit() { const h = vv ? vv.height : innerHeight; document.documentElement.style.setProperty('--app-h', h + 'px'); if (vv) app.style.top = vv.offsetTop + 'px'; placeKeys(); }
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
addEventListener('resize', fit);

/* ---------- instalar como app ---------- */
let deferredPrompt = null;
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) $('#installBtn').hidden = true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; });
addEventListener('appinstalled', () => { $('#installBtn').hidden = true; toast('Supernova Code instalado!'); });
$('#installBtn').onclick = async () => {
  if (deferredPrompt) { deferredPrompt.prompt(); await deferredPrompt.userChoice.catch(() => {}); deferredPrompt = null; return; }
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) modal('Instalar no iPhone', `<ol><li>Toque no botão <b>Compartilhar</b> do Safari.</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li></ol>`, [{ label: 'Entendi', cls: 'pri' }]);
  else modal('Instalar', `<ol><li>No <b>celular</b>: toque no menu <b>⋮</b> do Chrome e escolha <b>Instalar app</b>.</li><li>No <b>computador</b>: clique no ícone de instalar na barra de endereço, ou em <b>⋮ → Transmitir, salvar e compartilhar → Instalar página como app</b>.</li></ol>`, [{ label: 'Entendi', cls: 'pri' }]);
};
if ('serviceWorker' in navigator && location.protocol !== 'file:') { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }

/* ---------- supernova animada ---------- */
const nc = $('#nova'), nctx = nc.getContext('2d'), NS = Nova.create(11);
let raf = 0; const t0 = performance.now(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawNova(now) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = nc.clientWidth, H = nc.clientHeight; if (!W || !H) return;
  if (nc.width !== Math.round(W * dpr) || nc.height !== Math.round(H * dpr)) { nc.width = Math.round(W * dpr); nc.height = Math.round(H * dpr); }
  nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const wide = W > 760, cx = wide ? W * .72 : W * .62, cy = wide ? H * .45 : H * .34, R = Math.min(wide ? H * .55 : H * .42, wide ? W * .3 : W * .62);
  Nova.draw(nctx, W, H, (now - t0) / 1000, NS, cx, cy, R);
}
function loopNova(now) { drawNova(now); raf = requestAnimationFrame(loopNova); }
function startNova() { cancelAnimationFrame(raf); if (still) drawNova(performance.now() + 4000); else raf = requestAnimationFrame(loopNova); }
function stopNova() { cancelAnimationFrame(raf); }
document.addEventListener('visibilitychange', () => { if (document.hidden) stopNova(); else if (app.dataset.screen === 'home') startNova(); });

applySettings(); renderHome(); fit(); startNova();
window.__sn = { get P() { return P; }, run, openProject, openFile, projects: () => projects, ed };
})();

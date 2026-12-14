/* StudyFlow: agenda de estudos conectada ao Google Classroom */
{
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const noAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Dados ---------- */
const KEY = 'sf.v1';
const DEF = { courses: [], tasks: [], anns: [], hidden: [], lastSync: 0, clientId: '', name: '', photo: '', autoAdd: true };
let S;
try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = { ...DEF }; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- Datas ---------- */
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diffDays = k => Math.round((parseKey(k) - today()) / 864e5);
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function dueLabel(k) {
  if (!k) return 'Sem prazo';
  const n = diffDays(k);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Amanhã';
  if (n === -1) return 'Ontem';
  if (n < 0) return `Atrasada ${-n} dias`;
  if (n < 7) return SEM[parseKey(k).getDay()].replace(/^./, c => c.toUpperCase());
  const d = parseKey(k); return `${d.getDate()} ${MES[d.getMonth()].slice(0, 3)}`;
}
const longDate = k => { const d = parseKey(k); return `${SEM[d.getDay()]}, ${d.getDate()} de ${MES[d.getMonth()]}`; };

/* ---------- Cores das turmas ---------- */
const PAL = [['#14b8a6', '#0e7490'], ['#8b5cf6', '#4f46e5'], ['#f59e0b', '#ea580c'], ['#fb7185', '#db2777'], ['#38bdf8', '#2563eb'], ['#84cc16', '#15803d'], ['#e879f9', '#9333ea'], ['#facc15', '#ca8a04']];
const course = id => S.courses.find(c => c.id === id);
const colorOf = id => { const c = course(id); return PAL[(c ? c.color : 0) % PAL.length]; };
const courseName = id => (course(id) || {}).name || 'Pessoal';
const DECO = [
  '<path d="M12 20l-8-4V6l8 4 8-4v10z M12 10v10"/>',
  '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',
  '<path d="M5 19l4-14h6l4 14M8 13h8"/>',
  '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
  '<path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-6"/>',
  '<path d="M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z"/>'
];

/* ---------- Leitura de datas nos avisos ---------- */
const MESN = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
const DIAN = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
function typeOf(s) {
  if (/\b(prova|avaliacao|avaliacoes|teste|simulado|recuperacao|p1|p2)\b/.test(s)) return 'prova';
  if (/\b(trabalho|seminario|projeto|apresentacao|maquete|redacao)\b/.test(s)) return 'trabalho';
  if (/\b(entreg\w*|licao|atividade|atividades|exercicio\w*|tarefa\w*|prazo|ate o dia|ate dia|para o dia|para dia|postar|enviar)\b/.test(s)) return 'tarefa';
  return null;
}
function detectDates(text, baseISO) {
  const base = baseISO ? new Date(baseISO) : new Date(); base.setHours(0, 0, 0, 0);
  const out = [];
  const sentences = String(text).split(/(?<=[.!?;\n])\s+/).map(s => s.trim()).filter(Boolean);
  for (const orig of sentences) {
    const s = noAcc(orig);
    const type = typeOf(s);
    if (!type) continue;
    const found = [];
    const mk = (d, m, y) => {
      let yr = y ? (+y < 100 ? 2000 + +y : +y) : base.getFullYear();
      let dt = new Date(yr, m - 1, d);
      if (dt.getMonth() !== m - 1) return;
      if (!y && dt < addDays(base, -45)) dt = new Date(yr + 1, m - 1, d);
      found.push(dt);
    };
    for (const m of s.matchAll(/\b(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?\b/g)) mk(+m[1], +m[2], m[3]);
    for (const m of s.matchAll(/\b(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g)) mk(+m[1], MESN[m[2]]);
    if (!found.length) for (const m of s.matchAll(/\bdia\s+(\d{1,2})\b(?!\s*(?:\/|de\s))/g)) {
      const d = +m[1]; let dt = new Date(base.getFullYear(), base.getMonth(), d);
      if (d < base.getDate()) dt = new Date(base.getFullYear(), base.getMonth() + 1, d);
      if (d >= 1 && d <= 31) found.push(dt);
    }
    if (!found.length) {
      if (/\bdepois de amanha\b/.test(s)) found.push(addDays(base, 2));
      else if (/\bamanha\b/.test(s)) found.push(addDays(base, 1));
      else if (/\bhoje\b/.test(s)) found.push(new Date(base));
      for (const m of s.matchAll(/\b(proxim[ao]\s+)?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/g)) {
        let n = (DIAN[m[2]] - base.getDay() + 7) % 7 || 7;
        if (m[1] && n < 7 && /proxima semana|semana que vem/.test(s)) n += 7;
        found.push(addDays(base, n));
      }
    }
    const seen = new Set();
    for (const d of found) {
      const k = key(d); if (seen.has(k)) continue; seen.add(k);
      out.push({ date: k, type, text: orig.length > 160 ? orig.slice(0, 157) + '…' : orig });
    }
  }
  return out;
}

/* ---------- Google Classroom ---------- */
const SCOPES = 'openid profile https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.me.readonly https://www.googleapis.com/auth/classroom.announcements.readonly';
let tok = null, tokenClient = null, gisP = null;
try { const t = JSON.parse(sessionStorage.getItem('sf.tok')); if (t && t.exp > Date.now() + 60000) tok = t; } catch (e) {}
function loadGIS() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  if (gisP) return gisP;
  gisP = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = res; s.onerror = () => { gisP = null; rej(new Error('Sem internet para entrar no Google')); };
    document.head.append(s);
  });
  return gisP;
}
function getToken(interactive) {
  if (tok && tok.exp > Date.now() + 60000) return Promise.resolve(tok.v);
  if (!interactive) return Promise.reject(new Error('login'));
  if (!S.clientId) return Promise.reject(new Error('clientId'));
  return loadGIS().then(() => new Promise((res, rej) => {
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: S.clientId, scope: SCOPES,
      callback: r => {
        if (r.error) return rej(new Error(r.error_description || r.error));
        tok = { v: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000 };
        try { sessionStorage.setItem('sf.tok', JSON.stringify(tok)); } catch (e) {}
        res(tok.v);
      },
      error_callback: e => rej(new Error(e.type === 'popup_closed' ? 'Login cancelado' : (e.message || 'Login falhou')))
    });
    tokenClient.requestAccessToken({ prompt: S.lastSync ? '' : 'consent' });
  }));
}
async function api(path, t) {
  const r = await fetch(path.startsWith('http') ? path : 'https://classroom.googleapis.com/v1/' + path, { headers: { Authorization: 'Bearer ' + t } });
  if (r.status === 401) { tok = null; sessionStorage.removeItem('sf.tok'); throw new Error('login'); }
  if (!r.ok) { let m = r.status; try { m = (await r.json()).error.message; } catch (e) {} throw new Error(m); }
  return r.json();
}
async function all(path, field, t) {
  let out = [], pt = '';
  for (let i = 0; i < 10; i++) {
    const j = await api(path + (path.includes('?') ? '&' : '?') + 'pageSize=100' + (pt ? '&pageToken=' + pt : ''), t);
    out = out.concat(j[field] || []);
    if (!(pt = j.nextPageToken)) break;
  }
  return out;
}
function dueKey(w) {
  if (!w.dueDate) return '';
  const { year, month, day } = w.dueDate;
  if (w.dueTime && (w.dueTime.hours != null || w.dueTime.minutes != null)) return key(new Date(Date.UTC(year, month - 1, day, w.dueTime.hours || 0, w.dueTime.minutes || 0)));
  return `${year}-${pad(month)}-${pad(day)}`;
}
function dueTime(w) {
  if (!w.dueDate || !w.dueTime || w.dueTime.hours == null) return '';
  const { year, month, day } = w.dueDate;
  const d = new Date(Date.UTC(year, month - 1, day, w.dueTime.hours || 0, w.dueTime.minutes || 0));
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
let syncing = false;
async function sync(interactive = true) {
  if (syncing) return;
  if (!S.clientId) { if (interactive) { go('ajustes'); toast('Primeiro conecte o Google em Ajustes'); } return; }
  syncing = true; setSync(true);
  try {
    const t = await getToken(interactive);
    try {
      const u = await api('https://www.googleapis.com/oauth2/v3/userinfo', t);
      S.name = u.given_name || u.name || S.name; S.photo = u.picture || S.photo;
    } catch (e) {}
    const cs = await all('courses?studentId=me&courseStates=ACTIVE', 'courses', t);
    const old = new Map(S.courses.map(c => [c.id, c]));
    S.courses = cs.map((c, i) => ({ id: c.id, name: c.name, section: c.section || '', room: c.room || '', link: c.alternateLink, color: old.has(c.id) ? old.get(c.id).color : (S.courses.length + i) % PAL.length }));
    const prev = new Map(S.tasks.map(x => [x.id, x]));
    const tasks = S.tasks.filter(x => x.src === 'manual');
    const anns = [];
    await Promise.all(S.courses.map(async c => {
      const [work, subs, an] = await Promise.all([
        all(`courses/${c.id}/courseWork?courseWorkStates=PUBLISHED`, 'courseWork', t).catch(() => []),
        all(`courses/${c.id}/courseWork/-/studentSubmissions?userId=me`, 'studentSubmissions', t).catch(() => []),
        all(`courses/${c.id}/announcements?announcementStates=PUBLISHED&orderBy=updateTime desc`, 'announcements', t).catch(() => [])
      ]);
      const st = new Map(subs.map(s => [s.courseWorkId, s]));
      for (const w of work) {
        const id = 'c_' + w.id, sub = st.get(w.id), p = prev.get(id);
        const turned = sub && (sub.state === 'TURNED_IN' || sub.state === 'RETURNED');
        const title = w.title || 'Atividade';
        tasks.push({
          id, src: 'classroom', courseId: c.id, title, desc: w.description || '', due: dueKey(w), time: dueTime(w),
          type: typeOf(noAcc(title)) === 'prova' ? 'prova' : (typeOf(noAcc(title)) === 'trabalho' ? 'trabalho' : 'tarefa'),
          link: w.alternateLink, turned: !!turned, late: !!(sub && sub.late),
          done: turned || !!(p && p.doneManual), doneManual: !!(p && p.doneManual), created: w.creationTime
        });
      }
      for (const a of an.slice(0, 40)) {
        const found = detectDates(a.text || '', a.creationTime);
        anns.push({ id: a.id, courseId: c.id, text: a.text || '', created: a.creationTime, link: a.alternateLink, found });
        found.forEach((f, i) => {
          const id = `a_${a.id}_${i}`;
          if (!S.autoAdd || S.hidden.includes(id)) return;
          const p = prev.get(id);
          tasks.push({ id, src: 'aviso', courseId: c.id, title: titleFrom(f), desc: a.text || '', due: f.date, time: '', type: f.type, link: a.alternateLink, done: !!(p && p.done), created: a.creationTime });
        });
      }
    }));
    // avisos adicionados à mão continuam
    for (const x of S.tasks) if (x.src === 'aviso' && !tasks.some(y => y.id === x.id) && x.pinned) tasks.push(x);
    S.tasks = tasks; S.anns = anns.sort((a, b) => (b.created || '').localeCompare(a.created || ''));
    S.lastSync = Date.now(); save();
    toast(`Sincronizado: ${S.courses.length} turmas, ${tasks.filter(x => x.src !== 'manual').length} atividades`);
  } catch (e) {
    if (e.message === 'login') { if (interactive) toast('Entre de novo no Google'); }
    else if (e.message === 'clientId') go('ajustes');
    else toast('Erro: ' + e.message);
  } finally { syncing = false; setSync(false); render(); }
}
function titleFrom(f) {
  const lab = { prova: 'Prova', trabalho: 'Trabalho', tarefa: 'Entrega' }[f.type];
  let t = f.text.replace(/\s+/g, ' ').trim();
  if (t.length > 70) t = t.slice(0, 68) + '…';
  return `${lab}: ${t}`;
}
function setSync(on) {
  $('#syncBtn').classList.toggle('spin', on);
  $('#syncTxt').textContent = on ? 'Sincronizando…' : (S.lastSync ? ago(S.lastSync) : 'Sincronizar');
}
function ago(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'Agora';
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  return `${Math.floor(s / 86400)} d`;
}
function signOut() {
  if (tok && window.google && google.accounts) try { google.accounts.oauth2.revoke(tok.v); } catch (e) {}
  tok = null; sessionStorage.removeItem('sf.tok');
  S.courses = []; S.anns = []; S.tasks = S.tasks.filter(x => x.src === 'manual'); S.name = ''; S.photo = ''; S.lastSync = 0; save();
  toast('Você saiu da conta Google'); render();
}

/* ---------- Interface ---------- */
let tab = 'hoje', calMonth = (() => { const d = today(); d.setDate(1); return d; })(), selDay = key(today()), taskFilter = 'pend', q = '';
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const ICK = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
const typeBadge = t => t.type === 'prova' ? '<span class="badge prova">Prova</span>' : t.type === 'trabalho' ? '<span class="badge trabalho">Trabalho</span>' : '';
function taskRow(t) {
  const [c1] = colorOf(t.courseId);
  const n = t.due ? diffDays(t.due) : null;
  const cls = t.done ? '' : n != null && n < 0 ? 'late' : n != null && n <= 1 ? 'soon' : '';
  return `<div class="task ${t.done ? 'done' : ''}" style="--cc:${t.courseId ? c1 : '#94a3b8'}">
    <button class="chk" data-done="${esc(t.id)}" aria-label="${t.done ? 'Desmarcar' : 'Marcar como feita'}" aria-pressed="${t.done}">${ICK}</button>
    <button class="tb" data-open="${esc(t.id)}"><span class="tt">${esc(t.title)}</span>
      <span class="tm"><span class="chip">${esc(courseName(t.courseId))}</span>${typeBadge(t)}${t.src === 'aviso' ? '<span class="badge aviso">Do mural</span>' : ''}${t.turned ? '<span>Entregue no Classroom</span>' : ''}</span></button>
    <span class="due ${cls}">${dueLabel(t.due)}${t.time && n != null && n >= 0 && n < 2 ? ' ' + t.time : ''}</span></div>`;
}
const listOf = (arr, emptyTitle, emptyText) => arr.length ? `<div class="list">${arr.map(taskRow).join('')}</div>` : `<div class="empty"><b>${emptyTitle}</b>${emptyText}</div>`;
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '').localeCompare(b.time || '');
const pending = () => S.tasks.filter(t => !t.done);
const connectCard = () => `<div class="connect"><h2>Conecte seu Google Classroom</h2><p>As tarefas, provas e avisos das suas turmas aparecem aqui sozinhos, organizados no calendário.</p><div class="btns"><button class="btn pri" data-act="${S.clientId ? 'sync' : 'cfg'}">${S.clientId ? 'Entrar com Google' : 'Configurar conexão'}</button><button class="btn" data-act="new">Adicionar tarefa à mão</button></div></div>`;

function vHoje() {
  const h = new Date().getHours();
  const hi = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  const p = pending().filter(t => t.due).sort(byDue);
  const late = p.filter(t => diffDays(t.due) < 0);
  const tod = p.filter(t => diffDays(t.due) === 0);
  const tom = p.filter(t => diffDays(t.due) === 1);
  const week = p.filter(t => { const n = diffDays(t.due); return n > 1 && n <= 7; });
  const provas = p.filter(t => t.type === 'prova' && diffDays(t.due) >= 0 && diffDays(t.due) <= 14);
  const wk = S.tasks.filter(t => t.due && diffDays(t.due) >= -6 && diffDays(t.due) <= 7);
  const pct = wk.length ? Math.round(wk.filter(t => t.done).length / wk.length * 100) : 0;
  const nx = p.find(t => diffDays(t.due) >= 0);
  const C = 2 * Math.PI * 34;
  let next = '';
  if (nx) {
    const [c1, c2] = colorOf(nx.courseId), n = diffDays(nx.due);
    next = `<div class="next" style="--c1:${c1};--c2:${c2}" data-open="${esc(nx.id)}" role="button" tabindex="0"><small>Próxima entrega · ${esc(courseName(nx.courseId))}</small><h2>${esc(nx.title)}</h2><div class="cd"><span>${n === 0 ? 'É hoje!' : n === 1 ? 'Amanhã' : `Faltam ${n} dias`}</span><span>${longDate(nx.due)}${nx.time ? ' · ' + nx.time : ''}</span></div></div>`;
  }
  const sub = !S.tasks.length ? 'Vamos organizar seus estudos.' : !p.length ? 'Tudo em dia. Bom trabalho!' : tod.length ? `Você tem ${tod.length} entrega${tod.length > 1 ? 's' : ''} para hoje.` : `${p.length} atividade${p.length > 1 ? 's' : ''} pendente${p.length > 1 ? 's' : ''}.`;
  return `<section class="hero"><canvas id="aurora" aria-hidden="true"></canvas>
      <div class="ring" aria-label="Semana ${pct}% concluída"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="34" stroke="rgba(255,255,255,.15)"/><circle cx="42" cy="42" r="34" stroke="url(#rg)" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/><defs><linearGradient id="rg"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs></svg><b>${pct}%</b><small>da semana</small></div>
      <p class="hi">${hi}${S.name ? ', ' + esc(S.name) : ''} · ${longDate(key(today()))}</p><h1>${tod.length ? 'Foco no hoje' : 'Seu dia de estudos'}</h1><p>${sub}</p></section>
    ${!S.lastSync && !S.tasks.length ? connectCard() : ''}
    <div class="stats"><div class="stat t"><b>${week.length + tod.length + tom.length}</b><span>para os próximos 7 dias</span></div><div class="stat g"><b>${provas.length}</b><span>${provas.length === 1 ? 'prova' : 'provas'} em 2 semanas</span></div><div class="stat r"><b>${late.length}</b><span>${late.length === 1 ? 'atrasada' : 'atrasadas'}</span></div></div>
    ${next}
    ${late.length ? `<div class="sec"><h2>Atrasadas</h2><span>${late.length}</span></div>${listOf(late)}` : ''}
    <div class="sec"><h2>Hoje</h2><span>${tod.length || ''}</span></div>${listOf(tod, 'Nada para hoje', 'Aproveite para adiantar o que vem aí.')}
    <div class="sec"><h2>Amanhã</h2><span>${tom.length || ''}</span></div>${listOf(tom, 'Amanhã está livre', 'Nenhuma entrega marcada.')}
    <div class="sec"><h2>Próximos dias</h2><span>${week.length || ''}</span></div>${listOf(week, 'Semana tranquila', 'Nada marcado para os próximos dias.')}`;
}

function vAgenda() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const tk = key(today());
  const by = {};
  for (const t of S.tasks) if (t.due) (by[t.due] = by[t.due] || []).push(t);
  let cells = '';
  for (let i = 0; i < first; i++) cells += '<div class="day out"></div>';
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`, ts = by[k] || [];
    const dots = ts.slice(0, 4).map(t => t.type === 'prova' ? '<i class="p"></i>' : `<i style="--cc:${colorOf(t.courseId)[0]};${t.done ? 'opacity:.35' : ''}"></i>`).join('') + (ts.length > 4 ? `<em>+${ts.length - 4}</em>` : '');
    cells += `<button class="day ${k === tk ? 'now' : ''} ${k < tk ? 'past' : ''}" data-day="${k}" aria-pressed="${k === selDay}" aria-label="${d} de ${MES[m]}, ${ts.length} atividades"><span>${d}</span><div class="dots">${dots}</div></button>`;
  }
  const sel = (by[selDay] || []).sort(byDue);
  return `<div class="ph"><h1>Agenda</h1></div>
    <div class="cal"><div class="calh"><h2>${MES[m]} ${y}</h2><button class="ib" data-cal="-1" aria-label="Mês anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button class="today-btn" data-cal="0">Hoje</button><button class="ib" data-cal="1" aria-label="Próximo mês"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>
    <div class="wk">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}</div><div class="grid">${cells}</div></div>
    <div class="sec"><h2>${longDate(selDay).replace(/^./, c => c.toUpperCase())}</h2><span>${sel.length ? sel.length + ' atividade' + (sel.length > 1 ? 's' : '') : ''}</span></div>
    ${listOf(sel, 'Dia livre', 'Toque no + para marcar algo neste dia.')}`;
}

function vTurmas() {
  if (!S.courses.length) return `<div class="ph"><h1>Turmas</h1></div>${connectCard()}`;
  return `<div class="ph"><h1>Turmas</h1></div><div class="courses">${S.courses.map((c, i) => {
    const [c1, c2] = colorOf(c.id);
    const pend = S.tasks.filter(t => t.courseId === c.id && !t.done && t.due && diffDays(t.due) >= 0).length;
    const av = S.anns.filter(a => a.courseId === c.id).length;
    return `<button class="course" data-course="${esc(c.id)}" style="--c1:${c1};--c2:${c2}"><svg class="deco" viewBox="0 0 24 24">${DECO[i % DECO.length]}</svg><div><h3>${esc(c.name)}</h3>${c.section || c.room ? `<p>${esc([c.section, c.room].filter(Boolean).join(' · '))}</p>` : ''}</div><div class="cnt"><span>${pend} pendente${pend === 1 ? '' : 's'}</span><span>${av} aviso${av === 1 ? '' : 's'}</span></div></button>`;
  }).join('')}</div>`;
}

function vTarefas() {
  let arr = S.tasks.slice();
  if (taskFilter === 'pend') arr = arr.filter(t => !t.done && t.due);
  if (taskFilter === 'done') arr = arr.filter(t => t.done);
  if (taskFilter === 'semprazo') arr = arr.filter(t => !t.due && !t.done);
  if (q) { const n = noAcc(q); arr = arr.filter(t => noAcc(t.title + ' ' + courseName(t.courseId)).includes(n)); }
  arr.sort(byDue); if (taskFilter === 'done') arr.reverse();
  const segs = [['pend', 'Pendentes'], ['semprazo', 'Sem prazo'], ['done', 'Feitas']];
  return `<div class="ph"><h1>Tarefas</h1></div>
    <div class="seg">${segs.map(([k, l]) => `<button data-filter="${k}" aria-pressed="${taskFilter === k}">${l}</button>`).join('')}</div>
    <input class="search" id="q" type="search" placeholder="Buscar tarefa ou matéria" value="${esc(q)}" autocomplete="off">
    <div id="tl">${listOf(arr, 'Nada por aqui', taskFilter === 'done' ? 'As tarefas que você marcar como feitas aparecem aqui.' : 'Nenhuma tarefa nesta lista.')}</div>`;
}

function vAjustes() {
  const origin = location.origin;
  return `<div class="ph"><h1>Ajustes</h1></div>
    <div class="box"><h3>Conta Google</h3>
      ${S.lastSync ? `<p><span class="ok">Conectado</span>${S.name ? ' como ' + esc(S.name) : ''}. Última sincronização: ${new Date(S.lastSync).toLocaleString('pt-BR')}.</p><div class="btns"><button class="btn pri" data-act="sync">Sincronizar agora</button><button class="btn" data-act="out">Sair da conta</button></div>`
        : `<p>Cole abaixo o ID do cliente do Google e toque em Conectar.</p>`}
      <label class="field" style="margin-top:14px">ID do cliente (Client ID)<input id="cid" value="${esc(S.clientId)}" placeholder="123…apps.googleusercontent.com" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
      <button class="btn ${S.lastSync ? '' : 'pri'}" data-act="savecid">${S.lastSync ? 'Salvar ID' : 'Conectar com Google'}</button>
      <details style="margin-top:12px"><summary>Como criar o ID do cliente (uma vez só)</summary>
        <ol class="guide">
          <li>No Chrome, abra <code>console.cloud.google.com</code> e entre com a sua conta.</li>
          <li>Crie um projeto novo com o nome <code>StudyFlow</code>.</li>
          <li>Em <b>APIs e serviços → Biblioteca</b>, procure <b>Google Classroom API</b> e toque em <b>Ativar</b>.</li>
          <li>Em <b>Tela de permissão OAuth</b> (ou <b>Google Auth Platform</b>), escolha <b>Externo</b>, coloque o nome StudyFlow e seu e-mail. Em <b>Público-alvo → Usuários de teste</b>, adicione o e-mail da conta que usa o Classroom.</li>
          <li>Em <b>Credenciais → Criar credenciais → ID do cliente OAuth</b>, escolha <b>Aplicativo da Web</b>.</li>
          <li>Em <b>Origens JavaScript autorizadas</b>, adicione: <code>${esc(origin)}</code></li>
          <li>Toque em <b>Criar</b>, copie o <b>ID do cliente</b> e cole no campo acima.</li>
        </ol></details>
    </div>
    <div class="box"><h3>Ler avisos dos professores</h3><p>O StudyFlow lê o mural das turmas e coloca no calendário as datas de provas, trabalhos e entregas que encontrar.</p>
      <label class="tog">Criar datas automaticamente<input type="checkbox" id="auto" ${S.autoAdd ? 'checked' : ''}></label></div>
    <div class="box"><h3>Seu nome</h3><label class="field">Como quer ser chamado<input id="nm" value="${esc(S.name)}" autocomplete="off"></label></div>
    <div class="box"><h3>Backup</h3><p>Seus dados ficam salvos neste celular. Faça uma cópia para não perder suas tarefas.</p>
      <div class="btns"><button class="btn sm" data-act="exp">Copiar backup</button><button class="btn sm" data-act="imp">Importar backup</button><button class="btn sm danger" data-act="wipe">Apagar tudo</button></div></div>
    <p style="color:var(--dim);font-size:13px;text-align:center;margin-top:20px">StudyFlow · seus dados não saem do seu aparelho</p>`;
}

const VIEWS = { hoje: vHoje, agenda: vAgenda, turmas: vTurmas, tarefas: vTarefas, ajustes: vAjustes };
function render() {
  $('#view').innerHTML = VIEWS[tab]();
  document.querySelectorAll('#nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const av = $('#avatar');
  av.innerHTML = S.photo ? `<img src="${esc(S.photo)}" alt="" referrerpolicy="no-referrer">` : esc((S.name || 'S')[0].toUpperCase());
  $('#fab').hidden = tab === 'ajustes';
  setSync(syncing);
  if (tab === 'hoje') startAurora(); else stopAurora();
}
function go(t) { tab = t; if (location.hash.slice(1) !== t) history.replaceState(null, '', '#' + t); render(); window.scrollTo(0, 0); }

/* ---------- Folhas ---------- */
function sheet(html, full) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sh ${full ? 'full' : ''}" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  s.hidden = false;
  history.pushState({ sheet: 1 }, '');
  return s.firstChild;
}
function closeSheet(fromPop) { const s = $('#sheet'); if (s.hidden) return; s.hidden = true; s.innerHTML = ''; if (!fromPop && history.state && history.state.sheet) history.back(); }
window.addEventListener('popstate', () => closeSheet(true));
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

function openTask(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const [c1] = colorOf(t.courseId);
  const s = sheet(`<div class="shead"><h2>${esc(t.title)}</h2></div>
    <div class="kv" style="--cc:${c1}"><span class="chip">${esc(courseName(t.courseId))}</span>${typeBadge(t)}<span class="chip" style="--cc:#94a3b8">${t.due ? longDate(t.due) + (t.time ? ' · ' + t.time : '') : 'Sem prazo'}</span></div>
    ${t.turned ? '<p class="ok">Já entregue no Classroom</p>' : ''}
    ${t.desc ? `<div class="desc">${esc(t.desc)}</div>` : ''}
    <div class="btns" style="margin-top:16px">
      <button class="btn pri" data-x="done">${t.done ? 'Marcar como pendente' : 'Marcar como feita'}</button>
      ${t.link ? `<a class="btn" href="${esc(t.link)}" target="_blank" rel="noopener">Abrir no Classroom</a>` : ''}
      ${t.src !== 'classroom' ? '<button class="btn" data-x="edit">Editar</button><button class="btn danger" data-x="del">Excluir</button>' : ''}
    </div>`);
  s.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'done') { toggleDone(t.id); closeSheet(); }
    if (x.dataset.x === 'edit') { closeSheet(); setTimeout(() => editTask(t), 50); }
    if (x.dataset.x === 'del') { if (t.src === 'aviso') S.hidden.push(t.id); S.tasks = S.tasks.filter(y => y !== t); save(); closeSheet(); render(); toast('Tarefa excluída'); }
  });
}
function toggleDone(id) {
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  t.done = !t.done; if (t.src === 'classroom') t.doneManual = t.done && !t.turned;
  save(); render();
  if (t.done) toast('Boa! Tarefa concluída ✓');
}
function editTask(t) {
  const isNew = !t;
  t = t || { id: 'm_' + uid(), src: 'manual', courseId: '', title: '', desc: '', due: tab === 'agenda' ? selDay : key(today()), time: '', type: 'tarefa', done: false };
  const s = sheet(`<h2>${isNew ? 'Nova tarefa' : 'Editar tarefa'}</h2>
    <form id="tf">
      <label class="field">O que fazer<input name="title" value="${esc(t.title)}" required placeholder="Ex.: Exercícios da página 42" autocomplete="off"></label>
      <div class="types">${[['tarefa', 'Tarefa'], ['prova', 'Prova'], ['trabalho', 'Trabalho']].map(([k, l]) => `<label><input type="radio" name="type" value="${k}" ${t.type === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:10px;margin-top:12px">
        <label class="field">Data<input type="date" name="due" value="${esc(t.due)}"></label>
        <label class="field">Hora<input type="time" name="time" value="${esc(t.time)}"></label></div>
      <label class="field">Matéria<select name="courseId"><option value="">Pessoal</option>${S.courses.map(c => `<option value="${esc(c.id)}" ${c.id === t.courseId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field">Anotações<textarea name="desc" placeholder="Detalhes, páginas, links…">${esc(t.desc)}</textarea></label>
      <div class="btns"><button class="btn pri" type="submit">${isNew ? 'Adicionar' : 'Salvar'}</button><button class="btn" type="button" data-x="cancel">Cancelar</button></div>
    </form>`);
  setTimeout(() => s.querySelector('[name=title]').focus(), 80);
  s.querySelector('[data-x=cancel]').onclick = () => closeSheet();
  s.querySelector('#tf').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const title = String(f.get('title')).trim(); if (!title) return;
    Object.assign(t, { title, type: f.get('type'), due: f.get('due') || '', time: f.get('time') || '', courseId: f.get('courseId') || '', desc: String(f.get('desc')) });
    if (t.src === 'aviso') t.pinned = true;
    if (isNew) S.tasks.push(t);
    save(); closeSheet(); render(); toast(isNew ? 'Tarefa adicionada' : 'Tarefa salva');
  };
}
function highlightDates(text) {
  let h = esc(text);
  return h.replace(/(?:\bdia\s+)?\b\d{1,2}\s*\/\s*\d{1,2}(?:\s*\/\s*\d{2,4})?\b|(?:\bdia\s+)?\b\d{1,2}\s+de\s+(?:janeiro|fevereiro|março|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b|\bamanh[ãa]\b|\bdia\s+\d{1,2}\b/gi, m => `<mark>${m}</mark>`);
}
function openCourse(id) {
  const c = course(id); if (!c) return;
  const [c1, c2] = colorOf(id);
  let view = 'tasks';
  const s = sheet('', true);
  const draw = () => {
    const ts = S.tasks.filter(t => t.courseId === id).sort(byDue);
    const pend = ts.filter(t => !t.done), done = ts.filter(t => t.done);
    const an = S.anns.filter(a => a.courseId === id);
    s.innerHTML = `<div class="grab"></div><div class="course" style="--c1:${c1};--c2:${c2};min-height:110px;margin-bottom:14px"><div><h3>${esc(c.name)}</h3>${c.section ? `<p>${esc(c.section)}</p>` : ''}</div>${c.link ? `<a class="btn sm" style="position:relative;align-self:flex-start;margin-top:10px;background:rgba(0,0,0,.25);border:0;color:#fff" href="${esc(c.link)}" target="_blank" rel="noopener">Abrir no Classroom</a>` : ''}</div>
      <div class="seg"><button data-v="tasks" aria-pressed="${view === 'tasks'}">Atividades (${pend.length})</button><button data-v="mural" aria-pressed="${view === 'mural'}">Mural (${an.length})</button></div>
      ${view === 'tasks' ? listOf(pend, 'Nada pendente', 'Todas as atividades desta matéria estão em dia.') + (done.length ? `<div class="sec"><h2>Feitas</h2><span>${done.length}</span></div>` + listOf(done) : '')
        : an.length ? an.map(a => `<div class="ann"><div class="when">${a.created ? new Date(a.created).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}</div><div class="txt">${highlightDates(a.text)}</div>${a.found.length ? `<div class="found">${a.found.map((f, i) => { const tid = `a_${a.id}_${i}`; const on = S.tasks.some(t => t.id === tid); return `<button data-add="${esc(a.id)}" data-i="${i}" class="${on ? 'on' : ''}">${on ? '✓ No calendário' : '+ Calendário'} · ${f.type === 'prova' ? 'Prova' : f.type === 'trabalho' ? 'Trabalho' : 'Entrega'} ${parseKey(f.date).getDate()}/${parseKey(f.date).getMonth() + 1}</button>`; }).join('')}</div>` : ''}</div>`).join('')
        : '<div class="empty"><b>Mural vazio</b>Nenhum aviso nesta turma.</div>'}`;
  };
  draw();
  s.addEventListener('click', e => {
    const v = e.target.closest('[data-v]'); if (v) { view = v.dataset.v; draw(); return; }
    const a = e.target.closest('[data-add]');
    if (a) {
      const an = S.anns.find(x => x.id === a.dataset.add), i = +a.dataset.i, f = an.found[i], tid = `a_${an.id}_${i}`;
      const ex = S.tasks.find(t => t.id === tid);
      if (ex) { S.tasks = S.tasks.filter(t => t !== ex); S.hidden.push(tid); toast('Removido do calendário'); }
      else { S.hidden = S.hidden.filter(h => h !== tid); S.tasks.push({ id: tid, src: 'aviso', courseId: id, title: titleFrom(f), desc: an.text, due: f.date, time: '', type: f.type, link: an.link, done: false, pinned: true, created: an.created }); toast('Adicionado ao calendário'); }
      save(); draw(); render(); return;
    }
    const d = e.target.closest('[data-done]'); if (d) { toggleDone(d.dataset.done); draw(); return; }
    const o = e.target.closest('[data-open]'); if (o) { closeSheet(); setTimeout(() => openTask(o.dataset.open), 60); }
  });
}

/* ---------- Eventos ---------- */
$('#nav').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
$('#fab').addEventListener('click', () => editTask());
$('#syncBtn').addEventListener('click', () => sync(true));
$('#avatar').addEventListener('click', () => go('ajustes'));
$('#view').addEventListener('click', e => {
  const t = e.target;
  const d = t.closest('[data-done]'); if (d) return toggleDone(d.dataset.done);
  const o = t.closest('[data-open]'); if (o) return openTask(o.dataset.open);
  const day = t.closest('[data-day]'); if (day) { selDay = day.dataset.day; render(); return; }
  const cal = t.closest('[data-cal]');
  if (cal) {
    const n = +cal.dataset.cal;
    if (!n) { calMonth = today(); calMonth.setDate(1); selDay = key(today()); }
    else calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + n, 1);
    render(); return;
  }
  const c = t.closest('[data-course]'); if (c) return openCourse(c.dataset.course);
  const f = t.closest('[data-filter]'); if (f) { taskFilter = f.dataset.filter; render(); return; }
  const a = t.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'sync') sync(true);
  if (act === 'cfg') { go('ajustes'); setTimeout(() => { const x = $('details'); if (x) x.open = true; $('#cid') && $('#cid').focus(); }, 50); }
  if (act === 'new') editTask();
  if (act === 'out') signOut();
  if (act === 'savecid') {
    const v = $('#cid').value.trim();
    if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(v)) return toast('Esse não parece um ID do cliente válido');
    const changed = v !== S.clientId; S.clientId = v; save();
    if (changed || !S.lastSync) sync(true); else toast('ID salvo');
  }
  if (act === 'exp') {
    const txt = JSON.stringify({ studyflow: 1, tasks: S.tasks.filter(x => x.src !== 'classroom' || x.doneManual), hidden: S.hidden, name: S.name, clientId: S.clientId });
    navigator.clipboard.writeText(txt).then(() => toast('Backup copiado. Cole num bloco de notas.'), () => toast('Não foi possível copiar'));
  }
  if (act === 'imp') $('#fileIn').click();
  if (act === 'wipe') {
    const s = sheet(`<h2>Apagar tudo?</h2><p style="color:var(--dim)">Todas as tarefas e configurações deste aparelho serão apagadas.</p><div class="btns" style="margin-top:16px"><button class="btn danger" data-x="y">Apagar tudo</button><button class="btn" data-x="n">Cancelar</button></div>`);
    s.onclick = e2 => { const x = e2.target.closest('[data-x]'); if (!x) return; if (x.dataset.x === 'y') { S = { ...DEF }; tok = null; sessionStorage.removeItem('sf.tok'); save(); toast('Tudo apagado'); } closeSheet(); render(); };
  }
});
$('#view').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.next')) openTask(e.target.dataset.open); });
$('#view').addEventListener('input', e => {
  if (e.target.id === 'q') { q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); }
  if (e.target.id === 'nm') { S.name = e.target.value.trim(); save(); }
});
$('#view').addEventListener('change', e => { if (e.target.id === 'auto') { S.autoAdd = e.target.checked; save(); toast(S.autoAdd ? 'Vou criar as datas na próxima sincronização' : 'Datas do mural só quando você escolher'); } });
$('#fileIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d.studyflow) throw 0;
    const ids = new Set(S.tasks.map(t => t.id));
    for (const t of d.tasks || []) if (t && t.id && t.title && !ids.has(t.id)) S.tasks.push({ id: String(t.id), src: String(t.src || 'manual'), courseId: String(t.courseId || ''), title: String(t.title), desc: String(t.desc || ''), due: /^\d{4}-\d\d-\d\d$/.test(t.due) ? t.due : '', time: String(t.time || ''), type: ['prova', 'trabalho'].includes(t.type) ? t.type : 'tarefa', done: !!t.done, pinned: true });
    if (Array.isArray(d.hidden)) S.hidden = [...new Set(S.hidden.concat(d.hidden.map(String)))];
    if (!S.clientId && d.clientId) S.clientId = String(d.clientId);
    save(); render(); toast('Backup importado');
  } catch (err) { toast('Arquivo de backup inválido'); }
});

/* ---------- Aurora ---------- */
let raf = 0; const t0 = performance.now();
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(now) {
  const c = $('#aurora'); if (!c) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight;
  if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  Flow.draw(ctx, W, H, (now - t0) / 1000);
  if (!still) raf = requestAnimationFrame(frame);
}
function startAurora() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
function stopAurora() { cancelAnimationFrame(raf); }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAurora();
  else { if (tab === 'hoje') startAurora(); if (S.lastSync && Date.now() - S.lastSync > 30 * 60000 && tok) sync(false); }
});

/* ---------- Início ---------- */
const h0 = location.hash.slice(1);
if (VIEWS[h0]) tab = h0;
render();
if (tok && S.clientId) sync(false);
if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
setInterval(() => { if (!syncing) setSync(false); }, 60000);
}

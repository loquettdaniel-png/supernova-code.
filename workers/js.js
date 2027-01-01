// Roda JavaScript do aluno num Worker (se travar, o app desliga o worker)
const pretty = (v, d = 0) => {
  if (typeof v === 'string') return d ? `'${v}'` : v;
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'function') return v.toString().startsWith('class') ? `[class ${v.name}]` : `[Function: ${v.name || '(anônima)'}]`;
  if (typeof v !== 'object') return String(v);
  if (d > 4) return Array.isArray(v) ? '[Array]' : '[Object]';
  if (Array.isArray(v)) return v.length ? '[ ' + v.map(x => pretty(x, d + 1)).join(', ') + ' ]' : '[]';
  if (v instanceof Map) return `Map(${v.size}) { ` + [...v].map(([k, x]) => `${pretty(k, d + 1)} => ${pretty(x, d + 1)}`).join(', ') + ' }';
  if (v instanceof Set) return `Set(${v.size}) { ` + [...v].map(x => pretty(x, d + 1)).join(', ') + ' }';
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  const name = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '';
  const ks = Object.keys(v); if (!ks.length) return name + '{}';
  return name + '{ ' + ks.map(k => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${pretty(v[k], d + 1)}`).join(', ') + ' }';
};
let buf = [], n = 0, pending = 0, finished = false;
const out = (s, t = 'o') => { if (++n > 4000) throw new Error('__LIMITE__'); buf.push([t, s]); if (buf.length > 60) flush(); };
const flush = () => { if (buf.length) { postMessage({ t: 'out', l: buf }); buf = []; } };
const fail = err => {
  if (finished) return; finished = true; flush();
  if (err && err.message === '__LIMITE__') return postMessage({ t: 'err', kind: 'Limite', msg: 'Seu programa escreveu coisas demais (mais de 4000 linhas).', line: 0 });
  if (err && err.message === '__SEM_ENTRADA__') return postMessage({ t: 'err', kind: 'SemEntrada', msg: 'O programa pediu uma entrada (prompt), mas não tinha nenhuma.', line: 0 });
  let line = 0; const st = String(err && err.stack || ''), m = st.match(/seu-codigo\.js:(\d+)/) || st.match(/<anonymous>:(\d+)/);
  if (m) line = Math.max(1, +m[1] - 3);
  postMessage({ t: 'err', kind: err && err.name || 'Error', msg: String(err && err.message || err), line });
};
const maybeDone = () => { if (!finished && pending <= 0) setTimeout(() => { if (!finished && pending <= 0) { finished = true; flush(); postMessage({ t: 'done' }); } }, 0); };
self.onmessage = async e => {
  const { code, input = [] } = e.data; const inp = input.slice();
  const show = (...a) => a.map(x => pretty(x)).join(' ');
  const con = { log: (...a) => out(show(...a)), info: (...a) => out(show(...a)), warn: (...a) => out(show(...a), 'w'), error: (...a) => out(show(...a), 'e'), table: a => out(show(a)), clear: () => {} };
  const prompt = q => { if (q != null && q !== '') out(String(q), 'q'); if (!inp.length) throw new Error('__SEM_ENTRADA__'); const v = inp.shift(); out(v, 'i'); return v; };
  const alert = q => out(String(q));
  const wrap = fn => function () { try { fn.apply(this, arguments); } catch (err) { fail(err); } };
  const sT = (fn, ms, ...a) => { pending++; return setTimeout(() => { pending--; wrap(fn)(...a); maybeDone(); }, ms); };
  const cT = id => { clearTimeout(id); pending = Math.max(0, pending - 1); maybeDone(); };
  const ints = new Set();
  const sI = (fn, ms, ...a) => { pending++; const id = setInterval(wrap(fn), Math.max(10, ms || 0), ...a); ints.add(id); return id; };
  const cI = id => { if (ints.delete(id)) { clearInterval(id); pending--; maybeDone(); } };
  try {
    const AF = Object.getPrototypeOf(async function () {}).constructor;
    const f = new AF('console', 'prompt', 'alert', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', '"use strict";\n' + code + '\n//# sourceURL=seu-codigo.js');
    await f(con, prompt, alert, sT, cT, sI, cI);
    maybeDone();
  } catch (err) { fail(err); }
};
self.addEventListener('unhandledrejection', ev => fail(ev.reason));

// Python de verdade (Pyodide) num Worker de módulo
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.mjs';
let py = null, inp = [], buf = [], n = 0;
const flush = () => { if (buf.length) { postMessage({ t: 'out', l: buf }); buf = []; } };
const ready = (async () => {
  py = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
  let part = '';
  const push = (s, t) => { if (++n > 4000) throw new Error('__LIMITE__'); buf.push([t, s]); if (buf.length > 60) flush(); };
  py.setStdout({ write: b => { part += new TextDecoder().decode(b); const ls = part.split('\n'); part = ls.pop(); ls.forEach(l => push(l, 'o')); return b.length; } });
  py.setStderr({ batched: s => push(s, 'e') });
  self.__flushPart = (t = 'o') => { if (part) { push(part, t); part = ''; } };
  py.setStdin({ stdin: () => { self.__flushPart('q'); if (!inp.length) return undefined; /* fim da entrada: vira EOFError */ const v = inp.shift(); push(v, 'i'); return v; } });
  py.runPython(`
import builtins, sys
_inp = builtins.input
def input(prompt=''):
    if prompt:
        sys.stdout.write(str(prompt)); sys.stdout.flush()
    try:
        return _inp()
    except EOFError:
        raise RuntimeError('__SEM_ENTRADA__')
builtins.input = input
`);
  postMessage({ t: 'ready' });
})().catch(e => postMessage({ t: 'fatal', msg: String(e && e.message || e) }));
self.onmessage = async e => {
  await ready; if (!py) return;
  const { code, input = [] } = e.data; inp = input.slice(); n = 0;
  try {
    // cada execução começa limpa
    const g = py.globals.get('dict')(); g.set('__name__', '__main__');
    await py.loadPackagesFromImports(code).catch(() => {});
    py.runPython(code, { globals: g, filename: 'seu_codigo.py' });
    self.__flushPart(); flush(); postMessage({ t: 'done' }); g.destroy();
  } catch (err) {
    try { self.__flushPart(); } catch (x) {} flush();
    const s = String(err && err.message || err);
    if (s.includes('__LIMITE__')) { postMessage({ t: 'err', kind: 'Limite', msg: 'Seu programa escreveu coisas demais (mais de 4000 linhas).', line: 0 }); return; }
    if (s.includes('__SEM_ENTRADA__')) { postMessage({ t: 'err', kind: 'SemEntrada', msg: 'O programa pediu uma entrada (input), mas não tinha nenhuma.', line: 0 }); return; }
    const lines = s.trim().split('\n'), last = lines[lines.length - 1] || s;
    const ms = [...s.matchAll(/File "seu_codigo\.py", line (\d+)/g)], sl = s.match(/line (\d+)\)?\s*$/m);
    let line = ms.length ? +ms[ms.length - 1][1] : 0;
    if (!line) { const m2 = s.match(/seu_codigo\.py", line (\d+)/); if (m2) line = +m2[1]; }
    const km = last.match(/^(\w+(?:Error|Exception|Interrupt|Exit)?):?\s?(.*)$/);
    postMessage({ t: 'err', kind: km ? km[1] : 'Error', msg: km ? km[2] : last, line, tb: s });
  }
};

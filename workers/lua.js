// Lua (Fengari) num Worker
self.window = self;
importScripts('../vendor/lua/fengari-web.js');
const { lua, lauxlib, lualib, to_luastring, to_jsstring } = fengari;
let buf = [], n = 0, inp = [];
const flush = () => { if (buf.length) { postMessage({ t: 'out', l: buf }); buf = []; } };
const push = (s, t = 'o') => { if (++n > 4000) throw new Error('__LIMITE__'); buf.push([t, s]); if (buf.length > 60) flush(); };
let part = '';
const write = s => { part += s; const ls = part.split('\n'); part = ls.pop(); ls.forEach(l => push(l)); };
const tostr = (L, i) => to_jsstring(lauxlib.luaL_tolstring(L, i)) + (lua.lua_pop(L, 1), '');
self.onmessage = e => {
  const { code, input = [] } = e.data; inp = input.slice(); n = 0; part = '';
  const L = lauxlib.luaL_newstate(); lualib.luaL_openlibs(L);
  const reg = (name, fn) => { lua.lua_pushjsfunction(L, fn); lua.lua_setglobal(L, to_luastring(name)); };
  reg('print', L => { const k = lua.lua_gettop(L), a = []; for (let i = 1; i <= k; i++) a.push(tostr(L, i)); write(a.join('\t') + '\n'); return 0; });
  reg('__write', L => { const k = lua.lua_gettop(L); for (let i = 1; i <= k; i++) write(tostr(L, i)); return 0; });
  reg('__read', L => { if (part) { push(part, 'q'); part = ''; } if (!inp.length) { lua.lua_pushnil(L); return 1; } const v = inp.shift(); push(v, 'i'); lua.lua_pushstring(L, to_luastring(v)); return 1; });
  reg('wait', L => 0); reg('task_wait', L => 0);
  const prelude = `io = io or {}
io.write = function(...) __write(...) return io end
io.read = function(fmt)
  local v = __read()
  if v == nil then error("__SEM_ENTRADA__", 0) end
  if fmt == "n" or fmt == "*n" or fmt == "*number" then return tonumber(v) end
  return v
end
task = { wait = function() end }
`;
  try {
    if (lauxlib.luaL_dostring(L, to_luastring(prelude)) !== 0) throw new Error('prelude: ' + to_jsstring(lua.lua_tostring(L, -1)));
    const st = lauxlib.luaL_loadbuffer(L, to_luastring(code), null, to_luastring('=seu_codigo'));
    if (st !== lua.LUA_OK) { const m = to_jsstring(lua.lua_tostring(L, -1)); return fail(m, 'SyntaxError'); }
    lua.lua_pushjsfunction(L, L2 => { const m = lua.lua_tostring(L2, 1); lauxlib.luaL_traceback(L2, L2, m, 1); return 1; });
    lua.lua_insert(L, 1);
    const r = lua.lua_pcall(L, 0, 0, 1);
    if (r !== lua.LUA_OK) { const m = lua.lua_isstring(L, -1) ? to_jsstring(lua.lua_tostring(L, -1)) : 'erro'; return fail(m, 'RuntimeError'); }
    if (part) push(part); flush(); postMessage({ t: 'done' });
  } catch (err) { fail(String(err && err.message || err), 'Error'); }
  function fail(m, kind) {
    try { if (part) push(part); } catch (x) {} flush();
    if (m.includes('__LIMITE__')) return postMessage({ t: 'err', kind: 'Limite', msg: 'Seu programa escreveu coisas demais (mais de 4000 linhas).', line: 0 });
    if (m.includes('__SEM_ENTRADA__')) return postMessage({ t: 'err', kind: 'SemEntrada', msg: 'O programa pediu uma entrada (io.read), mas não tinha nenhuma.', line: 0 });
    const first = m.split('\n')[0], lm = first.match(/seu_codigo:(\d+):\s*(.*)$/);
    postMessage({ t: 'err', kind, msg: lm ? lm[2] : first, line: lm ? +lm[1] : 0, tb: m });
  }
};

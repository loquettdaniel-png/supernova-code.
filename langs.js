/* Supernova Code · cores para o código de muitas linguagens */
(function () {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const W = s => new Set(s.split(' '));

  // comentários, textos, números, palavras, sinais
  const C_RE = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(`(?:\\[\s\S]|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?[fFlLuU]*\b|\b0x[\da-f]+\b)|([A-Za-z_$][\w$]*)|(=>|->|::|===|!==|[-+*/%=<>!&|?:^~]+)/gi;
  const HASH_RE = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$@][\w$?!-]*)|([-+*/%=<>!&|^~:]+)/g;

  const L = {
    js: { re: C_RE, kw: W('break case catch class const continue default delete do else export extends finally for function if import in instanceof let new of return switch this throw try typeof var void while yield async await static get set super from'), lit: W('true false null undefined NaN Infinity'), bi: W('console Math JSON Array Object String Number Boolean prompt alert document window parseInt parseFloat setTimeout setInterval clearInterval clearTimeout Date Promise Map Set Symbol requestAnimationFrame isNaN fetch localStorage') },
    py: { re: /(#[^\n]*)|([rRbBfF]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_][\w]*)|(==|!=|<=|>=|\*\*|\/\/|->|[-+*/%=<>!&|^~@:]+)/g, kw: W('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'), lit: W('True False None'), bi: W('print input len range int float str list dict set tuple type sum min max abs round sorted enumerate zip map filter open isinstance bool chr ord any all reversed self super format math random time') },
    lua: { re: /(--\[\[[\s\S]*?(?:\]\]|$)|--[^\n]*)|(\[\[[\s\S]*?(?:\]\]|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b0x[\da-f]+\b)|([A-Za-z_][\w]*)|(==|~=|<=|>=|\.\.\.?|[-+*/%^#=<>:]+)/gi, kw: W('and break do else elseif end for function goto if in local not or repeat return then until while'), lit: W('true false nil'), bi: W('print io string table math os pairs ipairs tostring tonumber type pcall error select setmetatable getmetatable require next assert unpack coroutine self game workspace script Instance Vector3 Color3 task wait') },
    ts: { re: C_RE, kw: W('break case catch class const continue default delete do else export extends finally for function if import in instanceof let new of return switch this throw try typeof var void while yield async await static get set super from type interface enum implements private public protected readonly as keyof declare namespace abstract'), lit: W('true false null undefined'), bi: W('console Math JSON Array Object String Number Boolean Promise Map Set any string number boolean void never unknown') },
    c: { re: C_RE, kw: W('auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while include define ifdef ifndef endif'), lit: W('NULL true false'), bi: W('printf scanf malloc free strlen strcpy main puts gets FILE stdin stdout') },
    cpp: { re: C_RE, kw: W('auto break case catch char class const continue default delete do double else enum explicit extern float for friend goto if inline int long namespace new operator private protected public return short signed sizeof static struct switch template this throw try typedef typename union unsigned using virtual void volatile while bool include define'), lit: W('true false nullptr NULL'), bi: W('std cout cin endl string vector map set printf main') },
    java: { re: C_RE, kw: W('abstract assert break case catch class const continue default do else enum extends final finally for if implements import instanceof interface native new package private protected public return static super switch synchronized this throw throws try void volatile while var record'), lit: W('true false null'), bi: W('int long double float boolean char byte short String System Math Integer List ArrayList Map HashMap Scanner out println main') },
    cs: { re: C_RE, kw: W('abstract as base break case catch class const continue default delegate do else enum event explicit extern finally fixed for foreach goto if implicit in interface internal is lock namespace new operator out override params private protected public readonly ref return sealed sizeof static struct switch this throw try typeof using virtual void while var async await get set'), lit: W('true false null'), bi: W('int long double float bool char string object Console Math List Dictionary WriteLine ReadLine Main Debug Vector3 GameObject') },
    go: { re: C_RE, kw: W('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'), lit: W('true false nil iota'), bi: W('fmt Println Printf int string bool float64 error make len append main') },
    rust: { re: C_RE, kw: W('as async await break const continue crate else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while'), lit: W('true false None Some Ok Err'), bi: W('println print String Vec Option Result i32 i64 u32 u64 f64 bool str usize main') },
    kt: { re: C_RE, kw: W('as break class continue do else for fun if in interface is object package return super this throw try typealias val var when while import private public override data'), lit: W('true false null'), bi: W('println print Int String Boolean Double List listOf mutableListOf main') },
    swift: { re: C_RE, kw: W('class deinit enum extension func import init let protocol struct subscript typealias var break case continue default defer do else fallthrough for guard if in repeat return switch where while as catch is throw throws try self Self'), lit: W('true false nil'), bi: W('print Int String Bool Double Array Dictionary') },
    dart: { re: C_RE, kw: W('abstract as assert async await break case catch class const continue default do else enum extends final finally for if implements import in is new return static super switch this throw try var void while with'), lit: W('true false null'), bi: W('print int double String bool List Map main Widget') },
    php: { re: C_RE, kw: W('abstract and as break case catch class const continue declare default do echo else elseif empty endif endforeach endwhile extends final for foreach function global if implements include interface isset namespace new or print private protected public require return static switch throw try unset use var while'), lit: W('true false null TRUE FALSE NULL'), bi: W('strlen count array str_replace explode implode json_encode') },
    rb: { re: HASH_RE, kw: W('alias and begin break case class def defined do else elsif end ensure for if in module next not or redo rescue retry return self super then undef unless until when while yield'), lit: W('true false nil'), bi: W('puts print gets require attr_accessor each map') },
    sh: { re: HASH_RE, kw: W('if then else elif fi for while do done case esac in function return exit export local'), lit: W('true false'), bi: W('echo cd ls mkdir rm cp mv cat grep sudo apt npm git python node') },
    yaml: { re: HASH_RE, kw: W(''), lit: W('true false null yes no'), bi: W('') },
    sql: { re: /(--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|('(?:''|[^'])*'?|"[^"\n]*"?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)|([-+*/%=<>!]+)/g, kw: W('select from where insert into values update set delete create table drop alter add primary key foreign references join left right inner outer on group by order having limit as and or not null is in like distinct union all case when then else end index view'), lit: W('true false null'), bi: W('count sum avg min max int integer varchar text date') }
  };
  // SQL não liga para maiúsculas
  const CI = new Set(['sql']);

  function hlCode(code, lang) {
    const D = L[lang]; let out = '', last = 0, m; const re = new RegExp(D.re.source, D.re.flags);
    while ((m = re.exec(code))) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const t = m[0], w = CI.has(lang) ? t.toLowerCase() : t; let cls = '';
      if (m[1]) cls = 'com'; else if (m[2]) cls = 'str'; else if (m[3]) cls = 'num';
      else if (m[4]) { if (D.kw.has(w)) cls = 'kw'; else if (D.lit.has(w)) cls = 'lit'; else if (D.bi.has(w)) cls = 'bi'; else if (/^\s*\(/.test(code.slice(re.lastIndex, re.lastIndex + 3))) cls = 'fn'; }
      else if (m[5]) cls = 'op';
      out += cls ? `<span class="k-${cls}">${esc(t)}</span>` : esc(t);
      last = re.lastIndex; if (!t.length) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }
  function hlCss(code) {
    let out = '', last = 0, m; const re = /(\/\*[\s\S]*?(?:\*\/|$))|("[^"\n]*"?|'[^'\n]*'?)|([^{};\n][^{};]*?)(?=\s*\{)|([\w-]+)(?=\s*:)|(#[\da-fA-F]{3,8}\b|-?\d*\.?\d+(?:px|em|rem|%|vh|vw|s|ms|deg|fr)?\b)|(@[\w-]+|!important)/g;
    while ((m = re.exec(code))) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      const t = m[0]; const cls = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'tag' : m[4] ? 'at' : m[5] ? 'num' : 'kw';
      out += `<span class="k-${cls}">${esc(t)}</span>`; last = re.lastIndex; if (!t.length) re.lastIndex++;
    }
    return out + esc(code.slice(last));
  }
  function hlTags(code) {
    return esc(code).replace(/(&lt;!--[\s\S]*?(?:--&gt;|$))|(&lt;!?\/?)([a-zA-Z][\w-]*)([^]*?)(\/?&gt;|$)/g, (all, com, a, tag, attrs, b) => {
      if (com) return `<span class="k-com">${com}</span>`;
      const at = attrs.replace(/([\w:-]+)(=)?("[^"]*"?|'[^']*'?)?/g, (x, n, eq, v) => `<span class="k-at">${n}</span>${eq || ''}${v ? `<span class="k-str">${v}</span>` : ''}`);
      return `<span class="k-op">${a}</span><span class="k-tag">${tag}</span>${at}<span class="k-op">${b}</span>`;
    });
  }
  function hlHtml(code) {
    let out = '', last = 0, m; const re = /(<(style|script)\b[^>]*>)([\s\S]*?)(<\/\2>|$)/gi;
    while ((m = re.exec(code))) { out += hlTags(code.slice(last, m.index)) + hlTags(m[1]) + (m[2].toLowerCase() === 'style' ? hlCss(m[3]) : hlCode(m[3], 'js')) + hlTags(m[4]); last = re.lastIndex; if (!m[0].length) re.lastIndex++; }
    return out + hlTags(code.slice(last));
  }
  function hlJson(code) {
    return esc(code).replace(/("(?:\\.|[^"\\\n])*")(\s*:)?|(\b-?\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|\b(true|false|null)\b/g, (a, s, colon, n, lit) => s ? (colon ? `<span class="k-at">${s}</span>${colon}` : `<span class="k-str">${s}</span>`) : n ? `<span class="k-num">${n}</span>` : `<span class="k-lit">${lit}</span>`);
  }
  function hlMd(code) {
    return esc(code).split('\n').map(l => {
      if (/^#{1,6}\s/.test(l)) return `<span class="k-kw">${l}</span>`;
      if (/^\s*([-*+]|\d+\.)\s/.test(l)) l = l.replace(/^(\s*)([-*+]|\d+\.)/, '$1<span class="k-op">$2</span>');
      if (/^&gt;/.test(l)) return `<span class="k-com">${l}</span>`;
      return l.replace(/(`[^`]+`)/g, '<span class="k-str">$1</span>').replace(/(\*\*[^*]+\*\*)/g, '<span class="k-bi">$1</span>').replace(/(\[[^\]]+\]\([^)]+\))/g, '<span class="k-fn">$1</span>');
    }).join('\n');
  }

  function hl(code, lang) {
    if (lang === 'zelt') return window.Zelt ? Zelt.hl(code) : esc(code);
    if (lang === 'html') return hlHtml(code);
    if (lang === 'css') return hlCss(code);
    if (lang === 'json') return hlJson(code);
    if (lang === 'md') return hlMd(code);
    if (L[lang]) return hlCode(code, lang);
    return esc(code);
  }

  // extensão do arquivo → linguagem
  const EXT = { html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', jsx: 'js', ts: 'ts', tsx: 'ts', json: 'json', py: 'py', lua: 'lua', luau: 'lua', zelt: 'zelt', md: 'md', c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp', java: 'java', cs: 'cs', go: 'go', rs: 'rust', kt: 'kt', swift: 'swift', dart: 'dart', php: 'php', rb: 'rb', sh: 'sh', bash: 'sh', sql: 'sql', yml: 'yaml', yaml: 'yaml', txt: 'txt' };
  const INFO = {
    html: ['HTML', '#ff8a3d'], css: ['CSS', '#3de0ff'], js: ['JavaScript', '#ffd23d'], ts: ['TypeScript', '#4b8bff'], json: ['JSON', '#b4ff6e'],
    py: ['Python', '#4fa3ff'], lua: ['Lua', '#7b7bff'], zelt: ['Zelt', '#ff3d8b'], md: ['Markdown', '#cfc6ee'], c: ['C', '#8fa8c8'], cpp: ['C++', '#f34b7d'],
    java: ['Java', '#f89820'], cs: ['C#', '#9b4f96'], go: ['Go', '#00add8'], rust: ['Rust', '#dea584'], kt: ['Kotlin', '#a97bff'], swift: ['Swift', '#ff6b3d'],
    dart: ['Dart', '#00b4ab'], php: ['PHP', '#8892bf'], rb: ['Ruby', '#ff4b4b'], sh: ['Terminal', '#89e051'], sql: ['SQL', '#e38c00'], yaml: ['YAML', '#cb171e'], txt: ['Texto', '#958cb3']
  };
  const langOf = name => EXT[(String(name).split('.').pop() || '').toLowerCase()] || 'txt';

  window.Langs = { hl, esc, langOf, INFO, EXT };
})();

// Modelos de projeto do Supernova Code
window.SNC_TEMPLATES = (() => {
  const head = (title, extra = '') => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">${extra}
</head>`;

  return {
    teste: {
      name: 'Teste do navegador',
      desc: 'Site que confere se tudo funciona ao abrir no navegador.',
      files: {
        'index.html': `${head('Teste Supernova')}
<body>
  <main>
    <div class="nova"></div>
    <h1>Funcionou! 🚀</h1>
    <p class="sub">Este site foi feito no <b>Supernova Code</b>.</p>

    <section class="card">
      <h2>Verificações</h2>
      <ul id="testes"></ul>
    </section>

    <section class="card">
      <h2>Botão de teste</h2>
      <button id="btn">Toque aqui</button>
      <p>Toques: <strong id="toques">0</strong></p>
    </section>

    <section class="card">
      <h2>Seu aparelho</h2>
      <p id="info"></p>
      <p>Hora agora: <strong id="relogio"></strong></p>
    </section>

    <a class="link" href="pagina2.html">Testar outra página →</a>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
        'pagina2.html': `${head('Página 2')}
<body>
  <main>
    <h1>Página 2 ✅</h1>
    <p class="sub">Os links entre páginas estão funcionando.</p>
    <a class="link" href="index.html">← Voltar</a>
  </main>
</body>
</html>
`,
        'style.css': `* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  font-family: system-ui, sans-serif;
  color: #f2eeff;
  background: radial-gradient(circle at 50% 0%, #3a1150, #07060d 70%);
}

main { max-width: 560px; margin: auto; padding: 32px 20px; text-align: center; }

.nova {
  width: 120px; height: 120px; margin: 0 auto 16px; border-radius: 50%;
  background: radial-gradient(circle, #fff 0%, #ffd27a 20%, #ff3d8b 45%, transparent 70%);
  animation: pulsar 2s ease-in-out infinite;
}

@keyframes pulsar {
  50% { transform: scale(1.25); filter: hue-rotate(40deg); }
}

h1 { font-size: 2.4rem; margin: 0; }
.sub { color: #c9bfe8; }

.card {
  background: rgba(255, 255, 255, .06);
  border: 1px solid rgba(255, 255, 255, .12);
  border-radius: 18px;
  padding: 18px;
  margin: 16px 0;
  text-align: left;
}

.card h2 { margin: 0 0 10px; font-size: 1.15rem; }

ul { list-style: none; padding: 0; margin: 0; }
li { padding: 6px 0; }

button {
  width: 100%; padding: 14px; border: 0; border-radius: 14px;
  font-size: 1.1rem; font-weight: bold; color: #fff;
  background: linear-gradient(120deg, #ff8a3d, #ff3d8b);
}

.link {
  display: inline-block; margin-top: 8px; padding: 12px 20px;
  border-radius: 999px; background: #3de0ff; color: #07060d;
  font-weight: bold; text-decoration: none;
}
`,
        'script.js': `const testes = document.querySelector('#testes');

function check(nome, ok) {
  const li = document.createElement('li');
  li.textContent = (ok ? '✅ ' : '❌ ') + nome;
  testes.append(li);
}

check('HTML carregou', true);
check('CSS aplicado', getComputedStyle(document.body).backgroundImage !== 'none');
check('JavaScript rodando', true);

let salvou = false;
try {
  localStorage.setItem('teste', 'ok');
  salvou = localStorage.getItem('teste') === 'ok';
} catch (e) {}
check('Salvar dados (localStorage)', salvou);

const fora = window.parent === window;
check(fora ? 'Aberto direto no navegador' : 'Aberto na visualização do app', true);

let toques = 0;
document.querySelector('#btn').addEventListener('click', () => {
  toques++;
  document.querySelector('#toques').textContent = toques;
  console.log('Toque número', toques);
});

document.querySelector('#info').textContent =
  'Tela: ' + innerWidth + ' × ' + innerHeight + ' px';

function relogio() {
  document.querySelector('#relogio').textContent = new Date().toLocaleTimeString('pt-BR');
}
relogio();
setInterval(relogio, 1000);

console.log('Site de teste carregado!');
`
      }
    },

    blank: {
      name: 'Em branco',
      desc: 'HTML, CSS e JavaScript prontos para começar.',
      files: {
        'index.html': `${head('Meu projeto')}
<body>
  <h1>Olá, mundo!</h1>
  <p>Comece a programar aqui.</p>

  <script src="script.js"></script>
</body>
</html>
`,
        'style.css': `body {
  font-family: system-ui, sans-serif;
  margin: 0;
  padding: 24px;
  background: #0f0c1d;
  color: #f2eeff;
}
`,
        'script.js': `console.log('Projeto iniciado!');
`
      }
    },

    site: {
      name: 'Site pessoal',
      desc: 'Página com duas telas, botão e contador.',
      files: {
        'index.html': `${head('Meu site')}
<body>
  <header class="hero">
    <h1>Olá, eu sou a Nova</h1>
    <p>Este é o meu primeiro site, feito no celular.</p>
    <button id="btn">Clique aqui</button>
  </header>

  <main>
    <section class="card">
      <h2>Sobre mim</h2>
      <p>Edite este texto no arquivo <code>index.html</code>.</p>
    </section>
    <section class="card">
      <h2>Contador</h2>
      <p>Você clicou <strong id="n">0</strong> vezes.</p>
    </section>
    <p><a href="sobre.html">Ir para outra página →</a></p>
  </main>

  <script src="script.js"></script>
</body>
</html>
`,
        'sobre.html': `${head('Sobre')}
<body>
  <main>
    <section class="card">
      <h1>Outra página</h1>
      <p>Links entre arquivos do projeto funcionam na visualização.</p>
      <p><a href="index.html">← Voltar ao início</a></p>
    </section>
  </main>
</body>
</html>
`,
        'style.css': `* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #0f0c1d;
  color: #f2eeff;
}

.hero {
  padding: 64px 24px;
  text-align: center;
  background: linear-gradient(135deg, #ff3d8b, #ff8a3d);
}

.hero h1 { margin: 0 0 8px; font-size: 2.2rem; }

button {
  margin-top: 16px;
  padding: 12px 24px;
  border: 0;
  border-radius: 999px;
  background: #0f0c1d;
  color: white;
  font-size: 1rem;
}

main { max-width: 640px; margin: auto; padding: 24px; }

.card {
  background: #1b1630;
  padding: 20px;
  border-radius: 16px;
  margin-bottom: 16px;
}

a { color: #3de0ff; }
`,
        'script.js': `const btn = document.querySelector('#btn');
const n = document.querySelector('#n');
let cliques = 0;

btn.addEventListener('click', () => {
  cliques++;
  n.textContent = cliques;
  console.log('Cliques:', cliques);
});
`
      }
    },

    game: {
      name: 'Jogo',
      desc: 'Desvie dos meteoros com o dedo ou o mouse.',
      files: {
        'index.html': `${head('Meteoros')}
<body>
  <div id="placar">Pontos: 0</div>
  <canvas id="tela"></canvas>
  <script src="jogo.js"></script>
</body>
</html>
`,
        'style.css': `html, body { margin: 0; height: 100%; background: #05040a; overflow: hidden; }
canvas { display: block; width: 100%; height: 100%; touch-action: none; }
#placar {
  position: fixed; top: 12px; left: 0; right: 0;
  text-align: center; color: #fff; font: bold 20px system-ui;
}
`,
        'jogo.js': `const tela = document.querySelector('#tela');
const ctx = tela.getContext('2d');
const placar = document.querySelector('#placar');
let W, H, nave, meteoros, pontos, fim;

function ajustar() { W = tela.width = innerWidth; H = tela.height = innerHeight; }
addEventListener('resize', ajustar);

function iniciar() {
  ajustar();
  nave = { x: W / 2, y: H - 80, r: 16 };
  meteoros = [];
  pontos = 0;
  fim = false;
}

function mover(e) { nave.x = e.clientX; }
tela.addEventListener('pointermove', mover);
tela.addEventListener('pointerdown', e => { if (fim) iniciar(); mover(e); });

function loop() {
  ctx.fillStyle = 'rgba(5,4,10,0.35)';
  ctx.fillRect(0, 0, W, H);

  if (!fim) {
    if (Math.random() < 0.05 + pontos / 20000) {
      meteoros.push({ x: Math.random() * W, y: -20, r: 8 + Math.random() * 18, v: 3 + Math.random() * 4 });
    }
    for (const m of meteoros) {
      m.y += m.v;
      if (Math.hypot(m.x - nave.x, m.y - nave.y) < m.r + nave.r) fim = true;
    }
    meteoros = meteoros.filter(m => m.y < H + 40);
    pontos++;
    placar.textContent = 'Pontos: ' + pontos;
  }

  ctx.fillStyle = '#ff8a3d';
  for (const m of meteoros) { ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill(); }

  ctx.fillStyle = '#3de0ff';
  ctx.beginPath();
  ctx.moveTo(nave.x, nave.y - 20);
  ctx.lineTo(nave.x - 16, nave.y + 14);
  ctx.lineTo(nave.x + 16, nave.y + 14);
  ctx.fill();

  if (fim) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Fim de jogo! Toque para recomeçar', W / 2, H / 2);
  }
  requestAnimationFrame(loop);
}

iniciar();
loop();
`
      }
    },

    todo: {
      name: 'Lista de tarefas',
      desc: 'Adicione, marque e apague tarefas. Salva sozinho.',
      files: {
        'index.html': `${head('Tarefas')}
<body>
  <main>
    <h1>Minhas tarefas</h1>
    <form id="form">
      <input id="campo" placeholder="Nova tarefa..." autocomplete="off">
      <button>Adicionar</button>
    </form>
    <ul id="lista"></ul>
  </main>
  <script src="script.js"></script>
</body>
</html>
`,
        'style.css': `body { margin: 0; font-family: system-ui, sans-serif; background: #f6f3ff; color: #1b1630; }
main { max-width: 520px; margin: auto; padding: 24px; }
form { display: flex; gap: 8px; }
input { flex: 1; padding: 12px; font-size: 16px; border: 2px solid #d9d0f5; border-radius: 10px; }
button { padding: 12px 16px; border: 0; border-radius: 10px; background: #7b2cff; color: #fff; font-size: 16px; }
ul { list-style: none; padding: 0; }
li { display: flex; align-items: center; gap: 10px; background: #fff; padding: 12px; border-radius: 10px; margin-top: 8px; }
li.feita span { text-decoration: line-through; opacity: .5; }
li span { flex: 1; }
li button { background: #ff3d8b; padding: 6px 10px; }
`,
        'script.js': `const form = document.querySelector('#form');
const campo = document.querySelector('#campo');
const lista = document.querySelector('#lista');

let tarefas = [];
try { tarefas = JSON.parse(localStorage.getItem('tarefas')) || []; } catch (e) {}

function salvar() {
  try { localStorage.setItem('tarefas', JSON.stringify(tarefas)); } catch (e) {}
}

function mostrar() {
  lista.innerHTML = '';
  tarefas.forEach((t, i) => {
    const li = document.createElement('li');
    if (t.feita) li.className = 'feita';
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = t.feita;
    check.onchange = () => { t.feita = check.checked; salvar(); mostrar(); };
    const texto = document.createElement('span');
    texto.textContent = t.texto;
    const apagar = document.createElement('button');
    apagar.textContent = 'Apagar';
    apagar.onclick = () => { tarefas.splice(i, 1); salvar(); mostrar(); };
    li.append(check, texto, apagar);
    lista.append(li);
  });
}

form.addEventListener('submit', e => {
  e.preventDefault();
  if (!campo.value.trim()) return;
  tarefas.push({ texto: campo.value.trim(), feita: false });
  campo.value = '';
  salvar();
  mostrar();
});

mostrar();
`
      }
    },

    calc: {
      name: 'Calculadora',
      desc: 'Calculadora com botões grandes para o celular.',
      files: {
        'index.html': `${head('Calculadora')}
<body>
  <div class="calc">
    <div id="visor">0</div>
    <div class="teclas" id="teclas"></div>
  </div>
  <script src="script.js"></script>
</body>
</html>
`,
        'style.css': `body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f0c1d; font-family: system-ui, sans-serif; }
.calc { width: min(360px, 92vw); background: #1b1630; padding: 16px; border-radius: 24px; }
#visor { color: #fff; font-size: 40px; text-align: right; padding: 16px 8px; overflow-x: auto; }
.teclas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.teclas button { height: 64px; border: 0; border-radius: 16px; font-size: 22px; background: #2a2345; color: #fff; }
.teclas .op { background: #ff8a3d; }
.teclas .igual { background: #ff3d8b; }
`,
        'script.js': `const visor = document.querySelector('#visor');
const teclas = ['C', '(', ')', '/', '7', '8', '9', '*', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='];
let conta = '';

for (const t of teclas) {
  const b = document.createElement('button');
  b.textContent = t;
  if ('/*-+'.includes(t)) b.className = 'op';
  if (t === '=') b.className = 'igual';
  b.onclick = () => apertar(t);
  document.querySelector('#teclas').append(b);
}

function apertar(t) {
  if (t === 'C') conta = '';
  else if (t === '⌫') conta = conta.slice(0, -1);
  else if (t === '=') {
    try { conta = String(Function('return ' + conta)()); }
    catch (e) { conta = ''; console.error('Conta inválida'); }
  } else conta += t;
  visor.textContent = conta || '0';
}
`
      }
    }
  };
})();

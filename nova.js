// Supernova: desenho animado em canvas (usado no topo do app e para gerar o ícone)
window.Nova = (() => {
  const COLS = ['255,138,61', '255,61,139', '61,224,255', '180,110,255', '255,214,120'];
  function create(seed) {
    let s = seed || 7;
    const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const S = { stars: [], rays: [], parts: [] };
    for (let i = 0; i < 240; i++) S.stars.push([r(), r(), r() * 1.3 + .3, r()]);
    for (let i = 0; i < 340; i++) S.rays.push({ a: r() * 6.2832, l: .3 + r() * .78, w: .4 + r() * 1.7, c: COLS[(r() * 5) | 0], p: r() * 6.28, o: .15 + r() * .5 });
    for (let i = 0; i < 260; i++) S.parts.push({ a: r() * 6.2832, s: r(), v: .02 + r() * .06, c: COLS[(r() * 5) | 0], z: .5 + r() * 1.8 });
    return S;
  }
  function draw(ctx, W, H, t, S, cx, cy, R) {
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H));
    g.addColorStop(0, '#22093a'); g.addColorStop(.45, '#0d0819'); g.addColorStop(1, '#05040a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const st of S.stars) {
      const tw = .5 + .5 * Math.sin(t * 1.5 + st[3] * 20);
      ctx.fillStyle = `rgba(255,255,255,${.2 + .6 * tw * st[3]})`;
      ctx.fillRect(st[0] * W, st[1] * H, st[2], st[2]);
    }
    ctx.globalCompositeOperation = 'lighter';
    const neb = [[-.4, -.2, '255,61,139'], [.35, .25, '61,224,255'], [.1, -.4, '180,110,255'], [-.25, .38, '255,138,61']];
    for (const [dx, dy, c] of neb) {
      const x = cx + dx * R * (1 + .05 * Math.sin(t * .3)), y = cy + dy * R;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, R);
      gg.addColorStop(0, `rgba(${c},.24)`); gg.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = gg; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    const pulse = (t * .12) % 1;
    for (let k = 0; k < 2; k++) {
      const pr = (pulse + k * .5) % 1, rr = R * (.35 + pr * .8);
      ctx.strokeStyle = `rgba(255,170,120,${(1 - pr) * .32})`;
      ctx.lineWidth = 2 + (1 - pr) * 6;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (const q of S.rays) {
      const L = R * q.l * (1 + .05 * Math.sin(t * .8 + q.p));
      const ca = Math.cos(q.a), sa = Math.sin(q.a);
      const x0 = cx + ca * R * .1, y0 = cy + sa * R * .1, x1 = cx + ca * L, y1 = cy + sa * L;
      const gg = ctx.createLinearGradient(x0, y0, x1, y1);
      gg.addColorStop(0, `rgba(255,230,200,${q.o})`);
      gg.addColorStop(.4, `rgba(${q.c},${q.o * .7})`);
      gg.addColorStop(1, `rgba(${q.c},0)`);
      ctx.strokeStyle = gg; ctx.lineWidth = q.w;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    for (const p of S.parts) {
      const d = (p.s + t * p.v) % 1, rr = R * (.12 + d * 1.1);
      ctx.fillStyle = `rgba(${p.c},${(1 - d) * .9})`;
      ctx.beginPath(); ctx.arc(cx + Math.cos(p.a) * rr, cy + Math.sin(p.a) * rr, p.z * (1 - d * .5), 0, 7); ctx.fill();
    }
    const cr = R * .36 * (1 + .04 * Math.sin(t * 2));
    const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
    cg.addColorStop(0, 'rgba(255,255,255,1)'); cg.addColorStop(.12, 'rgba(255,246,220,.95)');
    cg.addColorStop(.3, 'rgba(255,190,110,.6)'); cg.addColorStop(.6, 'rgba(255,70,120,.22)');
    cg.addColorStop(1, 'rgba(255,70,120,0)');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill();
    const fl = (x0, y0, x1, y1, w, a) => {
      const fg = ctx.createLinearGradient(x0, y0, x1, y1);
      fg.addColorStop(0, 'rgba(120,200,255,0)'); fg.addColorStop(.5, `rgba(225,240,255,${a})`); fg.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = fg;
      if (y0 === y1) ctx.fillRect(x0, y0 - w / 2, x1 - x0, w); else ctx.fillRect(x0 - w / 2, y0, w, y1 - y0);
    };
    fl(cx - R * 1.3, cy, cx + R * 1.3, cy, 2, .6);
    fl(cx, cy - R * .6, cx, cy + R * .6, 1.5, .4);
    ctx.globalCompositeOperation = 'source-over';
  }
  return { create, draw };
})();

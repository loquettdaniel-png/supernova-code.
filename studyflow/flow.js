// Aurora animada do StudyFlow (fundo do topo e ícone)
window.Flow = (() => {
  const RIB = [
    { c: ['45,212,191', '56,189,248'], a: .55, f: 1.6, s: .35, y: .55, amp: .16 },
    { c: ['139,92,246', '244,114,182'], a: .5, f: 1.1, s: .22, y: .62, amp: .2 },
    { c: ['251,191,36', '251,113,133'], a: .35, f: 2.2, s: .5, y: .7, amp: .1 },
    { c: ['56,189,248', '139,92,246'], a: .4, f: .8, s: .15, y: .48, amp: .24 }
  ];
  function stars(n, seed) {
    let s = seed || 3; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    return Array.from({ length: n }, () => [r(), r(), r() * 1.2 + .3, r()]);
  }
  const ST = stars(90, 5);
  function draw(ctx, W, H, t) {
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0c1430'); g.addColorStop(.6, '#0a0f24'); g.addColorStop(1, '#130b2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of ST) {
      ctx.fillStyle = `rgba(255,255,255,${.15 + .5 * s[3] * (.6 + .4 * Math.sin(t * 2 + s[3] * 30))})`;
      ctx.fillRect(s[0] * W, s[1] * H * .7, s[2], s[2]);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const r of RIB) {
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, `rgba(${r.c[0]},0)`); grad.addColorStop(.3, `rgba(${r.c[0]},${r.a})`);
      grad.addColorStop(.7, `rgba(${r.c[1]},${r.a})`); grad.addColorStop(1, `rgba(${r.c[1]},0)`);
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const th = H * (.05 + k * .05);
        for (let x = 0; x <= W; x += 8) {
          const u = x / W;
          const y = H * r.y + Math.sin(u * Math.PI * r.f + t * r.s + k * .4) * H * r.amp + Math.sin(u * 7 + t * r.s * 2) * H * .02;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        for (let x = W; x >= 0; x -= 8) {
          const u = x / W;
          const y = H * r.y + Math.sin(u * Math.PI * r.f + t * r.s + k * .4) * H * r.amp + th + Math.sin(u * 5 + t * .3) * th * .5;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.globalAlpha = .35 - k * .09;
        ctx.fillStyle = grad; ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  return { draw };
})();

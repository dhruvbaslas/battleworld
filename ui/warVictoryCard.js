// Battleworld v2.0 Phase 3 — War Victory Card Generator (1200x700 PNG)
export function renderWarVictoryCanvas(canvas, { winner, loser, salvage, mvp, scoreText = '' }) {
  if (!canvas) return null;
  canvas.width = 1200;
  canvas.height = 700;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createLinearGradient(0, 0, 1200, 700);
  grad.addColorStop(0, '#050914');
  grad.addColorStop(0.55, '#0b192c');
  grad.addColorStop(1, '#102620');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 700);

  // Subtle geometric border
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1144, 644);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, 1116, 616);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('BATTLEWORLD · EARTH-15513 · LIVE 1V1 WAR VICTORY', 78, 118);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px sans-serif';
  ctx.fillText(String(winner || 'VICTOR').toUpperCase(), 78, 232);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`DEFEATED ${String(loser || 'RIVAL').toUpperCase()}`, 78, 288);

  // Info cards
  const cards = [
    ['SALVAGE / OUTCOME', salvage || 'Dominance Points Awarded', '#fde047'],
    ['WAR MVP', mvp || 'Alliance Defenders', '#34d399'],
    ['FINAL SCORE', scoreText || 'Decisive Victory', '#38bdf8'],
  ];
  cards.forEach(([label, val, col], idx) => {
    const x = 78 + idx * 360;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(x, 355, 330, 160);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 355, 330, 160);
    ctx.fillStyle = col;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(label, x + 22, 398);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(String(val).slice(0, 22), x + 22, 452);
  });

  ctx.fillStyle = '#64748b';
  ctx.font = '20px monospace';
  ctx.fillText('https://battle-world.pages.dev/?war=rankings', 78, 616);
  return canvas;
}

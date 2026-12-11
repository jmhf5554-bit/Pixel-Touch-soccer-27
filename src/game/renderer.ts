import {ADS, GX, HAIR, PH, POST, PW, SaveData, stars, t, TeamInfo} from './data';

export interface ActivePlayer {
  n: number;
  nm: string;
  spd: number;
  pas: number;
  sho: number;
  tck: number;
  x: number;
  y: number;
  ph: number;
  run: number;
  head?: number;
}

export interface BallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mode: 'held' | 'pass' | 'cross' | 'shot';
  tgt: number;
  u: number;
  sx: number;
  sy: number;
  cx: number;
  cy: number;
  curve: number;
  px: number;
  py: number;
}

export interface GkState {
  x: number;
  y: number;
  tgt: number;
  delay: number;
  dive: number;
}

export interface DefPlayer {
  x: number;
  y: number;
  ph: number;
}

export interface DefChanceState {
  t: number;
  pick: number;
  side: number;
  res: 'saved' | 'goal' | null;
  rt: number;
}

export interface Snapshot {
  b: [number, number, number];
  gk: [number, number];
  me: [number, number, number, number, number][];
  df: [number, number, number][];
}

export interface RenderContextState {
  phase: 'menu' | 'sim' | 'intro' | 'play' | 'replay' | 'def' | 'end';
  min: number;
  score: [number, number];
  tt: number;
  banner: string;
  me: ActivePlayer[];
  own: number;
  ball: BallState | null;
  gk: GkState | null;
  defs: DefPlayer[];
  df: DefChanceState | null;
  rec: Snapshot[];
  rp: number;
  cam: {x: number; y: number};
  drag: {id: number; path: {x: number; y: number}[]} | null;
  hdUsed: boolean;
  car: boolean;
  teams: [TeamInfo, TeamInfo];
}

export function drawPitch(ctx: CanvasRenderingContext2D) {
  for (let i = -2; i < 22; i++) {
    ctx.fillStyle = i % 2 ? '#2e8b3e' : '#379646';
    ctx.fillRect(-80, (i * PH) / 20, PW + 160, PH / 20 + 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.92)';
  ctx.lineWidth = 3;
  ctx.fillStyle = '#fff';
  ctx.strokeRect(0, 0, PW, PH);
  ctx.beginPath();
  ctx.moveTo(0, PH / 2);
  ctx.lineTo(PW, PH / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PW / 2, PH / 2, 90, 0, 7);
  ctx.stroke();
  ctx.strokeRect(GX - 165, 0, 330, 165);
  ctx.strokeRect(GX - 75, 0, 150, 55);
  ctx.beginPath();
  ctx.arc(GX, 110, 3.5, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(GX, 165, 60, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.strokeRect(GX - 165, PH - 165, 330, 165);
  ctx.strokeRect(GX - 75, PH - 55, 150, 55);

  // Net and goalposts
  ctx.fillStyle = 'rgba(255,255,255,.2)';
  ctx.fillRect(GX - POST, -34, POST * 2, 34);
  ctx.strokeStyle = 'rgba(255,255,255,.4)';
  ctx.lineWidth = 1;
  for (let x = GX - POST; x <= GX + POST; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, -34);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }
  for (let y = -34; y <= 0; y += 9) {
    ctx.beginPath();
    ctx.moveTo(GX - POST, y);
    ctx.lineTo(GX + POST, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(GX - POST, 0);
  ctx.lineTo(GX - POST, -34);
  ctx.lineTo(GX + POST, -34);
  ctx.lineTo(GX + POST, 0);
  ctx.stroke();

  // Advertising boards
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Trebuchet MS",sans-serif';
  ADS.forEach((a, i) => {
    const w = (PW + 160) / ADS.length;
    ctx.fillStyle = a[1];
    ctx.fillRect(-80 + i * w, -82, w - 3, 32);
    ctx.fillStyle = '#fff';
    ctx.fillText(a[0], -80 + i * w + w / 2, -60);
  });
  ctx.fillStyle = '#173a22';
  ctx.fillRect(-80, -120, PW + 160, 38);
}

export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  col: string,
  col2: string,
  ph: number,
  run: number,
  o: {
    up?: boolean;
    sk?: string;
    hr?: string;
    dive?: number;
    head?: number;
    gk?: number;
    sel?: boolean;
  } = {}
) {
  const U = 2;
  const sn = Math.sin(ph);
  const A = run && sn > 0;
  const B = run && sn <= 0;
  const up = !!o.up;
  const skin = o.sk || '#f0b98a';
  const hair = o.hr || HAIR[0];

  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + 9, 11, 5, 0, 0, 7);
  ctx.fill();

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + 9));
  ctx.scale(U, U);
  if (o.dive) {
    ctx.rotate(o.dive * 1.25);
    ctx.translate(o.dive * 3, -2);
  }
  ctx.translate(
    0,
    (run && Math.abs(sn) > 0.7 ? -1 : 0) - (o.head ? Math.round(Math.sin((o.head * Math.PI) / 0.4) * 4) : 0)
  );

  const bx = (X: number, Y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = '#111';
    ctx.fillRect(X - 1, Y - 1, w + 2, h + 2);
    ctx.fillStyle = c;
    ctx.fillRect(X, Y, w, h);
  };
  const fl = (X: number, Y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(X, Y, w, h);
  };

  bx(-3, -3 - (A ? 1 : 0), 2, 3, '#f5f1e3');
  bx(1, -3 - (B ? 1 : 0), 2, 3, '#f5f1e3');
  fl(-3, -1 - (A ? 1 : 0), 2, 1, '#222');
  fl(1, -1 - (B ? 1 : 0), 2, 1, '#222');
  bx(-3, -5, 6, 2, col2);

  const la = B ? -1 : 0;
  const ra = A ? -1 : 0;
  bx(-6, -9 + la, 2, 4, skin);
  bx(4, -9 + ra, 2, 4, skin);
  fl(-6, -9 + la, 2, 2, col);
  fl(4, -9 + ra, 2, 2, col);
  if (o.gk) {
    fl(-6, -6 + la, 2, 2, '#ff7a1a');
    fl(4, -6 + ra, 2, 2, '#ff7a1a');
  }

  bx(-4, -10, 8, 5, col);
  fl(-4, -8, 8, 1, col2);
  bx(-5, -18, 10, 8, skin);

  if (up) {
    fl(-5, -18, 10, 6, hair);
    fl(-5, -14, 1, 2, skin);
    fl(4, -14, 1, 2, skin);
    fl(-1, -12, 2, 1, hair);
  } else {
    fl(-5, -18, 10, 3, hair);
    fl(-5, -15, 1, 2, hair);
    fl(4, -15, 1, 2, hair);
    fl(-3, -14, 2, 2, '#fff');
    fl(1, -14, 2, 2, '#fff');
    fl(-2, -14, 1, 2, '#111');
    fl(2, -14, 1, 2, '#111');
    fl(-1, -11, 2, 1, '#b5584a');
  }
  ctx.restore();

  if (o.sel) {
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 9, 16, 7, 0, 0, 7);
    ctx.stroke();
  }
}

export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, z: number) {
  ctx.fillStyle = 'rgba(0,0,0,.3)';
  ctx.beginPath();
  ctx.ellipse(x + z * 0.2, y + 6, 6, 3, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - z * 0.6, 6.5, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(x, y - z * 0.6, 2.3, 0, 7);
  ctx.fill();
}

export function drawDefScene(ctx: CanvasRenderingContext2D, G: RenderContextState, W: number, H: number) {
  const d = G.df;
  if (!d) return;
  const gw = Math.min(W * 0.7, 560);
  const gh = gw * 0.42;
  const gx = W / 2;
  const gy = H * 0.2;

  ctx.fillStyle = '#2e8b3e';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#379646';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(0, H * 0.2 + i * H * 0.1, W, H * 0.05);
  }
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(gx - gw / 2, gy, gw, gh);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.strokeRect(gx - gw / 2, gy, gw, gh);

  if (d.pick < 0) {
    ctx.fillStyle = 'rgba(242,181,5,.25)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(gx - gw / 2 + (i * gw) / 3 + 3, gy + 3, gw / 3 - 6, gh - 6);
    }
  }

  const sd = d.pick < 0 ? 1 : d.pick;
  const kx = gx + (((sd - 1) * gw) / 3) * Math.min(1, d.t * 3);
  const ky = gy + gh * 0.62;
  ctx.save();
  ctx.translate(kx, ky);
  ctx.scale(3, 3);
  drawPlayer(ctx, 0, 0, '#25b24a', '#0f5a26', 0, 0, {dive: d.pick < 0 ? 0 : d.pick - 1, gk: 1});
  ctx.restore();

  const k = Math.min(1, Math.max(0, (d.t - 1.5) / 0.3));
  const sx = gx;
  const sy = H * 0.82;
  const tx = gx + ((d.side - 1) * gw) / 3;
  const ty = gy + gh * 0.5;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(3, 3);
  drawPlayer(ctx, 0, 0, G.teams[1].c, G.teams[1].c2, d.t * 10, d.t < 1.5 ? 1 : 0, {hr: HAIR[2]});
  ctx.restore();

  ctx.save();
  ctx.translate(sx + 30 + (tx - sx - 30) * k, sy - 10 + (ty - sy + 10) * k);
  ctx.scale(2.2 - k * 1.2, 2.2 - k * 1.2);
  drawBall(ctx, 0, 0, 0);
  ctx.restore();
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  G: RenderContextState,
  save: SaveData,
  f: Snapshot,
  headerAvailable: boolean
) {
  drawPitch(ctx);
  const a = G.teams[0];
  const c = G.teams[1];
  const gx = f.gk[0];
  const gy = 14;

  f.df.forEach((d, i) => drawPlayer(ctx, d[0], d[1], c.c, c.c2, d[2], 1, {hr: HAIR[(i + 2) % 5]}));
  drawPlayer(ctx, gx, gy, '#25b24a', '#0f5a26', 0, 0, {dive: f.gk[1], gk: 1});
  f.me.forEach((p, i) =>
    drawPlayer(ctx, p[0], p[1], a.c, a.c2, p[2], p[3], {
      sel: i === G.own && G.phase === 'play',
      head: p[4],
      up: true,
      hr: G.car && i === 0 && save.car ? save.car.hair : HAIR[i % 5],
      sk: G.car && i === 0 && save.car ? save.car.skin : undefined,
    })
  );
  drawBall(ctx, f.b[0], f.b[1], f.b[2]);

  const b = G.ball;
  if (G.phase === 'play' && b) {
    if (G.drag) {
      const P = G.drag.path;
      const s = P[0];
      const e = P[P.length - 1];
      const len = Math.hypot(e.x - s.x, e.y - s.y);
      const pw = Math.min(1, len / 230);
      ctx.strokeStyle = pw > 0.92 ? '#e5412d' : '#f2b705';
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 7]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      P.forEach((q) => ctx.lineTo(q.x, q.y));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 7, 0, 7);
      ctx.fill();
    }
    if (headerAvailable || (b.mode === 'cross' && b.cy < 230 && !G.hdUsed)) {
      const r = 12 + Math.max(0, 0.8 - b.u) * 160;
      const ok = Math.abs(b.u - 0.8) < 0.1;
      ctx.strokeStyle = ok ? '#3ddc6b' : '#fff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, r, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, 12, 0, 7);
      ctx.stroke();
    }
  }
}

export function drawOverview(ctx: CanvasRenderingContext2D, G: RenderContextState) {
  drawPitch(ctx);
  const bx = PW / 2 + Math.sin(G.tt * 1.1) * 220;
  const by = PH / 2 + Math.cos(G.tt * 0.7) * 330;
  for (let i = 0; i < 7; i++) {
    const ph = G.tt * 8 + i;
    const x = 110 + i * 75;
    const y = by - 120 + ((i * 83) % 260);
    drawPlayer(
      ctx,
      x + Math.sin(G.tt + i) * 22,
      y + Math.cos(G.tt * 1.1 + i) * 18,
      G.teams[0].c,
      G.teams[0].c2,
      ph,
      1,
      {up: true, hr: HAIR[i % 5]}
    );
    drawPlayer(
      ctx,
      x + 30 + Math.cos(G.tt + i) * 22,
      y + 60 + Math.sin(G.tt * 1.2 + i) * 18,
      G.teams[1].c,
      G.teams[1].c2,
      ph,
      1
    );
  }
  drawBall(ctx, bx, by, 0);
}

export function drawHud(ctx: CanvasRenderingContext2D, G: RenderContextState, save: SaveData, W: number, H: number) {
  ctx.save();
  ctx.textAlign = 'center';
  const bw = Math.min(420, W - 20);
  const x = W / 2 - bw / 2;
  ctx.fillStyle = 'rgba(10,30,16,.92)';
  ctx.strokeStyle = '#f5f1e3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, 8, bw, 44, 10);
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 15px "Trebuchet MS",sans-serif';
  ctx.fillStyle = G.teams[0].c;
  ctx.fillText(G.teams[0].n, x + bw * 0.2, 36);
  ctx.fillStyle = G.teams[1].c;
  ctx.fillText(G.teams[1].n, x + bw * 0.8, 36);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS",sans-serif';
  ctx.fillText(G.score[0] + ' – ' + G.score[1], W / 2, 38);
  ctx.font = 'bold 14px "Trebuchet MS",sans-serif';
  ctx.fillStyle = '#f2b705';
  ctx.fillText(t(save.lang, 'min', {m: Math.floor(G.min)}), W / 2, 68);

  if (G.banner) {
    ctx.font = '900 ' + Math.min(58, W / 10) + 'px "Trebuchet MS",sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#111';
    ctx.strokeText(G.banner, W / 2, H * 0.38);
    ctx.fillStyle = '#f2b705';
    ctx.fillText(G.banner, W / 2, H * 0.38);
  }

  if (G.phase === 'play' || G.phase === 'intro') {
    ctx.font = '13px "Trebuchet MS",sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(t(save.lang, 'hint'), W / 2, H - 12);

    const p = G.me[G.own];
    if (p) {
      const ov = Math.round((p.spd + p.pas + p.sho + p.tck) / 4);
      const cx = 12;
      const cy = H - 122;
      ctx.fillStyle = 'rgba(10,30,16,.92)';
      ctx.strokeStyle = G.teams[0].c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx, cy, 196, 96, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = G.teams[0].c;
      ctx.font = '900 30px "Trebuchet MS",sans-serif';
      ctx.fillText(String(p.n), cx + 10, cy + 36);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px "Trebuchet MS",sans-serif';
      ctx.fillText(p.nm, cx + 54, cy + 24);
      ctx.fillStyle = '#f2b705';
      ctx.font = '15px "Trebuchet MS",sans-serif';
      ctx.fillText(stars(Math.min(5, Math.max(1, Math.round(ov / 20)))), cx + 54, cy + 44);
      ctx.fillStyle = '#cfe8d4';
      ctx.font = 'bold 13px "Trebuchet MS",sans-serif';
      ctx.fillText('SPD ' + p.spd, cx + 10, cy + 68);
      ctx.fillText('PAS ' + p.pas, cx + 104, cy + 68);
      ctx.fillText('SHO ' + p.sho, cx + 10, cy + 86);
      ctx.fillText('TCK ' + p.tck, cx + 104, cy + 86);
    }
  }
  ctx.restore();
}

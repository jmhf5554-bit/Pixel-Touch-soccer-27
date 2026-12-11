import {
  CareerState,
  DIFF,
  GX,
  ovr,
  PH,
  POST,
  Position,
  PW,
  REAL,
  SaveData,
  SKEY,
  SQUAD,
  t,
  TeamInfo,
} from './data';
import {
  ActivePlayer,
  BallState,
  DefChanceState,
  DefPlayer,
  drawDefScene,
  drawHud,
  drawOverview,
  drawScene,
  GkState,
  RenderContextState,
  Snapshot,
} from './renderer';
import {sfx} from './sound';

export type ScreenView =
  | {kind: 'menu'}
  | {kind: 'playing'}
  | {kind: 'matchEnd'; score: [number, number]; earn: number; teams: [TeamInfo, TeamInfo]}
  | {kind: 'career'}
  | {
      kind: 'careerResult';
      score: [number, number];
      earn: number;
      myGoals: number;
      nota: string;
      xp: number;
      isSeasonEnd: boolean;
      teams: [TeamInfo, TeamInfo];
    }
  | {kind: 'seasonEnd'; season: number; pts: number; goals: number; champ: boolean; offers: number[]; clubIndex: number};

const DEFAULT_TEAMS: [TeamInfo, TeamInfo] = [
  {n: 'Mandacaru FC', c: '#f2b705', c2: '#222'},
  {n: 'Rio Azul EC', c: '#2f7fff', c2: '#fff'},
];

export function loadSave(): SaveData {
  const base: SaveData = {bux: 0, jogos: 0, gols: 0, lang: 'pt', diff: 1, muted: false, car: null};
  try {
    const raw = localStorage.getItem(SKEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      Object.assign(base, parsed);
    }
  } catch {
    // Ignore storage failures
  }
  if (base.car && !base.car.news) base.car = null;
  sfx.muted = !!base.muted;
  return base;
}

export function persistSave(save: SaveData) {
  try {
    localStorage.setItem(SKEY, JSON.stringify(save));
  } catch {
    // Ignore storage failures
  }
}

function plr(team: TeamInfo, i: number): Partial<ActivePlayer> {
  if (i < 0 || !team.pl) return {};
  const offsets = [
    [6, 2, 8, -8],
    [0, 8, 2, -4],
    [4, -2, 6, -6],
    [-2, 4, 0, 6],
  ];
  const o = offsets[i % 4];
  const s = team.s ?? 65;
  return {
    nm: team.pl[i % 4],
    spd: s + o[0],
    pas: s + o[1],
    sho: s + o[2],
    tck: s + o[3],
  };
}

export function nextOpponentFor(car: CareerState) {
  const cl = REAL[car.club];
  let o = REAL.filter((_, i) => i !== car.club && Math.abs(REAL[i].s - cl.s) <= 26);
  if (o.length < 4) o = REAL.filter((_, i) => i !== car.club);
  return o[(car.round - 1) % o.length];
}

export function addCareerNews(car: CareerState, text: string) {
  car.news.unshift(`${car.season}ª temp. · J${Math.min(10, car.round)}: ${text}`);
  car.news.length = Math.min(car.news.length, 8);
}

export class GameEngine implements RenderContextState {
  phase: RenderContextState['phase'] = 'menu';
  min = 0;
  score: [number, number] = [0, 0];
  skip = false;
  momentDone = false;
  tt = 0;
  banner = '';
  bannerT = 0;
  me: ActivePlayer[] = [];
  own = 0;
  ball: BallState | null = null;
  gk: GkState | null = null;
  defs: DefPlayer[] = [];
  df: DefChanceState | null = null;
  result: 'goal' | 'saved' | 'post' | 'tack' | 'miss' | null = null;
  resT = 0;
  rec: Snapshot[] = [];
  rp = 0;
  cam = {x: 340, y: 430};
  lanceT = 0;
  drag: {id: number; path: {x: number; y: number}[]} | null = null;
  hdUsed = false;
  car = false;
  teams: [TeamInfo, TeamInfo] = [DEFAULT_TEAMS[0], DEFAULT_TEAMS[1]];

  ownS = 65;
  oppS = 65;
  lg = 0;
  sh = 0;
  plan: {t: 'a' | 'd'; m: number}[] = [];
  li = 0;
  runTo: {x: number; y: number} | null = null;
  runId = -1;
  zoom = 1;

  W = 0;
  H = 0;

  save: SaveData;
  private onViewChange: (view: ScreenView) => void;
  private onSaveChange: (save: SaveData) => void;

  private ptrs = new Map<number, {x: number; y: number}>();
  private pinch: {d: number; z: number} | null = null;
  private lastTap = {i: -1, t: 0};
  private pend: ReturnType<typeof setTimeout> | null = null;

  constructor(
    save: SaveData,
    onViewChange: (view: ScreenView) => void,
    onSaveChange: (save: SaveData) => void
  ) {
    this.save = save;
    this.onViewChange = onViewChange;
    this.onSaveChange = onSaveChange;
  }

  private commitSave() {
    persistSave(this.save);
    this.onSaveChange({...this.save});
  }

  sc(): number {
    const b = this.ball;
    return Math.min(this.W / 620, this.H / 520) * this.zoom * (1 + (b ? Math.max(0, (300 - b.y) / 300) * 0.3 : 0));
  }

  toWorld(px: number, py: number) {
    const s = this.sc();
    return {x: (px - this.W / 2) / s + this.cam.x, y: (py - this.H / 2) / s + this.cam.y};
  }

  toScreen(x: number, y: number) {
    const s = this.sc();
    return {x: (x - this.cam.x) * s + this.W / 2, y: (y - this.cam.y) * s + this.H / 2};
  }

  showMenu() {
    this.phase = 'menu';
    this.onViewChange({kind: 'menu'});
  }

  showCareer() {
    this.phase = 'menu';
    if (this.save.car && !this.save.car.news) this.save.car = null;
    this.onViewChange({kind: 'career'});
  }

  startMatch(skip: boolean, car = false) {
    this.car = car;
    if (!car) {
      const i = Math.floor(Math.random() * REAL.length);
      let j: number;
      do {
        j = Math.floor(Math.random() * REAL.length);
      } while (j === i);
      this.teams = [REAL[i], REAL[j]];
      this.ownS = REAL[i].s;
      this.oppS = REAL[j].s;
    }
    this.lg = 0;
    this.sh = 0;
    this.phase = 'sim';
    this.min = 0;
    this.score = [0, 0];
    this.skip = skip;
    this.momentDone = false;
    this.banner = '';
    this.bannerT = 0;
    this.tt = 0;

    const n = 5 + Math.floor(Math.random() * 5);
    const d = this.oppS >= this.ownS ? 2 : 1;
    const ty: ('a' | 'd')[] = [];
    for (let i = 0; i < n; i++) ty.push(i < d ? 'd' : 'a');
    ty.sort(() => Math.random() - 0.5);
    this.plan = ty.map((x, idx) => ({t: x, m: Math.round(6 + (idx * 80) / n + Math.random() * 5)}));
    this.li = 0;
    this.onViewChange({kind: 'playing'});
    if (!skip) sfx.whistle();
  }

  careerPlay(skip: boolean) {
    const c = this.save.car;
    if (!c) return;
    const o = nextOpponentFor(c);
    this.teams = [REAL[c.club], o];
    this.ownS = REAL[c.club].s;
    this.oppS = o.s;
    this.startMatch(skip, true);
  }

  private startLance() {
    this.phase = 'intro';
    this.bannerT = 1.4;
    this.banner = t(this.save.lang, 'moment');
    this.me = SQUAD.map((p, i) => ({
      ...p,
      ph: 0,
      run: 0,
      ...plr(this.teams[0], this.car ? i - 1 : i),
    }));
    if (this.car && this.save.car) {
      const k = this.save.car;
      Object.assign(this.me[0], {nm: k.name, spd: k.spd, pas: k.pas, sho: k.sho, tck: k.tck});
    }
    this.own = 0;
    this.ball = {x: 340, y: 418, z: 0, vx: 0, vy: 0, vz: 0, mode: 'held', tgt: -1, u: 0, sx: 0, sy: 0, cx: 0, cy: 0, curve: 0, px: 0, py: 0};
    this.gk = {x: GX, y: 14, tgt: GX, delay: 0, dive: 0};
    this.defs = [
      {x: 250, y: 270, ph: 0},
      {x: 430, y: 250, ph: 0},
      {x: 340, y: 150, ph: 0},
    ];
    this.result = null;
    this.runTo = null;
    this.runId = -1;
    this.rec = [];
    this.lanceT = 0;
    this.drag = null;
    this.hdUsed = false;
    this.cam = {x: 340, y: 380};
    this.zoom = 1;
    sfx.whistle();
  }

  private launch(vx: number, vy: number, vz: number, curve: number) {
    const b = this.ball;
    if (!b || !this.gk) return;
    b.vx = vx;
    b.vy = vy;
    b.vz = vz;
    b.curve = curve;
    b.mode = 'shot';
    const sp = Math.hypot(vx, vy) || 1;
    b.px = -vy / sp;
    b.py = vx / sp;
    let x = b.x;
    let y = b.y;
    let wx = vx;
    let wy = vy;
    for (let i = 0; i < 300 && y > 0; i++) {
      wx += (b.px * curve * 500) / 60;
      wy += (b.py * curve * 500) / 60;
      x += wx / 60;
      y += wy / 60;
    }
    this.gk.tgt = Math.max(
      GX - 115,
      Math.min(GX + 115, x + (Math.random() - 0.5) * 2 * DIFF[this.save.diff].gkErr * (1.3 - this.oppS / 100))
    );
    this.gk.delay = 0.12;
    sfx.kick();
  }

  private doShot(path: {x: number; y: number}[]) {
    const c = this.me[this.own];
    const a = path[0];
    const e = path[path.length - 1];
    const dx = e.x - a.x;
    const dy = e.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 28 || dy > -12) return;
    const p = Math.min(1, len / 230);
    const m = path[path.length >> 1];
    const lat = ((m.x - a.x) * dy - (m.y - a.y) * dx) / len;
    const curve = Math.max(-1, Math.min(1, (-lat / len) * 4));
    const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * (1 - c.sho / 100) * 0.3 + (p > 0.92 ? (Math.random() - 0.5) * 0.2 : 0);
    const sp = 480 + p * 820;
    this.launch(Math.cos(ang) * sp, Math.sin(ang) * sp, 90 + p * 130 + (p > 0.92 ? Math.random() * 120 : 0), curve);
  }

  private doPass(i: number) {
    const b = this.ball;
    if (this.phase !== 'play' || !b || b.mode !== 'held' || i === this.own || this.result) return;
    b.mode = 'pass';
    b.tgt = i;
    this.runTo = null;
    sfx.pass();
  }

  private doCross(i: number) {
    const b = this.ball;
    const p = this.me[i];
    if (this.phase !== 'play' || !b || b.mode !== 'held' || i === this.own || this.result || !p) return;
    this.runTo = null;
    Object.assign(b, {mode: 'cross', tgt: i, u: 0, sx: b.x, sy: b.y, cx: p.x, cy: p.y - 35});
    this.hdUsed = false;
    sfx.kick();
  }

  headerOK(): boolean {
    const b = this.ball;
    return !!b && b.mode === 'cross' && b.cy < 230 && b.u > 0.45 && !this.hdUsed;
  }

  private doHeader() {
    const b = this.ball;
    if (!b) return;
    const q = 1 - Math.abs(b.u - 0.8) / 0.2;
    this.hdUsed = true;
    if (q <= 0) return;
    const tx = GX + (Math.random() - 0.5) * POST * 1.6;
    const ang = Math.atan2(-b.y, tx - b.x) + (Math.random() - 0.5) * (1 - q) * 0.5;
    if (this.me[b.tgt]) this.me[b.tgt].head = 0.4;
    this.launch(Math.cos(ang) * 650, Math.sin(ang) * 650, 30, 0);
  }

  private endLance(res: 'goal' | 'saved' | 'post' | 'tack' | 'miss') {
    this.result = res;
    this.resT = 0;
    if (res === 'goal' || res === 'saved' || res === 'post') this.sh++;
    if (res === 'goal') {
      this.score[0]++;
      this.lg++;
      sfx.goal();
    } else if (res === 'post') {
      sfx.post();
    } else if (res === 'saved') {
      sfx.save();
    }
    this.banner = t(this.save.lang, res === 'goal' ? 'goal' : res === 'saved' ? 'saved' : res === 'post' ? 'post' : res === 'tack' ? 'tack' : 'miss');
    this.bannerT = 9;
  }

  snap(): Snapshot {
    const b = this.ball ?? {x: 340, y: 418, z: 0};
    const gk = this.gk ?? {x: GX, dive: 0};
    return {
      b: [b.x, b.y, b.z],
      gk: [gk.x, gk.dive],
      me: this.me.map((p) => [p.x, p.y, p.ph, p.run, p.head || 0]),
      df: this.defs.map((d) => [d.x, d.y, d.ph]),
    };
  }

  private stepLance(dt: number) {
    const b = this.ball;
    const gk = this.gk;
    if (!b || !gk) return;
    this.lanceT += dt;
    this.rec.push(this.snap());
    if (this.rec.length > 220) this.rec.shift();

    const res = this.result;
    if (!res) {
      this.me.forEach((p, i) => {
        p.head = Math.max(0, (p.head || 0) - dt);
        if (i === this.own && b.mode === 'held') {
          const q = this.runTo;
          p.run = 0;
          if (q) {
            const dx = q.x - p.x;
            const dy = q.y - p.y;
            const L = Math.hypot(dx, dy);
            if (L < 6) {
              this.runTo = null;
            } else {
              const st = Math.min((130 + p.spd * 0.9) * dt, L);
              p.x = Math.max(20, Math.min(PW - 20, p.x + (dx / L) * st));
              p.y = Math.max(30, p.y + (dy / L) * st);
              p.run = 1;
              p.ph += dt * 12;
            }
          }
        } else if (p.y > 120) {
          p.y -= (38 + p.spd * 0.35) * dt;
          p.run = 1;
          p.ph += dt * 10;
        } else {
          p.run = 0;
        }
      });

      const car = this.me[this.own];
      for (const d of this.defs) {
        if (b.mode === 'shot') continue;
        const tx = b.mode === 'held' ? car.x : b.x;
        const ty = b.mode === 'held' ? car.y : b.y;
        const dx = tx - d.x;
        const dy = ty - d.y;
        const L = Math.hypot(dx, dy) || 1;
        const s = DIFF[this.save.diff].def * (0.85 + this.oppS / 300);
        d.x += (dx / L) * s * dt;
        d.y += (dy / L) * s * dt;
        d.ph += dt * 11;
        if (b.mode === 'held' && L < 24) this.endLance('tack');
        if (b.mode === 'pass' && L < 14) this.endLance('tack');
      }

      if (!this.result) {
        if (b.mode === 'held') {
          b.x = car.x;
          b.y = car.y - 12;
          if (this.lanceT > 12) this.endLance('tack');
        } else if (b.mode === 'pass') {
          const p = this.me[b.tgt];
          const dx = p.x - b.x;
          const dy = p.y - 20 - b.y;
          const L = Math.hypot(dx, dy) || 1;
          b.x += (dx / L) * 650 * dt;
          b.y += (dy / L) * 650 * dt;
          if (L < 14) {
            this.own = b.tgt;
            b.mode = 'held';
          }
        } else if (b.mode === 'cross') {
          b.u += dt / 0.95;
          const u = Math.min(1, b.u);
          b.x = b.sx + (b.cx - b.sx) * u;
          b.y = b.sy + (b.cy - b.sy) * u;
          b.z = 90 * Math.sin(Math.PI * u);
          if (b.u >= 1) {
            b.z = 0;
            if (b.cy >= 230) {
              this.own = b.tgt;
              b.mode = 'held';
            } else {
              this.endLance('miss');
            }
          }
        } else if (b.mode === 'shot') {
          b.vx += b.px * b.curve * 500 * dt;
          b.vy += b.py * b.curve * 500 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.vz -= 600 * dt;
          if (b.z < 0) {
            b.z = 0;
            b.vz = 0;
          }
          if (gk.delay > 0) {
            gk.delay -= dt;
          } else {
            const d = gk.tgt - gk.x;
            const st = Math.max(-380 * dt, Math.min(380 * dt, d));
            gk.x += st;
            gk.dive = Math.abs(d) > 40 ? Math.sign(d) : 0;
          }
          if (b.y <= 0) {
            const inside = Math.abs(b.x - GX) <= POST && b.z < 62;
            if (inside) {
              if (Math.abs(gk.x - b.x) < (gk.dive ? 40 : 30)) {
                b.vy = 120;
                b.vx *= 0.2;
                this.endLance('saved');
              } else {
                this.endLance('goal');
              }
            } else if (Math.abs(Math.abs(b.x - GX) - POST) < 7 && b.z < 62) {
              b.vy = 160;
              this.endLance('post');
            } else {
              this.endLance('miss');
            }
          } else if (b.x < -20 || b.x > PW + 20 || b.y > PH) {
            this.endLance('miss');
          }
        }
      }
    } else {
      this.resT += dt;
      if (b.mode === 'shot') {
        b.vx *= 0.985;
        b.x += b.vx * dt;
        b.y = this.result === 'goal' ? Math.max(b.y + b.vy * dt * 0.3, -24) : b.y + b.vy * dt;
      }
      const wait = res === 'goal' ? 0.9 : 1.4;
      if (this.resT > wait) {
        if (res === 'goal') {
          this.phase = 'replay';
          this.rp = Math.max(0, this.rec.length - 140);
          this.banner = t(this.save.lang, 'replay');
          this.bannerT = 9;
        } else {
          this.resumeSim();
        }
      }
    }

    const s = this.sc();
    const tx = GX + (b.x - GX) * 0.6;
    const ty = b.y - 70 / s;
    this.cam.x += (tx - this.cam.x) * Math.min(1, dt * 4);
    this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 4);
  }

  private startDef() {
    this.phase = 'def';
    this.df = {t: 0, pick: -1, side: Math.floor(Math.random() * 3), res: null, rt: 0};
    this.banner = t(this.save.lang, 'defend');
    this.bannerT = 9;
    sfx.whistle();
  }

  private stepDef(dt: number) {
    const d = this.df;
    if (!d) return;
    d.t += dt;
    if (d.t > 1.5 && !d.res) {
      const sv = (d.pick === d.side && Math.random() < 0.85 - (this.oppS - 50) / 250) || (d.pick === 1 && Math.random() < 0.15);
      d.res = sv ? 'saved' : 'goal';
      d.rt = 0;
      if (!sv) {
        this.score[1]++;
        sfx.save();
      } else {
        sfx.goal();
      }
      this.banner = t(this.save.lang, sv ? 'saved2' : 'goal2');
    }
    if (d.res) {
      d.rt += dt;
      if (d.rt > 1.6) this.resumeSim();
    }
  }

  private resumeSim() {
    this.phase = 'sim';
    this.banner = '';
    this.bannerT = 0;
    this.momentDone = true;
    this.drag = null;
  }

  private stepSim(dt: number) {
    this.tt += dt;
    const prev = Math.floor(this.min);
    this.min += dt * 10;
    if (this.skip) {
      for (let m = prev + 1; m <= Math.floor(this.min) && m <= 90; m++) {
        if (Math.random() < (0.022 * this.ownS) / 60) this.score[0]++;
        if (Math.random() < ((0.02 + this.save.diff * 0.006) * this.oppS) / 60) this.score[1]++;
      }
    }
    if (!this.skip && this.li < this.plan.length && this.min >= this.plan[this.li].m) {
      this.min = this.plan[this.li].m;
      const k = this.plan[this.li++];
      if (k.t === 'a') this.startLance();
      else this.startDef();
      return;
    }
    if (this.min >= 90) {
      this.min = 90;
      this.endMatch();
    }
  }

  private endMatch() {
    this.phase = 'end';
    if (this.car && this.save.car && this.skip && Math.random() < ovr(this.save.car) / 220) {
      this.lg = 1;
      this.score[0]++;
    }
    const [a, c] = this.score;
    const win = a > c;
    const dr = a === c;
    const earn = 40 + a * 20 + (win ? 100 : dr ? 40 : 0);
    this.save.bux += earn;
    this.save.jogos++;
    this.save.gols += a;

    if (this.car && this.save.car) {
      const p = this.save.car;
      const xp = 1 + this.lg * 2 + (win ? 2 : 0);
      const nota = Math.max(4, Math.min(10, 5.5 + this.lg * 1.2 + this.sh * 0.15 + (win ? 0.6 : dr ? 0.2 : -0.3))).toFixed(1);
      const o = this.teams[1];
      p.pts += win ? 3 : dr ? 1 : 0;
      p.goals += this.lg;
      p.gols += this.lg;
      p.played++;
      p.tp += xp;
      addCareerNews(
        p,
        `${win ? 'Vitória' : dr ? 'Empate' : 'Derrota'} ${a}x${c} contra o ${o.n}. ` +
          (this.lg >= 2
            ? 'Você foi o craque da partida!'
            : this.lg === 1
              ? 'Você marcou e foi elogiado.'
              : 'Torcida pede mais gols do camisa ' + p.name + '.')
      );
      if (Math.random() < 0.3) {
        const x = REAL[Math.floor(Math.random() * REAL.length)];
        if (x !== REAL[p.club]) addCareerNews(p, 'Olheiros do ' + x.n + ' acompanham o seu desempenho.');
      }
      p.round++;
      this.commitSave();
      this.onViewChange({
        kind: 'careerResult',
        score: [a, c],
        earn,
        myGoals: this.lg,
        nota,
        xp,
        isSeasonEnd: p.round > 10,
        teams: [this.teams[0], this.teams[1]],
      });
      return;
    }

    this.commitSave();
    this.onViewChange({
      kind: 'matchEnd',
      score: [a, c],
      earn,
      teams: [this.teams[0], this.teams[1]],
    });
  }

  finishSeasonPreview() {
    const p = this.save.car;
    if (!p) return;
    const cl = REAL[p.club];
    const champ = p.pts >= 22;
    if (champ) p.titles++;
    p.ovrH.push(ovr(p));
    p.hist.push(`${p.season}: ${cl.n} · ${p.pts} pts · ${p.goals} g${champ ? ' 🏆' : ''}`);
    const lim = cl.s + 8 + (p.goals >= 3 ? 8 : 0) + (champ ? 8 : 0);
    const offers = REAL.map((_, i) => i)
      .filter((i) => i !== p.club && REAL[i].s <= lim && REAL[i].s >= cl.s - 16)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const season = p.season;
    const pts = p.pts;
    const goals = p.goals;
    const clubIndex = p.club;
    this.commitSave();
    this.onViewChange({kind: 'seasonEnd', season, pts, goals, champ, offers, clubIndex});
  }

  moveClub(clubIndex: number) {
    const p = this.save.car;
    if (!p) return;
    const old = p.club;
    p.club = clubIndex;
    p.season++;
    p.round = 1;
    p.pts = 0;
    p.goals = 0;
    p.age++;
    p.tp += 4;
    if (p.age <= 26) {
      for (const k of ['spd', 'pas', 'sho', 'tck'] as const) {
        if (Math.random() < 0.5) p[k] = Math.min(99, p[k] + 1);
      }
    }
    addCareerNews(
      p,
      clubIndex === old
        ? 'Você renovou o contrato com o ' + REAL[clubIndex].n + '.'
        : 'Transferência confirmada: ' + REAL[old].n + ' → ' + REAL[clubIndex].n + '!'
    );
    this.commitSave();
    this.showCareer();
  }

  createCareer(params: {name: string; pos: Position; skin: string; hair: string; club: number}) {
    const base = {ATA: [58, 50, 64, 34], MEI: [56, 64, 54, 44], VOL: [56, 56, 46, 62]}[params.pos];
    const cleanName = params.name.replace(/[<>&"']/g, '').trim().slice(0, 14) || 'Craque';
    const car: CareerState = {
      name: cleanName,
      pos: params.pos,
      skin: params.skin,
      hair: params.hair,
      age: 17,
      club: params.club,
      spd: base[0],
      pas: base[1],
      sho: base[2],
      tck: base[3],
      tp: 3,
      season: 1,
      round: 1,
      pts: 0,
      goals: 0,
      gols: 0,
      played: 0,
      titles: 0,
      hist: [],
      ovrH: [],
      news: [],
      tab: 'home',
    };
    addCareerNews(car, 'Você assinou seu primeiro contrato profissional com o ' + REAL[car.club].n + '!');
    this.save.car = car;
    this.commitSave();
  }

  upAttr(k: 'spd' | 'pas' | 'sho' | 'tck') {
    const c = this.save.car;
    if (!c || c.tp <= 0 || c[k] >= 99) return;
    c[k]++;
    c.tp--;
    this.commitSave();
  }

  setCareerTab(tab: 'home' | 'evo') {
    if (!this.save.car) return;
    this.save.car.tab = tab;
    this.commitSave();
  }

  deleteCareer() {
    this.save.car = null;
    this.commitSave();
  }

  update(dt: number) {
    if (this.phase === 'sim') {
      this.stepSim(dt);
    } else if (this.phase === 'intro') {
      this.bannerT -= dt;
      if (this.bannerT <= 0) {
        this.phase = 'play';
        this.banner = '';
        this.bannerT = 0;
      }
    } else if (this.phase === 'play') {
      this.stepLance(dt);
    } else if (this.phase === 'replay') {
      this.rp += 0.5;
      if (this.rp >= this.rec.length - 1) this.resumeSim();
    } else if (this.phase === 'def') {
      this.stepDef(dt);
    }
  }

  render(ctx: CanvasRenderingContext2D) {
    const W = this.W;
    const H = this.H;
    if (this.phase === 'def') {
      drawDefScene(ctx, this, W, H);
      drawHud(ctx, this, this.save, W, H);
      return;
    }
    ctx.fillStyle = '#0e2a17';
    ctx.fillRect(0, 0, W, H);

    if (this.phase === 'menu' || this.phase === 'end' || this.phase === 'sim') {
      ctx.save();
      const s = Math.min(W / (PW + 160), H / (PH + 240)) * (this.phase === 'sim' ? 1 : 1.05);
      ctx.translate(W / 2, H / 2 + 10);
      ctx.scale(s, s);
      ctx.translate(-PW / 2, -PH / 2 + 20);
      if (this.phase === 'menu' || this.phase === 'end') this.tt += 0.016;
      drawOverview(ctx, this);
      ctx.restore();
      if (this.phase === 'sim') drawHud(ctx, this, this.save, W, H);
      return;
    }

    ctx.save();
    const s = this.sc();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-this.cam.x, -this.cam.y);
    let f: Snapshot;
    if (this.phase === 'replay') {
      f = this.rec[Math.floor(this.rp)] || this.rec[this.rec.length - 1];
      this.cam.x += (GX + (f.b[0] - GX) * 0.6 - this.cam.x) * 0.08;
      this.cam.y += (f.b[1] - 70 / s - this.cam.y) * 0.08;
    } else {
      f = this.snap();
    }
    drawScene(ctx, this, this.save, f, this.headerOK());
    ctx.restore();
    drawHud(ctx, this, this.save, W, H);
  }

  private pdist(): number {
    const a = [...this.ptrs.values()];
    if (a.length < 2) return 1;
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1;
  }

  private hitMate(px: number, py: number): number {
    let best = -1;
    let bd = 34;
    this.me.forEach((p, i) => {
      if (i === this.own) return;
      const s = this.toScreen(p.x, p.y - 10);
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  onPointerDown(cv: HTMLCanvasElement, e: PointerEvent) {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture failures
    }
    this.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (this.phase === 'def' && this.df && this.df.pick < 0) {
      this.df.pick = Math.min(2, Math.floor((e.clientX / this.W) * 3));
      return;
    }
    if (this.ptrs.size === 2) {
      this.pinch = {d: this.pdist(), z: this.zoom};
      this.drag = null;
      return;
    }
    if (this.phase !== 'play' || this.result) return;
    const b = this.ball;
    if (this.headerOK()) {
      this.doHeader();
      return;
    }
    if (!b || b.mode !== 'held') return;
    const w = this.toWorld(e.clientX, e.clientY);
    const c = this.me[this.own];
    const sc0 = this.toScreen(c.x, c.y - 10);
    if (Math.hypot(sc0.x - e.clientX, sc0.y - e.clientY) < 44) {
      this.drag = {id: e.pointerId, path: [{x: c.x, y: c.y}, w]};
      return;
    }
    const i = this.hitMate(e.clientX, e.clientY);
    if (i >= 0) {
      const now = performance.now();
      if (this.lastTap.i === i && now - this.lastTap.t < 320) {
        if (this.pend) clearTimeout(this.pend);
        this.lastTap.i = -1;
        this.doCross(i);
      } else {
        this.lastTap = {i, t: now};
        if (this.pend) clearTimeout(this.pend);
        this.pend = setTimeout(() => {
          this.lastTap.i = -1;
          this.doPass(i);
        }, 300);
      }
    } else {
      this.runTo = w;
      this.runId = e.pointerId;
    }
  }

  onPointerMove(e: PointerEvent) {
    if (this.ptrs.has(e.pointerId)) {
      this.ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    }
    if (this.runId === e.pointerId && this.ball && this.ball.mode === 'held') {
      this.runTo = this.toWorld(e.clientX, e.clientY);
    }
    if (this.pinch && this.ptrs.size >= 2) {
      this.zoom = Math.max(0.6, Math.min(2, (this.pinch.z * this.pdist()) / this.pinch.d));
      return;
    }
    if (this.drag && this.drag.id === e.pointerId) {
      this.drag.path.push(this.toWorld(e.clientX, e.clientY));
    }
  }

  onPointerUp(e: PointerEvent) {
    this.ptrs.delete(e.pointerId);
    if (this.runId === e.pointerId) this.runId = -1;
    if (this.ptrs.size < 2) this.pinch = null;
    if (this.drag && this.drag.id === e.pointerId) {
      const p = this.drag.path;
      this.drag = null;
      if (this.phase === 'play' && !this.result && this.ball && this.ball.mode === 'held') {
        this.doShot(p);
      }
    }
  }

  onWheel(deltaY: number) {
    this.zoom = Math.max(0.6, Math.min(2, this.zoom - Math.sign(deltaY) * 0.08));
  }
}

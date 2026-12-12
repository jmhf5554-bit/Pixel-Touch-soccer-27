/* eslint-disable @typescript-eslint/no-explicit-any */
import type {GameLang} from '../components/DownloadModal';
import type {PlayerAppearance} from '../grounds/models';

export interface GroundsLaunchData {
  appearance: PlayerAppearance;
  kitPool: {name: string; col: string; col2: string}[];
}

export interface GameController {
  destroy: () => void;
  setSuspended: (suspended: boolean) => void;
  applyGroundsReward: (bux: number, goals: number, tp: number) => void;
}

export interface MountOptions {
  canvas: HTMLCanvasElement;
  ui: HTMLDivElement;
  quitBtn: HTMLButtonElement;
  skipBtn: HTMLButtonElement;
  xactEl: HTMLDivElement;
  onOpenDownload: () => void;
  onLangChange: (lang: GameLang) => void;
  onOpenGrounds: (data: GroundsLaunchData) => void;
}

export function mountCraqueGame(opts: MountOptions): GameController {
  const {canvas: cv, ui, quitBtn, skipBtn, xactEl, onOpenDownload, onLangChange, onOpenGrounds} = opts;
  const ctx = cv.getContext('2d')!;

  /* =========================== 1. DADOS =========================== */
  const TEAMS: any[] = [
    {n: 'Mandacaru FC', c: '#3b9cff', c2: '#222', s: 65},
    {n: 'Rio Azul EC', c: '#2f7fff', c2: '#fff', s: 65},
  ];
  const PW = 680,
    PH = 1050,
    GX = 340,
    POST = 80; // campo vertical; gol adversário no topo (y=0)
  const ADS: [string, string][] = [
    ['VELOZ', '#e5412d'],
    ['NOVA BANK', '#2a6fdb'],
    ['SUPRA', '#3b9cff'],
    ['ORBE TV', '#7a3fd1'],
    ['AQUALIS', '#17a589'],
  ];

  const I18N: Record<string, any> = {
    pt: {
      defend: 'DEFENDA!',
      saved2: 'DEFENDEU!',
      goal2: 'GOL DO ADVERSÁRIO',
      title: 'Craque de Carreira',
      sub: 'Simule a partida e jogue o lance decisivo com passes, cruzamentos e defesa.',
      play: 'Jogar partida',
      sim: 'Simular tudo',
      diff: 'Dificuldade',
      d: ['Fácil', 'Normal', 'Difícil'],
      fs: 'Tela cheia',
      stats: 'Jogos: {j} · Gols: {g} · Bux: {b}',
      moment: 'LANCE PERIGOSO!',
      hint: 'toque no campo = correr · 1 toque no colega = passe · 2 toques = cruzar · arraste do craque = chute',
      head: 'TOQUE!',
      goal: 'GOOOL!',
      saved: 'Defendeu o goleiro!',
      miss: 'Pra fora!',
      tack: 'Perdeu a bola!',
      post: 'NA TRAVE!',
      replay: 'REPETIÇÃO',
      ft: 'Fim de jogo',
      win: 'Vitória!',
      draw: 'Empate',
      lose: 'Derrota',
      again: 'Jogar de novo',
      menu: 'Menu',
      bux: '+{n} bux',
      min: "{m}'",
    },
    en: {
      title: 'Career Striker',
      sub: 'Simulate the match and play the key chance with passes, crosses and defense.',
      play: 'Play match',
      sim: 'Simulate all',
      diff: 'Difficulty',
      d: ['Easy', 'Medium', 'Hard'],
      fs: 'Fullscreen',
      stats: 'Games: {j} · Goals: {g} · Bux: {b}',
      moment: 'DANGEROUS CHANCE!',
      hint: 'Tap field = run · tap teammate = pass · double tap = cross · drag from star = shot',
      head: 'TAP!',
      goal: 'GOOOAL!',
      saved: 'Keeper saves!',
      miss: 'Wide!',
      tack: 'Ball lost!',
      post: 'HITS THE POST!',
      replay: 'REPLAY',
      ft: 'Full time',
      win: 'Victory!',
      draw: 'Draw',
      lose: 'Defeat',
      again: 'Play again',
      menu: 'Menu',
      bux: '+{n} bux',
      min: "{m}'",
    },
    es: {
      title: 'Crack de Carrera',
      sub: 'Simula el partido y juega la jugada clave con pases, centros y defensa.',
      play: 'Jugar partido',
      sim: 'Simular todo',
      diff: 'Dificultad',
      d: ['Fácil', 'Medio', 'Difícil'],
      fs: 'Pantalla completa',
      stats: 'Partidos: {j} · Goles: {g} · Bux: {b}',
      moment: '¡JUGADA PELIGROSA!',
      hint: 'toca el campo = correr · 1 toque = pase · 2 toques = centro · arrastra desde el crack = tiro',
      head: '¡TOCA!',
      goal: '¡GOOOL!',
      saved: '¡Atajó el portero!',
      miss: '¡Afuera!',
      tack: '¡Perdiste el balón!',
      post: '¡AL PALO!',
      replay: 'REPETICIÓN',
      ft: 'Final del partido',
      win: '¡Victoria!',
      draw: 'Empate',
      lose: 'Derrota',
      again: 'Jugar de nuevo',
      menu: 'Menú',
      bux: '+{n} bux',
      min: "{m}'",
    },
  };

  const t = (k: string, o?: Record<string, string | number>) => {
    let s: string = (I18N[save.lang] || I18N.pt)[k] || I18N.pt[k];
    if (o) for (const x in o) s = s.replace('{' + x + '}', String(o[x]));
    return s;
  };

  const SQUAD = [
    {n: 10, nm: 'Rafa Lima', spd: 78, pas: 80, sho: 84, tck: 42, x: 340, y: 430},
    {n: 7, nm: 'Cacá Souza', spd: 88, pas: 72, sho: 76, tck: 35, x: 180, y: 360},
    {n: 9, nm: 'Duda Pires', spd: 74, pas: 68, sho: 88, tck: 40, x: 500, y: 330},
    {n: 11, nm: 'Téo Matos', spd: 80, pas: 70, sho: 81, tck: 38, x: 330, y: 215},
  ];
  const DIFF = [
    {gkErr: 100, def: 55},
    {gkErr: 62, def: 75},
    {gkErr: 34, def: 100},
  ];

  /* =========================== 2. SAVE =========================== */
  const SKEY = 'craque_carreira_mvp_v2';
  const save: any = {
    bux: 0,
    jogos: 0,
    gols: 0,
    lang: 'pt',
    diff: 1,
    car: null,
    cars: [null, null, null],
    cur: 0,
    coach: null,
    tut: 0,
  };
  try {
    const s = localStorage.getItem(SKEY);
    if (s) Object.assign(save, JSON.parse(s));
  } catch {
    // ignore storage read errors
  }
  if (!Array.isArray(save.cars)) save.cars = [null, null, null];
  if (save.car && !save.cars.some((x: any) => x)) save.cars[0] = save.car;
  save.cur = save.cur || 0;
  save.car = save.cars[save.cur] || null;
  if (!['pt', 'en', 'es'].includes(save.lang)) save.lang = 'pt';
  onLangChange(save.lang as GameLang);

  function store() {
    try {
      if (save.car) save.cars[save.cur] = save.car;
      localStorage.setItem(SKEY, JSON.stringify({...save, car: null}));
    } catch {
      // ignore quota/private mode errors
    }
  }

  /* =========================== 3. ESTADO / CÂMERA =========================== */
  let W = 0,
    H = 0,
    zoom = 1;
  function resize() {
    const d = devicePixelRatio || 1;
    W = innerWidth;
    H = innerHeight;
    cv.width = W * d;
    cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', resize);
  resize();

  const G: any = {
    phase: 'menu',
    min: 0,
    score: [0, 0],
    momentMin: 40,
    skip: false,
    momentDone: false,
    tt: 0,
    banner: '',
    bannerT: 0,
    me: [],
    own: 0,
    ball: null,
    gk: null,
    defs: [],
    result: null,
    resT: 0,
    rec: [],
    rp: 0,
    cam: {x: 340, y: 430},
    lanceT: 0,
    drag: null,
    hdUsed: false,
  };

  function sc() {
    const b = G.ball;
    return Math.min(W / 620, H / 520) * zoom * (1 + (b ? Math.max(0, (300 - b.y) / 300) * 0.3 : 0));
  }
  const toWorld = (px: number, py: number) => {
    const s = sc();
    return {x: (px - W / 2) / s + G.cam.x, y: (py - H / 2) / s + G.cam.y};
  };
  const toScreen = (x: number, y: number) => {
    const s = sc();
    return {x: (x - G.cam.x) * s + W / 2, y: (y - G.cam.y) * s + H / 2};
  };

  /* =========================== 7b. DADOS CLUBES (antes de funções que referenciam REAL) =========================== */
  const REAL: any[] = [
    {n: 'Vasco', c: '#222', c2: '#fff', s: 52, pl: ['Vegetti', 'Coutinho', 'Rayan', 'Hugo Moura']},
    {n: 'Fortaleza', c: '#1b4fa8', c2: '#d8232a', s: 54, pl: ['Lucero', 'Pikachu', 'Moisés', 'Tomás Pochettino']},
    {n: 'Santos', c: '#f5f5f5', c2: '#222', s: 56, pl: ['Neymar', 'Soteldo', 'Gabriel Barbosa', 'Guilherme']},
    {n: 'Corinthians', c: '#f5f5f5', c2: '#222', s: 62, pl: ['Memphis Depay', 'Yuri Alberto', 'Rodrigo Garro', 'Romero']},
    {n: 'São Paulo', c: '#f5f5f5', c2: '#d8232a', s: 62, pl: ['Lucas Moura', 'Calleri', 'Luciano', 'Wellington Rato']},
    {n: 'Botafogo', c: '#222', c2: '#fff', s: 66, pl: ['Igor Jesus', 'Savarino', 'Luiz Henrique', 'Artur']},
    {n: 'Flamengo', c: '#c8102e', c2: '#222', s: 72, pl: ['Pedro', 'De Arrascaeta', 'Bruno Henrique', 'Gerson']},
    {n: 'Palmeiras', c: '#0b7a3b', c2: '#fff', s: 72, pl: ['Estêvão', 'Raphael Veiga', 'Flaco López', 'Mauricio']},
    {n: 'PSG', c: '#004170', c2: '#da291c', s: 83, pl: ['Dembélé', 'Barcola', 'Vitinha', 'Gonçalo Ramos']},
    {n: 'Arsenal', c: '#e5252a', c2: '#fff', s: 84, pl: ['Saka', 'Ødegaard', 'Martinelli', 'Havertz']},
    {n: 'Barcelona', c: '#a50044', c2: '#004d98', s: 85, pl: ['Lamine Yamal', 'Raphinha', 'Lewandowski', 'Pedri']},
    {n: 'Bayern', c: '#dc052d', c2: '#fff', s: 85, pl: ['Kane', 'Musiala', 'Olise', 'Sané']},
    {n: 'Manchester City', c: '#6cabdd', c2: '#fff', s: 86, pl: ['Haaland', 'Foden', 'De Bruyne', 'Doku']},
    {n: 'Real Madrid', c: '#f5f5f5', c2: '#c9a227', s: 88, pl: ['Mbappé', 'Vinícius Jr.', 'Bellingham', 'Rodrygo']},
  ];
  const SA =
    'Athletico-PR,c8102e,111,62;Atlético-MG,222,fff,68;Bahia,1b4fa8,d8232a,66;Bragantino,f5f5f5,c8102e,62;Chapecoense,0b7a3b,fff,52;Coritiba,0b5a2b,fff,54;Cruzeiro,1d3fa8,fff,70;Fluminense,7a1030,0b6a4a,67;Grêmio,3b9cff,111,63;Internacional,c8102e,fff,63;Mirassol,f2c200,0b7a3b,60;Remo,14235a,fff,52;Vitória,c8102e,111,54';
  const SB =
    'América-MG,0b7a3b,111,47;Athletic,111,fff,44;Atlético-GO,c8102e,111,48;Avaí,1b6fd8,fff,47;Botafogo-SP,c8102e,fff,44;Ceará,222,fff,52;CRB,c8102e,fff,46;Criciúma,f2c200,111,49;Cuiabá,0b6a3b,f2c200,48;Goiás,0b7a3b,fff,49;Juventude,0b7a3b,fff,50;Londrina,3b9cff,fff,43;Náutico,c8102e,fff,45;Novorizontino,f2c200,111,49;Operário-PR,111,fff,45;Ponte Preta,f5f5f5,111,43;Sport,c8102e,111,52;São Bernardo,f2c200,111,45;Vila Nova,c8102e,fff,45';
  REAL.forEach((x, i) => (x.d = i === 1 ? 'B' : i < 8 ? 'A' : 'E'));
  for (const [d, l] of [
    ['A', SA],
    ['B', SB],
  ] as const) {
    for (const r of l.split(';')) {
      const [n, c, c2, v] = r.split(',');
      REAL.push({n, c: '#' + c, c2: '#' + c2, s: +v, d});
    }
  }
  const LG: Record<string, string> = {
    EN: 'Liverpool,c8102e,85;Chelsea,034694,82;Manchester United,da291c,79;Tottenham,f5f5f5,79;Newcastle,222222,79;Aston Villa,670e36,79;Brighton,0057b8,75;Bournemouth,da291c,74;Brentford,e30613,73;Fulham,f5f5f5,73;Crystal Palace,1b458f,74;Everton,003399,73;Nottingham Forest,dd0000,73;Leeds,f5f5f5,70;Sunderland,eb172b,69;Coventry,6cabdd,66;Ipswich,3a64a3,66;Hull City,f5a12d,64',
    ES: 'Atlético de Madrid,cb3524,83;Athletic Bilbao,ee2523,78;Villarreal,ffe667,78;Betis,0bb363,77;Real Sociedad,0067b1,75;Celta,8ac3ee,73;Sevilla,f5f5f5,72;Valencia,f5f5f5,72;Osasuna,d91a21,70;Rayo Vallecano,f5f5f5,70;Getafe,005999,69;Espanyol,007fc8,70;Alavés,0761af,68;Elche,05642c,66;Levante,004d98,66;Deportivo La Coruña,0067b1,65;Málaga,5aa7de,63;Racing Santander,009a44,63',
    IT: 'Inter,0a3a82,85;Napoli,12a0d7,83;Milan,fb090b,81;Juventus,f5f5f5,81;Roma,8e1f2f,80;Atalanta,1e71b8,78;Lazio,87d8f7,75;Fiorentina,482e92,75;Bologna,a21c26,75;Como,10428e,75;Torino,8a1e03,70;Udinese,222222,68;Genoa,ad1919,68;Sassuolo,00a752,68;Parma,ffd200,67;Cagliari,a31f34,66;Lecce,f2c200,65;Venezia,f26522,63;Monza,e4002b,64;Frosinone,ffdd00,61',
    DE: 'Borussia Dortmund,fde100,82;Bayer Leverkusen,e32221,81;RB Leipzig,f5f5f5,78;Eintracht Frankfurt,e1000f,76;Stuttgart,f5f5f5,77;Freiburg,c8102e,73;Hoffenheim,1961b5,73;Mainz,c3141e,71;Borussia Mönchengladbach,f5f5f5,70;Werder Bremen,1d9053,69;Augsburg,ba3733,68;Union Berlin,eb1923,69;Köln,ed1c24,68;Hamburgo,f5f5f5,68;Schalke,004d9d,65;Elversberg,222222,60;Paderborn,005ca9,61',
    FR: 'Marseille,2faee0,80;Monaco,e63031,79;Lyon,f5f5f5,77;Lille,e01e13,77;Lens,ed1c24,76;Nice,d9242b,73;Rennes,e13327,74;Strasbourg,009fe3,73;Toulouse,6a2c91,70;Brest,e30613,69;Lorient,f58113,66;Auxerre,f5f5f5,65;Angers,222222,64;Le Havre,79bde9,64;Paris FC,1a2b5c,68;Troyes,0055a4,62;Le Mans,c8102e,60',
  };
  for (const [n, d] of [
    ['PSG', 'FR'],
    ['Arsenal', 'EN'],
    ['Manchester City', 'EN'],
    ['Barcelona', 'ES'],
    ['Real Madrid', 'ES'],
    ['Bayern', 'DE'],
  ]) {
    REAL.find((x) => x.n === n).d = d;
  }
  for (const d in LG) {
    for (const r of LG[d].split(';')) {
      const [n, c, v] = r.split(',');
      REAL.push({
        n,
        c: '#' + c,
        c2: ['f5f5f5', 'ffe667', 'fde100', 'ffd200', 'ffdd00', 'f2c200'].includes(c) ? '#222' : '#fff',
        s: +v,
        d,
      });
    }
  }
  'River Plate,d8232a,75;Boca Juniors,1d3fa8,73;Racing,6cabdd,70;Estudiantes,c8102e,68;Peñarol,f2c200,68;Nacional,2a6fdb,66;Independiente del Valle,222222,67;LDU,8a1f2b,65;Olimpia,111111,64;Atlético Nacional,0b7a3b,66,fff;Independiente,c8102e,68;San Lorenzo,14235a,66,c8102e;Vélez Sarsfield,f5f5f5,69,1d3fa8;Talleres,14235a,68;Rosario Central,f2c200,68,14235a;Lanús,7a1030,68;Argentinos Juniors,c8102e,67;Defensa y Justicia,f2c200,65,0b7a3b;Barcelona SC,f2c200,64,111;Emelec,1d3fa8,60,999;El Nacional,c8102e,56,1d3fa8;Aucas,f2c200,57,c8102e;Universidad Católica (EQU),f5f5f5,61,6cabdd;Defensor Sporting,6a2c91,59;Liverpool (URU),111,60,1d3fa8;Danubio,f5f5f5,56,111;Millonarios,1d3fa8,65;América de Cali,c8102e,63;Junior Barranquilla,c8102e,64;Santa Fe,c8102e,62;Independiente Medellín,c8102e,62,1d3fa8;Deportes Tolima,7a1030,63,f2c200;Universidad de Chile,1d3fa8,65,c8102e;Universidad Católica (CHI),f5f5f5,63,1d3fa8;Palestino,0b7a3b,58,c8102e;Huachipato,1d3fa8,56,111;Cerro Porteño,1d3fa8,65,c8102e;Libertad,111,64;Guaraní,f2c200,58,111;Universitario,f2e6c8,64,8a1f2b;Alianza Lima,14235a,63;Sporting Cristal,6cabdd,61;Melgar,c8102e,59,111;Bolívar,6cabdd,63;The Strongest,f2c200,60,111;Always Ready,c8102e,57;Jorge Wilstermann,c8102e,54,1d3fa8;Deportivo Táchira,f2c200,59,111;Caracas FC,c8102e,57,111;Monagas,1d3fa8,53,c8102e;Metropolitanos,6a2c91,52'
    .split(';')
    .forEach((r) => {
      const [n, c, v, c2] = r.split(',');
      REAL.push({n, c: '#' + c, c2: '#' + (c2 || (n === 'Colo-Colo' ? '111' : 'fff')), s: +v, d: 'SA'});
    });

  const PN = [
    {n: 'Time Azul', c: '#2f7fff', c2: '#fff', s: 48},
    {n: 'Time Rosa', c: '#ff6fb5', c2: '#fff', s: 48},
  ];
  const HAIR = ['#2a1a10', '#6b3f1d', '#d9b44a', '#111', '#8a3b12'];
  const SKINS = ['#f6d2b0', '#e0a878', '#b9774a', '#7a4a2b'];
  const HAIRS = ['#111', '#2a1a10', '#6b3f1d', '#d9b44a', '#c0392b', '#e8e8e8', '#3b9cff', '#ff6fb5'];
  const HS = ['Normal', 'Moicano', 'Careca', 'Black power', 'Coque', 'Longo'],
    SLN = ['Nenhum', 'Branco', 'Preto', 'Azul'],
    WBN = ['Nenhuma', 'Branca', 'Preta', 'Vermelha'],
    CEN = ['Pulinhos', 'Mortal', 'Deslizada'],
    SLC: any[] = [0, '#f5f5f5', '#111', '#3b9cff'],
    WBC: any[] = [0, '#f5f5f5', '#111', '#e5412d'];

  /* =========================== 4. SIMULAÇÃO E LANCE =========================== */
  const plr = (tm: any, i: number) => {
    if (i < 0 || !tm.pl) return {};
    const o = [
      [6, 2, 8, -8],
      [0, 8, 2, -4],
      [4, -2, 6, -6],
      [-2, 4, 0, 6],
    ][i % 4];
    return {nm: tm.pl[i % 4], spd: tm.s + o[0], pas: tm.s + o[1], sho: tm.s + o[2], tck: tm.s + o[3]};
  };

  function startMatch(skip: boolean, car?: boolean) {
    snd('whistle');
    G.car = !!car;
    if (!car) {
      const i = G.pk ? G.pk[0] : Math.floor(Math.random() * REAL.length);
      let j: number;
      if (G.pk) j = G.pk[1];
      else {
        do {
          j = Math.floor(Math.random() * REAL.length);
        } while (j === i);
      }
      G.pk = null;
      TEAMS[0] = REAL[i];
      TEAMS[1] = REAL[j];
      G.ownS = REAL[i].s;
      G.oppS = REAL[j].s;
    }
    G.lg = 0;
    G.sh = 0;
    G.saves = 0;
    G.sc = {};
    Object.assign(G, {
      phase: 'sim',
      min: 0,
      score: [0, 0],
      skip,
      momentDone: false,
      momentMin: 25 + Math.floor(Math.random() * 50),
      banner: '',
      bannerT: 0,
      tt: 0,
    });
    const n = 5 + Math.floor(Math.random() * 5),
      d = G.oppS >= G.ownS ? 2 : 1,
      ty: string[] = [];
    for (let i = 0; i < n; i++) ty.push(i < d ? 'd' : 'a');
    ty.sort(() => Math.random() - 0.5);
    G.plan = ty.map((x, i) => ({t: x, m: Math.round(6 + (i * 80) / n + Math.random() * 5)}));
    G.li = 0;
    ui.className = 'off';
    G.mm = 0;
  }

  function startLance() {
    G.phase = 'intro';
    G.bannerT = 1.4;
    G.banner = t('moment');
    G.me = SQUAD.map((p, i) => ({...p, ph: 0, run: 0, ...plr(TEAMS[0], G.car ? i - 1 : i)}));
    if (G.car) {
      const k = save.car;
      Object.assign(G.me[0], {nm: k.name, spd: k.spd, pas: k.pas, sho: k.sho, tck: k.tck, n: k.num ?? 10});
    }
    G.own = 0;
    G.ball = {x: 340, y: 418, z: 0, vx: 0, vy: 0, vz: 0, mode: 'held', tgt: -1, u: 0, sx: 0, sy: 0, cx: 0, cy: 0, curve: 0, px: 0, py: 0};
    G.gk = {x: GX, y: 14, tgt: GX, delay: 0, dive: 0, jt: 0, jz: 0};
    G.aimX = GX;
    G.fire = null;
    G.slow = 0;
    G.defs = [
      {x: 250, y: 270, ph: 0},
      {x: 430, y: 250, ph: 0},
      {x: 340, y: 150, ph: 0},
    ];
    const r = Math.random();
    G.sp = G.train ? ['fk', 'pen', 'free'][G.tn++ % 3] : r < 0.12 ? 'pen' : r < 0.27 ? 'fk' : null;
    if (G.sp) {
      const x = G.sp === 'pen' ? 340 : 220 + Math.random() * 240,
        y = G.sp === 'pen' ? 110 : 270;
      Object.assign(G.me[0], {x, y: y + 12});
      G.ball.x = x;
      G.ball.y = y;
      G.me.slice(1).forEach((m: any, i: number) => {
        m.x = 150 + i * 190;
        m.y = 330;
      });
      const wx = x + (340 - x) * 0.35;
      G.defs =
        G.sp === 'fk'
          ? [-24, 0, 24].map((o) => ({x: wx + o, y: 175, ph: 0}))
          : [
              {x: 180, y: 200, ph: 0},
              {x: 500, y: 200, ph: 0},
            ];
      G.banner = G.sp === 'pen' ? 'PÊNALTI!' : 'FALTA!';
    }
    if (G.train) {
      G.defs = [];
      G.banner = G.sp === 'pen' ? 'PÊNALTI' : G.sp === 'fk' ? 'FALTA' : 'CHUTE LIVRE';
    }
    G.result = null;
    G.runTo = null;
    G.runId = -1;
    G.rec = [];
    G.lanceT = 0;
    G.drag = null;
    G.hdUsed = false;
    G.cam = {x: 340, y: 380};
    zoom = 1;
    tutor();
  }

  function launch(vx: number, vy: number, vz: number, curve: number) {
    snd('kick');
    const b = G.ball;
    b.vx = vx;
    b.vy = vy;
    b.vz = vz;
    b.curve = curve;
    b.mode = 'shot';
    const sp = Math.hypot(vx, vy) || 1;
    b.px = -vy / sp;
    b.py = vx / sp;
    let x = b.x,
      y = b.y,
      wx = vx,
      wy = vy;
    for (let i = 0; i < 300 && y > 0; i++) {
      wx += (b.px * curve * 500) / 60;
      wy += (b.py * curve * 500) / 60;
      x += wx / 60;
      y += wy / 60;
    }
    G.gk.tgt = Math.max(GX - POST - 15, Math.min(GX + POST + 15, x + (Math.random() - 0.5) * 2 * DIFF[save.diff].gkErr * (1.3 - G.oppS / 100)));
    G.gk.delay = 0.12;
  }

  function doShot(path: {x: number; y: number}[]) {
    if (G.trial === 2) return;
    G.cw = G.own;
    const c = G.me[G.own],
      a = path[0],
      e = path[path.length - 1],
      dx = e.x - a.x,
      dy = e.y - a.y,
      len = Math.hypot(dx, dy);
    if (len < 28 || dy > -12) return;
    const p = Math.min(1, len / 230),
      m = path[path.length >> 1];
    const lat = ((m.x - a.x) * dy - (m.y - a.y) * dx) / len,
      curve = Math.max(-1, Math.min(1, (-lat / len) * 4));
    const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * (1 - c.sho / 100) * 0.3 + (p > 0.92 ? (Math.random() - 0.5) * 0.2 : 0),
      sp = 480 + p * 820;
    launch(Math.cos(ang) * sp, Math.sin(ang) * sp, 90 + p * 130 + (p > 0.92 ? Math.random() * 120 : 0), curve);
  }

  function doPass(i: number) {
    const b = G.ball;
    if (G.sp || G.phase !== 'play' || b.mode !== 'held' || i === G.own || G.result) return;
    b.mode = 'pass';
    b.tgt = i;
    G.runTo = null;
  }

  function doCross(i: number) {
    const b = G.ball,
      p = G.me[i];
    if (G.sp || G.phase !== 'play' || b.mode !== 'held' || i === G.own || G.result) return;
    G.runTo = null;
    Object.assign(b, {mode: 'cross', tgt: i, u: 0, sx: b.x, sy: b.y, cx: p.x, cy: p.y - 35});
    G.hdUsed = false;
  }

  function headerOK() {
    const b = G.ball;
    return b && b.mode === 'cross' && b.cy < 230 && b.u > 0.45 && !G.hdUsed;
  }

  function crossAct(k: string) {
    const b = G.ball;
    if (G.phase !== 'play' || b.mode !== 'cross' || G.hdUsed || b.cy >= 230) return;
    const q = 1 - Math.abs(b.u - 0.8) / 0.25,
      pl = G.me[b.tgt];
    G.hdUsed = true;
    if (q <= 0) return;
    if (k === 'dom') {
      G.own = b.tgt;
      b.mode = 'held';
      b.z = 0;
      pl.run = 0;
      return;
    }
    const tx = Math.max(GX - POST - 30, Math.min(GX + POST + 30, G.aimX || GX)),
      ang = Math.atan2(-b.y, tx - b.x) + (Math.random() - 0.5) * ((1 - q) * 0.5 + (1 - pl.sho / 100) * 0.2);
    G.cw = b.tgt;
    if (k === 'head') {
      pl.head = 0.4;
      launch(Math.cos(ang) * 660, Math.sin(ang) * 660, 30, 0);
      return;
    }
    pl.bk = 0.5;
    G.slow = 0.45;
    G.banner = 'BICICLETA!';
    G.fire = {
      t: 0.1,
      fn: () => {
        launch(Math.cos(ang) * 840, Math.sin(ang) * 840, 50, 0);
        G.banner = '';
      },
    };
  }

  function endLance(res: string) {
    if (G.phase !== 'play') return;
    if (G.trial != null) {
      trialDone(G.trial === 1 && res === 'goal');
      return;
    }
    snd(res === 'goal' ? 'goal' : res === 'saved' ? 'save' : res === 'post' ? 'post' : 'kick');
    G.result = res;
    G.resT = 0;
    G.ct = Math.floor(Math.random() * 3);
    if (res === 'goal' || res === 'saved' || res === 'post') G.sh++;
    if (res === 'goal') {
      G.score[0]++;
      G.lg++;
      const n = G.me[G.cw ?? G.own].nm;
      G.sc[n] = (G.sc[n] || 0) + 1;
    }
    G.banner = t(res === 'goal' ? 'goal' : res === 'saved' ? 'saved' : res === 'post' ? 'post' : res === 'tack' ? 'tack' : 'miss');
    G.bannerT = 9;
  }

  function snap() {
    const b = G.ball;
    return {
      b: [b.x, b.y, b.z],
      gk: [G.gk.x, G.gk.dive, G.gk.jz || 0],
      me: G.me.map((p: any) => [p.x, p.y, p.ph, p.run, p.head || 0, p.bk || 0]),
      df: G.defs.map((d: any) => [d.x, d.y - (d.jz || 0), d.ph]),
    };
  }

  function stepLance(dt: number) {
    const b = G.ball,
      gk = G.gk;
    G.lanceT += dt;
    if (G.fire) {
      G.fire.t -= dt;
      if (G.fire.t <= 0) {
        const f = G.fire;
        G.fire = null;
        f.fn();
      }
    }
    if (!G.result || G.resT < 0.6) G.rec.push(snap());
    if (G.rec.length > 300) G.rec.shift();
    const res = G.result;
    if (!res) {
      G.me.forEach((p: any, i: number) => {
        p.head = Math.max(0, (p.head || 0) - dt);
        p.bk = Math.max(0, (p.bk || 0) - dt);
        if (i === G.own && b.mode === 'held') {
          const q = G.runTo;
          p.run = 0;
          if (!q) p.v = 0;
          if (q) {
            const dx = q.x - p.x,
              dy = q.y - p.y,
              L = Math.hypot(dx, dy);
            if (L < 6) G.runTo = null;
            else {
              p.v = Math.min((p.v || 0) + 380 * dt, 130 + p.spd * 0.9);
              const st = Math.min(p.v * dt * (L < 40 ? 0.5 + L / 80 : 1), L);
              p.x = Math.max(20, Math.min(PW - 20, p.x + (dx / L) * st));
              p.y = Math.max(30, Math.min(PH - 30, p.y + (dy / L) * st));
              p.run = 1;
              p.ph += dt * 12;
            }
          }
        } else if (!G.sp && p.y > 120) {
          p.y -= (38 + p.spd * 0.35) * dt;
          p.run = 1;
          p.ph += dt * 10;
        } else p.run = 0;
      });
      const car = G.me[G.own];
      for (const [di, d] of G.defs.entries()) {
        if (G.sp) {
          if (G.sp === 'fk' && b.mode === 'shot') {
            d.jt = (d.jt || 0) + dt;
            d.jz = Math.sin(Math.min(1, d.jt / 0.55) * Math.PI) * 26;
          }
          if (G.sp === 'fk' && b.mode === 'shot' && b.z < 34 + (d.jz || 0) && Math.hypot(b.x - d.x, b.y - d.y) < 15) {
            endLance('tack');
          }
          continue;
        }
        if (b.mode === 'shot') continue;
        const mk = di ? G.me.filter((_: any, i: number) => i !== G.own)[di - 1] : null,
          free = mk && b.mode !== 'cross';
        const tx = free ? mk.x + (GX - mk.x) * 0.2 : b.mode === 'held' ? car.x : b.x,
          ty = free ? mk.y - 52 : b.mode === 'held' ? car.y : b.y,
          dx = tx - d.x,
          dy = ty - d.y,
          L = Math.hypot(dx, dy) || 1,
          s = DIFF[save.diff].def * (0.85 + G.oppS / 300);
        d.vx = (d.vx || 0) + ((dx / L) * s - (d.vx || 0)) * Math.min(1, dt * 5);
        d.vy = (d.vy || 0) + ((dy / L) * s - (d.vy || 0)) * Math.min(1, dt * 5);
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.ph += dt * 11;
        if (b.mode === 'held' && Math.hypot(car.x - d.x, car.y - d.y) < 24) endLance('tack');
        if (b.mode === 'pass' && Math.hypot(b.x - d.x, b.y - d.y) < 14) endLance('tack');
      }
      if (!G.result) {
        if (b.mode === 'held') {
          b.x = car.x;
          b.y = car.y - 12;
          if (G.trial === 2 && car.y < 170) {
            trialDone(true);
            return;
          }
          if (G.lanceT > 12) endLance('tack');
        } else if (b.mode === 'pass') {
          const p = G.me[b.tgt],
            dx = p.x - b.x,
            dy = p.y - 20 - b.y,
            L = Math.hypot(dx, dy) || 1;
          b.x += (dx / L) * 650 * dt;
          b.y += (dy / L) * 650 * dt;
          if (L < 14) {
            G.own = b.tgt;
            b.mode = 'held';
            if (G.trial === 0) trialDone(true);
          }
        } else if (b.mode === 'cross') {
          if (!G.fire) b.u += dt / 0.95;
          const u = Math.min(1, b.u);
          b.x = b.sx + (b.cx - b.sx) * u;
          b.y = b.sy + (b.cy - b.sy) * u;
          b.z = 90 * Math.sin(Math.PI * u);
          if (b.u >= 1) {
            b.z = 0;
            if (b.cy >= 230) {
              G.own = b.tgt;
              b.mode = 'held';
            } else endLance('miss');
          }
        } else if (b.mode === 'shot') {
          b.vx += b.px * b.curve * 500 * dt;
          b.vy += b.py * b.curve * 500 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.vz -= 700 * dt;
          if (b.z < 0) {
            b.z = 0;
            b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.55 : 0;
            b.vx *= 0.92;
            b.vy *= 0.92;
          }
          b.vx *= 1 - 0.25 * dt;
          b.vy *= 1 - 0.25 * dt;
          if (gk.delay > 0) gk.delay -= dt;
          else {
            const d = gk.tgt - gk.x,
              st = Math.max(-380 * dt, Math.min(380 * dt, d));
            gk.x += st;
            gk.dive = Math.abs(d) > 40 ? Math.sign(d) : 0;
          }
          if ((gk.dive || b.z > 35) && b.y < 260) gk.jt += dt;
          gk.jz = Math.sin(Math.min(1, gk.jt / 0.6) * Math.PI) * 40;
          if (b.y <= 0) {
            const inside = Math.abs(b.x - GX) <= POST && b.z < 85;
            if (inside) {
              if (Math.abs(gk.x - b.x) < (gk.dive ? 62 : 46)) {
                b.vy = 120;
                b.vx *= 0.2;
                endLance('saved');
              } else endLance('goal');
            } else if (Math.abs(Math.abs(b.x - GX) - POST) < 7 && b.z < 85) {
              b.vy = 240;
              b.vx = (b.x < GX ? -1 : 1) * 140;
              endLance('post');
            } else endLance('miss');
          } else if (b.x < -20 || b.x > PW + 20 || b.y > PH) endLance('miss');
        }
      }
    } else {
      G.resT += dt;
      if (res === 'goal') {
        b.vx *= 0.85;
        b.x = Math.max(GX - POST + 8, Math.min(GX + POST - 8, b.x + b.vx * dt * 0.3));
        b.y = Math.max(-36, b.y - 90 * dt);
        b.z = Math.max(0, b.z - 160 * dt);
        const k = G.me[G.cw],
          side = k.x < GX ? 70 : PW - 70;
        G.me.forEach((m: any, i: number) => {
          const lead = i === G.cw,
            tx = lead ? side : k.x + (i - 1.5) * 28,
            ty = lead ? 110 : k.y + 26,
            dx = tx - m.x,
            dy = ty - m.y,
            L = Math.hypot(dx, dy);
          m.run = L > 6 ? 1 : 0;
          if (m.run) {
            const st = Math.min(L, (lead ? 170 : 190) * dt);
            m.x += (dx / L) * st;
            m.y += (dy / L) * st;
            m.ph += dt * 12;
          }
        });
      } else if (b.mode === 'shot') {
        b.vx *= 0.985;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      const wait = res === 'goal' ? 4 : 1.4;
      if (G.resT > wait) {
        if (res === 'goal') {
          G.phase = 'replay';
          G.rp = 0;
          G.banner = '';
          G.bannerT = 0;
        } else resumeSim();
      }
    }
    const s = sc(),
      k = G.result === 'goal' && G.me[G.cw],
      tx = k ? k.x : GX + (b.x - GX) * 0.6,
      ty = k ? k.y : b.y - 70 / s;
    G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 4);
    G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 4);
  }

  function startDef() {
    G.phase = 'def';
    G.banner = 'DEFESA!';
    G.bannerT = 1.2;
    G.cam = {x: 340, y: 250};
    const x0 = 180 + Math.random() * 320;
    G.df = {
      wait: 1,
      end: 0,
      res: null,
      ctl: 0,
      drag: null,
      pt: 1.6,
      car: 0,
      mode: 'held',
      tg: 0,
      gk: 340,
      dive: 0,
      atk: [
        {x: x0, y: 440},
        {x: x0 < 340 ? 520 : 160, y: 390},
        {x: 340, y: 350},
      ],
      me: [
        {x: x0, y: 290},
        {x: x0 < 340 ? 470 : 210, y: 240},
        {x: 340, y: 180},
      ],
      b: {x: x0, y: 430, vx: 0, vy: 0},
    };
  }

  const ds = () => Math.min(W / 660, H / 520);
  const dw = (e: PointerEvent) => ({x: (e.clientX - W / 2) / ds() + 340, y: (e.clientY - H / 2) / ds() + 250});
  function move(p: any, x: number, y: number, v: number, dt: number) {
    const dx = x - p.x,
      dy = y - p.y,
      L = Math.hypot(dx, dy);
    if (L < 3) {
      p.run = 0;
      return;
    }
    const k = Math.min(L, v * dt) / L;
    p.x += dx * k;
    p.y += dy * k;
    p.run = 1;
    p.ph = (p.ph || 0) + dt * 11;
  }
  const near = (a: any[], p: any) =>
    a.reduce((n, q, i) => (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(a[n].x - p.x, a[n].y - p.y) ? i : n), 0);

  function defTap(e: PointerEvent) {
    const d = G.df;
    if (d.res) return;
    const w = dw(e),
      c = d.atk[d.car];
    const i = d.me.findIndex((p: any) => Math.hypot(p.x - w.x, p.y - 10 - w.y) < 28);
    if (i >= 0) d.ctl = i;
    const m = d.me[d.ctl];
    d.drag = e.pointerId;
    if (Math.hypot(c.x - w.x, c.y - w.y) < 45 && Math.hypot(c.x - m.x, c.y - m.y) < 100 && !(m.stun > 0)) {
      m.slide = 0.3;
      m.tx = c.x;
      m.ty = c.y + 12;
      snd('kick');
    } else {
      m.tx = w.x;
      m.ty = w.y;
    }
  }

  function defEnd(res: string) {
    const d = G.df;
    d.res = res;
    d.end = 1.6;
    if (res === 'goal') G.score[1]++;
    snd(res === 'goal' ? 'goal' : 'save');
    G.banner = {goal: 'GOL DO ADVERSÁRIO', saved: 'DEFENDEU O GOLEIRO!', tack: 'DESARME!', cut: 'INTERCEPTOU!', out: 'PRA FORA!'}[res];
    G.bannerT = 9;
  }

  function stepDef(dt: number) {
    const d = G.df,
      b = d.b,
      c = d.atk[d.car];
    if (d.res) {
      d.end -= dt;
      if (d.end <= 0) resumeSim();
      return;
    }
    if (d.wait > 0) {
      d.wait -= dt;
      if (d.wait <= 0) G.banner = '';
      return;
    }
    const v = 62 + G.oppS * 0.55 + save.diff * 9;
    d.pt -= dt;
    d.atk.forEach((a: any, i: number) => {
      if (i === d.car && d.mode === 'held') {
        const m = d.me[near(d.me, a)],
          dodge = Math.abs(m.x - a.x) < 60 && m.y < a.y ? (a.x < m.x ? -90 : 90) : 0;
        move(a, Math.max(60, Math.min(620, a.x + dodge + (340 - a.x) * 0.3)), a.y - 100, v, dt);
      } else move(a, [170, 510, 340][i], Math.max(150, c.y - 60), v * 0.7, dt);
    });
    d.me.forEach((m: any, i: number) => {
      m.stun = Math.max(0, (m.stun || 0) - dt);
      if (m.slide > 0) {
        m.slide -= dt;
        move(m, m.tx, m.ty, 340, dt);
        if (m.slide <= 0) {
          m.stun = 0.45;
          m.tx = null;
        }
      } else if (m.stun > 0) m.run = 0;
      else if (i === d.ctl) {
        if (m.tx != null) move(m, m.tx, m.ty, 165, dt);
      } else {
        const o = d.atk.filter((_: any, j: number) => j !== d.car),
          a = o[i > d.ctl ? i - 1 : i];
        move(m, a.x + (340 - a.x) * 0.2, a.y - 45, v * 0.9, dt);
      }
    });
    if (d.mode === 'held') {
      b.x = c.x;
      b.y = c.y - 12;
      for (const m of d.me) if (!(m.stun > 0) && Math.hypot(m.x - c.x, m.y - c.y) < (m.slide > 0 ? 36 : 26)) return defEnd('tack');
      if (c.y < 190) {
        d.mode = 'shot';
        const tx = 265 + Math.random() * 150,
          L = Math.hypot(tx - b.x, b.y);
        b.vx = ((tx - b.x) / L) * 520;
        b.vy = (-b.y / L) * 520;
        d.aim = tx + (Math.random() - 0.5) * (150 - save.diff * 40);
        snd('kick');
      } else if (d.pt <= 0) {
        d.mode = 'pass';
        d.tg = (d.car + 1 + ((Math.random() * 2) | 0)) % 3;
        d.pt = 1 + Math.random();
        snd('kick');
      }
    } else if (d.mode === 'pass') {
      const a = d.atk[d.tg];
      move(b, a.x, a.y - 12, 430, dt);
      if (d.me.some((m: any) => !(m.stun > 0) && Math.hypot(m.x - b.x, m.y - 10 - b.y) < 20)) return defEnd('cut');
      if (Math.hypot(a.x - b.x, a.y - 12 - b.y) < 10) {
        d.car = d.tg;
        d.mode = 'held';
        d.ctl = near(d.me, a);
        d.me[d.ctl].tx = null;
      }
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const g = d.aim - d.gk;
      d.gk += Math.max(-230 * dt, Math.min(230 * dt, g));
      d.dive = Math.abs(g) > 30 ? Math.sign(g) : 0;
      if (d.me.some((m: any) => Math.hypot(m.x - b.x, m.y - 10 - b.y) < 17)) return defEnd('cut');
      if (b.y <= 12) defEnd(Math.abs(b.x - 340) > POST ? 'out' : Math.abs(d.gk - b.x) < 42 ? 'saved' : 'goal');
    }
  }

  function drawDef() {
    const d = G.df,
      s = ds(),
      a = TEAMS[0],
      o = TEAMS[1];
    ctx.fillStyle = '#0a1a33';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-340, -250);
    pitch();
    player(d.gk, 14, '#25b24a', '#0f5a26', 0, 0, {dive: d.dive, gk: 1});
    d.me.forEach((m: any, i: number) =>
      player(m.x, m.y, a.c, a.c2, m.ph || 0, m.run, {sel: i === d.ctl, dive: m.slide > 0 ? 1 : 0, hr: HAIR[i]}),
    );
    const q = d.me[d.ctl],
      c = d.atk[d.car];
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = Math.hypot(q.x - c.x, q.y - c.y) < 100 ? '#3ddc6b' : 'rgba(255,255,255,.6)';
    ctx.beginPath();
    ctx.arc(q.x, q.y, 100, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(q.x, q.y, 26, 0, 7);
    ctx.stroke();
    d.atk.forEach((p: any, i: number) => player(p.x, p.y, o.c, o.c2, p.ph || 0, p.run, {up: 1, hr: HAIR[i + 2]}));
    ballDraw(d.b.x, d.b.y, 0);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.font = '13px "Trebuchet MS",sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Toque/arraste: mover · toque no atacante: carrinho · toque num zagueiro: trocar', W / 2, H - 12, W - 16);
  }

  function startTrain() {
    startMatch(false);
    G.train = 1;
    G.tn = 0;
    G.oppS = 72;
    G.min = 0;
    startLance();
  }

  const TESTS = [
    ['Passe', 'Toque no companheiro sem deixar o zagueiro cortar.'],
    ['Chute', 'Arraste a partir do craque e faça o gol.'],
    ['Drible', 'Toque no campo e leve a bola até a área, desviando dos zagueiros.'],
  ];

  function trial(i: number, res?: boolean[]) {
    if (i === 0 && !res) res = [];
    G.tres = res;
    G.phase = 'menu';
    G.mm = 0;
    ui.className = '';
    ui.innerHTML = `<div class="card"><h1>Peneira ${i + 1}/3</h1><p><b>${TESTS[i][0]}</b></p><p>${TESTS[i][1]}</p><div class="row"><button class="main" onclick="trialGo(${i})">Começar</button></div></div>`;
  }

  function trialGo(i: number) {
    const r = G.tres;
    startMatch(false, true);
    G.tres = r;
    G.trial = i;
    TEAMS[0] = PN[0];
    TEAMS[1] = PN[1];
    G.oppS = 48;
    startLance();
    G.sp = null;
    G.banner = TESTS[i][0].toUpperCase();
    if (i === 1) G.defs = G.defs.slice(2);
  }

  function trialDone(ok: boolean) {
    const i = G.trial,
      r = G.tres;
    r[i] = ok;
    G.trial = null;
    G.phase = 'menu';
    G.mm = 0;
    G.banner = '';
    G.drag = null;
    ui.className = '';
    snd(ok ? 'goal' : 'save');
    if (i < 2) {
      ui.innerHTML = `<div class="card"><h1>${ok ? 'Aprovado ✅' : 'Falhou ❌'}</h1><div class="row"><button class="main" onclick="nextTrial(${i + 1})">Próximo teste</button></div></div>`;
      return;
    }
    const n = r.filter(Boolean).length,
      [lo, hi] = n === 3 ? [56, 62] : n === 2 ? [50, 56] : [0, 50];
    let l = REAL.map((_, j) => j).filter((j) => REAL[j].s > lo && REAL[j].s <= hi);
    l = l.sort(() => Math.random() - 0.5).slice(0, 3);
    save.car.tp += n;
    store();
    ui.innerHTML = `<div class="card"><h1>Peneira: ${n}/3</h1><p>Propostas do primeiro contrato:</p><div class="row">${l
      .map((j) => `<button onclick="pickClub(${j})">${crs(REAL[j])} ${REAL[j].n}</button>`)
      .join('')}</div></div>`;
  }

  function vsStart() {
    G.vs = {n: 0, g: [0, 0], T: [kit(REAL[TS.h], TS.uh), kit(REAL[TS.a], TS.ua)]};
    vsCard();
  }

  function vsCard() {
    const v = G.vs,
      turn = v.n % 2;
    G.phase = 'menu';
    G.mm = 0;
    ui.className = '';
    const end = v.n >= 10;
    ui.innerHTML = `<div class="card"><h1>${end ? (v.g[0] === v.g[1] ? 'Empate!' : 'Jogador ' + (v.g[0] > v.g[1] ? 1 : 2) + ' venceu!') : 'Vez do Jogador ' + (turn + 1)}</h1><p>${v.T[0].n} × ${v.T[1].n}</p><div class="big">${v.g[0]} – ${v.g[1]}</div>${end ? '' : `<p>Lance ${(v.n >> 1) + 1} de 5 · passe o aparelho</p>`}<div class="row"><button class="main" onclick="${end ? 'vsEndMenu()' : 'vsGo()'}">${end ? 'Menu' : 'Jogar'}</button></div></div>`;
  }

  function vsGo() {
    const v = G.vs,
      turn = v.n % 2;
    startMatch(false);
    G.vs = v;
    TEAMS[0] = v.T[turn];
    TEAMS[1] = v.T[1 - turn];
    G.score = [v.g[turn], v.g[1 - turn]];
    G.min = v.n * 9;
    G.oppS = TEAMS[1].s;
    startLance();
  }

  function startGK() {
    const r = Math.random(),
      type = r < 0.2 ? 'pen' : r < 0.45 ? 'saida' : 'chute';
    G.phase = 'gk';
    G.gkS = {
      type,
      t: 1.1,
      fly: 0,
      x: type === 'pen' ? 340 : 200 + Math.random() * 280,
      y: type === 'pen' ? 110 : type === 'saida' ? 420 : 250 + Math.random() * 80,
      kx: 340,
      ky: 14,
      tx: 340,
      ty: 14,
      aim: 275 + Math.random() * 130,
      res: null,
      rt: 0,
    };
    G.banner = {pen: 'PÊNALTI! Toque no canto', saida: 'SAIA DO GOL! Toque no atacante', chute: 'DEFENDA O CHUTE! Toque onde pular'}[type];
  }

  function gkTap(e: PointerEvent) {
    const k = G.gkS,
      w = dw(e);
    if (k.res) return;
    k.tx = Math.max(240, Math.min(440, w.x));
    k.ty = k.type === 'saida' ? Math.max(14, Math.min(300, w.y)) : 14;
  }

  function stepGK(dt: number) {
    const k = G.gkS;
    if (k.res) {
      k.rt += dt;
      if (k.rt > 1.6) {
        G.banner = '';
        G.phase = 'sim';
      }
      return;
    }
    const v = 150 + save.car.spd * 1.6;
    if (k.t <= 0 || k.type !== 'pen') {
      const dx = k.tx - k.kx,
        dy = k.ty - k.ky,
        L = Math.hypot(dx, dy) || 1,
        m = Math.min(L, v * dt);
      k.kx += (dx / L) * m;
      k.ky += (dy / L) * m;
    }
    const end = (ok: boolean) => {
      k.res = ok ? 'ok' : 'gol';
      if (ok) G.saves++;
      else G.score[1]++;
      G.banner = ok ? 'DEFENDEU!' : 'GOL DO ADVERSÁRIO';
      snd(ok ? 'save' : 'goal');
    };
    if (k.type === 'saida' && !k.fly) {
      k.y -= (75 + G.oppS * 0.6) * dt;
      if (Math.hypot(k.kx - k.x, k.ky - k.y) < 30) return end(true);
      if (k.y < 150) {
        k.fly = 1;
        snd('kick');
      }
      return;
    }
    if (k.t > 0) {
      k.t -= dt;
      return;
    }
    if (!k.fly) {
      k.fly = 1;
      snd('kick');
    }
    const sp = (k.type === 'pen' ? 330 : 400) + G.oppS + save.diff * 40,
      dx = k.aim - k.x,
      dy = 10 - k.y,
      L = Math.hypot(dx, dy) || 1;
    k.x += (dx / L) * sp * dt;
    k.y += (dy / L) * sp * dt;
    if (Math.hypot(k.kx - k.x, k.ky - k.y) < 22 + save.car.tck * 0.12) return end(true);
    if (k.y <= 12) end(false);
  }

  function drawGK() {
    const k = G.gkS,
      s = ds(),
      o = TEAMS[1];
    ctx.fillStyle = '#0a1a33';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-340, -250);
    pitch();
    player(k.x, k.y + (k.fly ? 26 : -6), o.c, o.c2, k.y / 12, k.fly ? 0 : 1, {up: 1});
    player(k.kx, k.ky, '#25b24a', '#0f5a26', 0, 0, {
      gk: 1,
      sel: 1,
      dive: Math.abs(k.tx - k.kx) > 20 ? Math.sign(k.tx - k.kx) : 0,
      sk: save.car.skin,
      hr: save.car.hair,
    });
    ballDraw(k.x, k.y, 0);
    ctx.restore();
  }

  function resumeSim() {
    if (G.vs) {
      const v = G.vs,
        turn = v.n % 2;
      v.g[turn] = G.score[0];
      v.n++;
      G.banner = '';
      vsCard();
      return;
    }
    if (G.train) {
      startLance();
      return;
    }
    G.phase = 'sim';
    G.banner = '';
    G.bannerT = 0;
    G.momentDone = true;
    G.drag = null;
  }

  function endMatch() {
    snd('whistle');
    G.phase = 'end';
    if (G.car && G.skip && Math.random() < ovr(save.car) / 220) {
      G.lg = 1;
      G.score[0]++;
    }
    const [a, c] = G.score,
      win = a > c,
      dr = a === c,
      earn = 40 + a * 20 + (win ? 100 : dr ? 40 : 0);
    save.bux += earn;
    save.jogos++;
    save.gols += a;
    store();
    ui.classList.remove('off');
    if (G.coach) {
      G.coach = 0;
      cdone(a, c);
      return;
    }
    if (G.car) {
      careerResult(a, c, earn);
      return;
    }
    ui.innerHTML = `<div class="card"><h1>${t('ft')}</h1><p>${TEAMS[0].n} · ${TEAMS[1].n}</p><div class="big">${a} – ${c}</div>
   <p><b>${win ? t('win') : dr ? t('draw') : t('lose')}</b> · ${t('bux', {n: earn})}</p>${notas(a, c)}
   <div class="row"><button class="main" onclick="showSelect()">${t('again')}</button><button onclick="showMenu()">${t('menu')}</button></div></div>`;
  }

  function stepSim(dt: number) {
    G.tt += dt;
    const prev = Math.floor(G.min);
    G.min += dt * 10;
    if (G.skip) {
      for (let m = prev + 1; m <= Math.floor(G.min) && m <= 90; m++) {
        if (Math.random() < (0.022 * G.ownS) / 60) G.score[0]++;
        if (Math.random() < ((0.02 + save.diff * 0.006) * G.oppS) / 60) G.score[1]++;
      }
    }
    if (!G.skip && G.li < G.plan.length && G.min >= G.plan[G.li].m) {
      G.min = G.plan[G.li].m;
      const k = G.plan[G.li++];
      if (G.car && save.car.pos === 'GOL') {
        if (k.t === 'd') startGK();
        else if (Math.random() < (0.3 * G.ownS) / 70) G.score[0]++;
        return;
      }
      if (k.t === 'a') startLance();
      else startDef();
      return;
    }
    if (G.min >= 90) {
      G.min = 90;
      endMatch();
    }
  }

  function update(dt: number) {
    if (G.paused) return;
    if (G.phase === 'sim') stepSim(dt);
    else if (G.phase === 'intro') {
      G.bannerT -= dt;
      if (G.bannerT <= 0) {
        G.cam.y = G.ball.y - 60;
        G.phase = 'play';
        G.banner = '';
        G.bannerT = 0;
      }
    } else if (G.phase === 'play') {
      G.slow = Math.max(0, (G.slow || 0) - dt);
      stepLance(dt * (G.drag ? 0.25 : G.slow > 0 ? 0.4 : 1));
    } else if (G.phase === 'replay') {
      G.rp += 0.5;
      if (G.rp >= G.rec.length - 1) resumeSim();
    } else if (G.phase === 'def') stepDef(dt);
    else if (G.phase === 'gk') stepGK(dt);
  }

  /* =========================== 5. ENTRADA (Pointer Events) =========================== */
  const ptrs = new Map<number, {x: number; y: number}>();
  let pinch: {d: number; z: number} | null = null;
  const lastTap = {i: -1, t: 0};
  let pend: ReturnType<typeof setTimeout> | null = null;
  const pdist = () => {
    const a = [...ptrs.values()];
    return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1;
  };
  function hitMate(px: number, py: number) {
    let best = -1,
      bd = 34;
    G.me.forEach((p: any, i: number) => {
      if (i === G.own) return;
      const s = toScreen(p.x, p.y - 10);
      const d = Math.hypot(s.x - px, s.y - py);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }

  const onPointerDown = (e: PointerEvent) => {
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (G.phase === 'def') {
      defTap(e);
      return;
    }
    if (G.phase === 'gk') {
      gkTap(e);
      return;
    }
    if (ptrs.size === 2) {
      pinch = {d: pdist(), z: zoom};
      G.drag = null;
      return;
    }
    if (G.phase !== 'play' || G.result) return;
    const b = G.ball;
    if (b.mode === 'cross') {
      G.aimX = toWorld(e.clientX, e.clientY).x;
      return;
    }
    if (b.mode !== 'held') return;
    if (G.sp && Math.hypot(toScreen(G.me[G.own].x, G.me[G.own].y - 10).x - e.clientX, toScreen(G.me[G.own].x, G.me[G.own].y - 10).y - e.clientY) >= 44) return;
    const w = toWorld(e.clientX, e.clientY),
      c = G.me[G.own],
      sc0 = toScreen(c.x, c.y - 10);
    if (Math.hypot(sc0.x - e.clientX, sc0.y - e.clientY) < 44) {
      G.drag = {id: e.pointerId, path: [{x: c.x, y: c.y}, w]};
      return;
    }
    const i = hitMate(e.clientX, e.clientY);
    if (i >= 0) {
      const now = performance.now();
      if (lastTap.i === i && now - lastTap.t < 320) {
        if (pend) clearTimeout(pend);
        lastTap.i = -1;
        doCross(i);
      } else {
        lastTap.i = i;
        lastTap.t = now;
        if (pend) clearTimeout(pend);
        pend = setTimeout(() => {
          lastTap.i = -1;
          doPass(i);
        }, 300);
      }
    } else {
      G.runTo = w;
      G.runId = e.pointerId;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (G.phase === 'def' && G.df.drag === e.pointerId) {
      const w = dw(e),
        m = G.df.me[G.df.ctl];
      if (!(m.slide > 0)) {
        m.tx = w.x;
        m.ty = w.y;
      }
      return;
    }
    if (G.runId === e.pointerId && G.ball && G.ball.mode === 'held') G.runTo = toWorld(e.clientX, e.clientY);
    if (G.phase === 'play' && G.ball && G.ball.mode === 'cross') G.aimX = toWorld(e.clientX, e.clientY).x;
    if (pinch && ptrs.size >= 2) {
      zoom = Math.max(0.6, Math.min(2, (pinch.z * pdist()) / pinch.d));
      return;
    }
    if (G.drag && G.drag.id === e.pointerId) G.drag.path.push(toWorld(e.clientX, e.clientY));
  };

  const up = (e: PointerEvent) => {
    ptrs.delete(e.pointerId);
    if (G.df && G.df.drag === e.pointerId) G.df.drag = null;
    if (G.runId === e.pointerId) G.runId = -1;
    if (ptrs.size < 2) pinch = null;
    if (G.drag && G.drag.id === e.pointerId) {
      const p = G.drag.path;
      G.drag = null;
      if (G.phase === 'play' && !G.result && G.ball.mode === 'held') doShot(p);
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    zoom = Math.max(0.6, Math.min(2, zoom - Math.sign(e.deltaY) * 0.08));
  };
  const onContext = (e: MouseEvent) => e.preventDefault();

  cv.addEventListener('pointerdown', onPointerDown);
  cv.addEventListener('pointermove', onPointerMove);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', onWheel, {passive: false});
  addEventListener('contextmenu', onContext);

  /* =========================== 6. DESENHO =========================== */
  function pitch() {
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
    ctx.strokeRect(GX - 110, 0, 220, 55);
    ctx.beginPath();
    ctx.arc(GX, 110, 3.5, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(GX, 165, 60, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    ctx.strokeRect(GX - 165, PH - 165, 330, 165);
    ctx.strokeRect(GX - 75, PH - 55, 150, 55);
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ctx.fillRect(GX - POST, -48, POST * 2, 48);
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    ctx.lineWidth = 1;
    for (let x = GX - POST; x <= GX + POST; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, -48);
      ctx.lineTo(x, 0);
      ctx.stroke();
    }
    for (let y = -48; y <= 0; y += 9) {
      ctx.beginPath();
      ctx.moveTo(GX - POST, y);
      ctx.lineTo(GX + POST, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(GX - POST, 0);
    ctx.lineTo(GX - POST, -48);
    ctx.lineTo(GX + POST, -48);
    ctx.lineTo(GX + POST, 0);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Trebuchet MS",sans-serif';
    ADS.forEach((a, i) => {
      const w = (PW + 160) / ADS.length;
      ctx.fillStyle = a[1];
      ctx.fillRect(-80 + i * w, -82, w - 3, 32);
      ctx.fillStyle = '#fff';
      ctx.fillText(a[0], -80 + i * w + w / 2, -60, w - 10);
    });
    ctx.fillStyle = '#12284a';
    ctx.fillRect(-80, -120, PW + 160, 38);
    for (let y = -120; y < PH; y += 12) {
      for (let k = 0; k < 3; k++) {
        const cc2 = ['#e5412d', '#f5f1e3', '#3b9cff', '#f2b705', '#222', '#17a589', '#fff', '#7a3fd1'][(y / 12 + k * 3) & 7];
        ctx.fillStyle = cc2;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(-78 + k * 8, y, 6, 9);
        ctx.fillRect(PW + 54 + k * 8, y, 6, 9);
        ctx.globalAlpha = 1;
      }
    }
  }

  function player(x: number, y: number, col: string, col2: string, ph: number, run: number, o: any = {}) {
    const U = 2,
      sn = Math.sin(ph),
      A = run && sn > 0,
      B = run && sn <= 0,
      up = !!o.up,
      skin = o.sk || '#f0b98a',
      hair = o.hs === 2 ? skin : o.hr || HAIR[0];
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
    if (o.bike) {
      const s = Math.sin(o.bike * Math.PI);
      ctx.translate(0, -Math.round(s * 18) - 9);
      ctx.rotate(-s * 1.45);
      ctx.translate(0, 9);
    }
    if (o.ce) {
      const p = o.ce.p,
        ty = o.ce.t;
      if (ty === 1) {
        ctx.translate(0, -Math.sin(p * Math.PI) * 14 - 9);
        ctx.rotate(-p * Math.PI * 2);
        ctx.translate(0, 9);
      } else if (ty === 2) {
        ctx.translate(Math.round(p * 18), 0);
        ctx.rotate(1.2 * Math.min(1, p * 4));
      } else ctx.translate(0, -Math.abs(Math.sin(p * Math.PI * 3)) * 8);
    }
    ctx.translate(0, (run && Math.abs(sn) > 0.7 ? -1 : 0) - (o.head ? Math.round(Math.sin((o.head * Math.PI) / 0.4) * 4) : 0));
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
    const la = B ? -1 : 0,
      ra = A ? -1 : 0;
    bx(-6, -9 + la, 2, 4, skin);
    bx(4, -9 + ra, 2, 4, skin);
    fl(-6, -9 + la, 2, 2, col);
    fl(4, -9 + ra, 2, 2, col);
    if (o.sl) {
      fl(-6, -7 + la, 2, 3, o.sl);
      fl(4, -7 + ra, 2, 3, o.sl);
    }
    if (o.wb) {
      fl(-6, -6 + la, 2, 1, o.wb);
      fl(4, -6 + ra, 2, 1, o.wb);
    }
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
    if (o.hs === 1) fl(-1, -22, 2, 4, hair);
    else if (o.hs === 3) fl(-7, -22, 14, 5, hair);
    else if (o.hs === 4) fl(-2, -22, 4, 4, hair);
    else if (o.hs === 5) {
      fl(-6, -17, 2, 8, hair);
      fl(4, -17, 2, 8, hair);
    }
    ctx.restore();
    if (o.sel) {
      ctx.strokeStyle = '#3b9cff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 9, 16, 7, 0, 0, 7);
      ctx.stroke();
    }
  }

  function ballDraw(x: number, y: number, z: number) {
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    const r = Math.max(5, 14 - z * 0.1);
    ctx.beginPath();
    ctx.ellipse(x, y + 6, r, r * 0.5, 0, 0, 7);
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

  function scene(f: any) {
    pitch();
    const a = TEAMS[0],
      c = TEAMS[1];
    const gx = f.gk[0],
      gy = 14;
    f.df.forEach((d: any, i: number) => player(d[0], d[1], c.c, c.c2, d[2], 1, {hr: HAIR[(i + 2) % 5]}));
    player(gx, gy - (f.gk[2] || 0), '#25b24a', '#0f5a26', 0, 0, {dive: f.gk[1], gk: 1});
    f.me.forEach((p: any, i: number) =>
      player(p[0], p[1], a.c, a.c2, p[2], p[3], {
        sel: i === G.own && G.phase === 'play',
        head: p[4],
        bike: p[5] > 0 ? 1 - p[5] / 0.5 : 0,
        up: 1,
        hr: G.car && i === 0 ? save.car.hair : HAIR[i % 5],
        sk: G.car && i === 0 ? save.car.skin : undefined,
        hs: G.car && i === 0 ? save.car.hs : 0,
        sl: G.car && i === 0 ? save.car.sl : 0,
        wb: G.car && i === 0 ? save.car.wb : 0,
        ce: G.phase === 'play' && G.result === 'goal' && i === G.cw ? {t: G.car ? save.car.cel : G.ct, p: (G.resT % 1.3) / 1.3} : 0,
      }),
    );
    ballDraw(f.b[0], f.b[1], f.b[2]);
    const b = G.ball;
    if (G.phase === 'play') {
      if (G.drag) {
        const P = G.drag.path,
          s = P[0],
          e = P[P.length - 1],
          len = Math.hypot(e.x - s.x, e.y - s.y),
          pw = Math.min(1, len / 230);
        ctx.strokeStyle = pw > 0.92 ? '#e5412d' : '#3b9cff';
        ctx.lineWidth = 4;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        P.forEach((q: any) => ctx.lineTo(q.x, q.y));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 7, 0, 7);
        ctx.fill();
      }
      if (headerOK() || (b.mode === 'cross' && b.cy < 230 && !G.hdUsed)) {
        const r = 12 + Math.max(0, 0.8 - b.u) * 160,
          ok = Math.abs(b.u - 0.8) < 0.1;
        ctx.strokeStyle = ok ? '#3ddc6b' : '#fff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(b.cx, b.cy, r, 0, 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.cx, b.cy, 12, 0, 7);
        ctx.stroke();
        const ax = Math.max(GX - POST - 30, Math.min(GX + POST + 30, G.aimX || GX));
        ctx.strokeStyle = '#e5412d';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(ax, -10, 14, 0, 7);
        ctx.moveTo(ax - 22, -10);
        ctx.lineTo(ax + 22, -10);
        ctx.moveTo(ax, -32);
        ctx.lineTo(ax, 12);
        ctx.stroke();
      }
    }
  }

  function overview() {
    pitch();
    const bx = PW / 2 + Math.sin(G.tt * 1.1) * 220,
      by = PH / 2 + Math.cos(G.tt * 0.7) * 330;
    for (let i = 0; i < 7; i++) {
      const ph = G.tt * 8 + i,
        x = 110 + i * 75,
        y = by - 120 + ((i * 83) % 260);
      player(x + Math.sin(G.tt + i) * 22, y + Math.cos(G.tt * 1.1 + i) * 18, TEAMS[0].c, TEAMS[0].c2, ph, 1, {up: 1, hr: HAIR[i % 5]});
      player(x + 30 + Math.cos(G.tt + i) * 22, y + 60 + Math.sin(G.tt * 1.2 + i) * 18, TEAMS[1].c, TEAMS[1].c2, ph, 1);
    }
    ballDraw(bx, by, 0);
  }

  function stars(n: number) {
    let s = '';
    for (let i = 0; i < 5; i++) s += i < n ? '★' : '☆';
    return s;
  }

  function hud() {
    ctx.save();
    ctx.textAlign = 'center';
    const bw = Math.min(420, W - 20),
      x = W / 2 - bw / 2;
    ctx.fillStyle = 'rgba(8,20,44,.92)';
    ctx.strokeStyle = '#f5f1e3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 8, bw, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = `bold ${W < 380 ? 12 : 15}px "Trebuchet MS",sans-serif`;
    ctx.fillStyle = TEAMS[0].c;
    ctx.fillText(TEAMS[0].n, x + bw * 0.2, 36, bw * 0.32);
    ctx.fillStyle = TEAMS[1].c;
    ctx.fillText(TEAMS[1].n, x + bw * 0.8, 36, bw * 0.32);
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${W < 380 ? 22 : 26}px "Trebuchet MS",sans-serif`;
    ctx.fillText(G.score[0] + ' – ' + G.score[1], W / 2, 38);
    ctx.font = 'bold 14px "Trebuchet MS",sans-serif';
    ctx.fillStyle = '#3b9cff';
    ctx.fillText(t('min', {m: Math.floor(G.min)}), W / 2, 68);
    if (G.banner) {
      ctx.font = '900 ' + Math.min(58, Math.max(22, W / 10)) + 'px "Trebuchet MS",sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#111';
      ctx.strokeText(G.banner, W / 2, H * 0.38, W - 24);
      ctx.fillStyle = '#3b9cff';
      ctx.fillText(G.banner, W / 2, H * 0.38, W - 24);
    }
    if (G.phase === 'play' || G.phase === 'intro') {
      ctx.font = `${W < 420 ? 11 : 13}px "Trebuchet MS",sans-serif`;
      ctx.fillStyle = '#fff';
      ctx.fillText(t('hint'), W / 2, H - 10, W - 16);
      const p = G.me[G.own],
        ov = Math.round((p.spd + p.pas + p.sho + p.tck) / 4),
        cw = W < 400 ? 172 : 196,
        ch = H < 430 ? 84 : 96,
        cx = 10,
        cy = Math.max(76, H - ch - 26);
      ctx.fillStyle = 'rgba(8,20,44,.92)';
      ctx.strokeStyle = TEAMS[0].c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 10);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = TEAMS[0].c;
      ctx.font = '900 28px "Trebuchet MS",sans-serif';
      ctx.fillText(String(p.n), cx + 10, cy + 34);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px "Trebuchet MS",sans-serif';
      ctx.fillText(p.nm, cx + 52, cy + 23, cw - 60);
      ctx.fillStyle = '#3b9cff';
      ctx.font = '14px "Trebuchet MS",sans-serif';
      ctx.fillText(stars(Math.min(5, Math.max(1, Math.round(ov / 20)))), cx + 52, cy + 42);
      ctx.fillStyle = '#cfe0f5';
      ctx.font = 'bold 12px "Trebuchet MS",sans-serif';
      const col2 = cx + Math.round(cw * 0.53);
      ctx.fillText('SPD ' + p.spd, cx + 10, cy + ch - 26);
      ctx.fillText('PAS ' + p.pas, col2, cy + ch - 26);
      ctx.fillText('SHO ' + p.sho, cx + 10, cy + ch - 8);
      ctx.fillText('TCK ' + p.tck, col2, cy + ch - 8);
    }
    if (G.phase === 'replay') {
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(10, 60, 104, 28);
      ctx.fillStyle = '#fff';
      ctx.font = '900 16px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('▶ REPLAY', 18, 79);
    }
    ctx.restore();
  }

  function render() {
    skipBtn.style.display = G.phase === 'replay' && !G.paused ? 'block' : 'none';
    quitBtn.style.display = !G.paused && ['sim', 'intro', 'play', 'replay', 'def', 'gk'].includes(G.phase) ? 'block' : 'none';
    xactEl.style.display = G.phase === 'play' && G.ball && G.ball.mode === 'cross' && G.ball.cy < 230 && !G.hdUsed ? 'block' : 'none';
    if (G.phase === 'def') {
      drawDef();
      hud();
      return;
    }
    if (G.phase === 'gk') {
      drawGK();
      hud();
      return;
    }
    if (G.mm && G.phase === 'menu') {
      drawMenuBG();
      return;
    }
    ctx.fillStyle = '#0a1a33';
    ctx.fillRect(0, 0, W, H);
    if (G.phase === 'menu' || G.phase === 'end' || G.phase === 'sim') {
      ctx.save();
      const s = Math.min(W / (PW + 160), H / (PH + 240)) * (G.phase === 'sim' ? 1 : 1.05);
      ctx.translate(W / 2, H / 2 + 10);
      ctx.scale(s, s);
      ctx.translate(-PW / 2, -PH / 2 + 20);
      if (G.phase === 'menu' || G.phase === 'end') G.tt += 0.016;
      overview();
      ctx.restore();
      if (G.phase === 'sim') hud();
      return;
    }
    ctx.save();
    const s = sc();
    ctx.translate(W / 2, H / 2);
    ctx.scale(s, s);
    ctx.translate(-G.cam.x, -G.cam.y);
    let f: any;
    if (G.phase === 'replay') {
      f = G.rec[Math.floor(G.rp)] || G.rec[G.rec.length - 1];
      if (f) {
        G.cam.x += (GX + (f.b[0] - GX) * 0.6 - G.cam.x) * 0.08;
        G.cam.y += (f.b[1] - 70 / s - G.cam.y) * 0.08;
      }
    } else f = snap();
    if (f) scene(f);
    ctx.restore();
    hud();
  }

  /* =========================== 7. MENUS =========================== */
  function drawMenuBG() {
    G.tt += 0.016;
    ctx.fillStyle = '#050b18';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(59,156,255,.3)';
    ctx.lineWidth = 2;
    for (let i = -3; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo((i * W) / 8, H);
      ctx.lineTo((i * W) / 8 + H * 0.7, 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(59,156,255,.1)';
    ctx.beginPath();
    ctx.moveTo(W * 0.3, H);
    ctx.lineTo(W * 0.52, 0);
    ctx.lineTo(W * 0.78, 0);
    ctx.lineTo(W * 0.56, H);
    ctx.fill();
    let s = (Math.min(H, W * 1.15) * 0.5) / 38;
    ctx.save();
    ctx.translate(W / 2, H * 0.6 + Math.sin(G.tt * 3) * 3);
    ctx.scale(s, s);
    player(0, 0, TEAMS[0].c, TEAMS[0].c2, 0, 0, G.pv || {hr: HAIR[1]});
    ctx.restore();
    if (G.ts) return;
    const k = save.car,
      c = k ? REAL[k.club] : TEAMS[1];
    s = (Math.min(H, W * 1.15) * 0.17) / 38;
    ctx.save();
    ctx.translate(W * 0.835, H * 0.74);
    ctx.scale(s, s);
    player(0, 0, c.c, c.c2, 0, 0, {hr: k ? k.hair : HAIR[2], sk: k ? k.skin : undefined});
    ctx.restore();
  }

  function showMenu() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 0;
    G.pv = null;
    ui.className = 'mm';
    const optsHtml = I18N.pt.d.map((_: any, i: number) => `<option value="${i}" ${save.diff === i ? 'selected' : ''}>${t('d')[i]}</option>`).join('');
    const cr = (c: string) => `<i class="crest" style="background:${c}"></i>`,
      L = (v: string, n: string) => `<option value="${v}" ${save.lang === v ? 'selected' : ''}>${n}</option>`;
    ui.innerHTML = `<div class="logo">CRAQUE DE CARREIRA <b>26</b><small>${t('stats', {j: save.jogos, g: save.gols, b: save.bux})}</small></div>
   <div class="cfg"><select aria-label="Dificuldade" onchange="setDiff(+this.value)">${optsHtml}</select><select aria-label="Idioma" onchange="setLang(this.value)">${L('pt', 'PT')}${L('en', 'EN')}${L('es', 'ES')}</select><button aria-label="Baixar jogo" title="Baixar jogo" onclick="openDownload()">⬇</button><button aria-label="Tela cheia" onclick="toggleFS()">⛶</button><button aria-label="Backup" onclick="showBackup()">💾</button><button aria-label="Carregar música" onclick="musPick()">🎵</button><button aria-label="Tocar ou pausar" onclick="musToggle()">⏯</button></div>
   <div class="pan l"><h2>PARTIDA<br>RÁPIDA</h2><p>${t('sub')}</p><div class="vs">${cr('#c8102e')}<b>×</b>${cr('#0b7a3b')}</div><div class="row"><button class="main" onclick="showSelect()">${t('play')}</button><button onclick="startMatch(true)">${t('sim')}</button></div></div>
   <div class="pan r"><h2>CARREIRA<br>JOGADOR</h2><p>Crie seu craque, faça a peneira ou escolha seu clube e receba propostas.</p><div class="row"><button class="main" onclick="showSlots()">Carreiras</button></div></div>
    <div class="nav"><button class="on" onclick="showSelect()">PARTIDA RÁPIDA</button><button onclick="showSlots()">CARREIRA JOGADOR</button><button onclick="showCoach()">MODO TREINADOR</button><button onclick="openGrounds()">THE GROUNDS 3D</button><button onclick="startTrain()">TREINO LIVRE</button></div>`;
  }

  function toggleFS() {
    try {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
    } catch {
      // ignore fullscreen errors in sandboxed iframes
    }
  }

  /* =========================== 7c. CARREIRA + PENEIRA + TREINADOR =========================== */
  const isSA = (i: number) => ['A', 'B', 'SA'].includes(REAL[i].d),
    contName = (i: number) => (isSA(i) ? 'Libertadores' : 'Champions League');
  const qual = (i: number, pos: number) => (REAL[i].d !== 'B' && pos <= (REAL[i].d === 'A' ? 6 : 4) ? {r: 0} : null);
  const contDue = (x: any) => {
    const k = x.cont;
    return !!k && !k.out && !x.pen && (k.r < 13 ? x.round >= 1 + Math.floor(k.r * 0.6) : k.r < 15 && x.round >= Math.min(10, league(x.club).length - 1));
  };
  const contStage = (k: any) =>
    k.r < 6
      ? 'Fase de grupos · J' + (k.r + 1)
      : k.r < 12
        ? ['Oitavas', 'Quartas', 'Semifinal'][(k.r - 6) >> 1] + (k.r % 2 ? ' · volta' : ' · ida')
        : ['Final', 'Mundial · Semifinal', 'Mundial · Final'][k.r - 12];
  const contTitle = (x: any) => (x.cont.r < 13 ? contName(x.club) : 'Mundial de Clubes');
  function contOpp(x: any) {
    const k = x.cont;
    if (k.o == null || k.o === x.club) {
      const sa = isSA(x.club) !== (k.r >= 13),
        l = REAL.map((_, i) => i)
          .filter((i) => i !== x.club && isSA(i) === sa && REAL[i].d !== 'B' && REAL[i].s >= (sa ? 62 : k.r >= 13 ? 80 : 72))
          .sort(() => Math.random() - 0.5);
      if (k.r < 6) {
        if (!k.g || k.g.includes(x.club)) k.g = l.slice(0, 3);
        k.o = k.g[k.r % 3];
      } else k.o = l[0];
    }
    return k.o;
  }
  function contStep(x: any, gf: number, ga: number) {
    const k = x.cont,
      title = contTitle(x),
      stage = contStage(k),
      r = k.r;
    let champ = '',
      pen = false,
      w = true,
      msg: string;
    if (r < 6) {
      k.pts = (k.pts || 0) + (gf > ga ? 3 : gf === ga ? 1 : 0);
      k.r++;
      k.o = null;
      w = k.r < 6 || k.pts >= 8;
      msg = k.r < 6 ? 'Grupo: ' + k.pts + ' pts' : w ? 'Classificado! ' + k.pts + ' pts' : 'Eliminado no grupo';
    } else if (r < 12 && r % 2 === 0) {
      k.agg = gf - ga;
      k.r++;
      msg = 'Volta vem aí · saldo ' + k.agg;
    } else {
      const d = gf - ga + (r < 12 ? k.agg || 0 : 0);
      pen = d === 0;
      w = d > 0 || (pen && Math.random() < 0.5);
      k.o = null;
      if (w) k.r++;
      msg = w ? 'Classificado!' : 'Eliminado';
    }
    if (!w) k.out = 1;
    else if ((k.r === 13 && r === 12) || k.r === 15) {
      champ = k.r === 13 ? contName(x.club) : 'Mundial de Clubes';
      x.titles++;
    }
    return {w, pen, title, stage, champ, msg};
  }
  const contCard = (x: any, gf: number, ga: number, back: string) =>
    `<div class="card"><h1>${x.title}</h1><p>${x.stage}</p><div class="big">${gf} – ${ga}</div>${
      x.pen ? `<p>${x.w ? 'Vitória' : 'Derrota'} nos pênaltis</p>` : ''
    }${x.champ ? awardHtml('CAMPEÃO', x.champ) : `<p><b>${x.msg}</b></p>`}<div class="row"><button class="main" onclick="${back}">Continuar</button></div></div>`;
  const winOpen = (c: any) => {
    const h = Math.ceil((league(c.club).length - 1) / 2);
    return c.round <= 3 || (c.round >= h && c.round < h + 3);
  };
  const DIVS = ['SA', 'A', 'B', 'EN', 'ES', 'IT', 'DE', 'FR'];
  const CUPR = ['Oitavas', 'Quartas', 'Semifinal', 'Final'];
  const cupDue = (p: any) => !p.pen && !p.cupOut && (p.cupR || 0) < 4 && p.round >= 2 * (p.cupR || 0) + 3;
  const cupName = (p: any) => ({A: 'Copa do Brasil', B: 'Copa do Brasil', EN: 'FA Cup', ES: 'Copa del Rey', IT: 'Coppa Italia', DE: 'DFB-Pokal', FR: 'Coupe de France', SA: 'Copa Continental'} as Record<string, string>)[REAL[p.club].d] || 'Copa Nacional';
  function cupOpp(p: any) {
    const br = (d: string) => d === 'A' || d === 'B',
      me = REAL[p.club].d;
    if (p.cupO == null || p.cupO === p.club) {
      const l = REAL.map((_, i) => i).filter((i) => i !== p.club && (REAL[i].d === me || (br(me) && br(REAL[i].d))));
      p.cupO = l[(Math.random() * l.length) | 0];
    }
    return REAL[p.cupO];
  }
  function cupResult(a: number, b: number) {
    const p = save.car,
      n = cupName(p),
      f = CUPR[p.cupR || 0],
      pen = a === b,
      w = a > b || (pen && Math.random() < 0.5);
    p.played++;
    p.gols += G.lg;
    p.goals += G.lg;
    p.tp += 1 + G.lg * 2;
    p.cupO = null;
    if (w) {
      p.cupR = (p.cupR || 0) + 1;
      if (p.cupR === 4) {
        p.titles++;
        p.tp += 5;
        save.bux += 500;
      }
    } else p.cupOut = 1;
    const champ = w && p.cupR === 4;
    addNews(n + ' (' + f + '): ' + a + 'x' + b + (pen ? ', nos pênaltis' : '') + (champ ? ' · CAMPEÃO!' : w ? ' · classificado!' : ' · eliminado.'));
    store();
    ui.innerHTML = `<div class="card"><h1>${n}</h1><p>${f}</p><div class="big">${a} – ${b}</div>${pen ? `<p>${w ? 'Vitória' : 'Derrota'} nos pênaltis</p>` : ''}${
      champ ? awardHtml('CAMPEÃO DA COPA', '+5 pts de treino · +500 bux') : `<p><b>${w ? 'Classificado!' : 'Eliminado'}</b></p>`
    }<div class="row"><button class="main" onclick="showCareer()">Continuar</button></div></div>`;
  }
  const league = (i: number) => REAL.map((_, j) => j).filter((j) => REAL[j].d === REAL[i].d);
  const table = () => {
    const p = save.car;
    p.tb = p.tb || {};
    return league(p.club).sort((a, b) => (b === p.club ? p.pts : p.tb[b] || 0) - (a === p.club ? p.pts : p.tb[a] || 0));
  };
  function shop() {
    const p = save.car;
    G.mm = 0;
    ui.className = '';
    const b = (k: string, n: string, v: number) => `<button ${save.bux < v ? 'disabled' : ''} onclick="buy('${k}',${v})">${n}<br>${v} bux</button>`;
    ui.innerHTML = `<div class="card"><h1>Loja</h1><p>Você tem ${save.bux} bux · SHO ${p.sho} · SPD ${p.spd}</p><div class="row">${b('tp', '+1 ponto de treino', 150)}${b('sho', 'Chuteira: +2 chute', 400)}${b('spd', 'Tênis de treino: +2 velocidade', 400)}${p.inj ? b('inj', 'Curar lesão', 200) : ''}</div><button class="main" onclick="showCareer()">Voltar</button></div>`;
  }
  function buy(k: string, v: number) {
    const p = save.car;
    if (save.bux < v) return;
    save.bux -= v;
    if (k === 'tp') p.tp++;
    else if (k === 'inj') p.inj = 0;
    else p[k] = Math.min(99, p[k] + 2);
    store();
    shop();
  }

  const CK: Record<string, string> = {
    season: 'Temporada',
    round: 'Jogo {r}',
    rec: 'Pts {p} · Gols {g}',
    res: 'Resultado',
    pg: 'Seus gols: {g}',
    tpn: 'pts de treino',
    seasonend: 'Fim da temporada',
    cont: 'Continuar',
    champ: 'Campeão! 🏆',
    done: 'Temporada concluída',
    offers: 'Propostas de clubes',
    stay: 'Ficar no {n}',
    nota: 'Nota',
    stat: 'Jogos {j} · Gols {g} · Troféus {t}',
  };
  const cc = (k: string, o?: Record<string, string | number>) => {
    let v = CK[k] || k;
    if (o) for (const x in o) v = v.replace('{' + x + '}', String(o[x]));
    return v;
  };
  const ovr = (c: any) => Math.round((c.spd + c.pas + c.sho + c.tck) / 4);
  const nextOpp = () => {
    const c = save.car;
    if (cupDue(c)) return cupOpp(c);
    if (contDue(c)) return REAL[contOpp(c)];
    const o = league(c.club)
      .filter((i) => i !== c.club)
      .map((i) => REAL[i]);
    return o[(c.round - 1) % o.length];
  };
  const addNews = (x: string) => {
    const c = save.car;
    c.news.unshift(c.season + 'ª temp. · J' + Math.min(10, c.round) + ': ' + x);
    c.news.length = Math.min(c.news.length, 8);
  };
  const atr = (x: any) =>
    `<div class="stars">${stars(Math.max(1, Math.round(x.s / 20)))}</div><div class="atr"><span>ATA<br><b>${x.s + 2}</b></span><span>MEI<br><b>${x.s}</b></span><span>DEF<br><b>${x.s - 2}</b></span></div>`;
  const ESC: Record<string, string> = {};
  function crestURL(x: any) {
    const key = x.n + x.c;
    if (ESC[key]) return ESC[key];
    const v = document.createElement('canvas');
    v.width = 17;
    v.height = 19;
    const g = v.getContext('2d')!,
      h = [...x.n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7),
      half = (y: number) => (y < 11 ? 8 : 8 - (y - 10)),
      P = (c: string, a: number, b: number) => {
        g.fillStyle = c;
        g.fillRect(a, b, 1, 1);
      };
    for (let y = 0; y < 19; y++) {
      for (let i = -half(y); i <= half(y); i++) {
        const u = i + 8,
          k = h % 5,
          alt = k === 0 ? ((u / 3) | 0) % 2 : k === 1 ? ((y / 3) | 0) % 2 : k === 2 ? Math.abs(u - y + 2) < 3 : k === 3 ? i > 0 : Math.abs(i) < 2 || Math.abs(y - 7) < 2;
        P(Math.abs(i) === half(y) || y === 0 || y === 18 ? '#111' : Math.abs(i) === half(y) - 1 || y === 1 ? '#e8c65a' : alt ? x.c2 : x.c, u, y);
      }
    }
    if (x.s >= 75) for (const [a, b] of [[8, 4], [7, 5], [8, 5], [9, 5], [8, 6]]) P('#ffd83d', a, b);
    return (ESC[key] = v.toDataURL());
  }
  const crs = (x: any, big?: number) => `<img class="esc${big ? ' big' : ''}" alt="${x.n}" src="${crestURL(x)}">`;
  const SM = REAL.map((_, i) => i).filter((i) => REAL[i].s <= 62),
    CS: any = {ps: 0, sk: 0, hr: 0, ci: 0},
    TS: any = {h: 6, a: 7};
  function csSet(k: string, d: number, n: number) {
    const e = document.getElementById('nm') as HTMLInputElement | null;
    if (e) CS.nm = e.value;
    CS[k] = (CS[k] + d + n) % n;
    showCareer();
  }
  const LGN: Record<string, string> = {
    SA: 'Sul-Americanos',
    A: 'Brasileirão A',
    B: 'Brasileirão B',
    EN: 'Premier League',
    ES: 'La Liga',
    IT: 'Serie A (Itália)',
    DE: 'Bundesliga',
    FR: 'Ligue 1',
  };
  const moveIn = (i: number, d: number, l = league(i)) => l[(l.indexOf(i) + d + l.length) % l.length];
  function lgStep(i: number, d: number, ok: (n: number) => boolean) {
    let k = DIVS.indexOf(REAL[i].d),
      j: number;
    do {
      k = (k + d + DIVS.length) % DIVS.length;
      j = REAL.findIndex((_, n) => REAL[n].d === DIVS[k] && ok(n));
    } while (j < 0);
    return j;
  }
  const lgBar = (i: number, fn: string) =>
    `<div class="sel" style="background:#1d4a8a;border-radius:8px;justify-content:space-between"><button aria-label="Liga anterior" onclick="${fn}(-1)">◀</button><span>${LGN[REAL[i].d]}</span><button aria-label="Próxima liga" onclick="${fn}(1)">▶</button></div>`;
  function tsSet(k: string, i: number) {
    const o = k === 'h' ? 'a' : 'h';
    TS[k] = i === TS[o] ? moveIn(i, 1) : i;
    showSelect();
  }
  function tsMove(k: string, d: number) {
    let i = moveIn(TS[k], d);
    if (i === TS[k === 'h' ? 'a' : 'h']) i = moveIn(i, d);
    tsSet(k, i);
  }
  const lgH = (d: number) => tsSet('h', lgStep(TS.h, d, () => true)),
    lgA = (d: number) => tsSet('a', lgStep(TS.a, d, () => true));
  function csTeam(d: number) {
    const e = document.getElementById('nm') as HTMLInputElement | null;
    if (e) CS.nm = e.value;
    CS.ci = SM.indexOf(
      moveIn(
        SM[CS.ci],
        d,
        SM.filter((i) => REAL[i].d === REAL[SM[CS.ci]].d),
      ),
    );
    showCareer();
  }
  function csLg(d: number) {
    const e = document.getElementById('nm') as HTMLInputElement | null;
    if (e) CS.nm = e.value;
    CS.ci = SM.indexOf(lgStep(SM[CS.ci], d, (i) => SM.includes(i)));
    showCareer();
  }
  let KC = 6,
    CR = 0;
  function kcLg(d: number) {
    KC = lgStep(KC, d, () => true);
    showCoach();
  }
  function tsRand() {
    const N = REAL.length;
    TS.h = Math.floor(Math.random() * N);
    do {
      TS.a = Math.floor(Math.random() * N);
    } while (TS.a === TS.h);
    showSelect();
  }
  const kit = (x: any, u: number) => (u ? {...x, c: x.c2, c2: x.c} : x);
  function tsGo() {
    G.pk = [TS.h, TS.a];
    startMatch(false);
    TEAMS[0] = kit(TEAMS[0], TS.uh);
    TEAMS[1] = kit(TEAMS[1], TS.ua);
  }
  function tsKit(k: string) {
    TS['u' + k] = TS['u' + k] ? 0 : 1;
    showSelect();
  }
  function showSelect() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 1;
    G.pv = null;
    ui.className = 'mm';
    TEAMS[0] = REAL[TS.h];
    TEAMS[1] = REAL[TS.a];
    const card = (k: string, lab: string, cls: string) => {
      const x = REAL[TS[k]];
      return `<div class="pan ${cls} tc"><div class="side">${lab}</div>${lgBar(TS[k], k === 'h' ? 'lgH' : 'lgA')}<h2>${x.n}</h2><div class="sel"><button onclick="tsMove('${k}',-1)">◀</button>${crs(x, 1)}<button onclick="tsMove('${k}',1)">▶</button></div><button onclick="tsKit('${k}')"><span style="display:inline-block;width:14px;height:14px;background:${kit(x, TS['u' + k]).c};border:2px solid ${kit(x, TS['u' + k]).c2}"></span> Uniforme ${TS['u' + k] ? 2 : 1}</button>${atr(x)}</div>`;
    };
    ui.innerHTML = `<div class="logo">SELECIONAR TIMES</div>${card('h', 'CASA', 'l')}${card('a', 'FORA', 'r')}<div class="nav"><button class="on" onclick="tsGo()">PRONTO</button><button onclick="vsStart()">2 JOGADORES</button><button onclick="tsRand()">ALEATÓRIO</button><button onclick="showMenu()">VOLTAR</button></div>`;
  }

  function showCareer() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 1;
    ui.className = 'mm';
    if (save.car && !save.car.news) save.car = null;
    const c = save.car;
    if (!c) return showCreate();
    if (c.pen) {
      TEAMS[0] = PN[0];
      G.pv = {hr: c.hair, sk: c.skin, hs: c.hs, sl: c.sl, wb: c.wb};
      ui.innerHTML = `<div class="logo">PENEIRA<small>${c.name} · ${c.pos}</small></div><div class="pan l tc"><div class="side">SEU CRAQUE</div><h2>${c.name}</h2><p>OVR <b>${ovr(c)}</b></p></div><div class="pan r tc"><div class="side">BASE A BASE</div><h2>PENEIRA</h2><div class="vs">${crs(PN[0])}<b>×</b>${crs(PN[1])}</div><p>Time Azul × Time Rosa. Faça os testes para receber propostas de clubes.</p></div><div class="nav"><button class="on" onclick="trial(0)">FAZER PENEIRA</button><button onclick="showMenu()">MENU</button><button onclick="showSlots()">SAIR / SLOTS</button></div>`;
      return;
    }
    const cl = REAL[c.club],
      o = nextOpp(),
      ks = ['spd', 'pas', 'sho', 'tck'];
    TEAMS[0] = cl;
    G.pv = {hr: c.hair, sk: c.skin, hs: c.hs, sl: c.sl, wb: c.wb};
    ui.innerHTML = `<div class="logo">🏆 ${cl.n}<small>${cc('stat', {j: c.played, g: c.gols, t: c.titles})}</small></div>
   <div class="pan l tc"><div class="side">${c.pos} · ${c.age} anos</div><h2>${c.name}</h2><div class="stars">${stars(Math.min(5, Math.max(1, Math.round(ovr(c) / 20))))}</div><p>OVR <b>${ovr(c)}</b> · Treino: ${c.tp} pts</p>
    <div class="atr">${ks
      .map((k) => `<span>${k.toUpperCase()}<br><b>${c[k]}</b>${c.tp > 0 && c[k] < 99 ? `<button class="up" onclick="upAttr('${k}')">+</button>` : ''}</span>`)
      .join('')}</div></div>
   <div class="pan r tc"><div class="side">${cc('season').toUpperCase()} ${c.season} · ${cc('round', {r: c.round})}/10</div><h2>${cupDue(c) ? cupName(c) + '<br>' + CUPR[c.cupR || 0] : contDue(c) ? contTitle(c) + '<br>' + contStage(c.cont) : 'PRÓXIMO JOGO'}</h2><div class="vs">${crs(cl)}<b>×</b>${crs(o)}</div><p><b>${o.n}</b> · ${cc('rec', {p: c.pts, g: c.goals})} · ${table().indexOf(c.club) + 1}º na tabela</p><p class="nw">${c.news.slice(0, 2).join('<br>')}</p></div>
   <div class="nav"><button class="on" onclick="careerPlay(false)">JOGAR PRÓXIMO JOGO</button><button onclick="careerPlay(true)">SIMULAR</button><button onclick="shop()">LOJA</button><button onclick="showMenu()">MENU</button><button onclick="showSlots()">SAIR / SLOTS</button></div>`;
  }

  function quitAsk() {
    if (G.paused) return;
    G.paused = 1;
    ui.className = '';
    ui.innerHTML = `<div class="card"><h1>Sair da partida?</h1><p>O jogo atual será perdido.</p><div class="row"><button class="main" onclick="quitNo()">Continuar</button><button onclick="quitGo()">Sair</button></div></div>`;
  }
  function quitNo() {
    G.paused = 0;
    ui.className = 'off';
  }
  function quitGo() {
    G.train = 0;
    G.vs = null;
    if (G.trial != null) {
      G.trial = null;
      G.paused = 0;
      showCareer();
      return;
    }
    const wc = G.coach;
    G.coach = 0;
    G.paused = 0;
    G.drag = null;
    G.banner = '';
    G.bannerT = 0;
    wc ? showCoach() : G.car ? showCareer() : showMenu();
  }

  function peneiraResult(a: number, b: number) {
    const of = (a > b ? SM.slice().sort(() => Math.random() - 0.5) : SM.slice(0, 3)).slice(0, 3);
    ui.innerHTML = `<div class="card"><h1>${a > b ? 'Você ganhou a peneira! 🎉' : 'Peneira encerrada'}</h1><div class="big">${a} – ${b}</div><p>Propostas de clubes:</p><div class="row">${of
      .map((i) => `<button onclick="pickClub(${i})">${crs(REAL[i])} ${REAL[i].n}<br>OVR ${REAL[i].s}</button>`)
      .join('')}</div></div>`;
  }
  function pickClub(i: number) {
    const p = save.car,
      x = REAL[i];
    p.club = i;
    p.pen = 0;
    p.tp += 2;
    addNews('Aprovado na peneira! Você assinou com o ' + x.n + '.');
    store();
    signScene(i);
  }
  function signScene(i: number) {
    const p = save.car,
      x = REAL[i];
    G.phase = 'menu';
    G.mm = 0;
    ui.className = '';
    ui.innerHTML = `<div class="card sign" style="padding:10px"><h1>CONTRATADO!</h1><canvas id="sg" width="360" height="220" style="position:static;width:100%;height:auto;max-height:52vh;object-fit:contain"></canvas><p><b>${p.name}</b> assina com o <b>${x.n}</b></p><button class="main" onclick="showCareer()">Continuar</button></div>`;
    const sg = document.getElementById('sg') as HTMLCanvasElement | null;
    if (!sg) return;
    const g = sg.getContext('2d')!,
      R = (c: string, a: number, b: number, w: number, h: number) => {
        g.fillStyle = c;
        g.fillRect(a, b, w, h);
      },
      P = (c: string, q: [number, number][]) => {
        g.fillStyle = c;
        g.beginPath();
        q.forEach((v, k) => (k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])));
        g.fill();
      },
      O = (c: string, a: number, b: number, r: number) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(a, b, r, 0, 7);
        g.fill();
      };
    R('#151515', 0, 0, 360, 220);
    g.textAlign = 'center';
    g.font = 'bold 11px sans-serif';
    [
      [30, 35],
      [180, 22],
      [330, 35],
      [35, 125],
      [325, 125],
    ].forEach(([a, b]) => {
      O('#eee', a, b, 21);
      g.fillStyle = '#c8102e';
      g.fillText('C26', a, b + 4);
    });
    const man = (cx: number, skin: string, hair: string, tie: string) => {
      P('#20242c', [
        [cx - 52, 220],
        [cx - 44, 108],
        [cx - 16, 92],
        [cx + 16, 92],
        [cx + 44, 108],
        [cx + 52, 220],
      ]);
      P('#fff', [
        [cx - 13, 93],
        [cx + 13, 93],
        [cx, 132],
      ]);
      P(tie, [
        [cx - 4, 97],
        [cx + 4, 97],
        [cx + 2, 130],
        [cx - 2, 130],
      ]);
      R(skin, cx - 9, 76, 18, 18);
      O(hair, cx, 56, 27);
      O(skin, cx, 63, 23);
      R('#111', cx - 10, 58, 5, 4);
      R('#111', cx + 5, 58, 5, 4);
      R('#8a4a3a', cx - 7, 74, 14, 2);
    };
    man(128, p.skin, p.hair, '#111');
    man(232, '#e0a878', '#6b3f1d', '#1d3a8a');
    P(x.c, [
      [140, 118],
      [163, 108],
      [180, 118],
      [197, 108],
      [220, 118],
      [240, 145],
      [220, 157],
      [213, 146],
      [213, 208],
      [147, 208],
      [147, 146],
      [140, 157],
      [120, 145],
    ]);
    g.strokeStyle = x.c2;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = x.c2;
    g.font = 'bold 11px sans-serif';
    g.fillText(p.name.toUpperCase(), 180, 140);
    g.font = '900 40px sans-serif';
    g.fillText(String(p.num ?? 10), 180, 183);
    O(p.skin, 131, 134, 9);
    O('#e0a878', 229, 134, 9);
  }

  function showCreate() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 1;
    ui.className = 'mm';
    Object.assign(CS, {hs: 0, sl: 0, wb: 0, ce: 0, num: 10, ...CS});
    if (!CS.mode) {
      G.pv = null;
      ui.innerHTML = `<div class="logo">CARREIRA JOGADOR<small>Escolha o modo</small></div><div class="pan l tc"><h2>CARREIRA<br>NORMAL</h2><p>Crie seu craque, escolha o clube que quiser e jogue as temporadas.</p><div class="row"><button class="main" onclick="setCareerMode('n')">Escolher</button></div></div><div class="pan r tc"><h2>BASE A BASE</h2><p>Comece na peneira: Time Azul × Time Rosa. Passe nos testes e receba propostas de clubes.</p><div class="row"><button class="main" onclick="setCareerMode('b')">Escolher</button></div></div><div class="nav"><button onclick="showMenu()">VOLTAR</button></div>`;
      return;
    }
    const cl = REAL[SM[CS.ci]],
      P = ['ATA', 'MEI', 'VOL', 'GOL'],
      b = CS.mode === 'b';
    TEAMS[0] = b ? PN[0] : cl;
    G.pv = {hr: HAIRS[CS.hr], sk: SKINS[CS.sk], hs: CS.hs, sl: SLC[CS.sl], wb: WBC[CS.wb]};
    const ch = (k: string, txt: string, n: number) => `<div class="sel"><button onclick="csSet('${k}',-1,${n})">◀</button><span>${txt}</span><button onclick="csSet('${k}',1,${n})">▶</button></div>`;
    const right = b
      ? `<div class="pan r tc"><div class="side">BASE A BASE</div><h2>PENEIRA</h2><div class="vs">${crs(PN[0])}<b>×</b>${crs(PN[1])}</div><p>Time Azul × Time Rosa. Faça os testes e receba propostas de clubes.</p></div>`
      : `<div class="pan r tc">${lgBar(SM[CS.ci], 'csLg')}<h2>${cl.n}</h2><div class="sel"><button onclick="csTeam(-1)">◀</button>${crs(cl, 1)}<button onclick="csTeam(1)">▶</button></div>${atr(cl)}</div>`;
    ui.innerHTML = `<div class="logo">EDITAR JOGADOR<small>${b ? 'Base a base' : 'Carreira normal'}</small></div>
   <div class="pan l tc cmp" style="top:12%;bottom:18%"><input id="nm" maxlength="14" value="${CS.nm || 'Craque'}" aria-label="Nome">${ch('ps', 'Posição ' + P[CS.ps], 4)}${ch('num', 'Camisa ' + CS.num, 100)}${ch('sk', 'Pele ' + (CS.sk + 1), 4)}${ch('hr', 'Cor do cabelo ' + (CS.hr + 1), HAIRS.length)}${ch('hs', 'Cabelo: ' + HS[CS.hs], 6)}${ch('sl', 'Manguito: ' + SLN[CS.sl], 4)}${ch('wb', 'Munhequeira: ' + WBN[CS.wb], 4)}${ch('ce', 'Comemoração: ' + CEN[CS.ce], 3)}</div>${right}
   <div class="nav"><button class="on" onclick="newCareer()">${b ? 'IR PARA A PENEIRA' : 'COMEÇAR CARREIRA'}</button><button onclick="setCareerMode(0)">MODO</button><button onclick="showMenu()">VOLTAR</button></div>`;
  }

  let DEL = -1;
  function openSlot(i: number) {
    DEL = -1;
    save.car = save.cars[i] || null;
    save.cur = i;
    CS.mode = 0;
    store();
    showCareer();
  }
  function delSlot(i: number) {
    if (DEL !== i) {
      DEL = i;
      showSlots();
      return;
    }
    DEL = -1;
    save.cars[i] = null;
    if (save.cur === i) save.car = null;
    store();
    showSlots();
  }
  function showSlots() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 1;
    G.pv = null;
    ui.className = 'mm';
    if (save.car) save.cars[save.cur] = save.car;
    const sl = [0, 1, 2].map((i) => {
      const c = save.cars[i];
      if (!c)
        return `<div class="pan tc"><div class="side">SLOT ${i + 1}</div><h2>VAZIO</h2><p>Crie uma nova carreira.</p><div class="row"><button class="main" onclick="openSlot(${i})">Nova carreira</button></div></div>`;
      return `<div class="pan tc"><div class="side">SLOT ${i + 1}</div><h2>${c.name}</h2><p>${c.pen ? 'Peneira' : REAL[c.club].n} · OVR ${ovr(c)}</p><p>Temporada ${c.season} · ${c.played} jogos</p><div class="row"><button class="main" onclick="openSlot(${i})">Continuar</button><button onclick="delSlot(${i})">${DEL === i ? 'Confirmar?' : 'Apagar'}</button></div></div>`;
    });
    ui.innerHTML = `<div class="logo">CARREIRAS<small>Escolha um slot</small></div><div class="slots">${sl.join('')}</div><div class="nav"><button onclick="showMenu()">VOLTAR</button></div>`;
  }

  /* ===== MODO TREINADOR ===== */
  const CFM: Record<string, number[]> = {'4-3-3': [1, 4, 3, 3], '4-4-2': [1, 4, 4, 2], '3-5-2': [1, 3, 5, 2]},
    POSN = ['GOL', 'DEF', 'MEI', 'ATA'],
    MEN = ['Defensivo', 'Equilibrado', 'Ofensivo'],
    TRN = ['Ataque', 'Defesa', 'Físico'];
  const FN = ['Léo', 'Caio', 'Davi', 'Igor', 'Nico', 'Raí', 'Theo', 'Gabi', 'Kaue', 'Vitor', 'Enzo', 'Leandro'],
    LN = ['Silva', 'Souza', 'Costa', 'Lima', 'Rocha', 'Alves', 'Dias', 'Melo', 'Nunes', 'Pires', 'Reis', 'Cruz'];
  const rn = () => FN[(Math.random() * FN.length) | 0] + ' ' + LN[(Math.random() * LN.length) | 0];
  const mkP = (pos: string, s: number) => ({
    n: rn(),
    pos,
    o: Math.max(40, Math.min(94, Math.round(s + Math.random() * 18 - 10))),
    a: 17 + ((Math.random() * 17) | 0),
    ct: 1 + ((Math.random() * 3) | 0),
  });
  const pval = (o: number) => Math.max(1, Math.round(Math.pow(o / 10, 2.3) / 6));
  const mkMk = (s: number) => Array.from({length: 8}, () => mkP(POSN[(Math.random() * 4) | 0], s + 4));
  function mkSquad(x: any) {
    const sq: any[] = [];
    [
      [0, 2],
      [1, 6],
      [2, 5],
      [3, 5],
    ].forEach(([p, n]) => {
      for (let i = 0; i < n; i++) sq.push(mkP(POSN[p], x.s));
    });
    (x.pl || []).forEach((nm: string, i: number) => {
      const a = sq.filter((p) => p.pos === 'ATA');
      if (a[i]) {
        a[i].n = nm;
        a[i].o = Math.min(94, x.s + 3);
      }
    });
    return sq;
  }
  function cpow(c: any) {
    const f = CFM[c.fm];
    let s = 0;
    POSN.forEach((ps, i) => {
      const l = c.sq
        .filter((p: any) => p.pos === ps && !p.inj)
        .sort((a: any, b: any) => b.o - a.o)
        .slice(0, f[i]);
      l.forEach((p: any) => (s += p.o));
      s += 40 * (f[i] - l.length);
    });
    return s / 11;
  }
  const pois = (l: number) => {
    const L = Math.exp(-l);
    let k = 0,
      p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L);
    return k - 1;
  };
  const tAtk = (i: number, c: any) => (i === c.club ? cpow(c) + (c.moral || 0) + (c.men - 1) * 5 + (c.fm === '4-3-3' ? 3 : 0) : REAL[i].s),
    tDef = (i: number, c: any) => (i === c.club ? cpow(c) - (c.men - 1) * 5 + (c.fm === '4-4-2' ? 2 : 0) : REAL[i].s);
  const simM = (h: number, a: number, c: any) => [
    pois(1.35 * Math.pow(1.035, tAtk(h, c) - tDef(a, c) + 3)),
    pois(1.2 * Math.pow(1.035, tAtk(a, c) - tDef(h, c) - 3)),
  ];
  function pairs(r: number, L: number[]) {
    const tm = [...L],
      n = tm.length;
    for (let k = 0; k < r; k++) tm.splice(1, 0, tm.pop()!);
    return Array.from({length: Math.floor(n / 2)}, (_, i) => [tm[i], tm[n - 1 - i]]);
  }
  function myPair(c: any) {
    const [x, y] = pairs(c.round - 1, league(c.club)).find((p) => p.includes(c.club))!;
    return c.round % 2 ? [x, y] : [y, x];
  }
  function applyR(c: any, h: number, a: number, g1: number, g2: number) {
    [
      [h, g1, g2],
      [a, g2, g1],
    ].forEach(([i, f, x]) => {
      const r = c.tb[i] || (c.tb[i] = {p: 0, gf: 0, ga: 0, j: 0});
      r.j++;
      r.gf += f;
      r.ga += x;
      r.p += f > x ? 3 : f === x ? 1 : 0;
    });
  }
  function rank(c: any) {
    const g = (i: number) => c.tb[i] || {p: 0, gf: 0, ga: 0, j: 0};
    return league(c.club).sort((i, j) => g(j).p - g(i).p || g(j).gf - g(j).ga - (g(i).gf - g(i).ga) || g(j).gf - g(i).gf);
  }
  function train(c: any) {
    const f = [['ATA', 'MEI'], ['DEF', 'GOL'], POSN][c.tr];
    for (let k = 0; k < 2; k++) {
      const l = c.sq.filter((p: any) => f.includes(p.pos) && p.o < 94);
      if (l.length) l[(Math.random() * l.length) | 0].o++;
    }
  }
  const UF = [
    'Palmeiras,Corinthians,São Paulo,Santos,Bragantino,Mirassol,Novorizontino,Ponte Preta,Botafogo-SP,São Bernardo',
    'Flamengo,Fluminense,Vasco,Botafogo',
    'Atlético-MG,Cruzeiro,América-MG,Athletic',
    'Grêmio,Internacional,Juventude',
    'Bahia,Vitória',
    'Athletico-PR,Coritiba,Londrina,Operário-PR',
    'Ceará,Fortaleza',
    'Atlético-GO,Goiás,Vila Nova',
    'Chapecoense,Avaí,Criciúma',
    'Sport,Náutico',
    'CRB',
    'Cuiabá',
    'Remo',
  ].map((x) => x.split(','));
  const ESTF = ['Quartas', 'Semifinal', 'Final'];
  const estDue = (c: any) => ['A', 'B'].includes(REAL[c.club].d) && c.round === 1 && c.estS !== c.season;
  function estOpp(c: any) {
    if (c.eo == null || c.eo === c.club) {
      const g = UF.find((x) => x.includes(REAL[c.club].n)) || [],
        br = REAL.map((_, i) => i).filter((i) => i !== c.club && ['A', 'B'].includes(REAL[i].d));
      let l = br.filter((i) => g.includes(REAL[i].n));
      if (!l.length) l = br.filter((i) => REAL[i].d === 'B');
      c.eo = l[(Math.random() * l.length) | 0];
    }
    return c.eo;
  }
  function cdone(gf: number, ga: number) {
    if (estDue(save.coach)) {
      const c = save.coach,
        r = c.er || 0,
        pen = gf === ga,
        w = gf > ga || (pen && Math.random() < 0.5),
        champ = w && r === 2;
      c.eo = null;
      if (!w || champ) {
        c.estS = c.season;
        c.er = 0;
      } else c.er = r + 1;
      if (champ) {
        c.titles++;
        c.bud += 8;
        c.trust = Math.min(100, c.trust + 6);
      }
      c.news.unshift('Estadual (' + ESTF[r] + '): ' + gf + 'x' + ga);
      c.news.length = Math.min(c.news.length, 5);
      store();
      ui.className = '';
      G.mm = 0;
      ui.innerHTML = contCard({title: 'Campeonato Estadual', stage: ESTF[r], w, pen, champ: champ ? 'Campeão Estadual' : '', msg: w ? 'Classificado!' : 'Eliminado'}, gf, ga, 'showCoach()');
      return;
    }
    if (contDue(save.coach)) {
      const c = save.coach,
        x = contStep(c, gf, ga);
      if (x.champ) {
        c.bud += 20;
        c.trust = Math.min(100, c.trust + 10);
      } else if (x.w) c.bud += 4;
      c.news.unshift(x.title + ' (' + x.stage + '): ' + gf + 'x' + ga);
      c.news.length = Math.min(c.news.length, 5);
      store();
      ui.classList.remove('off');
      ui.className = '';
      G.mm = 0;
      ui.innerHTML = contCard(x, gf, ga, 'showCoach()');
      return;
    }
    const c = save.coach,
      [h, a] = myPair(c),
      own = h === c.club;
    applyR(c, h, a, own ? gf : ga, own ? ga : gf);
    pairs(c.round - 1, league(c.club)).forEach(([x, y]) => {
      const hh = c.round % 2 ? x : y,
        aa = c.round % 2 ? y : x;
      if (hh === c.club || aa === c.club) return;
      const r = simM(hh, aa, c);
      applyR(c, hh, aa, r[0], r[1]);
    });
    const w = gf > ga;
    const sp = SPON[c.spon || 0],
      bonus = Math.round((w ? sp[1] : 0) + gf * sp[2]);
    c.bud += bonus;
    c.moral = 0;
    if (bonus) c.news.unshift(sp[0] + ': +' + bonus + ' mi');
    const inc = Math.round(REAL[c.club].s / 12) + (w ? 2 : 0),
      wg = Math.round(c.sq.reduce((s: number, p: any) => s + pval(p.o) * (p.w || 1), 0) / 30);
    c.bud += inc - wg;
    c.news.unshift('Receita ' + inc + ' mi · Salários ' + wg + ' mi');
    c.trust = Math.max(0, Math.min(100, c.trust + (w ? 3 : gf === ga ? 0 : -3)));
    if (w && gf - ga >= 2) {
      c.aw = 'TREINADOR DA SEMANA';
      c.trust = Math.min(100, c.trust + 2);
    }
    c.sq.forEach((p: any) => {
      if (p.inj) p.inj--;
    });
    if (Math.random() < 0.3) {
      const l = c.sq.filter((p: any) => !p.inj),
        q = l[(Math.random() * l.length) | 0];
      if (q) {
        q.inj = 1 + ((Math.random() * 3) | 0);
        c.news.unshift('Lesão: ' + q.n + ' (' + q.inj + ' jogos)');
      }
    }
    train(c);
    c.news.unshift('J' + c.round + ': ' + REAL[h].n + ' ' + (own ? gf : ga) + 'x' + (own ? ga : gf) + ' ' + REAL[a].n);
    c.news.length = Math.min(c.news.length, 5);
    c.round++;
    c.ls = gf < ga ? (c.ls || 0) + 1 : 0;
    if (c.ls >= 5 || c.trust <= 0) {
      sack(c);
      return;
    }
    if (c.round > league(c.club).length - 1) {
      endCSeason(c);
      return;
    }
    store();
    showCoach();
  }
  function endCSeason(c: any) {
    const pos = rank(c).indexOf(c.club) + 1;
    c.trust = Math.max(0, Math.min(100, c.trust + (pos <= 3 ? 15 : pos <= 7 ? 5 : -20)));
    c.bud += Math.max(0, Math.round((15 - pos) * 1.5));
    if (pos === 1) c.titles++;
    c.hist.push('T' + c.season + ': ' + pos + 'º');
    ui.className = '';
    G.mm = 0;
    if (c.trust <= 0) {
      sack(c);
      return;
    }
    c.season++;
    c.round = 1;
    c.tb = {};
    c.cont = qual(c.club, pos);
    if (c.cont) c.news.unshift('Vaga na ' + contName(c.club) + '!');
    c.sq.forEach((p: any) => (p.ct = (p.ct ?? 2) - 1));
    for (let i = c.sq.length - 1; i >= 0; i--) {
      if (c.sq[i].ct <= 0) {
        if (c.sq.length > 14) {
          c.news.unshift('Fim de contrato: ' + c.sq[i].n);
          c.sq.splice(i, 1);
        } else c.sq[i].ct = 1;
      }
    }
    c.sq.forEach((p: any) => {
      p.a++;
      p.o = Math.max(40, Math.min(94, p.o + (p.a < 24 ? 1 : p.a > 31 ? -1 : 0)));
    });
    c.sq = c.sq.filter((p: any) => p.a < 38);
    for (let k = 0; k < 2; k++) {
      const y = mkP(POSN[(Math.random() * 4) | 0], REAL[c.club].s - 6);
      y.a = 17;
      c.sq.push(y);
    }
    c.mk = mkMk(REAL[c.club].s);
    c.news.unshift('Fim da temporada: ' + pos + 'º lugar!');
    store();
    ui.innerHTML = `<div class="card"><h1>${pos === 1 ? 'Campeão! 🏆' : 'Fim da temporada'}</h1><p>${pos}º lugar · Diretoria ${c.trust}%</p><p>Prêmio recebido. Mercado renovado.</p><div class="row"><button class="main" onclick="showCoach()">Continuar</button></div></div>`;
  }
  const SPON: [string, number, number][] = [
    ['Banco Nova', 3, 0],
    ['Veloz', 0, 1],
    ['Orbe TV', 1, 0.5],
  ];
  function press(k: number) {
    const c = save.coach;
    c.pressR = c.season + '-' + c.round;
    if (k === 0) {
      c.moral = 3;
      c.trust = Math.max(0, c.trust - 2);
    } else if (k === 1) c.trust = Math.min(100, c.trust + 4);
    else c.bud += 3;
    store();
    cplay(c.pp);
  }
  function cplay(p: number) {
    const c = save.coach,
      [h, a] = myPair(c),
      o = h === c.club ? a : h;
    if (estDue(c) || contDue(c)) {
      const k = estDue(c) ? estOpp(c) : contOpp(c);
      if (p) {
        G.pk = [c.club, k];
        startMatch(false);
        G.coach = 1;
        G.ownS = cpow(c) | 0;
      } else {
        const r = simM(c.club, k, c);
        cdone(r[0], r[1]);
      }
      return;
    }
    if (REAL[o].s >= REAL[c.club].s - 2 && c.pressR !== c.season + '-' + c.round) {
      c.pp = p;
      G.mm = 0;
      ui.className = '';
      ui.innerHTML = `<div class="card"><h1>Coletiva</h1><p>"Jogo grande contra o ${REAL[o].n}. O que esperar?"</p>${['Vamos para cima! (moral +, diretoria −)', 'Com respeito e trabalho (diretoria +)', 'Lotem o estádio! (bilheteria +3 mi)']
        .map((x, i) => `<button style="width:100%" onclick="press(${i})">${x}</button>`)
        .join('')}</div>`;
      return;
    }
    if (p) {
      G.pk = [c.club, o];
      startMatch(false);
      G.coach = 1;
      G.ownS = cpow(c) | 0;
      return;
    }
    const r = simM(h, a, c);
    cdone(h === c.club ? r[0] : r[1], h === c.club ? r[1] : r[0]);
  }
  function kcSet(d: number) {
    KC = moveIn(KC, d);
    showCoach();
  }
  function newCoach() {
    const x = REAL[KC];
    save.coach = {
      club: KC,
      bud: Math.round(Math.pow(x.s / 10, 2.3)),
      fm: '4-3-3',
      men: 1,
      tr: 0,
      round: 1,
      season: 1,
      tb: {},
      sq: mkSquad(x),
      mk: mkMk(x.s),
      news: ['Você assumiu o ' + x.n + '!'],
      trust: 50,
      titles: 0,
      hist: [],
      tab: 'home',
    };
    store();
    showCoach();
  }
  function ctab(tab: string) {
    save.coach.tab = tab;
    showCoach();
  }
  function cset(k: string, v: any) {
    save.coach[k] = v;
    store();
    showCoach();
  }
  function renew(i: number) {
    const c = save.coach,
      p = c.sq[i],
      v = Math.max(1, Math.round(pval(p.o) * 0.3));
    if (c.bud >= v) {
      c.bud -= v;
      p.ct = (p.ct ?? 2) + 2;
      p.w = (p.w || 1) * 1.2;
      store();
    }
    showCoach();
  }
  function csell(i: number) {
    const c = save.coach;
    if (winOpen(c) && c.sq.length > 14) {
      c.bud += Math.round(pval(c.sq[i].o) * 0.7);
      c.sq.splice(i, 1);
    }
    store();
    showCoach();
  }
  function cbuy(i: number) {
    const c = save.coach,
      p = c.mk[i],
      pr = pval(p.o);
    if (winOpen(c) && c.bud >= pr && c.sq.length < 26) {
      c.bud -= pr;
      c.sq.push(p);
      c.mk.splice(i, 1);
    }
    store();
    showCoach();
  }
  function crst() {
    if (CR) {
      save.coach = null;
      CR = 0;
      store();
    } else CR = 1;
    showCoach();
  }
  function showCoach() {
    G.phase = 'menu';
    G.mm = 1;
    G.ts = 1;
    G.pv = null;
    ui.className = 'mm';
    const c = save.coach;
    if (c && c.fired) {
      sack(c);
      return;
    }
    if (!c) {
      const x = REAL[KC];
      TEAMS[0] = x;
      ui.innerHTML = `<div class="logo">MODO TREINADOR<small>Escolha seu clube</small></div><div class="pan l tc" style="left:33%;width:34%">${lgBar(KC, 'kcLg')}<h2>${x.n}</h2><div class="sel"><button onclick="kcSet(-1)">◀</button>${crs(x, 1)}<button onclick="kcSet(1)">▶</button></div>${atr(x)}<p>Caixa inicial: ${Math.round(Math.pow(x.s / 10, 2.3))} mi</p></div><div class="nav"><button class="on" onclick="newCoach()">ASSUMIR O CLUBE</button><button onclick="showMenu()">VOLTAR</button></div>`;
      return;
    }
    const T = rank(c),
      pos = T.indexOf(c.club) + 1,
      [h, a] = myPair(c),
      tabs = ['home', 'squad', 'tact', 'mkt', 'trn', 'tab'],
      tn = ['INÍCIO', 'ELENCO', 'TÁTICA', 'MERCADO', 'TREINO', 'TABELA'],
      g = (i: number) => c.tb[i] || {p: 0, gf: 0, ga: 0, j: 0};
    const trow = (i: number, k: number) =>
      `<div class="rw" style="${i === c.club ? 'color:#3b9cff;font-weight:700' : ''}"><span style="flex:0 0 22px">${k + 1}º</span><span style="flex:3">${REAL[i].n}</span><span>${g(i).p} pts</span><span>SG ${g(i).gf - g(i).ga}</span></div>`;
    const btns = (arr: string[], key: string, cur: any) =>
      arr.map((m, i) => `<button class="${cur === (key === 'fm' ? m : i) ? 'main' : ''}" onclick="cset('${key}',${key === 'fm' ? `'${m}'` : i})">${m}</button>`).join('');
    let body = '';
    if (c.tab === 'home')
      body = `${(() => {
        const aw = c.aw;
        c.aw = '';
        return aw ? awardHtml(aw, 'Diretoria impressionada') : '';
      })()}<p>Rodada ${c.round}/${league(c.club).length - 1} · Temporada ${c.season} · 🏆 ${c.titles}</p><p><b>${
        estDue(c)
          ? 'Estadual · ' + ESTF[c.er || 0] + ': ' + REAL[c.club].n + ' × ' + REAL[estOpp(c)].n
          : contDue(c)
            ? contTitle(c) + ' · ' + contStage(c.cont) + ': ' + REAL[c.club].n + ' × ' + REAL[contOpp(c)].n
            : REAL[h].n + ' × ' + REAL[a].n
      }</b></p><p>Poder do time: ${cpow(c).toFixed(0)} · ${c.fm} · ${MEN[c.men]} · Treino: ${TRN[c.tr]}</p><p>Patrocínio: ${SPON.map(
        (x, i) => `<button class="${(c.spon || 0) === i ? 'main' : ''}" onclick="cset('spon',${i})">${x[0]}<br>${['3 mi por vitória', '1 mi por gol', '1 por vitória + 0,5 por gol'][i]}</button>`,
      ).join('')}</p><div style="height:8px;background:#400;border-radius:4px"><div style="height:8px;border-radius:4px;width:${c.trust}%;background:${c.trust > 40 ? '#3ddc6b' : '#e5412d'}"></div></div><p>Confiança da diretoria: ${c.trust}% · Caixa: ${c.bud} mi · Meta: top 7 (agora ${pos}º)</p><p class="nw">${c.news.join('<br>')}</p><button onclick="crst()">${CR ? 'Confirmar?' : 'Apagar carreira'}</button>`;
    else if (c.tab === 'squad')
      body = (c.sq as any[])
        .map((p: any, i: number) => [p, i] as [any, number])
        .sort((x, y) => POSN.indexOf(x[0].pos) - POSN.indexOf(y[0].pos) || y[0].o - x[0].o)
        .map(
          ([p, i]) =>
            `<div class="rw"><span>${p.pos}</span><span style="flex:3">${p.n}${p.inj ? ' 🩹' + p.inj : ''}</span><span>${p.o}</span><span>${p.a}a</span><span>📄${p.ct ?? 2}a</span>${
              (p.ct ?? 2) <= 1 ? `<button onclick="renew(${i})">Renovar ${Math.max(1, Math.round(pval(p.o) * 0.3))}mi</button>` : ''
            }<button ${winOpen(c) ? '' : 'disabled'} onclick="csell(${i})">Vender +${Math.round(pval(p.o) * 0.7)}mi</button></div>`,
        )
        .join('');
    else if (c.tab === 'tact')
      body = `<p>Formação</p>${btns(Object.keys(CFM), 'fm', c.fm)}<p>Mentalidade</p>${btns(MEN, 'men', c.men)}<p class="nw">Ofensivo e 4-3-3 marcam mais e sofrem mais. 3-5-2 e 4-4-2 defendem melhor.</p>`;
    else if (c.tab === 'trn') body = `<p>Foco do treino (melhora 2 jogadores por rodada)</p>${btns(TRN, 'tr', c.tr)}`;
    else if (c.tab === 'mkt')
      body =
        `<p>Caixa: ${c.bud} mi · Elenco: ${c.sq.length}/26</p><p><b>${winOpen(c) ? '🟢 Janela aberta' : '🔴 Janela fechada'}</b></p><button onclick="cscout()">Olheiro: novos nomes (2 mi)</button>` +
        c.mk
          .map(
            (p: any, i: number) =>
              `<div class="rw"><span>${p.pos}</span><span style="flex:3">${p.n}</span><span>${p.o}</span><span>${p.a}a</span><button ${winOpen(c) && c.bud >= pval(p.o) ? '' : 'disabled'} onclick="cbuy(${i})">Comprar ${pval(p.o)}mi</button></div>`,
          )
          .join('');
    else body = T.map(trow).join('');
    ui.innerHTML = `<div class="logo">💼 ${REAL[c.club].n}<small>Modo treinador · ${c.hist.join(' · ') || '1ª temporada'}</small></div>
   <div class="pan l wd"><div class="tbs">${tabs.map((k, i) => `<button class="${c.tab === k ? 'on' : ''}" onclick="ctab('${k}')">${tn[i]}</button>`).join('')}</div>${body}</div>
   <div class="pan r sm"><h2>CLASSIFICAÇÃO</h2>${T.slice(0, 7).map(trow).join('')}${pos > 7 ? trow(c.club, pos - 1) : ''}</div>
   <div class="nav"><button class="on" onclick="cplay(1)">JOGAR PARTIDA</button><button onclick="cplay(0)">SIMULAR</button><button onclick="showMenu()">MENU</button></div>`;
  }

  const MUS = new Audio();
  MUS.loop = true;
  MUS.volume = 0.5;
  const musIn = Object.assign(document.createElement('input'), {type: 'file', accept: 'audio/*'});
  musIn.onchange = () => {
    const f = musIn.files?.[0];
    if (f) {
      MUS.src = URL.createObjectURL(f);
      MUS.play().catch(() => {});
    }
  };
  function sack(c: any) {
    const l = REAL.map((_, i) => i).filter((i) => i !== c.club && REAL[i].d !== 'SA' && REAL[i].s <= REAL[c.club].s - 4),
      o = (l.length ? l : [1]).sort(() => Math.random() - 0.5).slice(0, 3);
    c.fired = 1;
    store();
    G.mm = 0;
    ui.className = '';
    ui.innerHTML = `<div class="card"><h1>Demitido!</h1><p>A diretoria perdeu a confiança. Aceite uma proposta para continuar.</p><div class="row">${o
      .map((i) => `<button onclick="takeJob(${i})">${crs(REAL[i])} ${REAL[i].n}</button>`)
      .join('')}</div></div>`;
  }
  function takeJob(i: number) {
    const o = save.coach;
    KC = i;
    newCoach();
    const c = save.coach;
    c.titles = o.titles;
    c.hist = o.hist;
    c.season = o.season;
    store();
    showCoach();
  }

  let AC: AudioContext | null = null;
  function snd(k: string) {
    try {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      AC = AC || new Ctor();
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t0 = AC.currentTime,
        P = {kick: [160, 60, 0.12], whistle: [2300, 2300, 0.5], goal: [300, 900, 0.7], save: [500, 200, 0.15], post: [1200, 300, 0.2]}[k];
      if (!P) return;
      o.type = k === 'whistle' ? 'square' : 'sawtooth';
      o.frequency.setValueAtTime(P[0], t0);
      o.frequency.exponentialRampToValueAtTime(P[1], t0 + P[2]);
      g.gain.setValueAtTime(0.1, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + P[2]);
      o.connect(g);
      g.connect(AC.destination);
      o.start();
      o.stop(t0 + P[2]);
      if (k === 'goal') {
        const n = Math.floor(AC.sampleRate * 2.5),
          buf = AC.createBuffer(1, n, AC.sampleRate),
          d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
        const src = AC.createBufferSource(),
          f = AC.createBiquadFilter(),
          v = AC.createGain();
        src.buffer = buf;
        f.type = 'bandpass';
        f.frequency.value = 700;
        v.gain.value = 0.35;
        src.connect(f);
        f.connect(v);
        v.connect(AC.destination);
        src.start();
      }
    } catch {
      // ignore audio context errors
    }
  }

  function notas(a: number, b: number) {
    const gk = G.car && save.car.pos === 'GOL',
      nm = (G.me.length ? G.me.map((p: any) => p.nm) : SQUAD.map((p) => p.nm)).slice();
    if (gk) nm[0] = save.car.name;
    const l: [string, number, number][] = (nm as string[])
      .map((n: string, i: number): [string, number, number] => {
        const g = G.sc[n] || 0;
        return [n, Math.max(0, Math.min(10, 6 + g * 1.2 + (gk && !i ? G.saves * 0.7 - b * 0.6 : 0) + (a > b ? 0.5 : a < b ? -0.4 : 0) + Math.random() * 0.8 - 0.4)), g];
      })
      .sort((x, y) => y[1] - x[1]);
    return `<p>⭐ Craque da partida: <b>${l[0][0]}</b></p>` + l.map((x) => `<div class="rw"><span style="text-align:left">${x[0]}${x[2] ? ' ⚽' + x[2] : ''}</span><b>${x[1].toFixed(1)}</b></div>`).join('');
  }
  const awardHtml = (ti: string, s: string) => `<div class="aw"><div class="tr">🏆</div><b>${ti}</b><small>${s}</small></div>`;
  function tutor() {
    if (save.tut) return;
    save.tut = 1;
    store();
    G.paused = 1;
    ui.className = '';
    ui.innerHTML = `<div class="card"><h1>Como jogar</h1><p>👆 Toque no campo: correr</p><p>👆 1 toque no companheiro: passe · 2 toques: cruzamento</p><p>↗ Arraste a partir do craque: chute (curve o dedo para dar efeito)</p><p>🎯 No cruzamento: toque no campo para mirar e aperte CABECEAR no anel verde</p><p>🛡️ Defendendo: arraste para marcar · toque no atacante para dar carrinho</p><div class="row"><button class="main" onclick="closeTut()">Entendi</button></div></div>`;
  }
  function cscout() {
    const c = save.coach;
    if (c.bud >= 2) {
      c.bud -= 2;
      c.mk = mkMk(REAL[c.club].s + (c.trust > 60 ? 6 : 4));
    }
    store();
    showCoach();
  }
  function showBackup() {
    ui.className = '';
    G.mm = 0;
    ui.innerHTML = `<div class="card"><h1>Backup</h1><p>Copie o texto para guardar. Cole outro texto aqui para importar.</p><textarea id="bk" style="width:100%;height:110px;background:#0a1a33;color:#fff">${JSON.stringify({...save, car: null}).replace(/</g, '&lt;')}</textarea><div class="row"><button class="main" onclick="impBk()">Importar</button><button onclick="showMenu()">Voltar</button></div></div>`;
  }
  function impBk() {
    try {
      const el = document.getElementById('bk') as HTMLTextAreaElement | null;
      if (el) {
        Object.assign(save, JSON.parse(el.value));
        save.car = save.cars[save.cur] || null;
        if (['pt', 'en', 'es'].includes(save.lang)) onLangChange(save.lang as GameLang);
        store();
      }
    } catch {
      // ignore invalid JSON import
    }
    showMenu();
  }
  function newCareer() {
    const g = (id: string) => (id === 'cl' ? SM[CS.ci] : CS[id]),
      nmEl = document.getElementById('nm') as HTMLInputElement | null,
      n = (nmEl?.value || 'Craque').replace(/[<>&"']/g, '').slice(0, 14) || 'Craque',
      ps = ['ATA', 'MEI', 'VOL', 'GOL'][g('ps')];
    const b = ({ATA: [58, 50, 64, 34], MEI: [56, 64, 54, 44], VOL: [56, 56, 46, 62], GOL: [62, 54, 30, 64]} as Record<string, number[]>)[ps];
    save.car = {
      name: n,
      pos: ps,
      skin: SKINS[g('sk')],
      hair: HAIRS[g('hr')],
      age: CS.mode === 'b' ? 16 : 17,
      club: CS.mode === 'b' ? SM[0] : SM[CS.ci],
      pen: CS.mode === 'b' ? 1 : 0,
      hs: CS.hs,
      sl: SLC[CS.sl],
      wb: WBC[CS.wb],
      cel: CS.ce,
      num: CS.num,
      spd: b[0],
      pas: b[1],
      sho: b[2],
      tck: b[3],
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
    addNews(save.car.pen ? 'Você foi para a peneira!' : 'Você assinou seu primeiro contrato profissional com o ' + REAL[save.car.club].n + '!');
    CS.mode = 0;
    store();
    save.car.pen ? showCareer() : signScene(save.car.club);
  }
  function upAttr(k: string) {
    const c = save.car;
    if (c.tp > 0 && c[k] < 99) {
      c[k]++;
      c.tp--;
      store();
      showCareer();
    }
  }
  function careerPlay(skip: boolean) {
    const c = save.car;
    if (c.inj > 0 && !c.pen) {
      c.inj--;
      skip = true;
      addNews('Lesionado: ficou de fora do time.');
    }
    if (c.pen) {
      TEAMS[0] = PN[0];
      TEAMS[1] = PN[1];
      G.ownS = G.oppS = 48;
      startMatch(false, true);
      return;
    }
    const o = nextOpp();
    TEAMS[0] = REAL[c.club];
    TEAMS[1] = o;
    G.ownS = REAL[c.club].s;
    G.oppS = o.s;
    G.cup = cupDue(c);
    G.cont = !G.cup && contDue(c);
    startMatch(skip, true);
  }
  const cl0 = (p: any) => REAL[p.club].s;
  function careerResult(a: number, b: number, earn: number) {
    if (save.car.pen) {
      peneiraResult(a, b);
      return;
    }
    if (G.cup) {
      G.cup = false;
      cupResult(a, b);
      return;
    }
    if (G.cont) {
      G.cont = false;
      const p = save.car;
      p.played++;
      p.gols += G.lg;
      p.goals += G.lg;
      p.tp += 1 + G.lg * 2;
      const x = contStep(p, a, b);
      if (x.champ) p.tp += 5;
      addNews(x.title + ' (' + x.stage + '): ' + a + 'x' + b + ' · ' + (x.champ ? 'CAMPEÃO!' : x.msg));
      store();
      ui.innerHTML = contCard(x, a, b, 'showCareer()');
      return;
    }
    const p = save.car,
      w = a > b,
      d = a === b,
      xp = 1 + G.lg * 2 + (w ? 2 : 0),
      nota = Math.max(4, Math.min(10, 5.5 + G.lg * 1.2 + G.sh * 0.15 + (w ? 0.6 : d ? 0.2 : -0.3))).toFixed(1),
      o = TEAMS[1];
    if (p.pos === 'GOL') {
      p.saves = (p.saves || 0) + G.saves;
      p.tp += Math.min(3, G.saves);
    }
    p.pts += w ? 3 : d ? 1 : 0;
    p.tb = p.tb || {};
    for (const i of league(p.club)) {
      if (i !== p.club) {
        const r = Math.random(),
          q = 0.38 + (REAL[i].s - cl0(p)) / 100;
        p.tb[i] = (p.tb[i] || 0) + (r < q ? 3 : r < q + 0.27 ? 1 : 0);
      }
    }
    p.goals += G.lg;
    p.gols += G.lg;
    p.played++;
    p.tp += xp;
    addNews(
      `${w ? 'Vitória' : d ? 'Empate' : 'Derrota'} ${a}x${b} contra o ${o.n}. ` +
        (G.lg >= 2 ? 'Você foi o craque da partida!' : G.lg === 1 ? 'Você marcou e foi elogiado.' : 'Torcida pede mais gols do camisa ' + p.name + '.'),
    );
    if (Math.random() < 0.3) {
      const x = REAL[Math.floor(Math.random() * REAL.length)];
      if (x !== REAL[p.club]) addNews('Olheiros do ' + x.n + ' acompanham o seu desempenho.');
    }
    p.round++;
    const aw = (G.lg >= 1 && Math.random() < 0.6) || +nota >= 8;
    if (aw) {
      p.tp += 2;
      addNews('Craque da Semana!');
    }
    if (Math.random() < 0.07) {
      p.inj = 2;
      addNews('Lesão! Desfalque por 2 jogos.');
    }
    store();
    const last = p.round > 10;
    ui.innerHTML = `<div class="card"><h1>${cc('res')}</h1><p>${TEAMS[0].n} · ${TEAMS[1].n}</p><div class="big">${a} – ${b}</div>
   <p><b>${w ? t('win') : d ? t('draw') : t('lose')}</b> · ${t('bux', {n: earn})}</p><p>${cc('pg', {g: G.lg})} · ${cc('nota')} ${nota} · +${xp} ${cc('tpn')}</p>${notas(a, b)}${
      aw ? awardHtml('CRAQUE DA SEMANA', '+2 pts de treino') : ''
    }${p.inj > 0 && p.inj === 2 ? '<p>🩹 Lesionado: fora por 2 jogos</p>' : ''}
   <div class="row"><button class="main" onclick="${last ? 'endSeason()' : 'showCareer()'}">${last ? cc('seasonend') : cc('cont')}</button></div></div>`;
  }

  function endSeason() {
    const p = save.car,
      cl = REAL[p.club],
      champ = table()[0] === p.club;
    p.qpos = table().indexOf(p.club) + 1;
    if (champ) p.titles++;
    p.ovrH.push(ovr(p));
    const conv = ovr(p) >= 68 || p.goals >= 6;
    if (conv) {
      p.cap = (p.cap || 0) + 1;
      p.tp += 3;
    }
    const luva = p.pos === 'GOL' && (p.saves || 0) >= 15,
      rei = !!p.cont && p.cont.r >= 13 && isSA(p.club) && (p.goals >= 5 || p.pos === 'GOL');
    p.saves = 0;
    if (luva) p.tp += 3;
    if (rei) p.tp += 4;
    const art = p.goals >= 8,
      ouro = p.goals >= 6 && (champ || p.cupR === 4) && ovr(p) >= 70;
    if (art) p.tp += 3;
    if (ouro) p.tp += 5;
    p.hist.push(p.season + ': ' + cl.n + ' · ' + p.pts + ' pts · ' + p.goals + ' g' + (champ ? ' 🏆' : ''));
    const lim = cl.s + 8 + (p.goals >= 3 ? 8 : 0) + (champ ? 8 : 0);
    const of = REAL.map((_, i) => i)
      .filter((i) => i !== p.club && REAL[i].s <= lim && REAL[i].s >= cl.s - 16)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    store();
    ui.classList.remove('off');
    ui.innerHTML = `<div class="card"><h1>${champ ? cc('champ') : cc('done')}</h1><p>${cc('season')} ${p.season} · ${p.pts}/30 pts · ${cc('pg', {g: p.goals})}</p>${
      ouro ? awardHtml('BOLA DE OURO', 'Melhor do mundo · +5 pts') : ''
    }${rei ? awardHtml('REI DA AMÉRICA', '+4 pts') : ''}${luva ? awardHtml('LUVA DE OURO', '+3 pts') : ''}${
      art ? awardHtml('ARTILHEIRO', p.goals + ' gols · +3 pts') : ''
    }${conv ? awardHtml('CONVOCADO PARA A SELEÇÃO', '+3 pts de treino · ' + p.cap + ' convocação(ões)') : ''}<p>${cc('offers')}</p>
   <div class="row">${of.map((i) => `<button onclick="moveClub(${i})">${REAL[i].n} (${REAL[i].s})</button>`).join('')}</div>
   <div class="row"><button class="main" onclick="moveClub(${p.club})">${cc('stay', {n: cl.n})}</button></div></div>`;
  }

  function moveClub(i: number) {
    const p = save.car,
      old = p.club;
    p.club = i;
    p.season++;
    p.round = 1;
    p.pts = 0;
    p.tb = {};
    p.cupR = 0;
    p.cupOut = 0;
    p.cupO = null;
    p.cont = qual(i, i === old ? p.qpos : league(i).sort((a, b) => REAL[b].s - REAL[a].s).indexOf(i) + 1);
    if (p.cont) addNews('Classificado para a ' + contName(i) + '!');
    p.goals = 0;
    p.age++;
    p.tp += 4;
    if (p.age <= 26) for (const k of ['spd', 'pas', 'sho', 'tck']) if (Math.random() < 0.5) p[k] = Math.min(99, p[k] + 1);
    addNews(i === old ? 'Você renovou o contrato com o ' + REAL[i].n + '.' : 'Transferência confirmada: ' + REAL[old].n + ' → ' + REAL[i].n + '!');
    store();
    showCareer();
  }

  /* =========================== WINDOW BRIDGE =========================== */
  const globals: Record<string, any> = {
    showSelect,
    startMatch,
    showSlots,
    showCoach,
    startTrain,
    toggleFS,
    showBackup,
    impBk,
    openDownload: onOpenDownload,
    setDiff: (v: number) => {
      save.diff = v;
      store();
    },
    setLang: (v: string) => {
      save.lang = v;
      store();
      onLangChange(v as GameLang);
      showMenu();
    },
    musPick: () => musIn.click(),
    musToggle: () => {
      if (MUS.src) {
        if (MUS.paused) MUS.play().catch(() => {});
        else MUS.pause();
      }
    },
    tsMove,
    tsKit,
    tsGo,
    vsStart,
    vsGo,
    vsEndMenu: () => {
      G.vs = null;
      showMenu();
    },
    lgH,
    lgA,
    showMenu,
    openSlot,
    delSlot,
    showCareer,
    setCareerMode: (m: any) => {
      CS.mode = m;
      showCareer();
    },
    csSet,
    csLg,
    csTeam,
    newCareer,
    trial,
    trialGo,
    nextTrial: (idx: number) => trial(idx, G.tres),
    pickClub,
    upAttr,
    careerPlay,
    shop,
    buy,
    endSeason,
    moveClub,
    kcLg,
    kcSet,
    newCoach,
    ctab,
    cset,
    renew,
    csell,
    cbuy,
    crst,
    cplay,
    press,
    cscout,
    takeJob,
    quitAsk,
    quitNo,
    quitGo,
    resumeSim,
    crossAct,
    openGrounds: () => {
      const k = save.car;
      const club = k && REAL[k.club] ? REAL[k.club] : TEAMS[0];
      const appearance: PlayerAppearance = {
        name: k?.name || 'Craque',
        num: k?.num ?? 10,
        col: club.c || '#3b9cff',
        col2: club.c2 || '#fff',
        skin: k?.skin || '#e0a878',
        hair: k?.hair || '#2a1a10',
        hs: k?.hs ?? 0,
        sl: k?.sl || 0,
        wb: k?.wb || 0,
      };
      const kitPool = [
        {name: club.n, col: club.c, col2: club.c2},
        ...REAL.slice(0, 14).map((tItem) => ({name: tItem.n, col: tItem.c, col2: tItem.c2})),
      ];
      onOpenGrounds({appearance, kitPool});
    },
    closeTut: () => {
      G.paused = 0;
      ui.className = 'off';
    },
  };
  Object.assign(window, globals);

  /* =========================== 8. LOOP (60 Hz) =========================== */
  let last = performance.now(),
    acc = 0,
    rafId = 0,
    suspended = false;
  const STEP = 1 / 60;
  function frame(now: number) {
    if (suspended) return;
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      update(STEP);
      acc -= STEP;
    }
    render();
    rafId = requestAnimationFrame(frame);
  }
  showMenu();
  rafId = requestAnimationFrame(frame);

  return {
    setSuspended: (next: boolean) => {
      suspended = next;
      if (next) {
        cancelAnimationFrame(rafId);
      } else {
        last = performance.now();
        acc = 0;
        showMenu();
        rafId = requestAnimationFrame(frame);
      }
    },
    applyGroundsReward: (bux: number, goals: number, tp: number) => {
      save.bux += bux;
      save.gols += goals;
      if (save.car && tp > 0) {
        save.car.tp = (save.car.tp || 0) + tp;
      }
      store();
    },
    destroy: () => {
      suspended = true;
      cancelAnimationFrame(rafId);
      if (pend) clearTimeout(pend);
      MUS.pause();
      removeEventListener('resize', resize);
      removeEventListener('contextmenu', onContext);
      cv.removeEventListener('pointerdown', onPointerDown);
      cv.removeEventListener('pointermove', onPointerMove);
      cv.removeEventListener('pointerup', up);
      cv.removeEventListener('pointercancel', up);
      cv.removeEventListener('wheel', onWheel);
      for (const k of Object.keys(globals)) {
        delete (window as any)[k];
      }
    },
  };
}

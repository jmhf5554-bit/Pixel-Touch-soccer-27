export type Lang = 'pt' | 'en' | 'es';
export type Position = 'ATA' | 'MEI' | 'VOL';

export interface TeamInfo {
  n: string;
  c: string;
  c2: string;
  s?: number;
  pl?: string[];
}

export interface RealClub {
  n: string;
  c: string;
  c2: string;
  s: number;
  pl: [string, string, string, string];
}

export interface SquadPlayer {
  n: number;
  nm: string;
  spd: number;
  pas: number;
  sho: number;
  tck: number;
  x: number;
  y: number;
}

export interface CareerState {
  name: string;
  pos: Position;
  skin: string;
  hair: string;
  age: number;
  club: number;
  spd: number;
  pas: number;
  sho: number;
  tck: number;
  tp: number;
  season: number;
  round: number;
  pts: number;
  goals: number;
  gols: number;
  played: number;
  titles: number;
  hist: string[];
  ovrH: number[];
  news: string[];
  tab: 'home' | 'evo';
}

export interface SaveData {
  bux: number;
  jogos: number;
  gols: number;
  lang: Lang;
  diff: number;
  muted?: boolean;
  car: CareerState | null;
}

export const PW = 680;
export const PH = 1050;
export const GX = 340;
export const POST = 50;

export const ADS: [string, string][] = [
  ['VELOZ', '#e5412d'],
  ['NOVA BANK', '#2a6fdb'],
  ['SUPRA', '#f2b705'],
  ['ORBE TV', '#7a3fd1'],
  ['AQUALIS', '#17a589'],
];

export const HAIR = ['#2a1a10', '#6b3f1d', '#d9b44a', '#111', '#8a3b12'];
export const SKINS = ['#f6d2b0', '#e0a878', '#b9774a', '#7a4a2b'];
export const HAIRS = ['#111', '#2a1a10', '#6b3f1d', '#d9b44a', '#c0392b'];

export const SQUAD: SquadPlayer[] = [
  {n: 10, nm: 'Rafa Lima', spd: 78, pas: 80, sho: 84, tck: 42, x: 340, y: 430},
  {n: 7, nm: 'Cacá Souza', spd: 88, pas: 72, sho: 76, tck: 35, x: 180, y: 360},
  {n: 9, nm: 'Duda Pires', spd: 74, pas: 68, sho: 88, tck: 40, x: 500, y: 330},
  {n: 11, nm: 'Téo Matos', spd: 80, pas: 70, sho: 81, tck: 38, x: 330, y: 215},
];

export const DIFF = [
  {gkErr: 100, def: 55},
  {gkErr: 62, def: 75},
  {gkErr: 34, def: 100},
];

export const REAL: RealClub[] = [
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

export const I18N = {
  pt: {
    defend: 'DEFENDA!',
    saved2: 'DEFENDEU!',
    goal2: 'GOL DO ADVERSÁRIO',
    title: 'Craque de Carreira',
    sub: 'Simule a partida e jogue os lances decisivos.',
    play: 'Jogar partida',
    sim: 'Simular tudo',
    diff: 'Dificuldade',
    d: ['Fácil', 'Médio', 'Difícil'],
    fs: 'Tela cheia',
    stats: 'Jogos: {j} · Gols: {g} · Bux: {b}',
    moment: 'LANCE PERIGOSO!',
    hint: 'clique no campo = correr · 1 toque no companheiro = passe · 2 toques = cruzamento · arraste a partir do craque = chute (curve para dar efeito) · pinça/roda = zoom',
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
    download: 'Baixar jogo',
    downloadTitle: 'Baixar Craque de Carreira',
    installApp: 'Instalar como App',
    installAppDesc: 'Jogue direto da tela inicial e sem internet.',
    alreadyInstalled: 'App já instalado neste dispositivo.',
    iosGuide: 'No Safari: toque em Compartilhar e depois em "Adicionar à Tela de Início".',
    browserInstallHint: 'Para instalar como App, use o menu do navegador ou baixe a versão offline abaixo.',
    downloadHtml: 'Baixar arquivo offline (.html)',
    downloadHtmlDesc: 'Arquivo único para jogar sem internet no PC ou celular.',
    downloadedOk: 'Arquivo baixado!',
    close: 'Fechar',
    offlineTag: 'Modo Offline',
  },
  en: {
    defend: 'DEFEND!',
    saved2: 'SAVED!',
    goal2: 'OPPONENT SCORES!',
    title: 'Career Striker',
    sub: 'Simulate the match and play the key chances.',
    play: 'Play match',
    sim: 'Simulate all',
    diff: 'Difficulty',
    d: ['Easy', 'Medium', 'Hard'],
    fs: 'Fullscreen',
    stats: 'Games: {j} · Goals: {g} · Bux: {b}',
    moment: 'DANGEROUS CHANCE!',
    hint: 'Tap field = run · tap teammate = pass · double tap = cross · drag from the star = shot (curve it for spin) · pinch/wheel = zoom',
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
    download: 'Download game',
    downloadTitle: 'Download Career Striker',
    installApp: 'Install as App',
    installAppDesc: 'Play from your home screen, even offline.',
    alreadyInstalled: 'App is already installed on this device.',
    iosGuide: 'In Safari: tap Share and then "Add to Home Screen".',
    browserInstallHint: 'To install as an App, use your browser menu or download the offline file below.',
    downloadHtml: 'Download offline file (.html)',
    downloadHtmlDesc: 'Single file to play offline on PC or mobile.',
    downloadedOk: 'File downloaded!',
    close: 'Close',
    offlineTag: 'Offline Mode',
  },
  es: {
    defend: '¡ATAJA!',
    saved2: '¡ATAJÓ!',
    goal2: 'GOL RIVAL',
    title: 'Crack de Carrera',
    sub: 'Simula el partido y juega las jugadas clave.',
    play: 'Jugar partido',
    sim: 'Simular todo',
    diff: 'Dificultad',
    d: ['Fácil', 'Medio', 'Difícil'],
    fs: 'Pantalla completa',
    stats: 'Partidos: {j} · Goles: {g} · Bux: {b}',
    moment: '¡JUGADA PELIGROSA!',
    hint: 'toca el campo = correr · 1 toque en el compañero = pase · 2 toques = centro · arrastra desde el crack = tiro (curva para efecto) · pellizco/rueda = zoom',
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
    download: 'Descargar juego',
    downloadTitle: 'Descargar Crack de Carrera',
    installApp: 'Instalar como App',
    installAppDesc: 'Juega desde tu pantalla de inicio y sin conexión.',
    alreadyInstalled: 'La app ya está instalada en este dispositivo.',
    iosGuide: 'En Safari: toca Compartir y luego "Agregar a inicio".',
    browserInstallHint: 'Para instalar como App, usa el menú del navegador o descarga el archivo abajo.',
    downloadHtml: 'Descargar archivo offline (.html)',
    downloadHtmlDesc: 'Archivo único para jugar sin internet en PC o móvil.',
    downloadedOk: '¡Archivo descargado!',
    close: 'Cerrar',
    offlineTag: 'Modo Sin Conexión',
  },
} as const;

export const CK: Record<string, string> = {
  career: 'Carreira de jogador',
  intro: 'Crie seu craque, escolha o clube, jogue todos os lances decisivos (5 a 9 por jogo), evolua e receba propostas.',
  start: 'Começar carreira',
  season: 'Temporada',
  round: 'Jogo {r}',
  rec: 'Pts {p} · Gols {g}',
  tp: 'Pontos de treino: {n} (toque no atributo para evoluir)',
  next: 'Próximo jogo: {o}',
  play: 'Jogar próximo jogo',
  del: 'Apagar carreira',
  delq: 'Tem certeza que deseja apagar a carreira?',
  confirmDel: 'Confirmar',
  cancel: 'Cancelar',
  res: 'Resultado',
  pg: 'Seus gols: {g}',
  tpn: 'pts de treino',
  seasonend: 'Fim da temporada',
  cont: 'Continuar',
  champ: 'Campeão! 🏆',
  done: 'Temporada concluída',
  offers: 'Propostas de clubes',
  stay: 'Ficar no {n}',
  name: 'Nome',
  tab_home: 'Início',
  tab_evo: 'Evolução',
  news: 'Notícias',
  pos: 'Posição',
  skin: 'Pele',
  hair: 'Cabelo',
  club: 'Clube',
  nota: 'Nota',
  hist: 'Histórico de OVR',
  stat: 'Jogos {j} · Gols {g} · Troféus {t}',
};

export const SKEY = 'craque_carreira_mvp_v2';

export function t(lang: Lang, k: keyof typeof I18N.pt, o?: Record<string, string | number>): string {
  const dict = I18N[lang] || I18N.pt;
  const raw = dict[k] ?? I18N.pt[k];
  if (typeof raw !== 'string') return '';
  let s: string = raw;
  if (o) {
    for (const x in o) {
      s = s.replace('{' + x + '}', String(o[x]));
    }
  }
  return s;
}

export function cc(k: string, o?: Record<string, string | number>): string {
  let v = CK[k] || k;
  if (o) {
    for (const x in o) {
      v = v.replace('{' + x + '}', String(o[x]));
    }
  }
  return v;
}

export function ovr(c: Pick<CareerState, 'spd' | 'pas' | 'sho' | 'tck'>): number {
  return Math.round((c.spd + c.pas + c.sho + c.tck) / 4);
}

export function stars(n: number): string {
  let s = '';
  for (let i = 0; i < 5; i++) s += i < n ? '★' : '☆';
  return s;
}

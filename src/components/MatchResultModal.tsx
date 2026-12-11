import {cc, Lang, REAL, t} from '../game/data';
import {ScreenView} from '../game/engine';

interface MatchResultModalProps {
  view: Extract<ScreenView, {kind: 'matchEnd' | 'careerResult' | 'seasonEnd'}>;
  lang: Lang;
  onPlayAgain: () => void;
  onBackMenu: () => void;
  onContinueCareer: () => void;
  onOpenSeasonEnd: () => void;
  onSelectClub: (clubIndex: number) => void;
}

export function MatchResultModal({
  view,
  lang,
  onPlayAgain,
  onBackMenu,
  onContinueCareer,
  onOpenSeasonEnd,
  onSelectClub,
}: MatchResultModalProps) {
  if (view.kind === 'matchEnd') {
    const [a, c] = view.score;
    const win = a > c;
    const dr = a === c;
    return (
      <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
        <h1 className="mb-1 text-[32px] font-bold text-[#f5f1e3]">{t(lang, 'ft')}</h1>
        <p className="my-1.5 text-[15px] text-[#f5f1e3]/90">
          {view.teams[0].n} · {view.teams[1].n}
        </p>
        <div className="my-2 text-[44px] font-black tabular-nums text-white">
          {a} – {c}
        </div>
        <p className="my-2 text-[15px] text-[#f5f1e3]">
          <b>{win ? t(lang, 'win') : dr ? t(lang, 'draw') : t(lang, 'lose')}</b> · {t(lang, 'bux', {n: view.earn})}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onPlayAgain}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {t(lang, 'again')}
          </button>
          <button
            type="button"
            onClick={onBackMenu}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2.5 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {t(lang, 'menu')}
          </button>
        </div>
      </div>
    );
  }

  if (view.kind === 'careerResult') {
    const [a, b] = view.score;
    const win = a > b;
    const dr = a === b;
    return (
      <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
        <h1 className="mb-1 text-[32px] font-bold text-[#f5f1e3]">{cc('res')}</h1>
        <p className="my-1.5 text-[15px] text-[#f5f1e3]/90">
          {view.teams[0].n} · {view.teams[1].n}
        </p>
        <div className="my-2 text-[44px] font-black tabular-nums text-white">
          {a} – {b}
        </div>
        <p className="my-1.5 text-[15px] text-[#f5f1e3]">
          <b>{win ? t(lang, 'win') : dr ? t(lang, 'draw') : t(lang, 'lose')}</b> · {t(lang, 'bux', {n: view.earn})}
        </p>
        <p className="my-1.5 text-[15px] tabular-nums text-[#f2b705]">
          {cc('pg', {g: view.myGoals})} · {cc('nota')} {view.nota} · +{view.xp} {cc('tpn')}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={view.isSeasonEnd ? onOpenSeasonEnd : onContinueCareer}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {view.isSeasonEnd ? cc('seasonend') : cc('cont')}
          </button>
        </div>
      </div>
    );
  }

  const currentClub = REAL[view.clubIndex];
  return (
    <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
      <h1 className="mb-1 text-[30px] font-bold text-[#f5f1e3]">
        {view.champ ? cc('champ') : cc('done')}
      </h1>
      <p className="my-2 text-[15px] tabular-nums text-[#f5f1e3]/90">
        {cc('season')} {view.season} · {view.pts}/30 pts · {cc('pg', {g: view.goals})}
      </p>
      <p className="my-2 text-[15px] font-bold text-[#f2b705]">{cc('offers')}</p>
      <div className="my-2 flex flex-wrap items-center justify-center gap-2">
        {view.offers.map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelectClub(i)}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {REAL[i].n} ({REAL[i].s})
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onSelectClub(view.clubIndex)}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {cc('stay', {n: currentClub.n})}
        </button>
      </div>
    </div>
  );
}

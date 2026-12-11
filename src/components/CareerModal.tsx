import {useState} from 'react';
import {CareerState, cc, HAIRS, Lang, ovr, Position, REAL, SKINS, stars, t} from '../game/data';
import {nextOpponentFor} from '../game/engine';

interface CareerModalProps {
  car: CareerState | null;
  lang: Lang;
  onCreateCareer: (params: {name: string; pos: Position; skin: string; hair: string; club: number}) => void;
  onSetTab: (tab: 'home' | 'evo') => void;
  onUpAttr: (attr: 'spd' | 'pas' | 'sho' | 'tck') => void;
  onPlayNext: (skip: boolean) => void;
  onDeleteCareer: () => void;
  onBackMenu: () => void;
}

export function CareerModal({
  car,
  lang,
  onCreateCareer,
  onSetTab,
  onUpAttr,
  onPlayNext,
  onDeleteCareer,
  onBackMenu,
}: CareerModalProps) {
  const [name, setName] = useState('Craque');
  const [pos, setPos] = useState<Position>('ATA');
  const [skinIdx, setSkinIdx] = useState(0);
  const [hairIdx, setHairIdx] = useState(0);
  const [clubIdx, setClubIdx] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!car) {
    return (
      <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
        <h1 className="mb-1 text-[30px] font-bold leading-tight text-[#f5f1e3]">🏆 {cc('career')}</h1>
        <p className="my-2 text-[15px] leading-snug text-[#f5f1e3]/90">{cc('intro')}</p>

        <div className="my-3">
          <input
            type="text"
            maxLength={14}
            value={name}
            aria-label={cc('name')}
            onChange={(e) => setName(e.target.value)}
            className="w-48 rounded-[8px] border-2 border-[#f5f1e3] bg-[#0e2a17] px-3 py-2 text-center font-bold text-white focus-visible:outline-3 focus-visible:outline-white"
          />
        </div>

        <div className="my-2 flex flex-wrap items-center justify-center gap-2">
          <select
            aria-label={cc('pos')}
            value={pos}
            onChange={(e) => setPos(e.target.value as Position)}
            className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3]"
          >
            <option value="ATA">ATA</option>
            <option value="MEI">MEI</option>
            <option value="VOL">VOL</option>
          </select>

          <select
            aria-label={cc('skin')}
            value={skinIdx}
            onChange={(e) => setSkinIdx(+e.target.value)}
            className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3]"
          >
            {SKINS.map((_, i) => (
              <option key={i} value={i}>
                {cc('skin')} {i + 1}
              </option>
            ))}
          </select>

          <select
            aria-label={cc('hair')}
            value={hairIdx}
            onChange={(e) => setHairIdx(+e.target.value)}
            className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3]"
          >
            {HAIRS.map((_, i) => (
              <option key={i} value={i}>
                {cc('hair')} {i + 1}
              </option>
            ))}
          </select>
        </div>

        <div className="my-2 flex justify-center">
          <select
            aria-label={cc('club')}
            value={clubIdx}
            onChange={(e) => setClubIdx(+e.target.value)}
            className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3]"
          >
            {REAL.map((club, i) =>
              club.s <= 62 ? (
                <option key={club.n} value={i}>
                  {club.n} ({club.s})
                </option>
              ) : null
            )}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() =>
              onCreateCareer({
                name,
                pos,
                skin: SKINS[skinIdx],
                hair: HAIRS[hairIdx],
                club: clubIdx,
              })
            }
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {cc('start')}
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

  const tab = car.tab || 'home';
  const cl = REAL[car.club];
  const opp = nextOpponentFor(car);
  const currentOvr = ovr(car);
  const ks: ('spd' | 'pas' | 'sho' | 'tck')[] = ['spd', 'pas', 'sho', 'tck'];

  return (
    <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
      <h1 className="mb-1 text-[30px] font-bold leading-tight text-[#f5f1e3]">🏆 {car.name}</h1>
      <p className="my-1 text-[15px] font-medium tabular-nums text-[#f5f1e3]/90">
        {car.pos} · {car.age} · {cl.n} · OVR {currentOvr}{' '}
        <span className="text-[#f2b705]">{stars(Math.min(5, Math.max(1, Math.round(currentOvr / 20))))}</span>
      </p>

      <div className="my-2 flex flex-wrap items-center justify-center gap-2">
        {(['home', 'evo'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onSetTab(k)}
            className={`min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 px-4 py-2 font-bold transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white ${
              tab === k
                ? 'border-[#1b1b1b] bg-[#f2b705] text-[#1b1b1b]'
                : 'border-[#f5f1e3] bg-[#1d5a2e] text-[#f5f1e3]'
            }`}
          >
            {cc('tab_' + k)}
          </button>
        ))}
      </div>

      {tab === 'home' ? (
        <div>
          <p className="my-2 text-[15px] tabular-nums text-[#f5f1e3]/90">
            {cc('season')} {car.season} · {cc('round', {r: car.round})}/10 · {cc('rec', {p: car.pts, g: car.goals})}
          </p>
          <p className="my-2 text-[16px] font-bold text-[#f2b705]">{cc('next', {o: opp.n})}</p>

          <div className="my-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onPlayNext(false)}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              {cc('play')}
            </button>
            <button
              type="button"
              onClick={() => onPlayNext(true)}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2.5 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              {t(lang, 'sim')}
            </button>
          </div>

          <p className="mt-3 text-[15px] font-bold text-[#f5f1e3]">📰 {cc('news')}</p>
          <div className="mt-1 space-y-1 text-left text-[13px] leading-snug text-[#f5f1e3]/90">
            {car.news.length > 0 ? (
              car.news.slice(0, 5).map((item, idx) => <div key={idx}>{item}</div>)
            ) : (
              <div className="text-center">—</div>
            )}
          </div>
        </div>
      ) : (
        <div>
          <p className="my-2 text-[15px] tabular-nums text-[#f5f1e3]/90">
            {cc('stat', {j: car.played, g: car.gols, t: car.titles})}
          </p>
          <div className="my-2 flex flex-wrap items-center justify-center gap-2">
            {ks.map((k) => {
              const canUpgrade = car.tp > 0 && car[k] < 99;
              return (
                <button
                  key={k}
                  type="button"
                  disabled={!canUpgrade}
                  onClick={() => onUpAttr(k)}
                  className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3.5 py-2 font-bold tabular-nums text-[#f5f1e3] transition-transform active:scale-95 disabled:cursor-default disabled:opacity-45 focus-visible:outline-3 focus-visible:outline-white"
                >
                  {k.toUpperCase()} {car[k]} +
                </button>
              );
            })}
          </div>
          <p className="my-2 text-[14px] text-[#f2b705]">{cc('tp', {n: car.tp})}</p>
          <p className="mt-2 text-[14px] font-bold text-[#f5f1e3]">{cc('hist')}</p>
          <p className="my-1 text-[13px] tabular-nums text-[#f5f1e3]/90">
            {car.ovrH
              .concat([currentOvr])
              .map((v, i) => `T${i + 1}: ${v}`)
              .join(' · ')}
          </p>
          {car.hist.length > 0 && (
            <div className="mt-1 space-y-0.5 text-[13px] text-[#f5f1e3]/85">
              {car.hist.slice(-3).map((entry, idx) => (
                <div key={idx}>{entry}</div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onBackMenu}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {t(lang, 'menu')}
        </button>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
          >
            {cc('del')}
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                onDeleteCareer();
              }}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#b91c1c] px-4 py-2 font-bold text-white transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              {cc('confirmDel')}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              {cc('cancel')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

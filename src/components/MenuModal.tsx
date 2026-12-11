import {cc, I18N, Lang, SaveData, t} from '../game/data';

interface MenuModalProps {
  save: SaveData;
  onPlayMatch: (skip: boolean) => void;
  onOpenCareer: () => void;
  onOpenDownload: () => void;
  onChangeDiff: (diff: number) => void;
  onChangeLang: (lang: Lang) => void;
  onToggleFS: () => void;
  onToggleMute: () => void;
}

export function MenuModal({
  save,
  onPlayMatch,
  onOpenCareer,
  onOpenDownload,
  onChangeDiff,
  onChangeLang,
  onToggleFS,
  onToggleMute,
}: MenuModalProps) {
  const diffs = I18N[save.lang]?.d ?? I18N.pt.d;

  return (
    <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
      <h1 className="mb-1 text-[32px] font-bold leading-tight text-[#f5f1e3]">⚽ {t(save.lang, 'title')}</h1>
      <p className="my-2 text-[15px] leading-snug text-[#f5f1e3]/90">{t(save.lang, 'sub')}</p>
      <p className="my-2 text-[13px] leading-snug text-[#f5f1e3]/80">{t(save.lang, 'hint')}</p>
      <p className="my-2 text-[15px] font-bold tabular-nums text-[#f2b705]">
        {t(save.lang, 'stats', {j: save.jogos, g: save.gols, b: save.bux})}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onPlayMatch(false)}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {t(save.lang, 'play')}
        </button>
        <button
          type="button"
          onClick={() => onPlayMatch(true)}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2.5 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {t(save.lang, 'sim')}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onOpenCareer}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-5 py-2.5 text-[18px] font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          🏆 {cc('career')}
        </button>
        <button
          type="button"
          onClick={onOpenDownload}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2.5 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          ⬇ {t(save.lang, 'download')}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <label htmlFor="diff-select" className="text-[14px] font-bold text-[#f5f1e3]">
          {t(save.lang, 'diff')}:
        </label>
        <select
          id="diff-select"
          value={save.diff}
          onChange={(e) => onChangeDiff(+e.target.value)}
          className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3] focus-visible:outline-3 focus-visible:outline-white"
        >
          {diffs.map((label, i) => (
            <option key={label} value={i}>
              {label}
            </option>
          ))}
        </select>

        <select
          aria-label="Language"
          value={save.lang}
          onChange={(e) => onChangeLang(e.target.value as Lang)}
          className="min-h-[44px] cursor-pointer rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3] focus-visible:outline-3 focus-visible:outline-white"
        >
          <option value="pt">Português</option>
          <option value="en">English</option>
          <option value="es">Español</option>
        </select>

        <button
          type="button"
          onClick={onToggleFS}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-4 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {t(save.lang, 'fs')}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={save.muted ? 'Ativar som' : 'Silenciar'}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-3 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {save.muted ? '🔇' : '🔊'}
        </button>
      </div>
    </div>
  );
}

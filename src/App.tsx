import {useEffect, useRef, useState} from 'react';
import {CareerModal} from './components/CareerModal';
import {DownloadModal} from './components/DownloadModal';
import {MatchResultModal} from './components/MatchResultModal';
import {MenuModal} from './components/MenuModal';
import {Lang, SaveData, t} from './game/data';
import {GameEngine, loadSave, persistSave, ScreenView} from './game/engine';
import {sfx} from './game/sound';
import {useOnlineStatus} from './hooks/usePWAInstall';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [view, setView] = useState<ScreenView>({kind: 'menu'});
  const [showDownload, setShowDownload] = useState(false);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const engine = new GameEngine(loadSave(), setView, setSave);
    engineRef.current = engine;

    const resize = () => {
      const d = window.devicePixelRatio || 1;
      const W = window.innerWidth;
      const H = window.innerHeight;
      engine.W = W;
      engine.H = H;
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const onDown = (e: PointerEvent) => engine.onPointerDown(cv, e);
    const onMove = (e: PointerEvent) => engine.onPointerMove(e);
    const onUp = (e: PointerEvent) => engine.onPointerUp(e);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      engine.onWheel(e.deltaY);
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('wheel', onWheel, {passive: false});
    window.addEventListener('contextmenu', onContext);

    let last = performance.now();
    let acc = 0;
    const STEP = 1 / 60;
    let rafId = 0;

    const frame = (now: number) => {
      acc += Math.min(0.25, (now - last) / 1000);
      last = now;
      while (acc >= STEP) {
        engine.update(STEP);
        acc -= STEP;
      }
      engine.render(ctx);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp);
      cv.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContext);
    };
  }, []);

  const updateSaveField = (patch: Partial<SaveData>) => {
    const engine = engineRef.current;
    if (!engine) return;
    Object.assign(engine.save, patch);
    if (patch.muted !== undefined) {
      sfx.muted = !!patch.muted;
    }
    persistSave(engine.save);
    setSave({...engine.save});
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void document.documentElement.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors in sandboxed iframes
    }
  };

  const showOverlay = view.kind !== 'playing';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0e2a17]">
      <canvas ref={canvasRef} className="fixed inset-0 block h-full w-full touch-none" />

      {view.kind === 'playing' && (
        <button
          type="button"
          onClick={() => engineRef.current?.showMenu()}
          aria-label="Voltar ao menu"
          className="fixed right-3 top-3 z-20 flex h-9 cursor-pointer items-center rounded-lg border-2 border-[#f5f1e3]/75 bg-[#0a1e10]/90 px-3 text-xs font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
        >
          Menu
        </button>
      )}

      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-30 rounded-lg border-2 border-[#1b1b1b] bg-[#f2b705] px-3 py-1 text-xs font-bold text-[#1b1b1b] shadow-md">
          {t(save.lang, 'offlineTag')}
        </div>
      )}

      {(showOverlay || showDownload) && (
        <div className="fixed inset-0 z-10 flex items-center justify-center overflow-auto bg-[#081c0e]/80 p-3">
          {showDownload ? (
            <DownloadModal lang={save.lang} onClose={() => setShowDownload(false)} />
          ) : (
            <>
              {view.kind === 'menu' && (
                <MenuModal
                  save={save}
                  onPlayMatch={(skip) => engineRef.current?.startMatch(skip, false)}
                  onOpenCareer={() => engineRef.current?.showCareer()}
                  onOpenDownload={() => setShowDownload(true)}
                  onChangeDiff={(diff) => updateSaveField({diff})}
                  onChangeLang={(lang: Lang) => updateSaveField({lang})}
                  onToggleFS={toggleFullscreen}
                  onToggleMute={() => updateSaveField({muted: !save.muted})}
                />
              )}

              {view.kind === 'career' && (
                <CareerModal
                  car={save.car}
                  lang={save.lang}
                  onCreateCareer={(params) => engineRef.current?.createCareer(params)}
                  onSetTab={(tab) => engineRef.current?.setCareerTab(tab)}
                  onUpAttr={(attr) => engineRef.current?.upAttr(attr)}
                  onPlayNext={(skip) => engineRef.current?.careerPlay(skip)}
                  onDeleteCareer={() => engineRef.current?.deleteCareer()}
                  onBackMenu={() => engineRef.current?.showMenu()}
                />
              )}

              {(view.kind === 'matchEnd' || view.kind === 'careerResult' || view.kind === 'seasonEnd') && (
                <MatchResultModal
                  view={view}
                  lang={save.lang}
                  onPlayAgain={() => engineRef.current?.startMatch(false, false)}
                  onBackMenu={() => engineRef.current?.showMenu()}
                  onContinueCareer={() => engineRef.current?.showCareer()}
                  onOpenSeasonEnd={() => engineRef.current?.finishSeasonPreview()}
                  onSelectClub={(clubIndex) => engineRef.current?.moveClub(clubIndex)}
                />
              )}
            </>
          )}
        </div>
      )}

      <div className="landscape-lock-overlay fixed inset-0 z-30 hidden flex-col items-center justify-center bg-[#0e2a17] p-8 text-center text-[22px] font-bold text-[#f5f1e3]">
        <div>📱↻</div>
        <div className="mt-2">Gire o celular para paisagem</div>
        <div className="mt-1 text-base opacity-80">Rotate your phone to landscape</div>
      </div>
    </div>
  );
}

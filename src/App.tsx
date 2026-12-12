import {useEffect, useRef, useState} from 'react';
import {DownloadModal, type GameLang} from './components/DownloadModal';
import {TheGroundsView} from './components/TheGroundsView';
import {type GameController, type GroundsLaunchData, mountCraqueGame} from './game/engineRunner';
import {useOnlineStatus} from './hooks/usePWAInstall';

const OFFLINE_LABEL: Record<GameLang, string> = {
  pt: 'Modo offline ativo',
  en: 'Offline mode active',
  es: 'Modo sin conexión',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uiRef = useRef<HTMLDivElement | null>(null);
  const quitRef = useRef<HTMLButtonElement | null>(null);
  const skipRef = useRef<HTMLButtonElement | null>(null);
  const xactRef = useRef<HTMLDivElement | null>(null);
  const ctrlRef = useRef<GameController | null>(null);

  const [showDownload, setShowDownload] = useState(false);
  const [groundsData, setGroundsData] = useState<GroundsLaunchData | null>(null);
  const [lang, setLang] = useState<GameLang>('pt');
  const isOnline = useOnlineStatus();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ui = uiRef.current;
    const quitBtn = quitRef.current;
    const skipBtn = skipRef.current;
    const xactEl = xactRef.current;
    if (!canvas || !ui || !quitBtn || !skipBtn || !xactEl) return;

    const ctrl = mountCraqueGame({
      canvas,
      ui,
      quitBtn,
      skipBtn,
      xactEl,
      onOpenDownload: () => setShowDownload(true),
      onLangChange: (nextLang) => setLang(nextLang),
      onOpenGrounds: (data) => {
        ctrl.setSuspended(true);
        setGroundsData(data);
      },
    });
    ctrlRef.current = ctrl;

    return () => {
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, []);

  const handleExitGrounds = () => {
    setGroundsData(null);
    ctrlRef.current?.setSuspended(false);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a1a33]">
      <canvas ref={canvasRef} id="c" />
      <div ref={uiRef} id="ui" />
      <button ref={quitRef} id="quit" type="button" onClick={() => (window as {quitAsk?: () => void}).quitAsk?.()}>
        ✕ Sair
      </button>
      <button ref={skipRef} id="skip" type="button" onClick={() => (window as {resumeSim?: () => void}).resumeSim?.()}>
        Pular Replay ⏭
      </button>
      <div ref={xactRef} id="xact">
        <button className="main" type="button" onClick={() => (window as {crossAct?: (k: string) => void}).crossAct?.('head')}>
          CABECEAR
        </button>
      </div>

      {groundsData && (
        <TheGroundsView
          appearance={groundsData.appearance}
          kitPool={groundsData.kitPool}
          onReward={(reward) => ctrlRef.current?.applyGroundsReward(reward.bux, reward.goals, reward.tp)}
          onExit={handleExitGrounds}
        />
      )}

      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-30 rounded-lg border-2 border-[#1b1b1b] bg-[#3b9cff] px-3 py-1 text-xs font-bold text-[#1b1b1b] shadow-md">
          {OFFLINE_LABEL[lang]}
        </div>
      )}

      {showDownload && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#061024]/85 p-3 sm:p-4">
          <DownloadModal lang={lang} onClose={() => setShowDownload(false)} />
        </div>
      )}
    </div>
  );
}

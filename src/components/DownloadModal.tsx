import {Download, Smartphone} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export type GameLang = 'pt' | 'en' | 'es';

interface DownloadModalProps {
  lang: GameLang;
  onClose: () => void;
}

const DL_COPY: Record<
  GameLang,
  {
    downloadTitle: string;
    installApp: string;
    installAppDesc: string;
    alreadyInstalled: string;
    iosGuide: string;
    browserInstallHint: string;
    downloadHtml: string;
    downloadHtmlDesc: string;
    downloadedOk: string;
    close: string;
  }
> = {
  pt: {
    downloadTitle: 'Baixar Craque 26',
    installApp: 'Instalar como App (PWA)',
    installAppDesc: 'Adiciona à tela inicial do celular ou PC e funciona offline como app nativo.',
    alreadyInstalled: 'App já instalado no dispositivo ✓',
    iosGuide: 'No iPhone/iPad: toque em Compartilhar (↑) no Safari e depois em "Adicionar à Tela de Início".',
    browserInstallHint: 'Use o botão de instalação na barra do navegador ou o menu (⋮) → "Instalar aplicativo".',
    downloadHtml: 'Baixar jogo offline (.html)',
    downloadHtmlDesc: 'Arquivo único do Craque de Carreira 26 para abrir em qualquer navegador sem internet.',
    downloadedOk: 'Arquivo baixado ✓',
    close: 'Fechar',
  },
  en: {
    downloadTitle: 'Download Craque 26',
    installApp: 'Install as App (PWA)',
    installAppDesc: 'Add to your phone or PC home screen to play offline like a native app.',
    alreadyInstalled: 'App already installed ✓',
    iosGuide: 'On iPhone/iPad: tap Share (↑) in Safari, then "Add to Home Screen".',
    browserInstallHint: 'Use your browser address bar install icon or menu (⋮) → "Install app".',
    downloadHtml: 'Download offline game (.html)',
    downloadHtmlDesc: 'Single standalone Craque de Carreira 26 file to play in any browser without internet.',
    downloadedOk: 'File downloaded ✓',
    close: 'Close',
  },
  es: {
    downloadTitle: 'Descargar Craque 26',
    installApp: 'Instalar como App (PWA)',
    installAppDesc: 'Añádelo a la pantalla de inicio en móvil o PC y juega sin conexión.',
    alreadyInstalled: 'App ya instalada ✓',
    iosGuide: 'En iPhone/iPad: toca Compartir (↑) en Safari y luego "Añadir a pantalla de inicio".',
    browserInstallHint: 'Usa el icono de instalar en la barra del navegador o menú (⋮) → "Instalar aplicación".',
    downloadHtml: 'Descargar juego offline (.html)',
    downloadHtmlDesc: 'Archivo único de Craque de Carreira 26 para abrir en cualquier navegador sin internet.',
    downloadedOk: 'Archivo descargado ✓',
    close: 'Cerrar',
  },
};

export function DownloadModal({lang, onClose}: DownloadModalProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const copy = DL_COPY[lang] || DL_COPY.pt;

  const handleDownloadHtml = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/craque-de-carreira.html');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'craque-de-carreira-26.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
    } catch {
      const a = document.createElement('a');
      a.href = '/craque-de-carreira.html';
      a.download = 'craque-de-carreira-26.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloaded(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-h-[92dvh] w-full max-w-[470px] overflow-y-auto rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12294d] px-5 py-5 text-center shadow-[6px_6px_0_#3b9cff] sm:px-6">
      <h1 className="mb-1 mt-0.5 text-[24px] font-black leading-tight text-[#f5f1e3] sm:text-[26px]">
        ⬇ {copy.downloadTitle}
      </h1>

      <div className="mt-4 space-y-4 text-left">
        <div className="rounded-[10px] border-2 border-[#f5f1e3]/35 bg-[#0a1a33]/85 p-3.5">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[#3b9cff]">
            <Smartphone className="h-5 w-5 shrink-0" />
            <span>{copy.installApp}</span>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-[#f5f1e3]/90">{copy.installAppDesc}</p>

          {isInstalled ? (
            <p className="mt-2 text-[13px] font-bold text-[#3ddc6b]">{copy.alreadyInstalled}</p>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="mt-2.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#3b9cff] px-4 py-2 font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              <Smartphone className="h-4 w-4 shrink-0" />
              {copy.installApp}
            </button>
          ) : isIOS ? (
            <p className="mt-2 text-[13px] font-medium text-[#f5f1e3]">{copy.iosGuide}</p>
          ) : (
            <p className="mt-2 text-[13px] text-[#f5f1e3]/80">{copy.browserInstallHint}</p>
          )}
        </div>

        <div className="rounded-[10px] border-2 border-[#f5f1e3]/35 bg-[#0a1a33]/85 p-3.5">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[#3b9cff]">
            <Download className="h-5 w-5 shrink-0" />
            <span>{copy.downloadHtml}</span>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-[#f5f1e3]/90">{copy.downloadHtmlDesc}</p>

          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadHtml()}
            className="mt-2.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#3b9cff] px-4 py-2 font-bold text-[#1b1b1b] transition-transform active:scale-95 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-white"
          >
            <Download className="h-4 w-4 shrink-0" />
            {downloaded ? copy.downloadedOk : copy.downloadHtml}
          </button>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d4a8a] px-5 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {copy.close}
        </button>
      </div>
    </div>
  );
}

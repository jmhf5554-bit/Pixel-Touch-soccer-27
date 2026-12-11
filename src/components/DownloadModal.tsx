import {Download, Smartphone} from 'lucide-react';
import {useState} from 'react';
import {Lang, t} from '../game/data';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface DownloadModalProps {
  lang: Lang;
  onClose: () => void;
}

export function DownloadModal({lang, onClose}: DownloadModalProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [downloaded, setDownloaded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadHtml = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/craque-de-carreira.html');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'craque-de-carreira.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
    } catch {
      const a = document.createElement('a');
      a.href = '/craque-de-carreira.html';
      a.download = 'craque-de-carreira.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setDownloaded(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="w-full max-w-[470px] rounded-[14px] border-[3px] border-[#f5f1e3] bg-[#12381e] px-6 py-5 text-center shadow-[6px_6px_0_#f2b705]">
      <h1 className="mb-1 text-[28px] font-bold leading-tight text-[#f5f1e3]">⬇ {t(lang, 'downloadTitle')}</h1>

      <div className="mt-4 space-y-4 text-left">
        <div className="rounded-[10px] border-2 border-[#f5f1e3]/35 bg-[#0e2a17]/80 p-3.5">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[#f2b705]">
            <Smartphone className="h-5 w-5 shrink-0" />
            <span>{t(lang, 'installApp')}</span>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-[#f5f1e3]/90">{t(lang, 'installAppDesc')}</p>

          {isInstalled ? (
            <p className="mt-2 text-[13px] font-bold text-[#3ddc6b]">{t(lang, 'alreadyInstalled')}</p>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="mt-2.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-4 py-2 font-bold text-[#1b1b1b] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
            >
              <Smartphone className="h-4 w-4 shrink-0" />
              {t(lang, 'installApp')}
            </button>
          ) : isIOS ? (
            <p className="mt-2 text-[13px] font-medium text-[#f5f1e3]">{t(lang, 'iosGuide')}</p>
          ) : (
            <p className="mt-2 text-[13px] text-[#f5f1e3]/80">{t(lang, 'browserInstallHint')}</p>
          )}
        </div>

        <div className="rounded-[10px] border-2 border-[#f5f1e3]/35 bg-[#0e2a17]/80 p-3.5">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[#f2b705]">
            <Download className="h-5 w-5 shrink-0" />
            <span>{t(lang, 'downloadHtml')}</span>
          </div>
          <p className="mt-1 text-[13px] leading-snug text-[#f5f1e3]/90">{t(lang, 'downloadHtmlDesc')}</p>

          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadHtml()}
            className="mt-2.5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border-2 border-[#1b1b1b] bg-[#f2b705] px-4 py-2 font-bold text-[#1b1b1b] transition-transform active:scale-95 disabled:opacity-60 focus-visible:outline-3 focus-visible:outline-white"
          >
            <Download className="h-4 w-4 shrink-0" />
            {downloaded ? t(lang, 'downloadedOk') : t(lang, 'downloadHtml')}
          </button>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-[10px] border-2 border-[#f5f1e3] bg-[#1d5a2e] px-5 py-2 font-bold text-[#f5f1e3] transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-white"
        >
          {t(lang, 'close')}
        </button>
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import { BREATH_INTRO_IMAGES, getBreathPreparationImages } from '../utils/breathPreparationImages';
import { BreathThemedCover } from './BreathThemedCover';

interface BreathIntroScreenProps {
  onSkip: () => void;
  onExit: () => void;
}

export function BreathIntroScreen({ onSkip, onExit }: BreathIntroScreenProps) {
  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const covers = getBreathPreparationImages('udjayi');
    const preloads = [covers.light, covers.dark].map(src => {
      const image = new Image();
      image.src = src;
      return image;
    });
    return () => { preloads.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="breath-intro-title" className="fixed inset-0 z-40 overflow-y-auto bg-[#FDFBF7] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100">
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-5 py-6 sm:py-10">
        <div className="w-full max-w-md flex flex-col items-center text-center">
          <button type="button" onClick={onExit} aria-label="Закрыть вступление" className="self-end rounded-full px-3 py-1.5 text-sm font-bold text-slate-600 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">✕</button>
          <div className="w-full max-w-[420px] mx-auto">
            <div className="w-full max-w-[64dvh] mx-auto aspect-[4/3] overflow-hidden rounded-2xl shadow-sm">
              <BreathThemedCover {...BREATH_INTRO_IMAGES} alt="" />
            </div>
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">Подготовка к практике</p>
          <h1 id="breath-intro-title" className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">Дыхательный коктейль</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Сядьте удобно, выпрямите спину и расслабьте плечи. Дышите свободно.</p>
          <button type="button" onClick={onSkip} className="mt-6 w-full rounded-2xl bg-orange-500 px-4 py-4 text-sm font-extrabold text-white shadow-lg hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950">Пропустить вступление</button>
        </div>
      </div>
    </div>
  );
}

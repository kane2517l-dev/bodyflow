interface BreathIntroScreenProps {
  onSkip: () => void;
  onExit: () => void;
}

export function BreathIntroScreen({ onSkip, onExit }: BreathIntroScreenProps) {
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="breath-intro-title" className="fixed inset-0 z-40 overflow-y-auto bg-orange-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-5 py-6 sm:py-10">
        <div className="w-full max-w-md flex flex-col items-center text-center">
          <button type="button" onClick={onExit} aria-label="Закрыть вступление" className="self-end rounded-full px-3 py-1.5 text-sm font-bold text-slate-600 dark:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500">✕</button>
          <img src="https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-intro-cover-light.jpg" alt="" className="block dark:hidden w-full max-w-[340px] max-h-[45dvh] object-contain rounded-3xl" />
          <img src="https://res.cloudinary.com/esaxqubt/image/upload/f_auto,q_auto,w_800/breath-intro-cover-dark.jpg" alt="" className="hidden dark:block w-full max-w-[340px] max-h-[45dvh] object-contain rounded-3xl" />
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-orange-600 dark:text-orange-400">Подготовка к практике</p>
          <h1 id="breath-intro-title" className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">Дыхательный коктейль</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">Сядьте удобно, выпрямите спину и расслабьте плечи. Дышите свободно.</p>
          <button type="button" onClick={onSkip} className="mt-6 w-full rounded-2xl bg-orange-500 px-4 py-4 text-sm font-extrabold text-white shadow-lg hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950">Пропустить вступление</button>
        </div>
      </div>
    </div>
  );
}

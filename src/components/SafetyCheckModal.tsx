import { AnimatePresence, motion } from 'motion/react';
import { ShieldAlert, X } from 'lucide-react';

interface SafetyCheckModalProps {
  isOpen: boolean;
  onHasRedFlags: () => void;
  onConfirmSafe: () => void;
  onClose: () => void;
}

export function SafetyCheckModal({
  isOpen,
  onHasRedFlags,
  onConfirmSafe,
  onClose,
}: SafetyCheckModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="safety-check-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 dark:bg-black/70 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[380px] bg-white dark:bg-slate-900 rounded-[26px] shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-slate-200/80 dark:border-slate-700/80 p-5"
          >
            <div className="flex items-start justify-between gap-3 mb-3.5">
              <div className="w-11 h-11 rounded-2xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 flex items-center justify-center shrink-0">
                <ShieldAlert
                  className="w-5 h-5 text-[#EA580C] dark:text-orange-400"
                  strokeWidth={2.2}
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть проверку безопасности"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" strokeWidth={2.1} />
              </button>
            </div>

            <p className="text-xs font-bold text-[#C2410C] dark:text-orange-400 mb-1.5">
              Проверка безопасности · SOS
            </p>

            <h2
              id="safety-check-title"
              className="text-[18px] font-extrabold text-slate-900 dark:text-slate-50 leading-snug tracking-tight mb-2"
            >
              Есть ли у вас острая простреливающая боль, онемение в руках/ногах
              или недавняя травма?
            </h2>

            <p className="text-[13px] text-slate-500 dark:text-slate-400 leading-relaxed mb-5">
              При таких симптомах самостоятельная разгрузка может быть
              небезопасна. Ответьте честно перед подбором упражнений.
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onConfirmSafe}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#EA580C] hover:bg-[#DC4E07] text-white text-[14px] font-bold transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                Нет, просто усталость/зажим
              </button>

              <button
                type="button"
                onClick={onHasRedFlags}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[14px] font-bold transition-all active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
              >
                Да, есть
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

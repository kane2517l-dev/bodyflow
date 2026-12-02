import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lightbulb, RefreshCw, X } from 'lucide-react';

export const DAILY_MOTIVATION_TIPS: readonly string[] = [
  'Расслабь плечи и опусти их вниз от ушей — шея сразу почувствует лёгкость.',
  'Подними экран чуть ближе к уровню глаз, чтобы не выдвигать подбородок вперёд.',
  'Каждые 45 минут вставай хотя бы на минуту: спина любит смену позы больше идеальной посадки.',
  'Сделай три медленных выдоха длиннее вдоха — это мягко снимает мышечное напряжение.',
  'Поставь обе стопы ровно на пол: устойчивая опора разгружает поясницу.',
  'Раз в час мягко сведи лопатки на пару секунд, чтобы раскрыть грудную клетку.',
  'Проверь челюсть за работой — расслабленные мышцы лица помогают отпустить зажим в шее.',
  'Выпей стакан воды: эластичность мышц и комфорт суставов зависят от водного баланса.',
  'Лучшая осанка — следующая: почаще мягко меняй положение тела в течение дня.',
  'Тянись макушкой вверх, словно за невидимую нить — позвоночник сам выстроится ровнее.',
  'Вечером 5 минут спокойной растяжки помогают телу быстрее перейти в режим восстановления.',
  'За ноутбуком опирайся предплечьями на стол, чтобы не перегружать верх спины и плечи.',
  'Покрути стопами и разомни пальцы ног — подвижные стопы поддерживают колени и поясницу.',
  'Короткая 5-минутная разминка сегодня полезнее, чем идеальная тренировка «с понедельника».',
];

const INITIAL_TIP_INDEX = Math.floor(
  Math.random() * DAILY_MOTIVATION_TIPS.length
);

interface DailyTipModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DailyTipModal({ isOpen, onClose }: DailyTipModalProps) {
  const [tipIndex, setTipIndex] = useState<number>(INITIAL_TIP_INDEX);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleNextTip = () => {
    setTipIndex((prev) => {
      if (DAILY_MOTIVATION_TIPS.length <= 1) return prev;
      let next = Math.floor(Math.random() * DAILY_MOTIVATION_TIPS.length);
      if (next === prev) {
        next = (prev + 1) % DAILY_MOTIVATION_TIPS.length;
      }
      return next;
    });
  };

  const currentTip = DAILY_MOTIVATION_TIPS[tipIndex];

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="daily-tip-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/40 dark:bg-black/70 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-[356px] bg-white dark:bg-slate-900 border border-orange-100/90 dark:border-slate-700/80 rounded-[26px] shadow-[0_24px_60px_rgba(15,23,42,0.18)] p-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-100/90 dark:border-orange-500/30 text-orange-500 flex items-center justify-center shrink-0"
                >
                  <Lightbulb className="w-[18px] h-[18px]" strokeWidth={2.2} />
                </span>
                <h2
                  id="daily-tip-modal-title"
                  className="text-[16px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight"
                >
                  Совет дня
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть совет дня"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <X className="w-5 h-5" strokeWidth={2.2} />
              </button>
            </div>

            {/* Tip Content */}
            <div className="rounded-2xl bg-gradient-to-br from-orange-50/70 via-amber-50/35 to-white dark:from-slate-800/90 dark:via-slate-800/80 dark:to-orange-950/20 border border-orange-100/80 dark:border-orange-500/20 p-4 min-h-[96px] flex items-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={tipIndex}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="text-[14.5px] font-medium text-slate-700 dark:text-slate-100 leading-relaxed"
                >
                  {currentTip}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleNextTip}
                aria-label="Показать другой совет"
                className="flex-1 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[13.5px] font-bold inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <RefreshCw className="w-4 h-4 text-orange-500 shrink-0" strokeWidth={2.2} />
                <span>Другой совет</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="h-11 px-5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-[13.5px] font-bold shadow-sm shadow-orange-500/20 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                Закрыть
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

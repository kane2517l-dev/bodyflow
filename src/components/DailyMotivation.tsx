import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lightbulb, RefreshCw } from 'lucide-react';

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

export function DailyMotivation() {
  const [tipIndex, setTipIndex] = useState<number>(INITIAL_TIP_INDEX);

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
    <aside
      aria-label="Совет дня"
      className="bg-gradient-to-r from-orange-50/50 to-amber-50/30 dark:from-slate-800/95 dark:to-orange-950/20 rounded-2xl border border-orange-100/80 dark:border-orange-500/25 shadow-[0_1px_6px_rgba(15,23,42,0.03)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.22)] py-2.5 px-3.5 flex items-start gap-2.5 transition-colors"
    >
      <span
        aria-hidden="true"
        className="w-7 h-7 rounded-xl bg-white/90 dark:bg-orange-500/15 border border-orange-100/80 dark:border-orange-500/20 text-orange-500 dark:text-orange-400 flex items-center justify-center shrink-0 mt-0.5"
      >
        <Lightbulb className="w-3.5 h-3.5" strokeWidth={2.2} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[10.5px] font-bold uppercase tracking-wide text-orange-600/90 dark:text-orange-400 leading-none mb-1">
          Совет дня
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={tipIndex}
            initial={{ opacity: 0, y: 2 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="text-[12.5px] font-medium text-slate-700 dark:text-slate-200 leading-snug"
          >
            {currentTip}
          </motion.p>
        </AnimatePresence>
      </div>

      <button
        type="button"
        onClick={handleNextTip}
        aria-label="Показать другой совет"
        title="Другой совет"
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/70 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.1} />
      </button>
    </aside>
  );
}

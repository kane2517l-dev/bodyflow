import { motion } from 'motion/react';
import { ArrowLeft, HeartHandshake, Stethoscope } from 'lucide-react';

interface SafetyWarningScreenProps {
  onReturnHome: () => void;
}

export function SafetyWarningScreen({
  onReturnHome,
}: SafetyWarningScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col justify-between px-4 py-6"
    >
      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-800/90 rounded-[24px] border border-slate-200/80 dark:border-slate-700/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] p-6">
          <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/30 flex items-center justify-center mb-4">
            <Stethoscope
              className="w-6 h-6 text-[#EA580C] dark:text-orange-400"
              strokeWidth={2.1}
            />
          </div>

          <p className="text-xs font-bold text-[#C2410C] dark:text-orange-400 mb-1.5">
            Бережный подход к здоровью
          </p>

          <h1 className="text-[22px] font-extrabold text-slate-900 dark:text-slate-50 tracking-tight leading-tight mb-3">
            Сейчас лучше обратиться к врачу
          </h1>

          <p className="text-[14.5px] text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
            Острая простреливающая боль, онемение конечностей или недавняя
            травма — важные сигналы организма. В такой ситуации упражнения без
            очного осмотра могут усилить раздражение нерва или повредить ткани.
          </p>

          <div className="border-t border-slate-100 dark:border-slate-700/70 pt-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <HeartHandshake
                className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5"
                strokeWidth={2.1}
              />
              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Запишитесь к терапевту, неврологу или врачу ЛФК для точной
                оценки состояния и безопасного плана восстановления.
              </p>
            </div>
            <div className="flex items-start gap-2.5">
              <HeartHandshake
                className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5"
                strokeWidth={2.1}
              />
              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                До консультации избегайте резких наклонов, скручиваний,
                интенсивного прогревания и работы через боль.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 pb-safe">
        <button
          type="button"
          onClick={onReturnHome}
          className="w-full h-[52px] rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-[15px] font-bold flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(15,23,42,0.12)] active:scale-[0.985] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        >
          <ArrowLeft className="w-[18px] h-[18px]" strokeWidth={2.3} />
          <span>Вернуться на главную</span>
        </button>
      </div>
    </motion.div>
  );
}

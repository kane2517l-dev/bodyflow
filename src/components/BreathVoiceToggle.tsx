import { Volume2, VolumeX } from 'lucide-react';

interface BreathVoiceToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}

export function BreathVoiceToggle({ enabled, onChange }: BreathVoiceToggleProps) {
  const label = enabled ? 'Выключить голосовой гид' : 'Включить голосовой гид';
  const Icon = enabled ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      aria-label={label}
      title={label}
      aria-pressed={enabled}
      className={`h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
        enabled
          ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      }`}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden="true" strokeWidth={2} />
    </button>
  );
}

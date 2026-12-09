# Project memory

## Product intent & audience

- BodyFlow: fitness app (vite-react) with an active workout screen: timed phases (work/rest/set number), exercise media (image/video), voice announcements via Cloudinary audio, background music with ducking, and workout stats persistence.
- Modes via a mode tab switcher (ModeTabs): «Всё тело» / «Зажим (SOS)» / «Растяжка» / «Фитнес» / «Дыхание» — plus Header (day streak, profile button with level badge, settings).
- Breathing tab fully wired: replaces home content with settings → practice → completion screens; workout tabs unchanged. Settings: 10/15/20/30 min («Баланс» 15 default), sound & vibration toggles, expandable 6-stage plan with per-stage technique descriptions, safety notice. Practice: breathing sphere (grow/shrink, Kapalabhati pulse, orange glow on hold with bandha hint, «ЛЕВАЯ/ПРАВАЯ НОЗДРЯ» in Nadi Shodhana), stage progress, collapsible «Техника этапа» hint under stage name, «Завершить задержку и вдохнуть» early-finish button, bottom bar «Назад к этапу / Пауза / Пропустить», wake-lock. Completion: stats + «Повторить» / «На главный экран».
- Breathing stage config now includes per-stage short summary + step-by-step technique text (6 stages: Уджайи, Капалабхати, Антар Кумбхака, Бхастрика, Нади Шодхана, Брамари/Антар Мауна), used by both settings list and practice hint.
- Audience: mobile-first users following guided workouts; mobile viewport must fit control bars without scrolling/clipping.

## Brand personality & voice

- Premium, calm fitness aesthetic inspired by Apple Fitness+ and Alo Moves: light, floating UI, restrained motion.
- Micro-labels in Russian uppercase: «РАБОТА», «ОТДЫХ», «ПОДХОД 2/3».

## Visual design & UX direction

- Timer is a floating capsule over the media block (bottom-left): rounded-full, white/90 backdrop-blur, subtle border, soft shadow; SVG progress ring (w-9 h-9, 3px stroke, track #F1F5F9) with small pulsing phase dot; two text lines (10px uppercase phase label; xl extrabold tabular-nums countdown).
- Phase colors: work `#F97316` (orange), rest `#10B981` (green). Orange is also the app accent (active tab icon, level badge, short-summary text in technique cards).
- Settings plan stage cards: interactive/expandable, light background, `border-slate-200/80`, orange short-summary, chevron affordance; technique revealed on tap.
- Practice technique hint: compact collapsible row with lucide-react `Info` icon under stage name; auto-collapses on stage change.
- Breathing practice screen has a round close button (X icon, lucide-react) to the right of the remaining-time timer.
- ModeTabs: flat `grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-slate-100/90 border-slate-200/60`; buttons stack icon (w-4 h-4) over text, `text-[11px] font-semibold`, active tab `bg-white text-slate-900 shadow-sm ring-1 ring-slate-900/5` with orange icon; inactive `text-slate-500 hover:text-slate-800`; `active:scale-95` press feedback.
- Header: `sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-100`; right-side elements unified at `h-9`; level badge under profile icon: `text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#F97316] text-white shadow-sm`; header buttons get `transition-transform active:scale-95`.
- Prefer compact spacing in media cards (`p-2`) so bottom action bars stay fully visible on mobile.
- Avoid heavy rectangular overlay cards and separate status dots beside progress rings.
- Code style: maximally compact code — minimal diffs, small integration blocks, no refactors of existing logic.

## Decisions, constraints & rationale

- Timer logic, Cloudinary voiceovers, music ducking, stats saving off-limits for restyling — only presentation layers changed. ModeTabs switching logic and workout content/tab set also untouched. Timer/audio logic untouched by the technique-hint additions.
- Workout sounds: ascending two-note chime on work start; soft descending chime on rest start; tick on last 3 seconds and celebratory end chord; respect sound toggle/mute; centralized in a sound utility.
- Breathing practice sound is a separate Web Audio API module: singing-bowl strike on stage start/end, Kapalabhati pulses, double tones for Bhastrika, phase/nostril-change bells, quiet 10-second pulse during holds, vibration on stage change. Includes a `closeBreathAudio` function that stops all oscillators.
- Breathing tab integration via internal screen state (settings→practice→completion) replacing home content.
- Session abort path: pressing the practice-screen X button or switching to another tab mid-practice fully resets the session — stops all timers, calls `closeBreathAudio` (oscillators off), releases Wake Lock, returns to duration-selection screen. Practice logic, sounds, and stats otherwise unchanged.
- Single source for technique texts lives in the stage config so settings list and practice hint stay in sync.

## Open questions & assumptions

- Exact component file names for the workout screen not yet recorded; assumes single active-workout screen component plus separate visual/fallback illustration component.
- Third phase color (for «ПОДХОД» labels) not yet specified by user.
- Level badge shows «Ур. N»; whether the number is dynamic (derived from stats) unconfirmed.
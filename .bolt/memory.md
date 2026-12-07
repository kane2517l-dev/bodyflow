# Project memory

## Product intent & audience

- BodyFlow: fitness app (vite-react) with an active workout screen: timed phases (work/rest/set number), exercise media (image/video), voice announcements via Cloudinary audio, background music with ducking, and workout stats persistence.
- Modes via a mode tab switcher: «Всё тело» / «Зажим (SOS)» / «Растяжка» / «Фитнес» / «Дыхание» (wind icon, placed next to the workout tabs).
- Breathing tab is fully wired: it replaces home content with settings → practice → completion screens; workout tabs unchanged. Settings: 10/15/20/30 min («Баланс» 15 default), sound & vibration toggles, expandable 6-stage plan, safety notice. Practice: breathing sphere (grow on inhale, shrink on exhale, pulse in Kapalabhati, orange glow on breath hold with bandha hint, «ЛЕВАЯ/ПРАВАЯ НОЗДРЯ» in Nadi Shodhana), stage progress, circle number, remaining time, «Завершить задержку и вдохнуть» early-finish button, bottom bar «Назад к этапу / Пауза / Пропустить», wake-lock. Completion: time, max/total hold, circles, «Повторить» / «На главный экран».
- Audience: mobile-first users following guided workouts; mobile viewport must fit control bars without scrolling/clipping.

## Brand personality & voice

- Premium, calm fitness aesthetic inspired by Apple Fitness+ and Alo Moves: light, floating UI, restrained motion (subtle pulse on status dot, breathing sphere).
- Micro-labels in Russian uppercase: «РАБОТА», «ОТДЫХ», «ПОДХОД 2/3».

## Visual design & UX direction

- Timer is a floating capsule over the media block (bottom-left): rounded-full, white/90 with backdrop-blur, subtle border, soft shadow; SVG progress ring (w-9 h-9, 3px stroke, track #F1F5F9, round linecap) with small pulsing phase dot centered inside; two text lines (10px uppercase phase label; xl extrabold tabular-nums countdown).
- Phase colors: work `#F97316` (orange), rest `#10B981` (green).
- Prefer compact spacing in media cards (`p-2`) so bottom action bars stay fully visible on mobile.
- Avoid heavy rectangular overlay cards and separate status dots beside progress rings.
- Code style: maximally compact code — minimal diffs, small integration blocks, no refactors of existing logic.

## Decisions, constraints & rationale

- Timer logic, Cloudinary voiceovers, music ducking, stats saving off-limits for restyling — only presentation layers changed.
- Workout sounds: ascending two-note chime on work start; soft descending chime on rest start; kept tick on last 3 seconds and celebratory end chord; all respect sound toggle/mute; centralized in a sound utility.
- Breathing practice sound is a separate Web Audio API module: singing-bowl strike on stage start/end, rhythmic Kapalabhati pulses, double tones for Bhastrika, phase/nostril-change bells, quiet 10-second pulse during holds, vibration on stage change.
- Breathing tab integration done via internal screen state (settings→practice→completion) replacing home content; type-check and build pass.

## Open questions & assumptions

- Exact component file names for the workout screen not yet recorded; assumes single active-workout screen component plus separate visual/fallback illustration component.
- Third phase color (for «ПОДХОД» labels) not yet specified by user.
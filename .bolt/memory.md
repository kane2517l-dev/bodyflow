# Project memory

## Product intent & audience

- BodyFlow: fitness app (vite-react) with an active workout screen: timed phases (work/rest/set number), exercise media (image/video), voice announcements via Cloudinary audio, background music with ducking, and workout stats persistence.
- Multiple modes via a mode tab switcher: «Всё тело» / «Зажим (SOS)» / «Растяжка» / «Фитнес», plus a new breathing tab.
- New feature: «Дыхательный коксон/коктейль» breathing practice — three screens (settings → active practice → completion): duration options 10/15/20/30 min with «Баланс» default, sound & vibration toggles, expandable 6-stage plan, safety notice, live sphere-timer with stage progress and countdown, early-finish button for breath holds, bottom bar «Назад к этапу / Пауза / Пропустить», wake-lock during practice, completion summary (time, max/total hold, circles) with «Повторить» / «На главный экран».
- Audience: mobile-first users following guided workouts; the mobile viewport must fit the full control bar without scrolling/clipping.

## Brand personality & voice

- Premium, calm fitness aesthetic inspired by Apple Fitness+ and Alo Moves: light, floating UI, restrained motion (subtle pulse on status dot, breathing sphere in breathing practice).
- Micro-labels in Russian uppercase: «РАБОТА», «ОТДЫХ», «ПОДХОД 2/3».

## Visual design & UX direction

- Timer is a floating capsule over the media block (bottom-left): rounded-full, white/90 with backdrop-blur, subtle border and soft shadow; SVG progress ring (w-9 h-9, 3px stroke, track #F1F5F9, round linecap) with small pulsing phase dot centered inside, plus two text lines (10px uppercase phase label; xl extrabold tabular-nums countdown).
- Phase colors: work `#F97316` (orange), rest `#10B981` (green).
- Prefer compact spacing in media cards (`p-2`) so bottom action bars stay fully visible on mobile.
- Avoid heavy rectangular overlay cards and separate status dots beside progress rings.
- Code style: user prefers maximally compact code — minimal diffs, small integration blocks, no refactors of existing logic.

## Decisions, constraints & rationale

- Timer logic, Cloudinary voiceovers, music ducking, and stats saving are off-limits for visual restyling — only presentation layers changed.
- Sound system: distinct phase-transition chimes — ascending two-note chime when work starts (end of rest, next exercise, «Назад», «Пропустить»), soft descending chime when rest begins. Kept unchanged: tick on last 3 seconds, celebratory chord at workout end. All cues respect sound toggle/mute; centralized in a sound utility with a phase-change function.
- Breathing screens (settings/practice/completion), practice config, and sound module already exist, are wired, and pass type-check; pending work is only: (1) add breathing tab with wind icon to mode switcher, (2) integrate a «дыхание» internal screen state into the app routing flow, (3) verify type-check/build and that existing tabs behave unchanged.

## Open questions & assumptions

- Exact component file names for the workout screen not yet recorded; memory assumes a single active-workout screen component with a separate visual/fallback illustration component.
- Third phase color (for «ПОДХОД» labels) not yet specified by user.
- Assumed the breathing practice integrates as an internal screen state rather than a route — to be confirmed when wired.
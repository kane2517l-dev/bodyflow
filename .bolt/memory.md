# Project memory

## Product intent & audience

- Fitness workout app (vite-react) with an active workout screen: timed phases (work/rest/set number), exercise media (image/video), voice announcements via Cloudinary audio, background music with ducking, and workout stats persistence.
- Audience: mobile-first users following guided workouts; the mobile viewport must fit the full control bar without scrolling/clipping.

## Brand personality & voice

- Premium, calm fitness aesthetic inspired by Apple Fitness+ and Alo Moves: light, floating UI, restrained motion (subtle pulse on status dot).
- Micro-labels in Russian uppercase: «РАБОТА», «ОТДЫХ», «ПОДХОД 2/3».

## Visual design & UX direction

- Timer is a floating capsule over the media block (bottom-left): rounded-full, white/90 with backdrop-blur, subtle border and soft shadow; contains an SVG progress ring (w-9 h-9, 3px stroke, track #F1F5F9, round linecap) with a small pulsing phase-status dot centered inside it, plus two text lines (10px uppercase phase label; xl extrabold tabular-nums countdown).
- Phase colors: work `#F97316` (orange), rest `#10B981` (green).
- Prefer compact spacing in media cards (`p-2`) so bottom action bar («Назад», «Пауза», «Пропустить») stays fully visible on mobile.
- Avoid heavy rectangular overlay cards and separate status dots beside progress rings.

## Decisions, constraints & rationale

- Timer logic, Cloudinary voiceovers, music ducking, and stats saving are off-limits for visual restyling — only presentation layers changed.
- Both the video/image card and the fallback silhouette illustration card had padding tightened; type-check/build verified after changes.
- Sound system: distinct phase-transition chimes — ascending two-note chime when work starts (end of rest, next exercise, «Назад», «Пропустить»), soft descending chime when rest begins (end of work interval, end of set in fitness mode). Pre-existing sounds kept unchanged: short tick on last 3 seconds, celebratory chord at workout end. All cues respect the sound toggle / mute mode; voice prompts, music, and timer logic untouched.
- Sound call sites are centralized in a sound utility with a phase-change function; type-check and build verified after wiring transitions.

## Open questions & assumptions

- Exact component file names for the workout screen not yet recorded; memory assumes a single active-workout screen component with a separate visual/fallback illustration component.
- Third phase color (for «ПОДХОД» labels) not yet specified by user.
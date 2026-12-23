/** Activity is scoped to breath narration and the practice cue engine, not preview sounds. */
export interface BreathAudioActivity { voice: boolean; cue: boolean }
let activity: BreathAudioActivity = { voice: false, cue: false };
const listeners = new Set<(value: BreathAudioActivity) => void>();
export function setBreathAudioActivity(kind: keyof BreathAudioActivity, active: boolean): void {
  if (activity[kind] === active) return;
  activity = { ...activity, [kind]: active };
  for (const listener of listeners) listener(activity);
}
export function subscribeBreathAudioActivity(listener: (value: BreathAudioActivity) => void): () => void {
  listeners.add(listener);
  listener(activity);
  return () => { listeners.delete(listener); };
}

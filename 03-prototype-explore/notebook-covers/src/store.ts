import { useSyncExternalStore } from 'react';

export interface Shown { cover: number; take: number; all: boolean }
let now: Shown = { cover: 1, take: 0, all: false };
const subs = new Set<() => void>();
export const shown = {
  get: () => now,
  set: (next: Partial<Shown>) => { now = { ...now, ...next }; subs.forEach((f) => f()); },
  on: (f: () => void) => { subs.add(f); return () => void subs.delete(f); },
};
export const useShown = (): Shown => useSyncExternalStore(shown.on, shown.get);

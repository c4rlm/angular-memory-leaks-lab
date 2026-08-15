import { signal } from '@angular/core';

export interface ActivityLogEntry {
  readonly id: number;
  readonly timestamp: string;
  readonly message: string;
}

const MAX_ENTRIES = 40;

let nextEntryId = 0;
const entries = signal<readonly ActivityLogEntry[]>([]);

export const activityLog = entries.asReadonly();

export function logActivity(message: string): void {
  const entry: ActivityLogEntry = {
    id: nextEntryId++,
    timestamp: new Date().toLocaleTimeString(),
    message,
  };
  entries.update((current) => [...current.slice(-(MAX_ENTRIES - 1)), entry]);
}

let nextInstanceNumber = 0;

export function nextInstanceId(): number {
  nextInstanceNumber += 1;
  return nextInstanceNumber;
}

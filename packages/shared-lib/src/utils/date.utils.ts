export function timestampToDate(timestamp: number): Date {
  return new Date(timestamp);
}

export function dateToTimestamp(date: Date): number {
  return date.getTime();
}

export function getMinutesAgo(minutes: number): number {
  return Date.now() - minutes * 60 * 1000;
}

export function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

export function isValidTimestamp(timestamp: number): boolean {
  return timestamp > 0 && timestamp <= Date.now() + 86400000; // Allow up to 1 day in future
}

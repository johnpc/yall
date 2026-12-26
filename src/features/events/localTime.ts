export const deviceZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** 2027-01-16T19:00, in the device's zone: what a datetime-local input holds. */
export function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

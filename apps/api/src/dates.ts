/** Today's date in Europe/Madrid as YYYY-MM-DD. */
export function todayMadrid(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(now);
}

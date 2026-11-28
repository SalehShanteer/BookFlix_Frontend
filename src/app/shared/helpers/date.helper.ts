export function formatMonthYear(rawDate?: string | null): string {
  if (!rawDate) return '';
  const date = new Date(rawDate);
  if (isNaN(date.getTime())) return rawDate;
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

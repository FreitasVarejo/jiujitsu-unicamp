/**
 * A data do evento chega como `aaaa-mm-dd`, sem hora. `new Date("2026-07-18")`
 * lê isso como meia-noite UTC, e em Campinas (UTC-3) o dia mostrado voltava
 * um: 18/07 aparecia como 17/07. O dia sai do próprio texto.
 */
export const formatEventDate = (date: string): string => {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) return "";
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
};

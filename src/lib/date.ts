export function todayKey(date?: Date) {
  const d = date ?? new Date();
  return d.toISOString().slice(0,10); // YYYY-MM-DD（UTC起点。JST厳密にするならタイムゾーン調整を）
}

export function daysDiff(aYYYYMMDD: string, bYYYYMMDD: string) {
  const a = new Date(aYYYYMMDD + "T00:00:00");
  const b = new Date(bYYYYMMDD + "T00:00:00");
  return Math.round((+b - +a) / 86400000);
}

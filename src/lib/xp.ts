// src/lib/xp.ts
export function bonusByStreak(s: number, cap = 90, k = 0.1): number {
  if (s <= 0) return 0;
  return Math.round(cap * (1 - Math.exp(-k * s)));
}
export function dailyXp(s: number, base = 10, cap = 90, k = 0.1): number {
  return base + bonusByStreak(s, cap, k);
}
export function decayStreak(sPrev: number, decay = 0.3): number {
  return Math.floor(decay * sPrev);
}
// 超シンプルなレベル算出（100XP/レベル）
export function calcLevel(totalXp: number) {
  const level = Math.max(1, Math.floor(totalXp / 100) + 1);
  const nextLevelXp = level * 100;
  return { level, nextLevelXp };
}

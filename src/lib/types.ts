// src/lib/types.ts

export interface Stats {
  str: number; agi: number; int: number; wis: number; cha: number; cre: number;
}

// src/lib/types.ts
export type StatCode = "STR" | "AGI" | "INT" | "WIS" | "CHA" | "CRE";

export type HabitCategoryId =
  | "study"      // 勉強/学習 → INT
  | "workout"    // 運動/筋トレ → STR
  | "balance"    // 運動/スピード → AGI
  | "meditation" // 瞑想/メンタル → WIS
  | "social"     // 発表/対人 → CHA
  | "creative";  // 制作/芸術 → CRE

export interface Habit {
  id: string;
  title: string;
  goal?: string;

  /** 新仕様：UIのカテゴリ選択 */
  categoryId: HabitCategoryId;       // 例: "study"
  categoryLabel: string;             // 例: "勉強 / 学習"

  /** 新仕様：ロジック用の紐付けステータス */
  stat: StatCode;                    // 例: "INT"

  /** 旧仕様（後方互換のため任意）: 直接ステータスを持っていた */
  category?: StatCode;

  icon?: string;

  streakCurrent: number;
  streakLongest: number;
  lastActionDate?: string; // YYYY-MM-DD (JST)
  history?: Record<string, { done: boolean; count?: number; minutes?: number }>;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email?: string;
  xp: number;
  level: number;
  nextLevelXp: number;
  streakCurrent: number;
  streakLongest: number;
  stats: Stats;
  profession?: string;
  gold: number;
  mana: number;
  crystals?: number; // ← 追加
  inventory?: Record<string, number>; // ガチャで引いたアイテムの所持数
}

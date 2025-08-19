// ステータス説明（ホームの情報ダイアログで表示）
export const STAT_INFO: Record<"STR"|"AGI"|"INT"|"WIS"|"CHA"|"CRE", { jp: string; desc: string; color: string }> = {
  STR: { jp: "筋力", desc: "運動・筋トレで上昇。体力やパワー系の行動を象徴。", color: "bg-red-100 text-red-600", },
  AGI: { jp: "敏捷", desc: "短時間の集中運動や機敏さ。反応速度やフットワーク。", color: "bg-emerald-100 text-emerald-600", },
  INT: { jp: "知力", desc: "勉強・研究・読書で上昇。理解力・学習の指標。", color: "bg-sky-100 text-sky-600", },
  WIS: { jp: "精神力", desc: "瞑想・メンタルケアで上昇。落ち着き・自己制御。", color: "bg-violet-100 text-violet-600", },
  CHA: { jp: "魅力", desc: "発表・対人スキルで上昇。コミュ力・プレゼンス。", color: "bg-amber-100 text-amber-600", },
  CRE: { jp: "創造力", desc: "制作・芸術活動で上昇。発想力・表現力。", color: "bg-pink-100 text-pink-600",},
};

// ユーザーが選ぶ「カテゴリ」→ 内部ステータスのマップ
export type HabitCategoryId =
  | "study"  // 勉強・学習 → INT
  | "workout" // 運動・筋トレ → STR
  | "balance" // バランス・機敏 → AGI
  | "meditation" // 瞑想・メンタル → WIS
  | "social" // 発表・人との会話 → CHA
  | "creative"; // 制作・芸術 → CRE

export const CATEGORIES: { id: HabitCategoryId; label: string; stat: keyof typeof STAT_INFO }[] = [
  { id: "study",      label: "勉強 / 学習",   stat: "INT" },
  { id: "workout",    label: "運動 / 筋トレ", stat: "STR" },
  { id: "balance",    label: "運動 / スピード", stat: "AGI" },
  { id: "meditation", label: "瞑想 / メンタル", stat: "WIS" },
  { id: "social",     label: "発表 / 対人",   stat: "CHA" },
  { id: "creative",   label: "制作 / 芸術",   stat: "CRE" },
];

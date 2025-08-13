import type { Habit } from "./types";
import { todayKey, daysDiff } from "./date";

/** 今日「完了済み」か（historyベース） */
export function isDoneToday(h: Habit, date = todayKey()) {
  return !!h.history?.[date]?.done;
}

/** 今日その習慣を“やる必要があるか”（締切日か） */
export function isDueToday(h: Habit, date = todayKey()): boolean {
  const every = h.intervalDays && h.intervalDays > 0 ? h.intervalDays : 1;
  if (every <= 1) return true; // 毎日
  if (!h.lastActionDate) return true; // 未実施ならまずはやる
  const diff = daysDiff(h.lastActionDate, date);
  // 最終日（締切日）：前回から every-1 日目に相当する“本日”は必須
  return diff >= every - 1;
}

/** デイリーボーナスの“達成扱い”（最終日以外ならOK） */
export function isConsideredDoneForBonus(h: Habit, date = todayKey()) {
  const every = h.intervalDays && h.intervalDays > 0 ? h.intervalDays : 1;
  if (every <= 1) {
    // 毎日は “今日完了していること” が必要
    return isDoneToday(h, date);
  }
  // N日ごと：最終日でなければ“達成扱い”
  if (!h.lastActionDate) {
    // まだ一度もやってない → 初回は“最終日扱い”にして必須にする
    return false;
  }
  const diff = daysDiff(h.lastActionDate, date);
  if (diff >= every) return false;        // 期限切れ → 必須（未達）
  if (diff === every - 1) return isDoneToday(h, date); // 最終日は完了必須
  return true; // それ以外の日は達成扱い
}

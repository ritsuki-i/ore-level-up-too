// src/lib/firestore.ts
import { db } from "./firebase";
import {
  collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc,
} from "firebase/firestore";
import { dailyXp, decayStreak, calcLevel } from "./xp";
import type { Habit, HabitCategoryId, StatCode, UserProfile } from "./types";
import { omitUndefined } from "./utils";

/** 旧版との互換（既存の呼び出しがあるかもなので残す） */
export type LegacyComplete =
  | { already: boolean }
  | { xpGained: number; newXp: number; level: number; streak: number };

export type CompleteResult =
  | { status: "already" }
  | {
    status: "ok";
    xpGained: number;
    newXp: number;
    level: number;
    streak: number;
    // ↓ 追加（任意だが便利）
    leveledUp?: boolean;
    crystalsDelta?: number;
    crystals?: number;
  };

export function normalizeComplete(res: LegacyComplete): CompleteResult {
  if ("already" in res) return { status: "already" };
  return { status: "ok", ...res };
}

/** 新規クエスト作成の入力 */
export type NewHabitInput = {
  title: string;
  categoryId: HabitCategoryId; // 例: "study"
  categoryLabel: string;       // 例: "勉強 / 学習"
  stat: StatCode;              // 例: "INT"
  icon?: string;
  intervalDays?: number;
};

export type UserSettings = {
  notificationsEnabled?: boolean;
  theme?: "light" | "dark" | "system";
  language?: string;
  imageTheme?: "fantasy" | "modern";
};

/* ----------------- 共通ヘルパ ----------------- */

function statToUserStatsKey(stat: StatCode): keyof UserProfile["stats"] {
  // UserProfile.stats は { str, agi, int, wis, cha, cre }
  switch (stat) {
    case "STR": return "str";
    case "AGI": return "agi";
    case "INT": return "int";
    case "WIS": return "wis";
    case "CHA": return "cha";
    case "CRE": return "cre";
  }
}

function inferCategoryIdFromStat(stat: StatCode): HabitCategoryId {
  switch (stat) {
    case "INT": return "study";
    case "STR": return "workout";
    case "AGI": return "balance";
    case "WIS": return "meditation";
    case "CHA": return "social";
    case "CRE": return "creative";
  }
}
function labelFromStat(stat: StatCode): string {
  switch (stat) {
    case "INT": return "勉強 / 学習";
    case "STR": return "運動 / 筋トレ";
    case "AGI": return "機敏 / バランス";
    case "WIS": return "瞑想 / メンタル";
    case "CHA": return "発表 / 対人";
    case "CRE": return "制作 / 芸術";
  }
}

/* ----------------- ユーザー ----------------- */

export async function ensureUser(uid: string) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const init: UserProfile = {
      uid,
      xp: 0,
      level: 1,
      nextLevelXp: 100,
      streakCurrent: 0,
      streakLongest: 0,
      stats: { str: 0, agi: 0, int: 0, wis: 0, cha: 0, cre: 0 },
      gold: 0,
      mana: 0,
      crystals: 0,
    };
    await setDoc(ref, init);
    return init;
  }
  return snap.data() as UserProfile;
}

export async function fetchUser(uid: string) {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserProfile) : await ensureUser(uid);
}

/* ----------------- クエスト ----------------- */

export async function fetchHabits(uid: string): Promise<Habit[]> {
  const snap = await getDocs(collection(db, "users", uid, "habits"));
  return snap.docs.map((d) => {
    const data = d.data() as any;

    // 旧データ救済：stat が無ければ category を使う（未定義なら INT）
    const stat: StatCode = (data.stat ?? data.category ?? "INT") as StatCode;

    // 新フィールドが無いときは推測で補完
    const categoryId = (data.categoryId ?? inferCategoryIdFromStat(stat)) as HabitCategoryId;
    const categoryLabel = data.categoryLabel ?? labelFromStat(stat);

    const h: Habit = {
      id: d.id,
      title: data.title,
      categoryId,
      categoryLabel,
      stat,
      category: data.category, // 旧フィールド（任意）
      intervalDays: data.intervalDays && data.intervalDays > 0 ? Math.floor(data.intervalDays) : 1,
      streakCurrent: data.streakCurrent ?? 0,
      streakLongest: data.streakLongest ?? 0,
      lastActionDate: data.lastActionDate,
      isDoneToday: data.isDoneToday,
    };
    return h;
  });
}

export async function createHabit(uid: string, input: NewHabitInput) {
  const ref = doc(collection(db, "users", uid, "habits"));
  const now = new Date().toISOString(); 
  const raw = {
    title: input.title,
    categoryId: input.categoryId,
    categoryLabel: input.categoryLabel,
    stat: input.stat,
    // 後方互換：旧フィールドにも入れておく（任意）
    category: input.stat,
    icon: input.icon,
    intervalDays: input.intervalDays && input.intervalDays > 0 ? Math.floor(input.intervalDays) : 1,
    streakCurrent: 0,
    streakLongest: 0,
    lastActionDate: now,
    isDoneToday: false,
  };

  const payload = omitUndefined(raw);
  await setDoc(ref, payload);
  return { id: ref.id };
}

/** クエスト達成 */
export async function completeHabit(
  uid: string,
  habitId: string,
  dateStr?: string
): Promise<CompleteResult> {
  const date = dateStr ?? new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  const habitRef = doc(db, "users", uid, "habits", habitId);
  const userRef = doc(db, "users", uid);

  const habitSnap = await getDoc(habitRef);
  if (!habitSnap.exists()) throw new Error("Habit not found");
  const habit = habitSnap.data() as Habit;

  // 既に当日完了済みなら早期リターン
  if (habit.isDoneToday) {
    return { status: "already" };
  }

  // ストリーク計算
  let s = habit.streakCurrent ?? 0;
  const last = habit.lastActionDate;
  if (!last) {
    // 初回
    s = 1;
  } else {
    const prev = new Date(last + "T00:00:00");
    const today = new Date(date + "T00:00:00");
    const diffDays = Math.round((+today - +prev) / 86400000);
    if (diffDays === 0) {
      // 同日内だが history に done が無いパターンは稀。初達成として扱う
      s = Math.max(1, s);
    } else if (diffDays === 1) {
      s = s + 1;
    } else if (diffDays > 1) {
      s = decayStreak(s);
      s = Math.max(1, s); // 再開日を1以上に
    }
  }
  const every = habit.intervalDays && habit.intervalDays > 0 ? habit.intervalDays : 1;

  if (!last) {
    s = 1; // 初回
  } else {
    const diff = Math.round((+new Date(date + "T00:00:00") - +new Date(last + "T00:00:00")) / 86400000);
    if (diff === 0 && habit.isDoneToday) {
      return { status: "already" };
    }
    if (every <= 1) {
      // 毎日ルール
      if (diff === 1) s = s + 1;
      else if (diff > 1) s = decayStreak(s);
    } else {
      // N日ごと：締切超過しなければ継続とみなす
      if (diff >= 1 && diff < every) {
        s = s + 1;
      } else if (diff >= every) {
        s = decayStreak(s);
        s = Math.max(1, s);
      } else {
        // diff === 0（同日初回）
        s = Math.max(1, s);
      }
    }
  }

  // XP 計算
  const xpGain = dailyXp(s);

  // ユーザー取得（無ければ作成）
  const userSnap = await getDoc(userRef);
  const user = userSnap.exists() ? (userSnap.data() as UserProfile) : await ensureUser(uid);

  const newXp = (user.xp ?? 0) + xpGain;
  const { level: newLevel, nextLevelXp } = calcLevel(newXp);

  // ★ レベルアップ判定
  const leveledUp = (newLevel > (user.level ?? 1));
  const crystalsBefore = user.crystals ?? 0;
  const crystalsDelta = leveledUp ? 1 : 0;          // 仕様：レベルアップ時のみ +1（後で調整可）
  const crystalsAfter = crystalsBefore + crystalsDelta;

  // ステータス加算
  const statCode: StatCode = habit.stat ?? (habit.category as StatCode) ?? "INT";
  const statKey = statToUserStatsKey(statCode);
  const streakBoost = 1 + Math.min(s / 30, 1) * 0.5;
  const current = user.stats?.[statKey] ?? 0;
  const stats = { ...user.stats, [statKey]: Math.round(current + streakBoost) };

  // Firestore 更新（undefined を送らない）
  await Promise.all([
    updateDoc(habitRef, {
      streakCurrent: s,
      streakLongest: Math.max(s, habit.streakLongest ?? 0),
      lastActionDate: date,
      isDoneToday: true,
    }),
    setDoc(
      userRef,
      {
        ...user,
        xp: newXp,
        level: newLevel,
        nextLevelXp,
        streakCurrent: s,
        streakLongest: Math.max(s, user.streakLongest ?? 0),
        stats,
        gold: (user.gold ?? 0) + 1,              // 微量ゴールド
        crystals: crystalsAfter,                 // ★ ここで反映
      },
      { merge: true }
    ),
  ]);

  // 返り値に leveledUp と クリスタル情報を含める（追加しても既存呼び出しは壊れません）
  return {
    status: "ok",
    xpGained: xpGain,
    newXp,
    level: newLevel,
    streak: s,
    leveledUp,                // ★ 追加
    crystalsDelta,            // ★ 追加（今回付与した数）
    crystals: crystalsAfter,  // ★ 追加（現在所持数）
  };
}
export type UpdateHabitInput = {
  title?: string;
  categoryId?: HabitCategoryId;
  categoryLabel?: string;
  stat?: StatCode;
  icon?: string;
  intervalDays?: number;
};

export async function updateHabit(uid: string, habitId: string, input: UpdateHabitInput) {
  const habitRef = doc(db, "users", uid, "habits", habitId);

  // undefined を除去してから merge 更新
  const payload = omitUndefined({
    title: input.title,
    categoryId: input.categoryId,
    categoryLabel: input.categoryLabel,
    stat: input.stat,
    category: input.stat, // 旧フィールドも同期
    icon: input.icon,
    intervalDays: input.intervalDays && input.intervalDays > 0 ? Math.floor(input.intervalDays) : undefined,
  });

  await updateDoc(habitRef, payload);
}


export async function deleteHabit(uid: string, habitId: string) {
  await deleteDoc(doc(db, "users", uid, "habits", habitId));
}

export async function getUserSettings(uid: string): Promise<UserSettings> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  const data = snap.exists() ? (snap.data() as any) : {};
  return (data.settings as UserSettings) ?? {};
}

export async function updateUserSettings(uid: string, partial: Partial<UserSettings>) {
  const ref = doc(db, "users", uid);
  // settings の部分だけマージ
  await setDoc(ref, { settings: partial }, { merge: true });
}

/** ユーザーデータ（プロフィール + habitsサブコレクション）を全削除 */
export async function deleteUserAllData(uid: string) {
  // habits サブコレクションを全削除
  const hSnap = await getDocs(collection(db, "users", uid, "habits"));
  await Promise.all(hSnap.docs.map(d => deleteDoc(d.ref)));
  // users/{uid} を最後に削除
  await deleteDoc(doc(db, "users", uid));
}


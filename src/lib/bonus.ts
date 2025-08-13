import { doc, runTransaction } from "firebase/firestore";
import { db } from "./firebase";
import type { UserProfile, Habit } from "./types";
import { todayKey } from "./date";
import { isConsideredDoneForBonus } from "./habits";
import { collection, getDocs } from "firebase/firestore";

const BONUS_XP = 20;      // お好みで
const BONUS_CRYSTALS = 1; // お好みで

export async function canClaimDailyBonus(uid: string, date = todayKey()) {
  // その日のボーナス未受取 & 必要習慣が満たされているか
  // ここでは習慣一覧もチェックする（軽量にしたければ呼び出し側で習慣を渡して判定する設計でもOK）
  const habitsSnap = await getDocs(collection(db, "users", uid, "habits"));
  const habits = habitsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Habit[];

  const allOk = habits.every(h => isConsideredDoneForBonus(h, date));
  return allOk;
}

export async function claimDailyBonus(uid: string, date = todayKey()) {
  const userRef = doc(db, "users", uid);
  const habitsCol = collection(db, "users", uid, "habits");

  return runTransaction(db, async (tx) => {
    // ユーザー取得
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists()) throw new Error("user-not-found");
    const user = userSnap.data() as UserProfile;

    // 既に受け取り済み？
    if (user.dailyBonusLastClaimDate === date) {
      throw new Error("already-claimed");
    }

    // 習慣チェック
    const habitsSnap = await getDocs(habitsCol);
    const habits = habitsSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })) as Habit[];

    const allOk = habits.every(h => isConsideredDoneForBonus(h, date));
    if (!allOk) throw new Error("requirements-not-met");

    // ストリーク計算
    let s = user.dailyBonusStreakCurrent ?? 0;
    const last = user.dailyBonusLastClaimDate;
    if (!last) s = 1;
    else {
      const diff = Math.round((+new Date(date + "T00:00:00") - +new Date(last + "T00:00:00")) / 86400000);
      if (diff === 1) s = s + 1;
      else if (diff > 1) s = 1; // デイリーボーナスはシンプルに切れる
      else /* diff === 0 */ throw new Error("already-claimed");
    }

    // 付与
    const xp = (user.xp ?? 0) + BONUS_XP;
    const crystals = (user.crystals ?? 0) + BONUS_CRYSTALS;

    tx.update(userRef, {
      xp,
      crystals,
      dailyBonusLastClaimDate: date,
      dailyBonusStreakCurrent: s,
      dailyBonusStreakLongest: Math.max(s, user.dailyBonusStreakLongest ?? 0),
    });

    return { xpDelta: BONUS_XP, crystalsDelta: BONUS_CRYSTALS, streak: s };
  });
}

import { db } from "./firebase";
import { doc, runTransaction } from "firebase/firestore";
import type { UserProfile } from "./types";

type Prize = { id: string; name: string; rarity: "N" | "R" | "SR" | "SSR" };

// 仮のプール（後で差し替えOK）
const ITEMS: Prize[] = [
  { id: "potion", name: "回復ポーション", rarity: "N" },
  { id: "sword", name: "銀の剣", rarity: "R" },
  { id: "armor", name: "ドラゴンアーマー", rarity: "SR" },
  { id: "title_crystal_master", name: "称号：クリスタルマスター", rarity: "SSR" },
];

// いまは等確率（あとで重み付けに変更してOK）
function pickOne(): Prize {
  return ITEMS[Math.floor(Math.random() * ITEMS.length)];
}

/** 一括ガチャ：クリスタルをまとめて消費して、まとめて付与（トランザクション） */
export async function drawGachaBulk(uid: string, times: number): Promise<Prize[]> {
  if (times <= 0) return [];

  const userRef = doc(db, "users", uid);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists()) throw new Error("user-not-found");

    const user = snap.data() as UserProfile;
    const crystals = user.crystals ?? 0;

    if (crystals < times) {
      // UI側でボタン無効にしているが、二重防衛
      throw new Error("not-enough-crystals");
    }

    // 抽選（まとめて）
    const prizes: Prize[] = [];
    const inventory = user.inventory ? { ...user?.inventory } : {};

    for (let i = 0; i < times; i++) {
      const p = pickOne();
      prizes.push(p);
      inventory[p.id] = (inventory[p.id] ?? 0) + 1;
    }

    // 一度の更新で クリスタル消費 + インベントリ反映
    tx.update(userRef, {
      crystals: crystals - times,
      inventory,
    });

    return prizes; // runTransaction は戻り値を返せる
  });
}

/** 後方互換：単発用 */
export async function drawGacha(uid: string) {
  const arr = await drawGachaBulk(uid, 1);
  return arr[0];
}

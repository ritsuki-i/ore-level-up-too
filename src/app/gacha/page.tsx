"use client";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { drawGachaBulk } from "@/lib/gacha";
import { Button } from "@/components/ui/button";

type Prize = { name: string; rarity: string };

export default function GachaPage() {
  const { user } = useAuth();
  const { profile } = useProfile(); // crystals をリアルタイム購読
  const crystals = profile?.crystals ?? 0;

  const [results, setResults] = useState<Prize[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleDraw(times: number) {
    if (!user) return;
    if (crystals < times) return; // 念のため
    setLoading(true);
    try {
      // まとめ引き（1回の処理に見える）
      const prizes = await drawGachaBulk(user.uid, times);
      setResults(prizes);
      // crystals は useProfile がトランザクション後に自動更新してくれる
    } catch (err: any) {
      // ここには基本来ない想定（not-enough はボタン無効で回避）
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 max-w-md mx-auto">
      <h1 className="text-xl font-bold mb-4">ガチャ</h1>

      <div className="mb-2 text-sm opacity-80">所持クリスタル：{crystals}</div>

      <div className="flex gap-2 mb-4">
        <Button onClick={() => handleDraw(1)} disabled={loading || crystals < 1}>
          単発ガチャ（1）
        </Button>
        <Button onClick={() => handleDraw(10)} disabled={loading || crystals < 10}>
          10連ガチャ（10）
        </Button>
      </div>

      {results.length > 0 && (
        <div className="mt-4 space-y-2">
          <h2 className="font-semibold">結果</h2>
          <ul className="list-disc pl-5 text-sm">
            {results.map((p, i) => (
              <li key={i}>
                {p.name}（{p.rarity}）
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

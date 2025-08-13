// src/app/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { fetchUser, fetchHabits, completeHabit } from "@/lib/firestore";
import type { Habit, UserProfile } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import StatInfoButton from "@/components/StatInfoButton";

const STAT_TABLE: { label: string; key: keyof UserProfile["stats"] }[] = [
  { label: "STR", key: "str" },
  { label: "AGI", key: "agi" },
  { label: "INT", key: "int" },
  { label: "WIS", key: "wis" },
  { label: "CHA", key: "cha" },
  { label: "CRE", key: "cre" },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, h] = await Promise.all([fetchUser(user.uid), fetchHabits(user.uid)]);
      setProfile(p);
      setHabits(h);
    })();
  }, [user]);

  if (loading) return <div>読み込み中...</div>;
  if (!user) return <div>ログインしてください</div>;

  const xp = profile?.xp ?? 0;
  const next = profile?.nextLevelXp ?? 100;
  const level = profile?.level ?? 1;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>ステータス</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm">Lv {level}</div>
            <div className="text-sm">{xp} / {next} XP</div>
          </div>
          <Progress value={Math.min(100, (xp / next) * 100)} />
          <div className="grid grid-cols-6 gap-2 text-center text-xs">
            {STAT_TABLE.map(({ label, key }) => (
              <div key={label} className="p-2 rounded border">
                <div className="font-semibold">{label}</div>
                <div className="opacity-80">
                  {profile?.stats?.[key] ?? 0}
                </div>
              </div>
            ))}
          </div>
          <div className="w-[100%]"><div className="w-full flex justify-end items-center"><StatInfoButton /></div></div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">今日のクエスト</h2>
        <div className="grid gap-3">
          {habits.map(h => (
            <Card key={h.id}>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">{h.title}</CardTitle>
                <div className="text-xs opacity-75">{h.category}</div>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div className="text-sm">連続 {h.streakCurrent} 日（最長 {h.streakLongest}）</div>
                <Button
                  onClick={async () => {
                    const res = await completeHabit(user.uid, h.id);
                    if (res.status === "already") return; // ← ここで何もしない
                    setProfile(prev =>
                      prev ? { ...prev, xp: res.newXp, level: res.level } : prev
                    );
                    const updated = await fetchHabits(user.uid);
                    setHabits(updated);
                  }}
                  disabled={h.history?.[new Date().toISOString().slice(0, 10)]?.done}
                >
                  {h.history?.[new Date().toISOString().slice(0, 10)]?.done
                    ? "達成済み"
                    : "今日の達成"}
                </Button>
              </CardContent>
            </Card>
          ))}
          {habits.length === 0 && <div className="text-sm opacity-70">まだクエストがありません</div>}
        </div>
      </section>
    </div>
  );
}

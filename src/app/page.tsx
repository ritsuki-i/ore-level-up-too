// src/app/page.tsx
"use client";
import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/hooks/useAuth";
import { fetchUser, fetchHabits, completeHabit } from "@/lib/firestore";
import type { Habit, UserProfile } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import StatInfoButton from "@/components/StatInfoButton";
import { canClaimDailyBonus, claimDailyBonus } from "@/lib/bonus";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import clsx from "clsx";

const STAT_TABLE: { label: string; key: keyof UserProfile["stats"] }[] = [
  { label: "STR", key: "str" },
  { label: "AGI", key: "agi" },
  { label: "INT", key: "int" },
  { label: "WIS", key: "wis" },
  { label: "CHA", key: "cha" },
  { label: "CRE", key: "cre" },
];

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();           // ← リネーム
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [claimable, setClaimable] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [newLevel, setNewLevel] = useState<number | null>(null);
  const [xpGlow, setXpGlow] = useState(false);

  // 今日キーを一箇所で
  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, h] = await Promise.all([fetchUser(user.uid), fetchHabits(user.uid)]);
      setProfile(p);
      setHabits(h);
    })();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const ok = await canClaimDailyBonus(user.uid);
      setClaimable(ok && (profile?.dailyBonusLastClaimDate !== todayKey));
    })();
  }, [user, profile?.dailyBonusLastClaimDate, todayKey]);

  if (authLoading) return <div>読み込み中...</div>;
  if (!user) return <div>ログインしてください</div>;

  const xp = profile?.xp ?? 0;
  const next = profile?.nextLevelXp ?? 100;
  const level = profile?.level ?? 1;

  async function handleClaim() {
    if (!user || !claimable) return;
    setClaimLoading(true);
    try {
      const oldLevel = profile?.level ?? 1;

      await claimDailyBonus(user.uid);

      // 最新プロフィール取得
      const p = await fetchUser(user.uid);
      setProfile(p);

      // レベルアップ判定
      if (p.level > oldLevel) {
        setShowLevelUp(true);
      }

      // 再度クレーム可能か判定
      const ok = await canClaimDailyBonus(user.uid);
      setClaimable(ok && (p.dailyBonusLastClaimDate !== todayKey));

    } finally {
      setClaimLoading(false);
    }
  }

  async function handleComplete(habitId: string) {
    if (!user) return;
    const res = await completeHabit(user.uid, habitId);
    if (res.status === "ok") {
      // レベルアップ検知
      if (res.level > (profile?.level ?? 1)) {
        setNewLevel(res.level);
        setShowLevelUp(true);
        setXpGlow(true);
        setTimeout(() => setShowLevelUp(false), 3000); // 3秒後ポップアップ非表示
        setTimeout(() => setXpGlow(false), 4000); // 光は少し長め
      }

      setProfile(prev =>
        prev ? { ...prev, xp: res.newXp, level: res.level } : prev
      );

      const updated = await fetchHabits(user.uid);
      setHabits(updated);
    }
  }

  return (
    <div className="space-y-6">
      {showLevelUp && (
        <Dialog open={showLevelUp}>
          <DialogContent className="text-center animate-fadeIn">
            <DialogHeader>
              <DialogTitle className="text-2xl">🎉 レベルアップ！</DialogTitle>
            </DialogHeader>
            <p className="text-lg mt-2">Lv {newLevel} に到達しました！</p>
          </DialogContent>
        </Dialog>
      )}
      <Card>
        <CardHeader>
          <CardTitle>ステータス</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm">Lv {level}</div>
            <div className="text-sm">{xp} / {next} XP</div>
          </div>
          <Progress
            value={Math.min(100, (xp / next) * 100)}
            className={clsx(xpGlow && "shadow-[0_0_10px_#facc15] animate-pulse")}
          />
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
          <div className="w-full flex justify-end items-center">
            <StatInfoButton />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">今日のクエスト</h2>
        <div className="grid gap-3">
          {habits.map(h => {
            const doneToday = !!h.history?.[todayKey]?.done;
            return (
              <Card key={h.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-base">{h.title}</CardTitle>
                  <div className="text-xs opacity-75">{h.categoryLabel ?? h.category ?? "-"}・{(h.intervalDays ?? 1) > 1 ? `${h.intervalDays}日ごと` : `毎日`}</div>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <div className="text-sm">連続 {h.streakCurrent} 日（最長 {h.streakLongest}）</div>
                  <Button
                    onClick={async () => {
                      if (!user) return;

                      const oldLevel = profile?.level ?? 1;
                      const res = await completeHabit(user.uid, h.id);
                      if (res.status === "already") return;

                      // 最新プロフィールを取得して反映
                      const updatedProfile = await fetchUser(user.uid);
                      setProfile(updatedProfile);

                      // 習慣リストも更新
                      const updatedHabits = await fetchHabits(user.uid);
                      setHabits(updatedHabits);

                      // レベルアップしていたらポップアップ表示
                      if (updatedProfile.level > oldLevel) {
                        setShowLevelUp(true); // 事前に useState で定義しておく
                      }
                    }}
                    disabled={doneToday}
                  >
                    {doneToday ? "達成済み" : "今日の達成"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
          {habits.length === 0 && <div className="text-sm opacity-70">まだクエストがありません</div>}
        </div>
      </section>

      <div className="mt-4">
        <Button
          onClick={handleClaim}
          className="fixed z-50 shadow-xl"
          style={{
            right: "calc(50% - var(--app-width) / 2 + 32px)",
            bottom: "calc(var(--bottom-nav-height) - 16px)",
          }}
          disabled={!claimable || claimLoading}
          aria-label="デイリーボーナスを受け取る"
          title="デイリーボーナスを受け取る"
        >
          デイリーボーナス受取
        </Button>
        {!claimable && (
          <div className="text-xs opacity-70 mt-1">
            ※ デイリーボーナスは「本日やるべき習慣」を全て達成すると受け取れます
          </div>
        )}
      </div>
    </div>
  );
}

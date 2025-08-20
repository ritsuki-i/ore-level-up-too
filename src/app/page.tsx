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
import { isConsideredDoneForBonus } from "@/lib/habits";
import clsx from "clsx";

const STAT_TABLE: { label: string; key: keyof UserProfile["stats"] }[] = [
  { label: "STR", key: "str" },
  { label: "AGI", key: "agi" },
  { label: "INT", key: "int" },
  { label: "WIS", key: "wis" },
  { label: "CHA", key: "cha" },
  { label: "CRE", key: "cre" },
];

const STAT_STYLES: Record<
  "STR" | "AGI" | "INT" | "WIS" | "CHA" | "CRE",
  { badge: string; softBg: string; border: string; progress: string; accentText: string; image: string }
> = {
  STR: { badge: "bg-red-600/80 text-white", softBg: "bg-red-500/15", border: "border-red-500/30", progress: "bg-red-500", accentText: "text-red-300", image: "str_task.png" },
  AGI: { badge: "bg-emerald-600/80 text-white", softBg: "bg-emerald-500/15", border: "border-emerald-500/30", progress: "bg-emerald-500", accentText: "text-emerald-300", image: "agi_task.png" },
  INT: { badge: "bg-sky-600/80 text-white", softBg: "bg-sky-500/15", border: "border-sky-500/30", progress: "bg-sky-500", accentText: "text-sky-300", image: "int_task.png" },
  WIS: { badge: "bg-violet-600/80 text-white", softBg: "bg-violet-500/15", border: "border-violet-500/30", progress: "bg-violet-500", accentText: "text-violet-300", image: "wis_task.png" },
  CHA: { badge: "bg-amber-600/90 text-black", softBg: "bg-amber-400/15", border: "border-amber-400/30", progress: "bg-amber-400", accentText: "text-amber-300", image: "cha_task.png" },
  CRE: { badge: "bg-pink-600/80 text-white", softBg: "bg-pink-500/15", border: "border-pink-500/30", progress: "bg-pink-500", accentText: "text-pink-300", image: "cre_task.png" },
};

// Habit からステータスコード（"STR" 等）を推定
function habitStatCode(h: Habit): "STR" | "AGI" | "INT" | "WIS" | "CHA" | "CRE" {
  // 新仕様: h.stat が "INT" 等。なければ旧仕様 h.category を利用
  const raw = (h.stat ?? h.category ?? "INT").toString().toUpperCase();
  const cand = ["STR", "AGI", "INT", "WIS", "CHA", "CRE"] as const;
  return (cand.includes(raw as any) ? raw : "INT") as any;
}

export default function HomePage() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [claimable, setClaimable] = useState(false);
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [newLevel, setNewLevel] = useState<number | null>(null);
  const [xpGlow, setXpGlow] = useState(false);
  const [imageTheme, setImageTheme] = useState<"fantasy" | "modern">("fantasy");

  // 今日キーを一箇所で
  const todayKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const toDate = (ymd: string) => new Date(`${ymd}T00:00:00`);
  const diffDays = (a: Date, b: Date) => Math.floor((+a - +b) / 86400000);


  /** 本日基準の“残り日数”を返す
   *  - 0: 本日中（最終日）
   *  - 1以上: 期限までの日数
   *  - 達成済みは +Infinity（＝末尾に回すため）
   *  - 一度も達成していない: 0（今すぐやるべき）
   */
  function remainingDaysFromToday(h: Habit, todayKey: string): number {
    const n = h.intervalDays ?? 1;
    const doneToday = !!h.isDoneToday;
    if (doneToday) return Number.POSITIVE_INFINITY;

    const today = toDate(todayKey);
    const last = h.lastActionDate;
    if (!last) return 0;

    const lastD = toDate(last);
    const since = diffDays(today, lastD);
    const rem = n - since;
    return rem <= 0 ? 0 : rem;
  }

  const sortedHabits = useMemo(() => {
    return [...habits].sort((a, b) => {
      const ra = remainingDaysFromToday(a, todayKey);
      const rb = remainingDaysFromToday(b, todayKey);
      return ra - rb; // 昇順：残り少ない→多い→達成済み(∞)
    });
  }, [habits, todayKey]);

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
    const allOk = habits.every(h => isConsideredDoneForBonus(h, todayKey));
    const alreadyClaimed = profile?.dailyBonusLastClaimDate === todayKey;
    setClaimable(allOk && !alreadyClaimed);
    setClaimed(alreadyClaimed);
  }, [user, habits, profile?.dailyBonusLastClaimDate, todayKey]);

  useEffect(() => {
    // SSRと整合させるためクライアントマウント後に取得
    if (typeof window !== "undefined") {
      const t = (localStorage.getItem("settings:imageTheme") as any) ?? "fantasy";
      setImageTheme(t === "modern" ? "modern" : "fantasy");
    }
  }, []);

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

      const p = await fetchUser(user.uid);
      setProfile(p);

      if (p.level > oldLevel) {
        playLevelUpAnimation(p.level);
      }

      const ok = await canClaimDailyBonus(user.uid);
      setClaimable(ok && (p.dailyBonusLastClaimDate !== todayKey));
      setClaimed(true);
    } finally {
      setClaimLoading(false);
    }
  }


  function playLevelUpAnimation(level: number) {
    setNewLevel(level);
    setShowLevelUp(true);
    setXpGlow(true);
    // 自動クローズ
    window.setTimeout(() => setShowLevelUp(false), 3000);
    window.setTimeout(() => setXpGlow(false), 4000);
  }

  async function handleComplete(habitId: string) {
    if (!user) return;

    const oldLevel = profile?.level ?? 1;

    const res = await completeHabit(user.uid, habitId);
    if (res.status === "already") return;

    // 最新プロフで UI を確実に更新
    const updatedProfile = await fetchUser(user.uid);
    setProfile(updatedProfile);

    // 習慣一覧も再取得
    const updatedHabits = await fetchHabits(user.uid);
    setHabits(updatedHabits);
    const allOkNow = updatedHabits.every(h => isConsideredDoneForBonus(h, todayKey));
    console.log(todayKey)
    console.log((await fetchUser(user.uid)).dailyBonusLastClaimDate)
    const alreadyClaimed = (await fetchUser(user.uid)).dailyBonusLastClaimDate === todayKey;
    setClaimable(allOkNow && !alreadyClaimed);


    if (updatedProfile.level > oldLevel) {
      playLevelUpAnimation(updatedProfile.level);
    }
  }

  return (
    <div className="space-y-6">
      {showLevelUp && (
        <Dialog open={showLevelUp} onOpenChange={setShowLevelUp}>
          <DialogContent className="text-center">
            <DialogHeader>
              <DialogTitle className="text-2xl">🎉 レベルアップ！</DialogTitle>
            </DialogHeader>
            <p className="text-lg mt-2">Lv {newLevel ?? (profile?.level ?? 1)} に到達しました！</p>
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
            {STAT_TABLE.map(({ label, key }) => {
              const style = STAT_STYLES[label as keyof typeof STAT_STYLES];
              const val = Number(profile?.stats?.[key] ?? 0);
              const percent = Math.max(0, Math.min(100, (val / 100) * 100));
              return (
                <div
                  key={label}
                  className={clsx("pt-2 rounded border", style.border, style.softBg)}
                >
                  <div className={clsx("inline-block px-2 py-0.5 rounded font-semibold", style.badge)}>
                    {label}
                  </div>
                  <div className={clsx("mt-1 text-sm", style.accentText)}>{val}</div>
                  <div className="mt-1 w-full h-2 bg-neutral-800 rounded overflow-hidden">
                    <div className={clsx("h-2", style.progress)} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="w-full flex justify-end items-center">
            <StatInfoButton />
          </div>
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">今日のクエスト</h2>
        <div className="grid gap-3">
          {sortedHabits.map(h => {
            const doneToday = !!h.isDoneToday;
            const statCode = habitStatCode(h);
            const style = STAT_STYLES[statCode];

            return (
              <Card key={h.id} className="relative overflow-hidden">
                {/* 背景画像 */}
                <div
                  aria-hidden
                  className="absolute inset-0 bg-center bg-cover"
                  style={{ backgroundImage: `url(/images/${imageTheme}/${style.image})` }}
                />
                {/* 白い薄膜フィルター（文字の可読性を確保） */}
                <div className="absolute inset-0 bg-black/40" />
                {/* 本体（相対位置で上に載せる） */}
                <div className="relative">
                  <CardHeader className={clsx("flex-row items-center justify-between border-l-4", style.border)}>
                    <div className="min-w-0 bg-black/60 rounded-lg p-1">
                      <CardTitle className="text-base truncate">{h.title}</CardTitle>
                      <div className="text-xs opacity-80">
                        <span className={clsx("mr-2 inline-block px-2 py-0.5 rounded", style.badge)}>{statCode}</span>
                        <span>{h.categoryLabel ?? h.category ?? "-"}</span>
                        <span className="ml-1">・{(h.intervalDays ?? 1) > 1 ? `${h.intervalDays}日ごと` : `毎日`}</span>
                      </div>
                    </div>
                    {doneToday && (
                      <div className={clsx("text-xs flex items-center gap-1 font-medium", style.accentText)}>
                        ✓ 達成済み
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className="flex items-center justify-between">
                    <div className="text-sm bg-black/60 rounded-lg p-1">
                      連続 {h.streakCurrent} 日（最長 {h.streakLongest}）
                      {!doneToday && (() => {
                        const rem = remainingDaysFromToday(h, todayKey);
                        if (rem === 0) return <span className="ml-2 text-red-500 font-semibold">本日中</span>;
                        if (Number.isFinite(rem) && rem > 0) return <span className="ml-2 text-green-500 font-semibold">残り {rem} 日</span>;
                        return null;
                      })()}
                    </div>
                    <Button onClick={() => handleComplete(h.id)} disabled={doneToday}>
                      {doneToday ? "達成済み" : "今日の達成"}
                    </Button>
                  </CardContent>
                </div>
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
          disabled={!claimable || claimLoading || claimed}
          aria-label="デイリーボーナスを受け取る"
          title="デイリーボーナスを受け取る"
        >
          {claimLoading
            ? "受け取り中..."
            : claimed
              ? "受け取り済"
              : "デイリーボーナス受取"}
        </Button>
        {!claimed && (
          <div className="text-xs opacity-70 mt-1">
            ※ デイリーボーナスは「本日やるべき習慣」を全て達成すると受け取れます
          </div>
        )}
      </div>
    </div>
  );
}

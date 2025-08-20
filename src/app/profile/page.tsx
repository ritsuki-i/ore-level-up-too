// src/app/profile/page.tsx
"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { fetchUser } from "@/lib/firestore";
import type { UserProfile } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatusRadarChart from "@/components/StatusRadarChart";

export default function ProfilePage() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchUser(user.uid).then(setProfile);
  }, [user]);

  if (loading) return <div>読み込み中...</div>;
  if (!user) return <div>ログインしてください</div>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">プロフィール</h1>
      <Card>
        <CardHeader><CardTitle>基本情報</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div>UID: {user.uid}</div>
          <div>Lv {profile?.level} / {profile?.xp} XP</div>
          <div>最長ストリーク: {profile?.streakLongest} 日</div>
        </CardContent>
      </Card>

      {profile && (
        <Card>
          <CardHeader><CardTitle>ステータス</CardTitle></CardHeader>
          <CardContent>
            <StatusRadarChart
              stats={{
                str: profile.stats.str ?? 0,
                agi: profile.stats.agi ?? 0,
                int: profile.stats.int ?? 0,
                wis: profile.stats.wis ?? 0,
                cha: profile.stats.cha ?? 0,
                cre: profile.stats.cre ?? 0,
              }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

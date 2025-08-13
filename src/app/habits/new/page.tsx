"use client";

import { useState } from "react";
import { CATEGORIES, STAT_INFO, type HabitCategoryId } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createHabit } from "@/lib/firestore"; // 既存の作成APIを想定
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function NewHabitPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<HabitCategoryId | "">("");
  const [intervalDays, setIntervalDays] = useState<number | ''>(1);

  const selected = CATEGORIES.find(c => c.id === categoryId);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!title || !categoryId || !selected) return;

    // 内部保存用：カテゴリと、それに対応するステータスコードの両方を保存
    await createHabit(user.uid, {
      title,
      categoryId,         // "study" | "workout" …
      categoryLabel: selected.label,
      stat: selected.stat, // "INT" | "STR" | …
      intervalDays: intervalDays === '' ? 1 : intervalDays,
    });

    router.push("/habits");
  }

  return (
    <div className="max-w-sm mx-auto space-y-6">
      <h1 className="text-xl font-semibold">クエストを追加</h1>

      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-2">
          <Label htmlFor="title">クエスト名</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例：英単語を30分学習" />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="intervalDays">頻度</Label>
          <div className="flex items-center gap-2">
            <Input
              id="intervalDays"
              type="number"
              min={1}
              value={intervalDays}
              onChange={(e) => setIntervalDays(e.target.value === '' ? '' : Math.max(1, Number(e.target.value)))}
              className="w-24"
            />
            <span className="text-sm opacity-70">日に一回（1なら毎日）</span>
          </div>
        </div>

        <div className="grid gap-2">
          <Label>カテゴリ</Label>
          <Select value={categoryId} onValueChange={(v) => setCategoryId(v as HabitCategoryId)}>
            <SelectTrigger>
              <SelectValue placeholder="カテゴリを選択（勉強・運動・瞑想…）" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map(c => (
                <SelectItem key={c.id} value={c.id}>
                  {c.label}（{c.stat}：{STAT_INFO[c.stat].jp}）
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selected && (
            <div className="text-xs opacity-80">
              選択中：{selected.label} → {selected.stat}（{STAT_INFO[selected.stat].jp}）が上昇
            </div>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={!title || !categoryId}>
          追加する
        </Button>
      </form>
    </div>
  );
}

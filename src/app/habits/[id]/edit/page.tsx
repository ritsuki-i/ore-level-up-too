"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { fetchHabits, updateHabit, fetchHabits as refetchHabits } from "@/lib/firestore";
import type { Habit } from "@/lib/types";
import { CATEGORIES, STAT_INFO, type HabitCategoryId } from "@/lib/constants";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export default function EditHabitPage() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const habitId = params?.id;
    const { user, loading } = useAuth();

    const [loadingDoc, setLoadingDoc] = useState(true);
    const [saving, setSaving] = useState(false);

    // フォーム値
    const [title, setTitle] = useState("");
    const [intervalDays, setIntervalDays] = useState<number | ''>(1);
    const [categoryId, setCategoryId] = useState<HabitCategoryId | "">("");
    const selected = useMemo(() => CATEGORIES.find(c => c.id === categoryId), [categoryId]);

    useEffect(() => {
        if (!user || !habitId) return;
        (async () => {
            setLoadingDoc(true);
            const list = await fetchHabits(user.uid);
            const h = list.find(x => x.id === habitId);
            if (!h) {
                alert("クエストが見つかりませんでした");
                router.replace("/habits");
                return;
            }
            setTitle(h.title ?? "");
            // 旧データでも編集できるようフォールバック
            setCategoryId((h.categoryId as HabitCategoryId) ?? inferCategoryIdFromStatFallback(h));
            setLoadingDoc(false);
        })();
    }, [user, habitId, router]);

    if (loading || loadingDoc) return <div className="p-4">読み込み中...</div>;
    if (!user) return <div className="p-4">ログインしてください</div>;

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user || !habitId || !selected) return;
        setSaving(true);
        try {
            await updateHabit(user.uid, habitId, {
                title: title.trim(),
                categoryId: selected.id,
                categoryLabel: selected.label,
                stat: selected.stat,
                intervalDays: intervalDays === '' ? 1 : intervalDays,
            });
            // ついでに一覧をリフレッシュしてから戻る
            await refetchHabits(user.uid);
            router.push("/habits");
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="max-w-sm mx-auto space-y-6">
            <h1 className="text-xl font-semibold">クエストを編集</h1>

            <form className="space-y-4" onSubmit={onSubmit}>
                <div className="grid gap-2">
                    <Label htmlFor="title">クエスト名</Label>
                    <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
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
                            <SelectValue placeholder="カテゴリを選択" />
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

                <div className="flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>
                        キャンセル
                    </Button>
                    <Button type="submit" className="flex-1" disabled={!title || !categoryId || saving}>
                        保存
                    </Button>
                </div>
            </form>
        </div>
    );
}

// 旧データ救済：stat からカテゴリIDを推測
function inferCategoryIdFromStatFallback(h: Habit): HabitCategoryId {
    const stat = (h.stat ?? h.category ?? "INT") as keyof typeof STAT_INFO;
    switch (stat) {
        case "INT": return "study";
        case "STR": return "workout";
        case "AGI": return "balance";
        case "WIS": return "meditation";
        case "CHA": return "social";
        case "CRE": return "creative";
    }
}

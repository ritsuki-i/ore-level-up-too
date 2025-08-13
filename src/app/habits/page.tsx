// src/app/habits/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { fetchHabits, completeHabit, deleteHabit } from "@/lib/firestore";
import type { Habit } from "@/lib/types";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { Plus, CheckCircle2, Pencil, Trash2 } from "lucide-react";

export default function HabitsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const list = await fetchHabits(user.uid);
      setHabits(list);
    })();
  }, [user]);

  if (loading) return <div>読み込み中...</div>;
  if (!user) return <div>ログインしてください</div>;

  const todayKey = new Date().toISOString().slice(0, 10);
  const isDoneToday = (h: Habit) => !!h.history?.[todayKey]?.done;

  async function refresh() {
    const list = await fetchHabits(user!.uid);
    setHabits(list);
  }

  async function handleComplete(h: Habit) {
    if (isDoneToday(h) || workingId) return;
    setWorkingId(h.id);
    try {
      const res = await completeHabit(user!.uid, h.id);
      if (res.status === "ok") await refresh();
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(h: Habit, onAfter?: () => void) {
    if (deletingId) return;
    setDeletingId(h.id);
    try {
      await deleteHabit(user!.uid, h.id);
      await refresh();
      onAfter?.(); // モーダルを閉じる
    } finally {
      setDeletingId(null);
    }
  }

  function handleEdit(h: Habit, onAfter?: () => void) {
    onAfter?.();
    router.push(`/habits/${h.id}/edit`);
  }

  return (
    <div className="relative max-w-[430px] mx-auto min-h-screen bg-background">
      <h1 className="text-xl font-semibold mb-3">クエスト一覧</h1>

      <div className="grid gap-3">
        {habits.map((h) => (
          <Dialog key={h.id}>
            <DialogTrigger asChild>
              {/* カード全体がトリガー */}
              <Card className="cursor-pointer active:scale-[0.99] transition">
                <CardHeader className="flex-row items-center justify-between">
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">{h.title}</CardTitle>
                    <div className="text-xs opacity-75">
                      {h.categoryLabel ?? h.category ?? "-"}・{(h.intervalDays ?? 1) > 1 ? `${h.intervalDays}日ごと` : `毎日`}
                    </div>
                  </div>
                  {isDoneToday(h) && (
                    <div className="text-xs text-primary flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      達成済み
                    </div>
                  )}
                </CardHeader>
                <CardContent className="text-sm">
                  連続 {h.streakCurrent} 日（最長 {h.streakLongest}）
                </CardContent>
              </Card>
            </DialogTrigger>

            <DialogContent className="sm:max-w-sm">
              {/* onOpenChange で閉じるフックを受けたいので、render props 的に書く */}
              <DialogHeader>
                <DialogTitle className="truncate">{h.title}</DialogTitle>
              </DialogHeader>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="opacity-70">カテゴリ</span>
                  <span>{h.categoryLabel ?? h.category ?? "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">頻度</span>
                  <span>{(h.intervalDays ?? 1) > 1 ? `${h.intervalDays}日ごと` : `毎日`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">ストリーク</span>
                  <span>連続 {h.streakCurrent}（最長 {h.streakLongest}）</span>
                </div>

                <Separator />

                {/* 行動ボタン群 */}
                <div className="grid grid-cols-2 gap-2">
                  <DialogTrigger asChild>
                    {/* DialogTrigger で一旦閉じたい場合は別ボタンにする。ここは閉じないので通常ボタン */}
                    <Button
                      onClick={() => handleComplete(h)}
                      disabled={isDoneToday(h) || workingId === h.id}
                      className="w-full"
                      variant={isDoneToday(h) ? "secondary" : "default"}
                    >
                      {isDoneToday(h) ? "今日は達成済み" : "今日の達成"}
                    </Button>
                  </DialogTrigger>

                  {/* 編集：押したら閉じてから遷移 */}
                  <DialogCloseButton onClick={() => handleEdit(h)} label="編集" icon={<Pencil className="w-4 h-4 mr-1" />} />
                </div>

                {/* 削除（確認付き）。確認のOKで削除→閉じる */}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full">
                      <Trash2 className="w-4 h-4 mr-1" />
                      削除
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>クエストを削除しますか？</AlertDialogTitle>
                      <AlertDialogDescription>
                        「{h.title}」を削除すると履歴も含め元に戻せません。
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>キャンセル</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-red-600 hover:bg-red-700"
                        disabled={deletingId === h.id}
                        onClick={() => handleDelete(h)}
                      >
                        削除する
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </div>

      {/* 追加ボタン（枠内に固定） */}
      <Button
        onClick={() => router.push("/habits/new")}
        className="fixed z-50 rounded-full w-10 h-10 p-0 shadow-xl"
        style={{
          left: "calc(50% - var(--app-width) / 2 + 32px)",
          bottom: "calc(var(--bottom-nav-height) + 16px)",
        }}
        aria-label="クエストを追加"
        title="クエストを追加"
      >
        <Plus className="w-6 h-6" />
      </Button>
    </div>
  );
}

/** Dialog 内で “閉じてから実行” したいときの小道具 */
function DialogCloseButton({
  onClick,
  label,
  icon,
}: {
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <DialogTrigger asChild>
      <Button
        variant="outline"
        className="w-full"
        onClick={(e) => {
          // 先にモーダルを閉じてから処理したい場合は setTimeout で遅延
          // ここでは閉じた後に onClick が走るように少し遅らせる
          setTimeout(() => onClick(), 0);
        }}
      >
        {icon}
        {label}
      </Button>
    </DialogTrigger>
  );
}

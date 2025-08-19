// src/app/habits/page.tsx
"use client";

import clsx from "clsx";
import { useEffect, useState, useMemo } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Plus, CheckCircle2, Pencil, Trash2 } from "lucide-react";

// Tailwind: 動的テンプレ文字列は不可なので完成クラスをマッピング
const STAT_UI: Record<string, { text: string; border: string }> = {
  STR: { text: "text-red-500", border: "border-red-500" },
  AGI: { text: "text-emerald-500", border: "border-emerald-500" },
  INT: { text: "text-sky-500", border: "border-sky-500" },
  WIS: { text: "text-violet-500", border: "border-violet-500" },
  CHA: { text: "text-amber-500", border: "border-amber-500" },
  CRE: { text: "text-pink-500", border: "border-pink-500" },
};

export default function HabitsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const [habits, setHabits] = useState<Habit[]>([]);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // 検索・抽出
  const [search, setSearch] = useState("");
  const [filterStat, setFilterStat] = useState("all");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const list = await fetchHabits(user.uid);
      setHabits(list);
    })();
  }, [user]);

  // ローカル日付（YYYY-MM-DD）
  const todayKey = new Date().toLocaleDateString("sv-SE");
  const isDoneToday = (h: Habit) => !!h.history?.[todayKey]?.done;

  async function refresh() {
    if (!user) return;
    const list = await fetchHabits(user.uid);
    setHabits(list);
  }

  async function handleComplete(h: Habit) {
    if (!user) return;
    if (isDoneToday(h) || workingId) return;
    setWorkingId(h.id);
    try {
      const res = await completeHabit(user.uid, h.id);
      if (res.status === "ok") await refresh();
    } finally {
      setWorkingId(null);
    }
  }

  async function handleDelete(h: Habit, onAfter?: () => void) {
    if (!user) return;
    if (deletingId) return;
    setDeletingId(h.id);
    try {
      await deleteHabit(user.uid, h.id);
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

  // === Hookは早期returnより上で宣言 ===
  // フィルタリング（検索 + stat抽出）
  const filteredHabits = useMemo(() => {
    let list = [...habits];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(h => h.title.toLowerCase().includes(q));
    }

    if (filterStat !== "all") {
      list = list.filter(h => (h as any).stat === filterStat);
    }

    return list;
  }, [habits, search, filterStat]);

  // ← ここから先で早期returnしてもOK（Hookはすでに呼ばれている）
  if (loading) return <div>読み込み中...</div>;
  if (!user) return <div>ログインしてください</div>;

  return (
    <div className="relative max-w-[430px] mx-auto min-h-screen">
      <h1 className="text-xl font-semibold mb-3">クエスト一覧</h1>

      {/* コントロールバー */}
      <div className="flex gap-2 mb-4 items-center">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="検索..."
          className="border rounded px-2 py-1 text-sm flex-1"
        />
        <Select value={filterStat} onValueChange={(val) => setFilterStat(val)}>
          <SelectTrigger className="w-[180px] text-sm">
            <SelectValue placeholder="ステータスを選択" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">すべて</SelectItem>
            {Object.keys(STAT_UI).map((stat) => (
              <SelectItem key={stat} value={stat}>
                {stat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* クエストリスト */}
      <div className="grid gap-3">
        {filteredHabits.map((h) => {
          const stat = (h as any).stat && STAT_UI[(h as any).stat] ? (h as any).stat : "STR";
          const ui = STAT_UI[stat];

          return (
            <Dialog key={h.id}>
              <DialogTrigger asChild>
                <Card
                  className={clsx(
                    "cursor-pointer relative overflow-hidden group border",
                    ui.border
                  )}
                >
                  {/* 背景イラスト */}
                  <div
                    className="absolute inset-0 bg-center bg-cover opacity-80"
                    style={{ backgroundImage: `url(/images/${String(stat).toLowerCase()}_task.png)` }}
                  />
                  {/* 白フィルター（黒基調なので黒/60にしてコントラスト担保） */}
                  <div className="absolute inset-0 bg-black/60" />

                  <div className="relative z-10">
                    <CardHeader className="flex-row items-center justify-between">
                      <div className="min-w-0">
                        <CardTitle className={clsx("text-base truncate", ui.text)}>
                          {h.title}
                        </CardTitle>
                        <div className="text-xs opacity-75">
                          {h.categoryLabel ?? h.category ?? "-"}・
                          {(h.intervalDays ?? 1) > 1 ? `${h.intervalDays}日ごと` : `毎日`}
                        </div>
                      </div>
                      {isDoneToday(h) && (
                        <div className={clsx("text-xs flex items-center gap-1 shrink-0", ui.text)}>
                          <CheckCircle2 className="w-4 h-4" />
                          達成済み
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="text-sm">
                      連続 {h.streakCurrent} 日（最長 {h.streakLongest}）
                    </CardContent>
                  </div>
                </Card>
              </DialogTrigger>

              {/* === Dialog === */}
              <DialogContent className="sm:max-w-sm">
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
                    <Button
                      onClick={() => handleComplete(h)}
                      disabled={isDoneToday(h) || workingId === h.id}
                      className="w-full"
                      variant={isDoneToday(h) ? "secondary" : "default"}
                    >
                      {isDoneToday(h) ? "今日は達成済み" : "今日の達成"}
                    </Button>

                    <DialogCloseButton
                      onClick={() => handleEdit(h)}
                      label="編集"
                      icon={<Pencil className="w-4 h-4 mr-1" />}
                    />
                  </div>

                  {/* 削除 */}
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
          );
        })}
      </div>

      {/* 追加ボタン */}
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
        onClick={() => setTimeout(() => onClick(), 0)}
      >
        {icon}
        {label}
      </Button>
    </DialogTrigger>
  );
}

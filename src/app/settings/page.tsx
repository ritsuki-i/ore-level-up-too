"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";
import {
    getUserSettings,
    updateUserSettings,
    deleteUserAllData,
    type UserSettings,
} from "@/lib/firestore";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export default function SettingsPage() {
    const { user, loading } = useAuth();

    const [notifyEnabled, setNotifyEnabled] = useState(false);
    const [themeDark, setThemeDark] = useState(false);
    const [busy, setBusy] = useState(false);
    const [imageTheme, setImageTheme] = useState<"fantasy" | "modern">("fantasy");

    // 初期値ロード（Firestore と localStorage）
    useEffect(() => {
        if (!user) {
            return;
        }
        (async () => {
            const s = await getUserSettings(user.uid);
            if (typeof s.notificationsEnabled === "boolean") {
                setNotifyEnabled(s.notificationsEnabled);
            } else {
                // localStorage fallback
                setNotifyEnabled(localStorage.getItem("settings:notify") === "1");
            }
            const savedTheme = localStorage.getItem("settings:theme");
            if (savedTheme) setThemeDark(savedTheme === "dark");
            else setThemeDark(document.documentElement.classList.contains("dark"));
            const savedImg = (s.imageTheme as any) ?? localStorage.getItem("settings:imageTheme") ?? "fantasy";
            setImageTheme(savedImg === "modern" ? "modern" : "fantasy");
        })();
    }, [user]);

    if (loading) return <div className="p-6">読み込み中...</div>;
    if (!user) return <div className="p-6">ログインしてください</div>;

    // ===== 通知 =====
    async function handleToggleNotify(next: boolean) {
        if (!user) {
            location.href = "/auth/login";
            return;
        }
        // 先にUI反映（楽観更新）
        setNotifyEnabled(next);
        localStorage.setItem("settings:notify", next ? "1" : "0");
        await updateUserSettings(user.uid, { notificationsEnabled: next });

        if (next) {
            // 権限リクエスト（https or localhost）
            if (!("Notification" in window)) {
                alert("このブラウザは通知に対応していません。");
                setNotifyEnabled(false);
                localStorage.setItem("settings:notify", "0");
                await updateUserSettings(user.uid, { notificationsEnabled: false });
                return;
            }
            if (!isSecureContext && location.hostname !== "localhost") {
                alert("通知はHTTPS環境でのみ有効化できます。");
                setNotifyEnabled(false);
                localStorage.setItem("settings:notify", "0");
                await updateUserSettings(user.uid, { notificationsEnabled: false });
                return;
            }
            const perm = await Notification.requestPermission();
            if (perm !== "granted") {
                alert("通知が拒否されました。ブラウザの設定から許可してください。");
                setNotifyEnabled(false);
                localStorage.setItem("settings:notify", "0");
                await updateUserSettings(user.uid, { notificationsEnabled: false });
                return;
            }
            // テスト通知（任意）
            try {
                new Notification("通知を有効にしました", { body: "お知らせが届くようになります。" });
            } catch { }
        }
    }

    // ===== テーマ（簡易：dark クラス切り替え） =====
    async function handleToggleTheme(next: boolean) {
        if (!user) {
            location.href = "/auth/login";
            return;
        }
        setThemeDark(next);
        const cls = document.documentElement.classList;
        if (next) cls.add("dark"); else cls.remove("dark");
        localStorage.setItem("settings:theme", next ? "dark" : "light");
        // Firestoreにも保存（任意）
        await updateUserSettings(user.uid, { theme: next ? "dark" : "light" });
    }

    // 追加：画像テーマの保存
    async function handleChangeImageTheme(next: "fantasy" | "modern") {
        if (!user) {
            location.href = "/auth/login";
            return;
        }
        setImageTheme(next);
        localStorage.setItem("settings:imageTheme", next);
        await updateUserSettings(user.uid, { imageTheme: next });
    }

    // ===== キャッシュクリア（安全版）=====
    async function clearAppCache() {
        setBusy(true);
        try {
            // アプリのキャッシュストレージ削除
            if ("caches" in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map((k) => caches.delete(k)));
            }
            // このアプリで使っているキーだけ削除（全消しはしない）
            ["settings:notify", "settings:theme"].forEach((k) => localStorage.removeItem(k));

            // Service Worker を使っていれば解除（任意）
            if ("serviceWorker" in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((r) => r.unregister()));
            }

            alert("キャッシュをクリアしました。再読み込みします。");
            location.reload();
        } catch (e) {
            console.error(e);
            alert("キャッシュのクリア中にエラーが発生しました。");
        } finally {
            setBusy(false);
        }
    }

    // ===== アカウント削除 =====
    async function handleDeleteAccount() {
        if (!user) {
            location.href = "/auth/login";
            return;
        }
        setBusy(true);
        try {
            // まず Firestore 側のユーザーデータを削除
            await deleteUserAllData(user.uid);

            // 次に Firebase Auth のユーザー自体を削除
            const { getAuth, deleteUser } = await import("firebase/auth");
            const auth = getAuth();
            if (auth.currentUser) {
                await deleteUser(auth.currentUser);
            }
            alert("アカウントを削除しました。");
            location.href = "/auth/login";
        } catch (e: any) {
            console.error(e);
            // 再認証が必要な場合
            if (e?.code === "auth/requires-recent-login") {
                alert("安全のため再ログインが必要です。ログインし直してからもう一度お試しください。");
                location.href = "/auth/login";
            } else {
                alert("アカウント削除中にエラーが発生しました。");
            }
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-xl font-bold">設定</h1>

            {/* 通知設定 */}
            <section className="space-y-3">
                <h2 className="font-semibold">通知</h2>
                <div className="flex items-center gap-3">
                    <Switch
                        id="notify"
                        checked={notifyEnabled}
                        onCheckedChange={handleToggleNotify}
                        disabled={busy}
                    />
                    <Label htmlFor="notify">通知を有効にする</Label>
                </div>
                <p className="text-xs opacity-70">
                    ※ ブラウザの通知権限も必要です。HTTPS 環境でお試しください。
                </p>
            </section>

            <Separator />

            {/* 外観 */}
            <section className="space-y-3">
                <h2 className="font-semibold">外観</h2>
                {/* <div className="flex items-center gap-3">
                    <Switch
                        id="theme"
                        checked={themeDark}
                        onCheckedChange={handleToggleTheme}
                        disabled={busy}
                    />
                    <Label htmlFor="theme">ダークテーマ</Label>
                </div> */}

                <div className="space-y-2">
                    <Label>背景イメージのスタイル</Label>
                    <RadioGroup
                        value={imageTheme}
                        onValueChange={(v) => handleChangeImageTheme(v as "fantasy" | "modern")}
                        className="grid grid-cols-2 gap-2"
                    >
                        <Label
                            htmlFor="img-fantasy"
                            className="border rounded-md p-3 flex items-center gap-2 cursor-pointer"
                        >
                            <RadioGroupItem id="img-fantasy" value="fantasy" />
                            ファンタジー
                        </Label>

                        <Label
                            htmlFor="img-modern"
                            className="border rounded-md p-3 flex items-center gap-2 cursor-pointer"
                        >
                            <RadioGroupItem id="img-modern" value="modern" />
                            現代
                        </Label>
                    </RadioGroup>
                    <p className="text-xs opacity-70">
                        ※ ホーム／クエストの背景イラストが選択したスタイルに切り替わります。
                    </p>
                </div>
            </section>

            <Separator />

            {/* データ管理 */}
            <section className="space-y-3">
                <h2 className="font-semibold">データ管理</h2>
                <button
                    className="px-3 py-1 border rounded"
                    onClick={clearAppCache}
                    disabled={busy}
                >
                    キャッシュをクリア
                </button>

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <button className="px-3 py-1 border rounded text-red-600">
                            アカウント削除
                        </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>アカウントを削除しますか？</AlertDialogTitle>
                            <AlertDialogDescription>
                                この操作は取り消せません。ユーザーデータ（プロフィール／クエスト／履歴）も削除されます。
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>キャンセル</AlertDialogCancel>
                            <AlertDialogAction
                                className="bg-red-600 hover:bg-red-700"
                                onClick={handleDeleteAccount}
                            >
                                削除する
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </section>

            <Separator />

            {/* アプリ情報 */}
            <section className="space-y-2">
                <h2 className="font-semibold">アプリ情報</h2>
                <ul className="list-disc pl-5 space-y-1">
                    <li><a href="/terms" className="underline">利用規約</a></li>
                    <li><a href="/privacy" className="underline">プライバシーポリシー</a></li>
                    <li>バージョン情報: v1.0.0</li>
                </ul>
            </section>

            <Separator />

            {/* アカウント操作 */}
            <section className="space-y-2">
                <h2 className="font-semibold">アカウント操作</h2>
                <button
                    className="px-3 py-1 border rounded text-red-600"
                    disabled={busy}
                    onClick={async () => {
                        await signOut();
                        window.location.href = "/auth/login";
                    }}
                >
                    ログアウト
                </button>
            </section>
        </div>
    );
}

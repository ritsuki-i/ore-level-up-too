"use client";

import { useState } from "react";
import { signOut } from "@/lib/auth";

export default function SettingsPage() {
    const [notifications, setNotifications] = useState(true);

    return (
        <div className="p-6 space-y-6">
            <h1 className="text-xl font-bold">設定</h1>

            {/* 通知設定 */}
            <section className="space-y-2">
                <h2 className="font-semibold">通知</h2>
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={notifications}
                        onChange={() => setNotifications(!notifications)}
                    />
                    通知を有効にする
                </label>
            </section>

            {/* データ管理 */}
            <section className="space-y-2">
                <h2 className="font-semibold">データ管理</h2>
                <button className="px-3 py-1 border rounded">キャッシュをクリア</button>
                <button className="px-3 py-1 border rounded text-red-600">
                    アカウント削除
                </button>
            </section>

            {/* アプリ情報 */}
            <section className="space-y-2">
                <h2 className="font-semibold">アプリ情報</h2>
                <ul className="list-disc pl-5 space-y-1">
                    <li>
                        <a href="/terms" className="text-blue-600 underline">
                            利用規約
                        </a>
                    </li>
                    <li>
                        <a href="/privacy" className="text-blue-600 underline">
                            プライバシーポリシー
                        </a>
                    </li>
                    <li>バージョン情報: v1.0.0</li>
                </ul>
            </section>

            {/* 外観 */}
            <section className="space-y-2">
                <h2 className="font-semibold">外観</h2>
                <button className="px-3 py-1 border rounded">テーマ切り替え</button>
            </section>

            {/* アカウント操作 */}
            <section className="space-y-2">
                <h2 className="font-semibold">アカウント操作</h2>
                <button className="px-3 py-1 border rounded text-red-600"
                    onClick={async () => {
                        await signOut();
                        window.location.href = "/auth/login";
                    }}>
                    ログアウト
                </button>
            </section>
        </div>
    );
}

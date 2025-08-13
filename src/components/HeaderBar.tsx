"use client";

import Link from "next/link";
import { Gem } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import HeaderProfile from "@/components/HeaderProfile"; // 既存の右上プロフィールアイコン（あれば）

export default function HeaderBar() {
    const { profile } = useProfile();

    return (
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            {/* 左：アプリ名 */}
            <div className="flex items-center gap-3">
                <Link href="/" className="font-bold text-lg">
                    俺だってレベルアップな件
                </Link>

                {/* ← アプリ名とアイコンの“間”にクリスタル数 */}
                <div className="flex items-center gap-1">
                    <Gem className="w-5 h-5" />
                    <span className="text-sm font-semibold">
                        {profile?.crystals ?? 0}
                    </span>
                    <span className="text-xs opacity-70 ml-2">
                        🔥{profile?.dailyBonusStreakCurrent ?? 0}
                    </span>
                </div>
            </div>

            {/* 右：プロフィール（ログイン／アイコンなど） */}
            <HeaderProfile />
        </div>
    );
}

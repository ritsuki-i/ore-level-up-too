import type { ReactNode } from "react";
import "./globals.css";
import HeaderBar from "@/components/HeaderBar";
import BottomNav from "@/components/BottomNav";

export default function RootLayout({ children }: { children: ReactNode }) {

  return (
    <html lang="ja">
      <body className="min-h-screen bg-muted text-foreground flex justify-center">
        {/* スマホ固定枠 */}
        <div
          className="w-[var(--app-width)] min-h-screen bg-background shadow-xl flex flex-col md:border-x relative"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          {/* 上段：タイトル左／プロフィールアイコン右 */}
          <header className="border-b">
            <HeaderBar />
            {/* 下段：ホーム／クエスト／ガチャ／称号 */}
            <div className="px-2 pb-2">
              <BottomNav />
            </div>
          </header>

          <main className="px-4 py-4 grow">{children}</main>
        </div>
      </body>
    </html>
  );
}

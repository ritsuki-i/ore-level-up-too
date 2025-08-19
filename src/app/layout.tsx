// src/app/layout.tsx
import type { ReactNode } from "react";
import "./globals.css";
import HeaderBar from "@/components/HeaderBar";
import BottomNav from "@/components/BottomNav";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" className="dark">
      <body className="min-h-screen bg-black text-white flex justify-center">
        <div
          className="w-[var(--app-width)] min-h-screen bg-neutral-900 shadow-xl flex flex-col md:border-x relative"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <header className="border-b border-neutral-700">
            <HeaderBar />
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


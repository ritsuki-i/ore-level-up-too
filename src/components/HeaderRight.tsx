// src/components/HeaderRight.tsx
"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { signOut } from "@/lib/auth";

export default function HeaderRight() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Link href="/auth/login" className="px-3 py-2">
        ログイン
      </Link>
    );
  }

  return (
    <button
      className="px-3 py-2"
      onClick={async () => {
        await signOut();
        window.location.href = "/";
      }}
    >
      ログアウト
    </button>
  );
}

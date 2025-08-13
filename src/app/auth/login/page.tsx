// src/app/auth/login/page.tsx
"use client";
import { useState } from "react";
import { signIn, signInGuest, signInWithGoogle } from "@/lib/auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      await signIn(email, pw);
      window.location.href = "/";
    } catch (e: any) {
      setErr(e.message ?? "ログインに失敗しました");
    } finally {
      setLoading(false);
    }
  }

  async function onGoogle() {
    setErr(null); setLoading(true);
    try {
      try {
        await signInWithGoogle("popup");
      } catch {
        // popup がダメなら redirect
        await signInWithGoogle("redirect");
      }
      // redirect の場合はこの後ブラウザ遷移し、戻ってきたら自動ログイン状態
      // popup 成功時はここが実行される
      if (typeof window !== "undefined") window.location.href = "/";
    } catch (e: any) {
      setErr(e.message ?? "Googleログインに失敗しました");
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto space-y-6">
      <h1 className="text-xl font-semibold">ログイン</h1>

      <div className="grid gap-3">
        <Button onClick={onGoogle} disabled={loading} className="w-full">
          Google でログイン
        </Button>
        <Button variant="secondary" className="w-full" disabled={loading} onClick={async ()=>{
          setErr(null); setLoading(true);
          try { await signInGuest(); window.location.href="/"; }
          catch (e:any){ setErr(e.message ?? "ゲストログインに失敗"); }
          finally { setLoading(false); }
        }}>
          ゲストで試す（匿名）
        </Button>
      </div>

      <div className="text-center text-xs opacity-70">— または メール/パスワード —</div>

      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-2">
          <Label>メールアドレス</Label>
          <Input type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
        </div>
        <div className="grid gap-2">
          <Label>パスワード</Label>
          <Input type="password" value={pw} onChange={e=>setPw(e.target.value)} required />
        </div>
        {err && <div className="text-red-500 text-sm">{err}</div>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "処理中..." : "ログイン"}
        </Button>
      </form>

      <div className="text-sm">
        アカウントがない？ <Link href="/auth/signup" className="underline">新規登録へ</Link>
      </div>
    </div>
  );
}

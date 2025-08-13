// src/app/auth/signup/page.tsx
"use client";
import { useState } from "react";
import { signUp } from "@/lib/auth";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setLoading(true);
    try {
      await signUp(email, pw, name);
      window.location.href = "/";
    } catch (e: any) {
      setErr(e.message ?? "登録に失敗しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-sm mx-auto space-y-6">
      <h1 className="text-xl font-semibold">新規登録</h1>
      <form className="space-y-4" onSubmit={onSubmit}>
        <div className="grid gap-2">
          <Label>表示名（任意）</Label>
          <Input value={name} onChange={e=>setName(e.target.value)} />
        </div>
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
          {loading ? "処理中..." : "登録する"}
        </Button>
      </form>

      <div className="text-sm">
        既にアカウントがある？ <Link href="/auth/login" className="underline">ログインへ</Link>
      </div>
    </div>
  );
}

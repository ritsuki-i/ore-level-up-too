// src/lib/auth.ts
import { auth } from "./firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  signInAnonymously,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  linkWithPopup,
  linkWithRedirect,
} from "firebase/auth";

export async function signUp(email: string, password: string, displayName?: string) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) await updateProfile(cred.user, { displayName });
  return cred.user;
}

export async function signIn(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signInGuest() {
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function signOut() {
  return fbSignOut(auth);
}

/**
 * Google でサインイン。匿名ユーザーの場合はアカウントをリンクして引き継ぎ。
 * @param prefer "popup" を推奨。iOS Safari 等でブロックされたら "redirect" にフォールバック。
 */
export async function signInWithGoogle(prefer: "popup" | "redirect" = "popup") {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  const u = auth.currentUser;

  // すでに匿名ログイン中なら「リンク」で引き継ぐ
  const doLink = !!u && u.isAnonymous;

  try {
    if (prefer === "popup") {
      if (doLink) {
        const res = await linkWithPopup(u!, provider);
        return res.user;
      } else {
        const res = await signInWithPopup(auth, provider);
        return res.user;
      }
    } else {
      // redirect フロー
      if (doLink) {
        await linkWithRedirect(u!, provider);
      } else {
        await signInWithRedirect(auth, provider);
      }
      // 戻ってきた後に getRedirectResult で取得
      const res = await getRedirectResult(auth);
      return res?.user ?? null;
    }
  } catch (e: any) {
    // ポップアップがブロック等で失敗したらリダイレクトに自動フォールバックする使い方もOK
    throw e;
  }
}

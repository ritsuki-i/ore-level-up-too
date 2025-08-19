export default function HelpPage() {
  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-bold">ヘルプ</h1>

      <section className="space-y-2">
        <h2 className="font-semibold">よくある質問</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>通知が来ない → 設定ページから通知をONにしてください</li>
          <li>アカウント情報を変更したい → プロフィールページから編集できます</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">お問い合わせ</h2>
        <p>不具合や質問は support@example.com までご連絡ください。</p>
      </section>
    </div>
  )
}

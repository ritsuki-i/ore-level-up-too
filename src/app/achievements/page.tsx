// src/app/achievements/page.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AchievementsPage() {
  const badges = [
    { id: "streak-7", name: "連続7日", description: "7日連続でクエストを達成" },
    { id: "level-5", name: "ハンターLv5", description: "レベル5に到達" },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">アチーブメント</h1>
      <div className="grid gap-3">
        {badges.map(b => (
          <Card key={b.id}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">{b.name}</CardTitle>
              <Badge variant="secondary">獲得済み</Badge>
            </CardHeader>
            <CardContent className="text-sm opacity-80">{b.description}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

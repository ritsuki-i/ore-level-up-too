"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Home, ListTodo, Gift, Trophy } from "lucide-react";

const items = [
  { href: "/", label: "ホーム", Icon: Home },
  { href: "/habits", label: "クエスト", Icon: ListTodo },
  { href: "/gacha", label: "ガチャ", Icon: Gift },
  { href: "/achievements", label: "称号", Icon: Trophy },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="grid grid-cols-4 gap-2">
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || (href !== "/" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center justify-center gap-1 rounded-md px-2 py-2 text-sm",
              active ? "bg-primary text-primary-foreground" : "bg-muted/40 hover:bg-muted"
            )}
          >
            <Icon size={16} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

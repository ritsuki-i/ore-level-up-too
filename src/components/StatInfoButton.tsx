"use client";

import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { STAT_INFO } from "@/lib/constants";

export default function StatInfoButton() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="ステータスの説明">
          <Info className="w-5 h-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>ステータスの説明</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 text-sm">
          {Object.entries(STAT_INFO).map(([key, v]) => (
            <div
              key={key}
              className={`rounded-md border p-3 ${v.color}`}
            >
              <div className="font-medium">
                {key}（{v.jp}）
              </div>
              <div className="opacity-80">{v.desc}</div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

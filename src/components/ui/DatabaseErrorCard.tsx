"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";

export function DatabaseErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="border-orange-300/30">
      <SectionTitle title="本地数据暂时无法连接" desc="不会自动删除或重置已有记录。" />
      <p className="text-sm leading-6 text-slate-300">{message}</p>
      <Button className="mt-4 w-full" variant="secondary" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />重新连接本地数据
      </Button>
    </Card>
  );
}

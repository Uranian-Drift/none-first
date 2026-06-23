"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  ["/training", "今日"], ["/history", "历史"], ["/trends", "趋势"], ["/tools", "工具"]
] as const;

export function TrainingSubnav() {
  const pathname = usePathname();
  return (
    <nav className="grid grid-cols-4 gap-1 rounded-lg border border-white/10 bg-black/20 p-1" aria-label="训练页面">
      {tabs.map(([href, label]) => <Link key={href} href={href} className={`flex min-h-10 items-center justify-center rounded-md text-sm ${pathname === href ? "bg-cyan-300/12 text-cyan-50" : "text-slate-400"}`}>{label}</Link>)}
    </nav>
  );
}

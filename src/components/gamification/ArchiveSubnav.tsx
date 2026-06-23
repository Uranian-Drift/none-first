"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  ["/archive", "总览"], ["/achievements", "成就"], ["/archetypes", "原型"], ["/story", "剧情"]
] as const;

export function ArchiveSubnav({ calibrationEnabled = false }: { calibrationEnabled?: boolean }) {
  const pathname = usePathname();
  const items = calibrationEnabled ? [...tabs, ["/calibration", "校准舱"] as const] : tabs;
  return (
    <nav className="flex gap-1 overflow-x-auto rounded-lg border border-white/10 bg-black/20 p-1" aria-label="档案页面">
      {items.map(([href, label]) => <Link key={href} href={href} className={`flex min-h-10 min-w-16 flex-1 items-center justify-center whitespace-nowrap rounded-md px-3 text-sm ${pathname === href ? "bg-purple-300/12 text-purple-100" : "text-slate-400"}`}>{label}</Link>)}
    </nav>
  );
}

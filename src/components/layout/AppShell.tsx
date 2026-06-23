"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Compass, FolderArchive, Settings, Target } from "lucide-react";
import type { ReactNode } from "react";

const navItems = [
  { href: "/", label: "航行", icon: Compass, paths: ["/"] },
  { href: "/training", label: "训练", icon: Target, paths: ["/training", "/history", "/trends", "/tools"] },
  { href: "/archive", label: "档案", icon: FolderArchive, paths: ["/archive", "/achievements", "/archetypes", "/story", "/calibration"] },
  { href: "/coach", label: "AI陪练", icon: Bot, paths: ["/coach"] },
  { href: "/settings", label: "设置", icon: Settings, paths: ["/settings", "/about"] }
];

export function AppShell({ title, eyebrow, children }: { title: string; eyebrow?: string; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl md:grid md:grid-cols-[220px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-cyan-300/15 bg-black/20 px-4 py-6 md:block">
        <Link href="/" className="block">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-cyan-200">NEON</p>
          <h1 className="mt-1 text-2xl font-semibold text-white">ANCHOR</h1>
          <p className="mt-1 text-xs text-slate-400">情绪自主与关系训练系统</p>
        </Link>
        <nav className="mt-8 space-y-2">
          {navItems.map((item) => {
            const active = item.paths.includes(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition ${
                  active ? "bg-cyan-300/12 text-cyan-100" : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="w-full min-w-0 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-8">
        <header className="sticky top-0 z-20 border-b border-cyan-300/10 bg-[#070a0f]/86 px-4 pb-3 pt-[calc(14px+env(safe-area-inset-top))] backdrop-blur md:px-8 md:pt-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-200">{eyebrow ?? "NEON ANCHOR"}</p>
          <h1 className="mt-1 text-2xl font-semibold leading-tight text-white">{title}</h1>
        </header>
        <main className="mx-auto w-full max-w-4xl space-y-4 px-4 py-4 md:px-8 md:py-6">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-cyan-300/20 bg-[#070a0f]/92 px-2 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {navItems.map((item) => {
            const active = item.paths.includes(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-14 flex-col items-center justify-center rounded-lg text-[11px] ${
                  active ? "bg-cyan-300/12 text-cyan-100" : "text-slate-400"
                }`}
              >
                <Icon className="mb-1 h-5 w-5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

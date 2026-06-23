import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`neon-card rounded-lg p-4 ${className}`}>{children}</section>;
}

export function SectionTitle({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      {desc ? <p className="mt-1 text-sm leading-6 text-slate-400">{desc}</p> : null}
    </div>
  );
}

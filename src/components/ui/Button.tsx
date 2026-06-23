import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost"; children: ReactNode }) {
  const styles = {
    primary: "border-cyan-200/50 bg-cyan-300/16 text-cyan-50 shadow-[0_0_24px_rgba(35,240,199,0.12)]",
    secondary: "border-blue-200/30 bg-blue-300/10 text-blue-50",
    danger: "border-rose-300/40 bg-rose-400/12 text-rose-100",
    ghost: "border-white/10 bg-white/5 text-slate-200"
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

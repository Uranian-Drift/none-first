import Link from "next/link";
import { Clock3, Languages, ScanSearch } from "lucide-react";

const tools = [["延迟计时器", Clock3], ["情绪命名卡", ScanSearch], ["成熟表达模板", Languages]] as const;

export function ToolEquipmentBar() {
  return <div className="grid grid-cols-3 gap-2">{tools.map(([label, Icon]) => <Link key={label} href="/tools" className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] p-2 text-center text-xs text-slate-300"><Icon className="h-5 w-5 text-cyan-200" />{label}</Link>)}</div>;
}

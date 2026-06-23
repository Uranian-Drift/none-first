import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { Card, SectionTitle } from "@/components/ui/Card";

export default function Page() {
  return (
    <AppShell title="关于 NEON ANCHOR">
      <Card>
        <SectionTitle title="产品定义" />
        <p className="text-sm leading-7 text-slate-300">
          NEON ANCHOR不是普通日记，而是一套帮助用户观察情绪、行为和关系模式的本地优先训练系统。
        </p>
      </Card>
      <Card>
        <SectionTitle title="使用边界" />
        <ul className="grid gap-2 text-sm leading-6 text-slate-300">
          <li>不提供心理诊断。</li>
          <li>不替代心理咨询或医疗服务。</li>
          <li>本地指标不是医学量表。</li>
          <li>AI分析可能出错。</li>
          <li>用户应结合现实行为和长期趋势判断。</li>
          <li>紧急风险时应寻求现实中的即时支持。</li>
        </ul>
      </Card>
      <Card>
        <SectionTitle title="数据说明" />
        <ul className="grid gap-2 text-sm leading-6 text-slate-300">
          <li>记录默认只保存在当前设备。</li>
          <li>删除浏览器数据可能导致记录丢失。</li>
          <li>建议定期导出JSON备份。</li>
          <li>AI分析时会把用户确认的数据发送给DeepSeek。</li>
          <li>应用服务端不保存记录。</li>
        </ul>
      </Card>
      <Card>
        <Link href="/settings" className="text-sm text-cyan-100 underline underline-offset-4">
          前往设置管理导出、备份和AI隐私
        </Link>
      </Card>
    </AppShell>
  );
}

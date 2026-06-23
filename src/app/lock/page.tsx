import { Suspense } from "react";
import { LockClient } from "@/components/settings/LockClient";

export default function Page() {
  return (
    <Suspense fallback={<main className="p-6 text-slate-200">正在打开访问保护...</main>}>
      <LockClient />
    </Suspense>
  );
}

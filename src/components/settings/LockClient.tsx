"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Anchor } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { Field, TextInput } from "@/components/ui/Fields";

export function LockClient() {
  const router = useRouter();
  const search = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function login() {
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (!response.ok) {
      setError("访问密码不正确。");
      return;
    }
    router.replace(search.get("next") || "/");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-8">
      <Card className="w-full">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-lg border border-cyan-300/30 bg-cyan-300/10 text-cyan-100">
          <Anchor className="h-7 w-7" />
        </div>
        <SectionTitle title="访问保护" desc="这是单用户私人应用。访问密码只在服务端验证，不保存在前端。" />
        <Field label="访问密码">
          <TextInput
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && login()}
          />
        </Field>
        {error ? <p className="mt-3 text-sm text-rose-200">{error}</p> : null}
        <Button className="mt-4 w-full" onClick={login}>
          进入应用
        </Button>
      </Card>
    </main>
  );
}

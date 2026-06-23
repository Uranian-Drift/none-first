"use client";

import { useEffect, useState } from "react";
import { recoverDatabaseIfNeeded, resetDatabaseInitialization } from "@/db/database";

export function useDatabaseReady() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    recoverDatabaseIfNeeded()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "数据库初始化失败");
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return {
    ready,
    error,
    retry: () => {
      resetDatabaseInitialization();
      setReady(false);
      setError(null);
      setAttempt((value) => value + 1);
    }
  };
}

"use client";

import { useEffect } from "react";

export function PWARegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV === "development") {
      Promise.all([
        navigator.serviceWorker.getRegistrations().then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister()))
        ),
        "caches" in window
          ? caches.keys().then((keys) =>
              Promise.all(keys.filter((key) => key.startsWith("neon-anchor-")).map((key) => caches.delete(key)))
            )
          : Promise.resolve([])
      ]).then(() => {
        if (navigator.serviceWorker.controller && !sessionStorage.getItem("neon-worker-reset")) {
          sessionStorage.setItem("neon-worker-reset", "1");
          window.location.reload();
        }
      }).catch(() => undefined);
      return;
    }

    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => registration.update())
      .catch(() => undefined);
  }, []);

  return null;
}

import type { Metadata, Viewport } from "next";
import "@/app/globals.css";
import { PWARegistrar } from "@/components/layout/PWARegistrar";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: "NEON ANCHOR",
  description: "NEON BOND 夜航关系学院：情绪自主与稳定关系能力训练",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NEON ANCHOR",
    statusBarStyle: "black-translucent"
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg"
  }
};

export const viewport: Viewport = {
  themeColor: "#23F0C7",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <ToastProvider>
          {children}
          <PWARegistrar />
        </ToastProvider>
      </body>
    </html>
  );
}

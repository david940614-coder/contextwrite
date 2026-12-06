import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ContextWrite — 中文語境輔助輸入",
  description: "依前後文判斷他/她/它、的/得/地、在/再等同音字，給出可解釋的修正建議。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}

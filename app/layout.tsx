import type { Metadata, Viewport } from "next";
import "@fontsource/tajawal/arabic-400.css";
import "@fontsource/tajawal/arabic-500.css";
import "@fontsource/tajawal/arabic-700.css";
import "@fontsource/tajawal/arabic-800.css";
import "@fontsource/tajawal/latin-400.css";
import "@fontsource/tajawal/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "وَصْل | منصة لمّ شمل العائلات",
  description: "اكتب بلاغ المفقود بالعامية، ونطابقه مع المسجّلين في مراكز الإيواء والمستشفيات رغم اختلاف كتابة الأسماء.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#14213D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import { LocaleProvider } from "@/components/locale";
import { getLocale } from "@/lib/locale";
import "./globals.css";

const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic"] });

export const metadata: Metadata = {
  title: "Daily Checker",
  robots: { index: false },
  appleWebApp: { capable: true, title: "Daily Checker" },
};

export const viewport: Viewport = {
  themeColor: "#e9ecea",
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className={onest.className}>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}

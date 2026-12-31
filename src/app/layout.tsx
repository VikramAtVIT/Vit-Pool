import type { Metadata } from "next";
import { cookies } from "next/headers";
import ThemeSync from "@/components/theme-sync";
import { THEME_KEY, normalizeTheme } from "@/lib/theme";
import "./globals.css";
import "./theme.css";
import "./landing.css";
import "./old-dashboard.css";
import "./unified-theme.css";
import "./final-theme.css";

export const metadata: Metadata = {
  title: "VIT-Pool | Better commutes, together",
  description: "Find a trusted, affordable shared ride to VIT Pune, Bibwewadi.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieTheme = (await cookies()).get(THEME_KEY)?.value;
  const theme = normalizeTheme(cookieTheme);

  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning>
      <body>
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}

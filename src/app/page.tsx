import { cookies } from "next/headers";
import LandingPage from "@/components/landing-page";
import { THEME_KEY, normalizeTheme } from "@/lib/theme";

export default async function HomePage() {
  const cookieTheme = (await cookies()).get(THEME_KEY)?.value;
  const initialTheme = normalizeTheme(cookieTheme);
  return <LandingPage initialTheme={initialTheme} />;
}

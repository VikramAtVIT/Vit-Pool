import { cookies } from "next/headers";
import Dashboard from "@/components/dashboard";
import { THEME_KEY, normalizeTheme } from "@/lib/theme";
import "leaflet/dist/leaflet.css";

export default async function DashboardPage() {
  const cookieTheme = (await cookies()).get(THEME_KEY)?.value;
  const initialTheme = normalizeTheme(cookieTheme);
  return <Dashboard initialTheme={initialTheme} />;
}

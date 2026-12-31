export type SiteTheme = "light" | "dark";

export const THEME_KEY = "vit-pool-theme";

export function normalizeTheme(value: string | null | undefined): SiteTheme {
  return value === "light" ? "light" : "dark";
}

/** Persist the chosen theme in a cookie so the server renders the matching theme. */
export function writeThemeCookie(theme: SiteTheme) {
  if (typeof document === "undefined") return;
  document.cookie = `${THEME_KEY}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
}

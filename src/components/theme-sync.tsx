"use client";

import { useEffect } from "react";
import { THEME_KEY, normalizeTheme, writeThemeCookie } from "@/lib/theme";

export default function ThemeSync() {
  useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_KEY);
    let theme = normalizeTheme(document.documentElement.getAttribute("data-theme"));

    if (savedTheme === "light" || savedTheme === "dark") {
      theme = savedTheme;
      writeThemeCookie(theme);
    }

    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;

    const observer = new MutationObserver(() => {
      const appShell = document.querySelector<HTMLElement>(".app-shell[data-theme]");
      if (appShell) {
        const appTheme = appShell.getAttribute("data-theme") === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", appTheme);
        document.documentElement.style.colorScheme = appTheme;
        writeThemeCookie(appTheme);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  return null;
}

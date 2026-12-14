import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "vi" | "en";
export type ThemeMode = "light" | "dark";

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem("xray-lab-lang");
      return saved === "en" ? "en" : "vi";
    } catch {
      return "vi";
    }
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem("xray-lab-theme");
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem("xray-lab-lang", lang);
    } catch {
      // ignore storage failure
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("xray-lab-theme", theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === "vi" ? "en" : "vi"));
  const setTheme = (next: ThemeMode) => setThemeState(next);
  const toggleTheme = () => setThemeState((prev) => (prev === "light" ? "dark" : "light"));

  return (
    <AppContext.Provider value={{ lang, setLang, toggleLang, theme, setTheme, toggleTheme }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppSettings(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppSettings must be used inside AppProvider");
  }
  return ctx;
}

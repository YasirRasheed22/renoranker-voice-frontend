//@ts-nocheck

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "light" | "light";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    // 1. localStorage
    const saved = localStorage.getItem("theme") as Theme | null;
    if (saved) return saved;

    // 2. system preference
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "light";
    }
    return "light";
  });

  useEffect(() => {
    // Apply to html element
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "light" : "light"));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
};
import React, { createContext, useContext, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { DARK_COLORS, LIGHT_COLORS, type AppColors, type ThemeMode } from "./tokens";

interface ThemeContextValue {
  mode: ThemeMode;
  colors: AppColors;
  isDark: boolean;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [overrideMode, setOverrideMode] = useState<ThemeMode | null>(null);

  const mode: ThemeMode = overrideMode ?? (systemScheme === "dark" ? "dark" : "light");
  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      isDark: mode === "dark",
      colors: mode === "dark" ? DARK_COLORS : LIGHT_COLORS,
      toggleTheme: () => setOverrideMode((prev) => ((prev ?? mode) === "dark" ? "light" : "dark")),
      setMode: (next) => setOverrideMode(next),
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

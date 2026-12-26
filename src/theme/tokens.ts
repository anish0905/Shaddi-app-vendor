export type ThemeMode = "light" | "dark";

export interface AppColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  textInverse: string;

  primary: string;
  primaryDark: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;

  tabBarBg: string;
  overlay: string;
}

export const LIGHT_COLORS: AppColors = {
  bg: "#F4F6FB",
  surface: "#FFFFFF",
  surfaceAlt: "#F8FAFC",
  surfaceElevated: "#FFFFFF",
  border: "#E2E8F0",
  borderStrong: "#CBD5E1",
  text: "#0F172A",
  textMuted: "#475569",
  textSubtle: "#94A3B8",
  textInverse: "#FFFFFF",

  primary: "#4F46E5",
  primaryDark: "#3730A3",
  primarySoft: "#EEF2FF",
  accent: "#E11D48",
  accentSoft: "#FFF1F2",

  success: "#059669",
  successSoft: "#ECFDF5",
  warning: "#D97706",
  warningSoft: "#FFFBEB",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  info: "#0284C7",
  infoSoft: "#F0F9FF",

  tabBarBg: "#FFFFFF",
  overlay: "rgba(15, 23, 42, 0.55)",
};

export const DARK_COLORS: AppColors = {
  bg: "#0B1120",
  surface: "#111827",
  surfaceAlt: "#161F31",
  surfaceElevated: "#1C263B",
  border: "#243044",
  borderStrong: "#334155",
  text: "#F8FAFC",
  textMuted: "#CBD5E1",
  textSubtle: "#64748B",
  textInverse: "#FFFFFF",

  primary: "#6366F1",
  primaryDark: "#4F46E5",
  primarySoft: "rgba(99, 102, 241, 0.18)",
  accent: "#FB7185",
  accentSoft: "rgba(244, 63, 94, 0.16)",

  success: "#10B981",
  successSoft: "rgba(16, 185, 129, 0.16)",
  warning: "#F59E0B",
  warningSoft: "rgba(245, 158, 11, 0.16)",
  danger: "#F87171",
  dangerSoft: "rgba(239, 68, 68, 0.16)",
  info: "#38BDF8",
  infoSoft: "rgba(56, 189, 248, 0.16)",

  tabBarBg: "#111827",
  overlay: "rgba(2, 6, 23, 0.72)",
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 999,
} as const;

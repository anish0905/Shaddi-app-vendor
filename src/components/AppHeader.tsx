import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { getServiceByKey, type VendorServiceKey } from "../config/services";
import { RADIUS, SPACING } from "../theme/tokens";

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  activeService: VendorServiceKey;
  showBack?: boolean;
  onBack?: () => void;
  onOpenServiceSwitcher?: () => void;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  activeService,
  showBack = false,
  onBack,
  onOpenServiceSwitcher,
  rightSlot,
}: AppHeaderProps) {
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const svc = getServiceByKey(activeService);

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "android" ? 10 : 8) + 8,
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.left}>
          {showBack && onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={8}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Ionicons name="arrow-back" size={19} color={colors.text} />
            </Pressable>
          ) : (
            <View style={[styles.brandMark, { backgroundColor: colors.primary }]}>
              <Ionicons name="briefcase" size={16} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.titleBlock}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: colors.textMuted }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.right}>
          {onOpenServiceSwitcher ? (
            <Pressable
              onPress={onOpenServiceSwitcher}
              style={({ pressed }) => [
                styles.servicePill,
                {
                  backgroundColor: colors.primarySoft,
                  borderColor: isDark ? "rgba(99,102,241,0.35)" : "#C7D2FE",
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name={svc.icon} size={13} color={colors.primary} />
              <Text style={[styles.servicePillText, { color: colors.primary }]} numberOfLines={1}>
                {svc.short}
              </Text>
              <Ionicons name="chevron-down" size={13} color={colors.primary} />
            </Pressable>
          ) : null}

          {rightSlot}

          <Pressable
            onPress={toggleTheme}
            hitSlop={6}
            accessibilityLabel={isDark ? "Switch to light theme" : "Switch to dark theme"}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={18}
              color={isDark ? colors.warning : colors.textMuted}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  left: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 1,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  servicePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    maxWidth: 118,
  },
  servicePillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

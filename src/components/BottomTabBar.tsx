import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme/ThemeProvider";
import { RADIUS } from "../theme/tokens";

export type MainTabKey = "home" | "orders" | "requests" | "finance" | "profile";

interface TabDef {
  key: MainTabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

const TABS: readonly TabDef[] = [
  { key: "home", label: "Home", icon: "grid-outline", activeIcon: "grid" },
  { key: "orders", label: "Orders", icon: "receipt-outline", activeIcon: "receipt" },
  { key: "requests", label: "Requests", icon: "mail-unread-outline", activeIcon: "mail-unread" },
  { key: "finance", label: "Finance", icon: "wallet-outline", activeIcon: "wallet" },
  { key: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
];

export function BottomTabBar({
  activeTab,
  onSelect,
  pendingRequests = 0,
  activeOrders = 0,
}: {
  activeTab: MainTabKey;
  onSelect: (tab: MainTabKey) => void;
  pendingRequests?: number;
  activeOrders?: number;
}) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.outer,
        {
          paddingBottom: Math.max(insets.bottom, Platform.OS === "android" ? 8 : 6),
          backgroundColor: colors.tabBarBg,
          borderTopColor: colors.border,
          shadowOpacity: isDark ? 0.45 : 0.08,
        },
      ]}
    >
      <View style={styles.row}>
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          const badgeCount =
            tab.key === "requests" ? pendingRequests : tab.key === "orders" ? activeOrders : 0;

          return (
            <Pressable
              key={tab.key}
              onPress={() => onSelect(tab.key)}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.72 : 1 }]}
            >
              <View
                style={[
                  styles.pill,
                  isActive ? { backgroundColor: colors.primarySoft } : undefined,
                ]}
              >
                <Ionicons
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={20}
                  color={isActive ? colors.primary : colors.textSubtle}
                />
                {badgeCount > 0 ? (
                  <View style={[styles.countBadge, { backgroundColor: colors.accent }]}>
                    <Text style={styles.countText}>
                      {badgeCount > 9 ? "9+" : String(badgeCount)}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive ? colors.primary : colors.textSubtle,
                    fontWeight: isActive ? "700" : "500",
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: Platform.OS === "android" ? 8 : 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  item: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  pill: {
    minWidth: 48,
    height: 30,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  label: {
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  countBadge: {
    position: "absolute",
    top: -2,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
  },
});
